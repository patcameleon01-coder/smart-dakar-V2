-- 08/12/2026 : statistiques de fiche (visites, prises de contact), fiches sponsorisées, mots du quotidien dans la recherche.

-- 1) Événements de fiche : anonymes, dédupliqués par appareil, fiche, type et jour.
create table if not exists public.establishment_events (
  id bigint generated always as identity primary key,
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  anon_id uuid not null,
  kind text not null check (kind in ('view','call','whatsapp','directions','website','share')),
  day date not null default (now() at time zone 'Africa/Dakar')::date,
  created_at timestamptz not null default now(),
  unique (establishment_id, anon_id, kind, day)
);
alter table public.establishment_events enable row level security;
revoke all on public.establishment_events from anon, authenticated;
create index if not exists establishment_events_est_kind on public.establishment_events (establishment_id, kind, day);
create index if not exists establishment_events_kind_day on public.establishment_events (kind, day);

create or replace function public.track_establishment_event(p_est uuid, p_anon uuid, p_kind text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_kind not in ('view','call','whatsapp','directions','website','share') or p_anon is null then return; end if;
  if not exists (select 1 from establishments where id = p_est and status = 'published') then return; end if;
  insert into establishment_events (establishment_id, anon_id, kind) values (p_est, p_anon, p_kind)
  on conflict do nothing;
end $$;
revoke execute on function public.track_establishment_event(uuid, uuid, text) from public;
grant execute on function public.track_establishment_event(uuid, uuid, text) to anon, authenticated;

-- Statistiques d'une fiche : propriétaire (professionnel) ou administrateur uniquement.
create or replace function public.establishment_stats(p_est uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare r json;
begin
  if not (public.admin_is() or exists (select 1 from establishments where id = p_est and owner_id = auth.uid() and auth.uid() is not null)) then
    raise exception 'Réservé au propriétaire de la fiche' using errcode = '42501';
  end if;
  select json_build_object(
    'since', (select min(day) from establishment_events),
    'online_since', (select created_at from establishments where id = p_est),
    'totals', coalesce((select json_object_agg(kind, n) from (select kind, count(*) n from establishment_events where establishment_id = p_est group by kind) t), '{}'::json),
    'last30', coalesce((select json_object_agg(kind, n) from (select kind, count(*) n from establishment_events where establishment_id = p_est and day > current_date - 30 group by kind) t), '{}'::json),
    'days', coalesce((select json_agg(json_build_array(day, views, contacts) order by day) from (
        select day, count(*) filter (where kind = 'view') views, count(*) filter (where kind <> 'view' and kind <> 'share') contacts
        from establishment_events where establishment_id = p_est and day > current_date - 30 group by day) d), '[]'::json)
  ) into r;
  return r;
end $$;
revoke execute on function public.establishment_stats(uuid) from public, anon;
grant execute on function public.establishment_stats(uuid) to authenticated;

-- Fiches les plus visitées (administrateur).
create or replace function public.admin_top_establishments(p_days integer default null, p_limit integer default 50)
returns table (id uuid, slug text, name text, category text, commune text, views bigint, contacts bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.admin_is() then raise exception 'Réservé aux administrateurs' using errcode = '42501'; end if;
  return query
    select e.id, e.slug, e.name, c.name_fr, e.commune,
           count(*) filter (where v.kind = 'view'),
           count(*) filter (where v.kind in ('call','whatsapp','directions','website'))
    from establishment_events v
    join establishments e on e.id = v.establishment_id
    join categories c on c.id = e.category_id
    where p_days is null or v.day > current_date - p_days
    group by e.id, e.slug, e.name, c.name_fr, e.commune
    order by 6 desc, 7 desc, e.name
    limit least(greatest(coalesce(p_limit, 50), 1), 200);
end $$;
revoke execute on function public.admin_top_establishments(integer, integer) from public, anon;
grant execute on function public.admin_top_establishments(integer, integer) to authenticated;

-- 2) Fiches sponsorisées : une publicité payée et publiée peut être rattachée à une fiche.
-- La table ads a été créée hors des fichiers de migration : on ne la modifie que si elle existe.
do $$ begin
  if to_regclass('public.ads') is not null then
    alter table public.ads add column if not exists establishment_id uuid references public.establishments (id) on delete set null;
  end if;
end $$;

create or replace function public.admin_set_ad_establishment(p_id uuid, p_ref text)
returns text language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_name text; v_slug text;
begin
  if not public.admin_is() then raise exception 'Réservé aux administrateurs' using errcode = '42501'; end if;
  if p_ref is null or btrim(p_ref) = '' then
    update ads set establishment_id = null where id = p_id; return null;
  end if;
  v_slug := regexp_replace(btrim(p_ref), '^.*/lieu/([a-z0-9-]+).*$', '\1');
  select id, name into v_id, v_name from establishments where slug = v_slug and status = 'published';
  if v_id is null then raise exception 'Fiche introuvable : collez le lien de la fiche (…/lieu/…)' using errcode = 'P0002'; end if;
  update ads set establishment_id = v_id where id = p_id;
  return v_name;
end $$;
revoke execute on function public.admin_set_ad_establishment(uuid, text) from public, anon;
grant execute on function public.admin_set_ad_establishment(uuid, text) to authenticated;

create or replace function public.is_sponsored(p_est uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if to_regclass('public.ads') is null then return false; end if;
  return exists (select 1 from ads a where a.establishment_id = p_est and a.status = 'published' and a.paid_at is not null
                 and (now() at time zone 'Africa/Dakar')::date between a.starts_on and a.ends_on);
end $$;
create or replace function public.sponsored_ids() returns setof uuid
language plpgsql stable security definer set search_path = public as $$
begin
  if to_regclass('public.ads') is null then return; end if;
  return query select distinct a.establishment_id from ads a where a.establishment_id is not null and a.status = 'published' and a.paid_at is not null
    and (now() at time zone 'Africa/Dakar')::date between a.starts_on and a.ends_on;
end $$;
grant execute on function public.is_sponsored(uuid) to anon, authenticated;
grant execute on function public.sponsored_ids() to anon, authenticated;

-- 3) Recherche : mots du quotidien + priorité aux fiches sponsorisées du domaine recherché, puis les plus proches.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.search_establishments(text,text,text,double precision,double precision,integer,integer,integer,integer,text,boolean)'::regprocedure);
  if position('sponsored_first' in d) > 0 then return; end if;
  d := replace(d, $s$('neurologue','neurologie'),('urgence','urgences')$s$,
    $s$('neurologue','neurologie'),('urgence','urgences'),
    ('courant','senelec'),('electricite','senelec'),('electricity','senelec'),('coupure','senelec'),('coupures','senelec'),('delestage','senelec'),('lumiere','senelec')$s$);
  d := replace(d, $s$('taxi','taxis'),('taxis','taxis')$s$,
    $s$('taxi','taxis'),('taxis','taxis'),
    ('emploi','recrutement'),('emploi','emploi-insertion'),('emplois','recrutement'),('emplois','emploi-insertion'),
    ('travail','recrutement'),('travail','emploi-insertion'),('job','recrutement'),('jobs','recrutement'),('boulot','recrutement'),
    ('recrutement','recrutement'),('embauche','recrutement'),('interim','recrutement'),('cv','recrutement'),('stage','recrutement'),('stage','emploi-insertion'),
    ('chomage','emploi-insertion'),('work','recrutement'),
    ('medicament','pharmacies'),('medicament','pharmacies-de-nuit'),('medicament','hopitaux'),
    ('medicaments','pharmacies'),('medicaments','pharmacies-de-nuit'),('medicaments','hopitaux'),
    ('ordonnance','pharmacies'),('ordonnance','pharmacies-de-nuit'),('medicine','pharmacies'),('medicine','hopitaux'),
    ('plage','plages'),('plages','plages'),('baignade','plages'),('mer','plages'),('beach','plages'),
    ('etude','education'),('etudes','education'),('etudier','education'),('etudiant','education'),('etudiants','education'),
    ('apprendre','education'),('formation','education'),('inscription','education'),('study','education')$s$);
  d := replace(d, $s$when not exists (select 1 from toks where nm not like '%' || toks.t || '%') then 1$s$,
    $s$when not exists (select 1 from toks where nm not like '%' || toks.t || '%' and not exists (select 1 from syn where syn.k = toks.t and nm like '%' || syn.v || '%')) then 1 /* syn_name */$s$);
  d := replace(d, $s$case when typed.is_type and not scored.cat_hit then 1 else 0 end,$s$,
    $s$case when typed.is_type and not scored.cat_hit then 1 else 0 end,
    case when (coalesce(q, '') = '' or scored.cat_hit or scored.rank <= 1) and public.is_sponsored(scored.id) then 0 else 1 end /* sponsored_first */,$s$);
  if position('sponsored_first' in d) = 0 then
    raise exception 'search_establishments : remplacement impossible';
  end if;
  execute d;
end $$;

-- 4) Siège de la Senelec (deux sources : en-têtes officiels senelec.sn 2026 + Google Maps / OSM rue Vincens).
do $$
declare s uuid;
begin
  if exists (select 1 from public.establishments where slug = 'senelec-siege-direction-generale')
     or not exists (select 1 from public.categories where slug = 'paiement-factures') then return; end if;
  insert into public.sources (name, url, trust_level, consulted_on, notes)
  values ('Senelec — documents officiels (senelec.sn)', 'https://www.senelec.sn', 2, '2026-12-08',
          'Siège 28 rue Vincens, Dakar ; tél. 33 839 30 30 (en-tête des avis d''appel d''offres 2026). Position : Google Maps + OSM (rue Vincens).')
  returning id into s;
  insert into public.establishments (slug, name, category_id, description_fr, description_en, address, commune, neighborhood, lat, lng, phone, website, status, source_id, source_checked_on)
  values ('senelec-siege-direction-generale', 'Senelec — Siège et direction générale', (select id from public.categories where slug = 'paiement-factures'),
    'Siège de la Société nationale d''électricité du Sénégal (Senelec) : direction générale et agence commerciale (caisse principale). Pour une coupure ou un dépannage, appelez d''abord le service client.',
    'Head office of Senelec, Senegal''s national electricity company: general management and main sales agency (cashier).',
    '28, rue Vincens', 'Dakar-Plateau', 'Plateau', 14.67344, -17.43488, '+221 33 839 30 30', 'https://www.senelec.sn', 'published', s, '2026-12-08');
end $$;
