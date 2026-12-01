-- Pharmacies de garde : liste hebdomadaire publiée par la profession (affichage, presse, radio).
-- Saisie par l'administrateur à partir de la liste officielle de la semaine, jamais inventée.
create table if not exists public.pharmacy_duty (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  starts_on date not null,
  ends_on date not null check (ends_on >= starts_on),
  source text not null,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  unique (establishment_id, starts_on)
);
create index if not exists pharmacy_duty_period_idx on public.pharmacy_duty (starts_on, ends_on);
alter table public.pharmacy_duty enable row level security;
create policy duty_read on public.pharmacy_duty for select to anon, authenticated using (true);
-- Écriture uniquement par les fonctions ci-dessous (réservées à l'administrateur).

-- Rapprochement des noms collés par l'administrateur avec les fiches pharmacies (recherche approximative).
create or replace function public.admin_match_pharmacies(p_names text[])
returns table (input text, id uuid, name text, neighborhood text, score real)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.admin_is() then raise exception 'Réservé aux administrateurs' using errcode = '42501'; end if;
  return query
    select n.input, m.id, m.name, m.neighborhood, m.score
    from unnest(p_names) as n(input)
    left join lateral (
      select e.id, e.name, e.neighborhood,
             similarity(lower(unaccent(e.name)), lower(unaccent(regexp_replace(n.input, '^\s*(pharmacie|ph\.?)\s+', 'pharmacie ', 'i')))) as score
      from public.establishments e join public.categories c on c.id = e.category_id
      where c.slug in ('pharmacies', 'pharmacies-de-nuit') and e.status = 'published'
      order by score desc limit 1
    ) m on true;
end $$;
revoke execute on function public.admin_match_pharmacies from public, anon;
grant execute on function public.admin_match_pharmacies to authenticated;

create or replace function public.admin_set_pharmacy_duty(p_ids uuid[], p_starts date, p_ends date, p_source text)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.admin_is() then raise exception 'Réservé aux administrateurs' using errcode = '42501'; end if;
  if p_source is null or length(trim(p_source)) < 3 then raise exception 'Source obligatoire'; end if;
  delete from public.pharmacy_duty where starts_on = p_starts;
  insert into public.pharmacy_duty (establishment_id, starts_on, ends_on, source, created_by)
    select distinct unnest(p_ids), p_starts, p_ends, trim(p_source), auth.uid();
  get diagnostics n = row_count;
  insert into public.audit_log (actor_id, action, entity, entity_id, diff)
    values (auth.uid(), 'pharmacy_duty_set', 'pharmacy_duty', p_starts::text, jsonb_build_object('count', n, 'ends', p_ends, 'source', p_source));
  return n;
end $$;
revoke execute on function public.admin_set_pharmacy_duty from public, anon;
grant execute on function public.admin_set_pharmacy_duty to authenticated;

-- Liste publique du jour (heure de Dakar = UTC).
create or replace function public.pharmacies_on_duty(p_day date default (now() at time zone 'UTC')::date)
returns table (id uuid, slug text, name text, neighborhood text, commune text, phone text, lat double precision, lng double precision, starts_on date, ends_on date, source text)
language sql stable security definer set search_path = public as $$
  select e.id, e.slug, e.name, e.neighborhood, e.commune, e.phone, e.lat, e.lng, d.starts_on, d.ends_on, d.source
  from public.pharmacy_duty d join public.establishments e on e.id = d.establishment_id
  where p_day between d.starts_on and d.ends_on and e.status = 'published'
  order by e.commune nulls last, e.name
$$;
grant execute on function public.pharmacies_on_duty to anon, authenticated;
