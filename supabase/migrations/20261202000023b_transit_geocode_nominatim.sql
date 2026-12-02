-- Photon (public) répondait 503/délai dépassé depuis le serveur : bascule vers Nominatim, 1 requête toutes les 4 s
-- (tâche cron temporaire « transit-geocode », supprimée une fois les repères traités), 3 essais au plus par repère.
alter table public.transit_geocode add column if not exists tries int not null default 0;

create or replace function public.transit_geocode_enqueue(p_n int default 1)
returns int language plpgsql security definer set search_path = public, extensions as $$
declare r record; n int := 0;
begin
  for r in select name, query from transit_geocode where results is null and req_id is null and tries < 3 order by tries, name limit p_n loop
    update transit_geocode set tries = tries + 1, req_id = net.http_get(
      url := 'https://nominatim.openstreetmap.org/search',
      params := jsonb_build_object('q', r.query, 'format', 'jsonv2', 'limit', '4', 'countrycodes', 'sn',
                                   'viewbox', '-17.56,14.90,-17.05,14.60', 'bounded', '1'),
      headers := '{"User-Agent": "SmartDakar/1.0 (guide urbain de Dakar; geocodage ponctuel des reperes de lignes de bus)"}'::jsonb,
      timeout_milliseconds := 20000)
    where name = r.name;
    n := n + 1;
  end loop;
  perform net.wake();
  return n;
end $$;

create or replace function public.transit_geocode_collect()
returns int language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  update transit_geocode g set
    results = coalesce((
      select jsonb_agg(jsonb_build_object('lat', (f ->> 'lat')::float8, 'lng', (f ->> 'lon')::float8,
        'k', f ->> 'category', 'name', coalesce(nullif(f ->> 'name', ''), split_part(f ->> 'display_name', ',', 1)),
        'dist', split_part(f ->> 'display_name', ',', 2)))
      from jsonb_array_elements(r.content::jsonb) f), '[]'::jsonb),
    fetched_at = now()
  from net._http_response r
  where r.id = g.req_id and g.results is null and r.status_code = 200 and left(ltrim(r.content), 1) = '[';
  get diagnostics n = row_count;
  update transit_geocode g set req_id = null
  from net._http_response r where r.id = g.req_id and g.results is null;
  return n;
end $$;
revoke execute on function public.transit_geocode_enqueue(int) from public, anon, authenticated;
revoke execute on function public.transit_geocode_collect() from public, anon, authenticated;
