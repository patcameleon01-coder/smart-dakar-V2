-- Tâche de fond temporaire : 1 requête Nominatim (géocodage des repères/rues, puis adresses des fiches) et 1 requête OSRM
-- (tracés routiers) toutes les 3 s, dans le respect des règles d'usage de ces services publics. Elle se supprime elle-même
-- quand tout est traité, puis reconstruit les tronçons et les correspondances.
create or replace function public.background_tick()
returns text language plpgsql security definer set search_path = public, extensions as $$
declare geo_left int; rev_left int; route_left int;
begin
  perform transit_geocode_collect();
  perform geo_reverse_collect();
  perform transit_route_collect();
  select count(*) into geo_left from transit_geocode where results is null and tries < 3;
  if geo_left > 0 then
    perform transit_geocode_enqueue(1);
  else
    -- géocodage fini : lignes à tracer (AFTU, et Dem Dikk sans arrêts OpenStreetMap exacts)
    insert into transit_routes (line_id, waypoints)
    select l.id, transit_line_waypoints(l.id, true) from transit_lines l
    where l.status = 'published' and l.network in ('aftu', 'dem-dikk')
      and not exists (select 1 from transit_line_stops s join transit_stops t on t.id = s.stop_id where s.line_id = l.id and t.precision = 'exact')
      and not exists (select 1 from transit_routes r where r.line_id = l.id);
    update transit_routes set status = 'rejected', note = 'moins de 2 points de l''itinéraire trouvés'
    where status = 'pending' and jsonb_array_length(waypoints) < 2;
    select count(*) into rev_left from geo_reverse where result is null and tries < 3;
    if rev_left > 0 then perform geo_reverse_enqueue(1); end if;
  end if;
  select count(*) into route_left from transit_routes where status in ('pending', 'requested');
  if geo_left = 0 and route_left > 0 then perform transit_route_enqueue(1); end if;
  if geo_left = 0 and route_left = 0 and coalesce(rev_left, 0) = 0
     and not exists (select 1 from geo_reverse where req_id is not null and result is null) then
    perform rebuild_transit_segments();
    perform refresh_landmarks();
    perform cron.unschedule('smart-dakar-background');
    return 'terminé';
  end if;
  return format('repères %s, adresses %s, tracés %s', geo_left, coalesce(rev_left, -1), route_left);
end $$;
revoke execute on function public.background_tick() from public, anon, authenticated;
