-- Répertoire OpenStreetMap local (© OpenStreetMap contributors, ODbL) : lieux nommés et rues (avec leur tracé) de la région
-- de Dakar, chargés par tuiles via Overpass, pour placer repères et rues des itinéraires officiels.
create table if not exists public.osm_gazetteer (
  osm_type text not null, osm_id bigint not null,
  name text not null, norm text not null, kind text not null,
  lat double precision not null, lng double precision not null,
  primary key (osm_type, osm_id)
);
create index if not exists osm_gazetteer_norm_trgm on public.osm_gazetteer using gin (norm gin_trgm_ops);
create table if not exists public.osm_roads (
  osm_id bigint primary key, name text not null, norm text not null, highway text,
  pts jsonb not null  -- [[lat,lng], ...]
);
create index if not exists osm_roads_norm_trgm on public.osm_roads using gin (norm gin_trgm_ops);
alter table public.osm_gazetteer enable row level security;
alter table public.osm_roads enable row level security;

delete from public.transit_routes where status in ('pending', 'requested', 'rejected');

create or replace function public.osm_ingest(p_resp bigint)
returns int language plpgsql security definer set search_path = public, extensions as $$
declare n int := 0; m int := 0; doc jsonb;
begin
  select content::jsonb into doc from net._http_response where id = p_resp and status_code = 200;
  if doc is null then return -1; end if;
  insert into osm_roads (osm_id, name, norm, highway, pts)
  select (e ->> 'id')::bigint, e -> 'tags' ->> 'name', public.norm_text(e -> 'tags' ->> 'name'), e -> 'tags' ->> 'highway',
         (select jsonb_agg(jsonb_build_array((g ->> 'lat')::float8, (g ->> 'lon')::float8)) from jsonb_array_elements(e -> 'geometry') g)
  from jsonb_array_elements(doc -> 'elements') e
  where e ->> 'type' = 'way' and e ? 'geometry' and (e -> 'tags') ? 'highway'
  on conflict (osm_id) do nothing;
  get diagnostics n = row_count;
  insert into osm_gazetteer (osm_type, osm_id, name, norm, kind, lat, lng)
  select e ->> 'type', (e ->> 'id')::bigint, e -> 'tags' ->> 'name', public.norm_text(e -> 'tags' ->> 'name'),
         coalesce(e -> 'tags' ->> 'amenity', e -> 'tags' ->> 'place', e -> 'tags' ->> 'highway', e -> 'tags' ->> 'public_transport',
                  e -> 'tags' ->> 'junction', e -> 'tags' ->> 'shop', e -> 'tags' ->> 'leisure', e -> 'tags' ->> 'tourism', e -> 'tags' ->> 'railway', 'autre'),
         coalesce((e ->> 'lat')::float8, (e -> 'center' ->> 'lat')::float8), coalesce((e ->> 'lon')::float8, (e -> 'center' ->> 'lon')::float8)
  from jsonb_array_elements(doc -> 'elements') e
  where (e -> 'tags') ? 'name' and not (e ? 'geometry') and coalesce(e ->> 'lat', e -> 'center' ->> 'lat') is not null
  on conflict (osm_type, osm_id) do nothing;
  get diagnostics m = row_count;
  return n + m;
end $$;
revoke execute on function public.osm_ingest(bigint) from public, anon, authenticated;

create table if not exists public.osm_jobs (
  id serial primary key, kind text not null, s float8, w float8, n float8, e float8,
  req_id bigint, tries int not null default 0, status text not null default 'pending', items int
);
alter table public.osm_jobs enable row level security;
insert into public.osm_jobs (kind, s, w, n, e)
select k, la, lo, la + 0.10, lo + 0.13
from (values ('roads'), ('gaz')) a(k), (values (14.60), (14.70), (14.80)) b(la), (values (-17.56), (-17.43), (-17.30), (-17.17)) c(lo)
where not exists (select 1 from public.osm_jobs);

create or replace function public.osm_jobs_tick()
returns int language plpgsql security definer set search_path = public, extensions as $$
declare j record; q text; bb text; done int;
begin
  for j in select o.*, x.status_code from osm_jobs o join net._http_response x on x.id = o.req_id where o.status = 'requested' loop
    if j.status_code = 200 then
      update osm_jobs set status = 'done', items = osm_ingest(j.req_id) where id = j.id;
    else
      update osm_jobs set status = case when tries >= 4 then 'failed' else 'pending' end, req_id = null where id = j.id;
    end if;
  end loop;
  if not exists (select 1 from osm_jobs where status = 'requested') then
    select * into j from osm_jobs where status = 'pending' order by tries, id limit 1;
    if found then
      bb := format('(%s,%s,%s,%s)', j.s, j.w, j.n, j.e);
      if j.kind = 'roads' then
        q := '[out:json][timeout:150];way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|motorway_link|trunk_link|primary_link)$"]["name"]["name"!~"^[Rr]ue [A-Z]{1,4}[- ]?[0-9]"]' || bb || ';out geom tags;';
      else
        q := '[out:json][timeout:150];(node["highway"="bus_stop"]["name"]' || bb || ';node["public_transport"]["name"]' || bb
          || ';nwr["place"~"^(suburb|neighbourhood|quarter|locality|hamlet|village|square)$"]["name"]' || bb
          || ';nwr["junction"]["name"]' || bb || ';node["highway"~"^(motorway_junction|traffic_signals|mini_roundabout)$"]["name"]' || bb
          || ';nwr["amenity"~"^(marketplace|bus_station|hospital|clinic|school|college|university|police|fire_station|fuel|post_office|townhall|place_of_worship|bank|pharmacy|cinema|theatre|courthouse)$"]["name"]' || bb
          || ';nwr["shop"~"^(supermarket|mall)$"]["name"]' || bb || ';nwr["leisure"~"^(stadium|park)$"]["name"]' || bb
          || ';nwr["tourism"~"^(attraction|museum|hotel)$"]["name"]' || bb || ';nwr["railway"~"^(station|halt)$"]["name"]' || bb
          || ';nwr["office"="government"]["name"]' || bb || ';);out center tags;';
      end if;
      update osm_jobs set status = 'requested', tries = tries + 1, req_id = net.http_get(
        url := case when j.tries % 2 = 0 then 'https://overpass-api.de/api/interpreter' else 'https://overpass.private.coffee/api/interpreter' end,
        params := jsonb_build_object('data', q), headers := '{"User-Agent":"SmartDakar/1.0 (guide urbain)"}'::jsonb, timeout_milliseconds := 170000)
      where id = j.id;
      perform net.wake();
    end if;
  end if;
  select count(*) into done from osm_jobs where status in ('done', 'failed');
  return done;
end $$;
revoke execute on function public.osm_jobs_tick() from public, anon, authenticated;

-- Tâche de fond v2 : répertoire OSM d'abord, puis repères, adresses et tracés.
create or replace function public.background_tick()
returns text language plpgsql security definer set search_path = public, extensions as $$
declare geo_left int; rev_left int; route_left int; osm_left int;
begin
  perform osm_jobs_tick();
  select count(*) into osm_left from osm_jobs where status in ('pending', 'requested');
  perform transit_geocode_collect();
  perform geo_reverse_collect();
  perform transit_route_collect();
  select count(*) into geo_left from transit_geocode where results is null and tries < 3;
  if geo_left > 0 then
    perform transit_geocode_enqueue(1);
  else
    if osm_left = 0 then
      insert into transit_routes (line_id, waypoints)
      select l.id, transit_line_waypoints(l.id, true) from transit_lines l
      where l.status = 'published' and l.network in ('aftu', 'dem-dikk')
        and not exists (select 1 from transit_line_stops s join transit_stops t on t.id = s.stop_id where s.line_id = l.id and t.precision = 'exact')
        and not exists (select 1 from transit_routes r where r.line_id = l.id);
      update transit_routes set status = 'rejected', note = 'moins de 2 points de l''itinéraire trouvés'
      where status = 'pending' and jsonb_array_length(waypoints) < 2;
    end if;
    select count(*) into rev_left from geo_reverse where result is null and tries < 3;
    if rev_left > 0 then perform geo_reverse_enqueue(1); end if;
  end if;
  select count(*) into route_left from transit_routes where status in ('pending', 'requested');
  if geo_left = 0 and osm_left = 0 and route_left > 0 then perform transit_route_enqueue(1); end if;
  if geo_left = 0 and route_left = 0 and osm_left = 0 and coalesce(rev_left, 0) = 0
     and not exists (select 1 from geo_reverse where req_id is not null and result is null) then
    perform rebuild_transit_segments();
    perform refresh_landmarks();
    perform cron.unschedule('smart-dakar-background');
    return 'terminé';
  end if;
  return format('osm %s, repères %s, adresses %s, tracés %s', osm_left, geo_left, coalesce(rev_left, -1), route_left);
end $$;
revoke execute on function public.background_tick() from public, anon, authenticated;
