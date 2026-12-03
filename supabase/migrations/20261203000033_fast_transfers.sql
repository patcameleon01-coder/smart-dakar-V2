-- Correspondances recalculées par grille : avec les tracés routiers (un arrêt tous les 200 m), le nombre de tronçons a été
-- multiplié par 10 et l'ancienne jointure tronçon × tronçon dépassait le délai. Chaque ligne est échantillonnée tous les
-- 200 m (les tronçons longs, BRT/TER, sont découpés), puis on rapproche les points voisins par cases de ~440 m
-- (jointure par égalité, rapide). Écart retenu ≤ 400 m, un point par ligne et par tranche de 800 m, comme avant.
create or replace function public.rebuild_transit_segments()
returns integer language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from transit_transfers where true;
  delete from transit_segments where true;
  insert into transit_segments (line_id, seq, a_name, a_lat, a_lng, b_name, b_lat, b_lng, len_m, cum_m, approx)
  select line_id, seq, a_name, a_lat, a_lng, b_name, b_lat, b_lng, len_m,
         coalesce(sum(len_m) over (partition by line_id order by seq rows between unbounded preceding and 1 preceding), 0), approx
  from (
    select ls.line_id, ls.seq, s.name a_name, s.lat a_lat, s.lng a_lng,
           lead(s.name) over w b_name, lead(s.lat) over w b_lat, lead(s.lng) over w b_lng,
           tp_dist(s.lat, s.lng, lead(s.lat) over w, lead(s.lng) over w) len_m,
           (s.precision = 'approx' or lead(s.precision) over w = 'approx') approx
    from transit_line_stops ls
    join transit_stops s on s.id = ls.stop_id
    join transit_lines l on l.id = ls.line_id and l.status = 'published'
    window w as (partition by ls.line_id order by ls.seq)
  ) x
  where b_lat is not null and len_m > 0;
  get diagnostics n = row_count;
  update transit_segments s set line_first = f.a_name, line_last = f.b_name
  from (select distinct on (line_id) line_id,
               first_value(a_name) over (partition by line_id order by seq) a_name,
               first_value(b_name) over (partition by line_id order by seq desc) b_name
        from transit_segments) f
  where f.line_id = s.line_id;
  insert into transit_transfers (l1, l2, pos1, pos2, gap, n1, n2)
  with pts as (
    select s.line_id l, s.cum_m + s.len_m * k / c.nk pos,
           s.a_lat + (s.b_lat - s.a_lat) * k / c.nk lat, s.a_lng + (s.b_lng - s.a_lng) * k / c.nk lng,
           case when k::float8 / c.nk < 0.5 then s.a_name else s.b_name end nm
    from transit_segments s
    cross join lateral (select greatest(1, ceil(s.len_m / 200.0))::int nk) c
    cross join lateral generate_series(0, c.nk - 1) k
    union all
    select s.line_id, s.cum_m + s.len_m, s.b_lat, s.b_lng, s.b_name
    from transit_segments s
    where not exists (select 1 from transit_segments t where t.line_id = s.line_id and t.seq > s.seq)
  ), g as (
    select l, pos, lat, lng, nm, floor(lat / 0.004)::int gy, floor(lng / 0.004)::int gx from pts
  ), o as (
    select dy, dx from generate_series(-1, 1) dy, generate_series(-1, 1) dx
  )
  select distinct on (l1, l2, round(pos1 / 800)) l1, l2, pos1, pos2, gap, n1, n2
  from (
    select p1.l l1, p2.l l2, p1.pos pos1, p2.pos pos2, p1.nm n1, p2.nm n2,
           111320 * sqrt((p2.lat - p1.lat) ^ 2 + ((p2.lng - p1.lng) * 0.9673) ^ 2) gap
    from g p1 cross join o
    join g p2 on p2.gy = p1.gy + o.dy and p2.gx = p1.gx + o.dx and p2.l <> p1.l
  ) c
  where gap <= 400
  order by l1, l2, round(pos1 / 800), gap;
  return n;
end $$;
revoke execute on function public.rebuild_transit_segments() from public, anon, authenticated;
