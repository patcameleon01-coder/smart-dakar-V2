-- Nom lisible pour chaque arrêt (2 372 arrêts sans nom après les tracés routiers) :
-- 1) arrêt de bus OSM nommé à ≤ 80 m (pour les points de tracé, il remplace le nom de rue) ;
-- 2) sinon (arrêt sans nom) : rue nommée à ≤ 60 m ; puis lieu OSM connu à ≤ 250 m (« près de … ») ;
--    puis quartier à ≤ 1,5 km (« secteur … »).
create or replace function public.name_transit_stops() returns int
language plpgsql security definer set search_path = public, extensions as $$
declare n int := 0; k int;
begin
  update transit_stops s set name = b.name
  from (select s2.id, (select g.name from osm_gazetteer g
                       where g.kind in ('bus_stop', 'stop_position', 'bus_station', 'station')
                         and g.lat between s2.lat - 0.001 and s2.lat + 0.001 and g.lng between s2.lng - 0.001 and s2.lng + 0.001
                         and tp_dist(g.lat, g.lng, s2.lat, s2.lng) <= 80
                       order by tp_dist(g.lat, g.lng, s2.lat, s2.lng) limit 1) name
        from transit_stops s2
        where s2.name is null or s2.source like 'Tracé routier%') b
  where b.id = s.id and b.name is not null and s.name is distinct from b.name;
  get diagnostics k = row_count; n := n + k;
  update transit_stops s set name = r.name
  from (select s2.id, (select g.name from osm_road_segs g
                       where g.minlat < s2.lat + 0.0006 and g.maxlat > s2.lat - 0.0006 and g.minlng < s2.lng + 0.0006 and g.maxlng > s2.lng - 0.0006
                         and (tp_proj(s2.lat, s2.lng, g.lat1, g.lng1, g.lat2, g.lng2)).dist <= 60
                       order by (tp_proj(s2.lat, s2.lng, g.lat1, g.lng1, g.lat2, g.lng2)).dist limit 1) name
        from transit_stops s2 where s2.name is null) r
  where r.id = s.id and r.name is not null;
  get diagnostics k = row_count; n := n + k;
  update transit_stops s set name = 'près de ' || p.name
  from (select s2.id, (select g.name from osm_gazetteer g
                       where g.kind not in ('neighbourhood', 'quarter', 'suburb', 'village', 'hamlet', 'locality', 'town')
                         and g.lat between s2.lat - 0.003 and s2.lat + 0.003 and g.lng between s2.lng - 0.003 and s2.lng + 0.003
                         and tp_dist(g.lat, g.lng, s2.lat, s2.lng) <= 250
                       order by tp_dist(g.lat, g.lng, s2.lat, s2.lng) limit 1) name
        from transit_stops s2 where s2.name is null) p
  where p.id = s.id and p.name is not null;
  get diagnostics k = row_count; n := n + k;
  update transit_stops s set name = 'secteur ' || q.name
  from (select s2.id, (select g.name from osm_gazetteer g
                       where g.kind in ('neighbourhood', 'quarter', 'suburb', 'village', 'hamlet', 'locality', 'town')
                         and g.lat between s2.lat - 0.015 and s2.lat + 0.015 and g.lng between s2.lng - 0.015 and s2.lng + 0.015
                         and tp_dist(g.lat, g.lng, s2.lat, s2.lng) <= 1500
                       order by tp_dist(g.lat, g.lng, s2.lat, s2.lng) limit 1) name
        from transit_stops s2 where s2.name is null) q
  where q.id = s.id and q.name is not null;
  get diagnostics k = row_count; n := n + k;
  return n;
end $$;
revoke execute on function public.name_transit_stops() from public, anon, authenticated;
