-- Itinéraires : version rapide (< 1 s). Les points de correspondance entre lignes sont précalculés à chaque reconstruction
-- (transit_transfers) au lieu d'être cherchés à chaque requête ; les terminus d'affichage sont stockés avec les tronçons.
alter table public.transit_segments add column if not exists line_first text, add column if not exists line_last text;

create table if not exists public.transit_transfers (
  l1 uuid not null references public.transit_lines(id) on delete cascade,
  l2 uuid not null references public.transit_lines(id) on delete cascade,
  pos1 double precision not null, pos2 double precision not null, gap double precision not null,
  n1 text, n2 text
);
create index if not exists transit_transfers_pair_idx on public.transit_transfers (l1, l2);
alter table public.transit_transfers enable row level security;
drop policy if exists transit_transfers_read on public.transit_transfers;
create policy transit_transfers_read on public.transit_transfers for select using (true);

create or replace function public.rebuild_transit_segments()
returns int language plpgsql security definer set search_path = public as $$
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
  update transit_segments s set
    line_first = (select x.a_name from transit_segments x where x.line_id = s.line_id order by x.seq limit 1),
    line_last  = (select x.b_name from transit_segments x where x.line_id = s.line_id order by x.seq desc limit 1);
  -- points de correspondance : là où deux tracés passent à moins de 400 m ; un point par tranche de 800 m de la 1re ligne
  insert into transit_transfers (l1, l2, pos1, pos2, gap, n1, n2)
  select distinct on (l1, l2, round(pos1 / 800)) l1, l2, pos1, pos2, gap, n1, n2
  from (
    select s1.line_id l1, s2.line_id l2, s1.cum_m + x.t1 * s1.len_m pos1, s2.cum_m + x.t2 * s2.len_m pos2, x.gap,
           case when x.t1 < 0.5 then s1.a_name else s1.b_name end n1, case when x.t2 < 0.5 then s2.a_name else s2.b_name end n2
    from transit_segments s1
    join transit_segments s2 on s2.line_id <> s1.line_id
      and greatest(s2.a_lat, s2.b_lat) >= least(s1.a_lat, s1.b_lat) - 0.004 and least(s2.a_lat, s2.b_lat) <= greatest(s1.a_lat, s1.b_lat) + 0.004
      and greatest(s2.a_lng, s2.b_lng) >= least(s1.a_lng, s1.b_lng) - 0.004 and least(s2.a_lng, s2.b_lng) <= greatest(s1.a_lng, s1.b_lng) + 0.004
    cross join lateral (
      select g.gap, g.t1, g.t2 from (
        select (p).dist gap, (p).t t1, 0.0::float8 t2 from (select tp_proj(s2.a_lat, s2.a_lng, s1.a_lat, s1.a_lng, s1.b_lat, s1.b_lng) p) q
        union all select (p).dist, (p).t, 1.0 from (select tp_proj(s2.b_lat, s2.b_lng, s1.a_lat, s1.a_lng, s1.b_lat, s1.b_lng) p) q
        union all select (p).dist, 0.0, (p).t from (select tp_proj(s1.a_lat, s1.a_lng, s2.a_lat, s2.a_lng, s2.b_lat, s2.b_lng) p) q
        union all select (p).dist, 1.0, (p).t from (select tp_proj(s1.b_lat, s1.b_lng, s2.a_lat, s2.a_lng, s2.b_lat, s2.b_lng) p) q
      ) g order by g.gap limit 1
    ) x
    where x.gap <= 400
  ) c
  order by l1, l2, round(pos1 / 800), gap;
  return n;
end $$;
revoke execute on function public.rebuild_transit_segments() from public, anon, authenticated;

create or replace function public.plan_trip_v2(o_lat double precision, o_lng double precision, d_lat double precision, d_lng double precision,
  max_walk int default 1000)
returns jsonb language sql stable set search_path = public as $$
with seg as (
  select s.*, l.network, l.code, l.name line_name, l.fare_fcfa, l.verification,
         coalesce(l.terminus_a, s.line_first) terminus_a, coalesce(l.terminus_b, s.line_last) terminus_b
  from transit_segments s join transit_lines l on l.id = s.line_id),
po as (select seg.*, (tp_proj(o_lat, o_lng, a_lat, a_lng, b_lat, b_lng)).* from seg
       where o_lat between least(a_lat, b_lat) - 0.01 and greatest(a_lat, b_lat) + 0.01
         and o_lng between least(a_lng, b_lng) - 0.01 and greatest(a_lng, b_lng) + 0.01),
pd as (select seg.*, (tp_proj(d_lat, d_lng, a_lat, a_lng, b_lat, b_lng)).* from seg
       where d_lat between least(a_lat, b_lat) - 0.01 and greatest(a_lat, b_lat) + 0.01
         and d_lng between least(a_lng, b_lng) - 0.01 and greatest(a_lng, b_lng) + 0.01),
bo as (select distinct on (line_id) line_id, network, code, line_name, fare_fcfa, verification, approx, terminus_a, terminus_b, dist walk_m,
         cum_m + t * len_m pos, case when t < 0.5 then a_name else b_name end stop_name,
         a_lat + t * (b_lat - a_lat) lat, a_lng + t * (b_lng - a_lng) lng
       from po where dist <= max_walk order by line_id, dist),
bd as (select distinct on (line_id) line_id, network, code, line_name, fare_fcfa, verification, approx, terminus_a, terminus_b, dist walk_m,
         cum_m + t * len_m pos, case when t < 0.5 then a_name else b_name end stop_name,
         a_lat + t * (b_lat - a_lat) lat, a_lng + t * (b_lng - a_lng) lng
       from pd where dist <= max_walk order by line_id, dist),
spd(network, m_per_min, wait_min) as (values ('aftu', 250.0, 10), ('dem-dikk', 250.0, 12), ('brt', 400.0, 5), ('ter', 700.0, 10)),
direct as (
  select jsonb_build_object(
      'kind', 'direct',
      'minutes', round(o.walk_m * 1.3 / 80 + sp.wait_min + abs(d.pos - o.pos) / sp.m_per_min + d.walk_m * 1.3 / 80),
      'walk_m', round(o.walk_m + d.walk_m), 'fare', o.fare_fcfa, 'approx', o.approx or d.approx,
      'legs', jsonb_build_array(
        jsonb_build_object('type', 'walk', 'm', round(o.walk_m), 'to', o.stop_name, 'lat', o.lat, 'lng', o.lng),
        jsonb_build_object('type', 'ride', 'network', o.network, 'code', o.code, 'line', o.line_name, 'from', o.stop_name, 'to', d.stop_name,
                           'toward', case when d.pos > o.pos then o.terminus_b else o.terminus_a end,
                           'm', round(abs(d.pos - o.pos)), 'verification', o.verification),
        jsonb_build_object('type', 'walk', 'm', round(d.walk_m), 'to', null, 'lat', d.lat, 'lng', d.lng))) j,
    o.walk_m * 1.3 / 80 + sp.wait_min + abs(d.pos - o.pos) / sp.m_per_min + d.walk_m * 1.3 / 80 score
  from bo o join bd d on d.line_id = o.line_id join spd sp on sp.network = o.network
  where abs(d.pos - o.pos) >= 600
),
xfer as (
  select distinct on (o.line_id, d.line_id) o.line_id l1, d.line_id l2, t.pos1, t.pos2, t.gap, t.n1, t.n2
  from bo o join bd d on d.line_id <> o.line_id
  join transit_transfers t on t.l1 = o.line_id and t.l2 = d.line_id
  where not exists (select 1 from bd dd where dd.line_id = o.line_id)
  order by o.line_id, d.line_id, abs(t.pos1 - o.pos) + abs(d.pos - t.pos2) + t.gap * 3
),
one as (
  select jsonb_build_object(
      'kind', 'transfer',
      'minutes', round(o.walk_m * 1.3 / 80 + s1.wait_min + abs(x.pos1 - o.pos) / s1.m_per_min + x.gap * 1.3 / 80 + s2.wait_min
                       + abs(d.pos - x.pos2) / s2.m_per_min + d.walk_m * 1.3 / 80),
      'walk_m', round(o.walk_m + x.gap + d.walk_m),
      'fare', case when o.fare_fcfa is null or d.fare_fcfa is null then null else o.fare_fcfa + d.fare_fcfa end,
      'approx', o.approx or d.approx,
      'legs', jsonb_build_array(
        jsonb_build_object('type', 'walk', 'm', round(o.walk_m), 'to', o.stop_name, 'lat', o.lat, 'lng', o.lng),
        jsonb_build_object('type', 'ride', 'network', o.network, 'code', o.code, 'line', o.line_name, 'from', o.stop_name, 'to', x.n1,
                           'toward', case when x.pos1 > o.pos then o.terminus_b else o.terminus_a end,
                           'm', round(abs(x.pos1 - o.pos)), 'verification', o.verification),
        jsonb_build_object('type', 'walk', 'm', round(x.gap), 'to', x.n2, 'transfer', true),
        jsonb_build_object('type', 'ride', 'network', d.network, 'code', d.code, 'line', d.line_name, 'from', x.n2, 'to', d.stop_name,
                           'toward', case when d.pos > x.pos2 then d.terminus_b else d.terminus_a end,
                           'm', round(abs(d.pos - x.pos2)), 'verification', d.verification),
        jsonb_build_object('type', 'walk', 'm', round(d.walk_m), 'to', null, 'lat', d.lat, 'lng', d.lng))) j,
    o.walk_m * 1.3 / 80 + s1.wait_min + abs(x.pos1 - o.pos) / s1.m_per_min + x.gap * 1.3 / 80 + s2.wait_min
      + abs(d.pos - x.pos2) / s2.m_per_min + d.walk_m * 1.3 / 80 + 5 score
  from xfer x join bo o on o.line_id = x.l1 join bd d on d.line_id = x.l2
  join spd s1 on s1.network = o.network join spd s2 on s2.network = d.network
  where abs(x.pos1 - o.pos) >= 500 and abs(d.pos - x.pos2) >= 500
),
alls as (select j, score from direct union all select j, score from one),
ranked as (select distinct on (sig) j, score from (
  select j, score, (select string_agg((l ->> 'network') || ':' || (l ->> 'code'), '>') from jsonb_array_elements(j -> 'legs') l where l ->> 'type' = 'ride') sig
  from alls) a order by sig, score)
select coalesce(jsonb_agg(j order by score), '[]'::jsonb) from (select j, score from ranked order by score limit 5) z
$$;
grant execute on function public.plan_trip_v2(double precision, double precision, double precision, double precision, int) to anon, authenticated;

select public.rebuild_transit_segments();
