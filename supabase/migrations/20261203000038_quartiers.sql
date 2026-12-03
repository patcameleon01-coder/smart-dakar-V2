-- Liste complète des quartiers (en plus des 57 communes) : tous les lieux-dits OpenStreetMap de la région de Dakar
-- (quartier, cité, village, hameau, lieu-dit) et tous les quartiers déjà cités dans les fiches. Fusion des doublons par
-- nom normalisé (sans « Commune de », « Arrondissement des », accents ni casse). Commune rattachée seulement quand les
-- fiches voisines (≤ 800 m, au moins 3) sont à 60 % ou plus dans la même commune ; sinon laissée vide (pas de devinette).
create table if not exists public.quartiers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  norm text not null unique,
  commune text,
  lat double precision,
  lng double precision,
  source text not null,
  updated_at timestamptz not null default now()
);
alter table public.quartiers enable row level security;
drop policy if exists quartiers_read on public.quartiers;
create policy quartiers_read on public.quartiers for select to anon, authenticated using (true);
grant select on public.quartiers to anon, authenticated;

create or replace function public.quartier_norm(s text) returns text language sql immutable as $$
  select trim(regexp_replace(public.norm_text(regexp_replace(coalesce(s, ''), '^\s*(commune de|commune d''|arrondissement des|arrondissement de)\s+', '', 'i')),
                             '\s+', ' ', 'g'))
$$;

create or replace function public.rebuild_quartiers() returns int
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  -- 1) lieux OSM (position connue)
  insert into quartiers (name, norm, lat, lng, source)
  select distinct on (quartier_norm(g.name)) g.name, quartier_norm(g.name), g.lat, g.lng, 'OpenStreetMap (ODbL)'
  from osm_gazetteer g
  where g.kind in ('neighbourhood', 'quarter', 'suburb', 'village', 'hamlet', 'locality')
    and g.lat between 14.58 and 14.92 and g.lng between -17.56 and -17.05
    and length(quartier_norm(g.name)) >= 3
  order by quartier_norm(g.name), case g.kind when 'neighbourhood' then 0 when 'quarter' then 1 when 'suburb' then 2 else 3 end
  on conflict (norm) do update set lat = excluded.lat, lng = excluded.lng, updated_at = now()
    where quartiers.source = 'OpenStreetMap (ODbL)';
  -- 2) quartiers cités dans les fiches publiées (orthographe la plus fréquente ; position = centre des fiches)
  insert into quartiers (name, norm, lat, lng, source)
  select distinct on (k) nb, k, clat, clng, 'Fiches Smart Dakar'
  from (
    select e.neighborhood nb, quartier_norm(e.neighborhood) k, count(*) over (partition by e.neighborhood) c,
           avg(e.lat) over (partition by quartier_norm(e.neighborhood)) clat, avg(e.lng) over (partition by quartier_norm(e.neighborhood)) clng
    from establishments e
    where e.status = 'published' and e.neighborhood is not null and length(quartier_norm(e.neighborhood)) >= 3
  ) x
  order by k, c desc, nb
  on conflict (norm) do nothing;
  -- 3) les communes ne sont pas des quartiers : on les retire de cette liste (elles sont déjà proposées à part)
  delete from quartiers q using communes c where q.norm = quartier_norm(c.name);
  -- 4) commune rattachée par les fiches voisines
  update quartiers q set commune = v.commune
  from (
    select q2.id, (select x.commune from (
              select e.commune, count(*) c, sum(count(*)) over () t
              from establishments e
              where e.status = 'published' and e.commune is not null and e.lat is not null
                and e.lat between q2.lat - 0.008 and q2.lat + 0.008 and e.lng between q2.lng - 0.008 and q2.lng + 0.008
                and tp_dist(e.lat, e.lng, q2.lat, q2.lng) <= 800
              group by e.commune) x
            where x.t >= 3 and x.c >= 0.6 * x.t order by x.c desc limit 1) commune
    from quartiers q2 where q2.lat is not null
  ) v
  where v.id = q.id and v.commune is distinct from q.commune;
  select count(*) into n from quartiers;
  return n;
end $$;
revoke execute on function public.rebuild_quartiers() from public, anon, authenticated;

select public.rebuild_quartiers();

-- La recherche par quartier tient aussi compte du quartier et du secteur trouvés au point de la fiche (OpenStreetMap).
do $d$ declare src text; old text := 'or public.norm_text(e.neighborhood) like ''%'' || public.norm_text(in_neighborhood) || ''%'')';
begin
  select pg_get_functiondef('public.search_establishments(text, text, text, double precision, double precision, integer, integer, integer, integer, text, boolean)'::regprocedure) into src;
  if position(old in src) = 0 then raise exception 'patch recherche quartier incomplet'; end if;
  src := replace(src, old, 'or public.norm_text(e.neighborhood) like ''%'' || public.norm_text(in_neighborhood) || ''%''
           or public.norm_text(e.loc_quarter) like ''%'' || public.norm_text(in_neighborhood) || ''%''
           or public.norm_text(e.loc_district) like ''%'' || public.norm_text(in_neighborhood) || ''%'')');
  execute src;
end $d$;
