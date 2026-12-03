-- Adresse fine des fiches calculée sur place à partir du répertoire OpenStreetMap local (Nominatim nous a coupé l'accès,
-- code 629) : rue = tronçon de rue nommée le plus proche (≤ 60 m, projection sur le segment) ; quartier = lieu-dit
-- OSM (neighbourhood/quarter/hamlet) le plus proche à ≤ 900 m ; secteur = suburb/village à ≤ 2,5 km.
-- Ne remplace jamais une valeur déjà trouvée par le géocodeur inverse.
create table if not exists public.osm_road_segs (
  osm_id bigint not null, name text not null,
  lat1 float8 not null, lng1 float8 not null, lat2 float8 not null, lng2 float8 not null,
  minlat float8 not null, maxlat float8 not null, minlng float8 not null, maxlng float8 not null
);
create index if not exists osm_road_segs_box on public.osm_road_segs (minlat, maxlat);
alter table public.osm_road_segs enable row level security;

create or replace function public.rebuild_osm_road_segs() returns int
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  delete from osm_road_segs where true;
  insert into osm_road_segs
  select w.osm_id, w.name, a.lat1, a.lng1, a.lat2, a.lng2,
         least(a.lat1, a.lat2), greatest(a.lat1, a.lat2), least(a.lng1, a.lng2), greatest(a.lng1, a.lng2)
  from osm_roads w,
  lateral (select (p.v ->> 0)::float8 lat1, (p.v ->> 1)::float8 lng1, (w.pts -> (p.o::int) ->> 0)::float8 lat2, (w.pts -> (p.o::int) ->> 1)::float8 lng2
           from jsonb_array_elements(w.pts) with ordinality p(v, o) where p.o < jsonb_array_length(w.pts)) a;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.locate_from_osm() returns int
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  perform rebuild_osm_road_segs();
  with st as (
    select e.id, s.name
    from establishments e
    cross join lateral (
      select g.name, (tp_proj(e.lat, e.lng, g.lat1, g.lng1, g.lat2, g.lng2)).dist d
      from osm_road_segs g
      where g.minlat < e.lat + 0.0006 and g.maxlat > e.lat - 0.0006 and g.minlng < e.lng + 0.0006 and g.maxlng > e.lng - 0.0006
      order by 2 limit 1) s
    where e.status = 'published' and e.geo_precision = 'exact' and e.loc_street is null and s.d <= 60
  )
  update establishments e set loc_street = st.name from st where st.id = e.id;
  get diagnostics n = row_count;
  update establishments e set loc_quarter = q.name
  from (select e2.id, (select g.name from osm_gazetteer g
                       where g.kind in ('neighbourhood', 'quarter', 'hamlet')
                         and g.lat between e2.lat - 0.009 and e2.lat + 0.009 and g.lng between e2.lng - 0.009 and e2.lng + 0.009
                         and tp_dist(g.lat, g.lng, e2.lat, e2.lng) <= 900
                       order by tp_dist(g.lat, g.lng, e2.lat, e2.lng) limit 1) name
        from establishments e2 where e2.status = 'published' and e2.loc_quarter is null) q
  where q.id = e.id and q.name is not null;
  update establishments e set loc_district = q.name
  from (select e2.id, (select g.name from osm_gazetteer g
                       where g.kind in ('suburb', 'village', 'town')
                         and g.lat between e2.lat - 0.025 and e2.lat + 0.025 and g.lng between e2.lng - 0.025 and e2.lng + 0.025
                         and tp_dist(g.lat, g.lng, e2.lat, e2.lng) <= 2500
                       order by tp_dist(g.lat, g.lng, e2.lat, e2.lng) limit 1) name
        from establishments e2 where e2.status = 'published' and e2.loc_district is null) q
  where q.id = e.id and q.name is not null;
  update establishments set loc_checked_at = now() where status = 'published' and loc_checked_at is null;
  return n;
end $$;
revoke execute on function public.rebuild_osm_road_segs() from public, anon, authenticated;
revoke execute on function public.locate_from_osm() from public, anon, authenticated;

-- La tâche de fond calcule ces adresses à la fin, après l'import OSM.
do $d$ declare src text; begin
  select pg_get_functiondef('public.background_tick'::regproc) into src;
  if position('locate_from_osm' in src) = 0 then
    src := replace(src, 'perform refresh_landmarks();', 'perform locate_from_osm();' || chr(10) || '    perform refresh_landmarks();');
    execute src;
  end if;
end $d$;
