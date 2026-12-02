-- Géocodage des repères des itinéraires officiels (AFTU, Dem Dikk) via Photon (données © OpenStreetMap contributors, ODbL).
-- Table de travail interne (aucun accès public) : nom du repère -> candidats de position.
create table if not exists public.transit_geocode (
  name text primary key,
  query text not null,
  req_id bigint,
  results jsonb,
  fetched_at timestamptz
);
alter table public.transit_geocode enable row level security;

-- Repères ponctuels (les noms de rues/avenues ne sont pas des points : ignorés)
insert into public.transit_geocode (name, query)
select distinct trim(both ' –-' from x.name), trim(regexp_replace(regexp_replace(x.name, '\(.*?\)', ' ', 'g'), '\s+', ' ', 'g'))
from public.transit_lines l, unnest(l.via) x(name)
where l.status = 'published'
  and (l.network = 'aftu' or (l.network = 'dem-dikk' and not exists (select 1 from public.transit_line_stops s where s.line_id = l.id)))
  and trim(both ' –-' from x.name) !~* '^(av\M|av\.|avenue|bd\M|bld|boulevard|route|rte|rue|retour|autoroute|auto route|vdn|voie|all[ée]es|corniche|rocade|branche|prolongement|deux voies|2 voies|piste|ancienne piste|passage|peage|rond$|ba$|case$|g\.dakar)'
on conflict (name) do nothing;

create or replace function public.transit_geocode_enqueue(p_n int default 15)
returns int language plpgsql security definer set search_path = public, extensions as $$
declare r record; n int := 0;
begin
  for r in select name, query from transit_geocode where results is null and req_id is null order by name limit p_n loop
    update transit_geocode set req_id = net.http_get(
      url := 'https://photon.komoot.io/api/',
      params := jsonb_build_object('q', r.query, 'limit', '4', 'lat', '14.72', 'lon', '-17.45', 'bbox', '-17.56,14.60,-17.05,14.90'),
      headers := '{"User-Agent": "SmartDakar/1.0 (guide urbain; geocodage ponctuel des arrets)"}'::jsonb,
      timeout_milliseconds := 15000)
    where name = r.name;
    n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.transit_geocode_collect()
returns int language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  update transit_geocode g set
    results = coalesce((
      select jsonb_agg(jsonb_build_object(
        'lat', (f -> 'geometry' -> 'coordinates' ->> 1)::float8, 'lng', (f -> 'geometry' -> 'coordinates' ->> 0)::float8,
        'k', f -> 'properties' ->> 'osm_key', 'name', f -> 'properties' ->> 'name',
        'dist', coalesce(f -> 'properties' ->> 'district', f -> 'properties' ->> 'city', '')))
      from jsonb_array_elements(r.content::jsonb -> 'features') f), '[]'::jsonb),
    fetched_at = now()
  from net._http_response r
  where r.id = g.req_id and g.results is null and r.status_code = 200;
  get diagnostics n = row_count;
  -- échecs : on remet en file
  update transit_geocode g set req_id = null
  from net._http_response r where r.id = g.req_id and g.results is null and (r.status_code is distinct from 200);
  return n;
end $$;
revoke execute on function public.transit_geocode_enqueue(int) from public, anon, authenticated;
revoke execute on function public.transit_geocode_collect() from public, anon, authenticated;
