-- Réseaux de transport (AFTU, Dem Dikk, TER, BRT) : lignes, arrêts, ordre des arrêts, planificateur « Se rendre à ».
-- Données importées en brouillon non vérifié ; publiées seulement par un admin (admin_set_transit_status).
create table if not exists public.transit_lines (
  id uuid primary key default gen_random_uuid(),
  network text not null check (network in ('aftu','dem-dikk','ter','brt')),
  mode text not null default 'bus',
  code text not null,
  name text not null,
  terminus_a text,
  terminus_b text,
  fare_fcfa integer check (fare_fcfa is null or fare_fcfa >= 0),
  osm_relation_id bigint unique,
  source text not null,
  source_url text,
  source_date date not null default current_date,
  status text not null default 'draft' check (status in ('draft','published','rejected')),
  verification text not null default 'unverified' check (verification in ('unverified','verified')),
  created_at timestamptz not null default now()
);
create table if not exists public.transit_stops (
  id uuid primary key default gen_random_uuid(),
  name text,
  lat double precision not null check (lat between 14 and 15.5),
  lng double precision not null check (lng between -18 and -16),
  osm_node_id bigint unique,
  source text not null default '© OpenStreetMap contributors (ODbL)'
);
create table if not exists public.transit_line_stops (
  line_id uuid not null references public.transit_lines(id) on delete cascade,
  seq integer not null,
  stop_id uuid not null references public.transit_stops(id) on delete cascade,
  primary key (line_id, seq)
);
create index if not exists transit_line_stops_stop on public.transit_line_stops(stop_id);
create index if not exists transit_lines_network on public.transit_lines(network, status);

alter table public.transit_lines enable row level security;
alter table public.transit_stops enable row level security;
alter table public.transit_line_stops enable row level security;
create policy transit_lines_read on public.transit_lines for select using (status = 'published' or public.is_staff((select auth.uid())));
create policy transit_lines_ins on public.transit_lines for insert with check (public.is_staff((select auth.uid())));
create policy transit_lines_upd on public.transit_lines for update using (public.is_staff((select auth.uid()))) with check (public.is_staff((select auth.uid())));
create policy transit_lines_del on public.transit_lines for delete using (public.is_staff((select auth.uid())));
create policy transit_stops_read on public.transit_stops for select using (true);
create policy transit_stops_ins on public.transit_stops for insert with check (public.is_staff((select auth.uid())));
create policy transit_stops_upd on public.transit_stops for update using (public.is_staff((select auth.uid()))) with check (public.is_staff((select auth.uid())));
create policy transit_stops_del on public.transit_stops for delete using (public.is_staff((select auth.uid())));
create policy transit_ls_read on public.transit_line_stops for select using (exists (select 1 from public.transit_lines l where l.id = line_id and (l.status = 'published' or public.is_staff((select auth.uid())))));
create policy transit_ls_ins on public.transit_line_stops for insert with check (public.is_staff((select auth.uid())));
create policy transit_ls_upd on public.transit_line_stops for update using (public.is_staff((select auth.uid()))) with check (public.is_staff((select auth.uid())));
create policy transit_ls_del on public.transit_line_stops for delete using (public.is_staff((select auth.uid())));

create or replace function public.transit_dist(a_lat double precision, a_lng double precision, b_lat double precision, b_lng double precision)
returns double precision language sql immutable parallel safe as $$
  select 2 * 6371000 * asin(least(1, sqrt(
    power(sin(radians(b_lat - a_lat) / 2), 2) +
    cos(radians(a_lat)) * cos(radians(b_lat)) * power(sin(radians(b_lng - a_lng) / 2), 2))))
$$;

-- Trajets directs en transport en commun (sans correspondance) entre deux points.
create or replace function public.plan_trip(
  o_lat double precision, o_lng double precision, d_lat double precision, d_lng double precision,
  max_walk integer default 900)
returns table (line_id uuid, network text, mode text, code text, name text, fare_fcfa integer,
  board_name text, board_lat double precision, board_lng double precision, walk_start_m integer,
  alight_name text, alight_lat double precision, alight_lng double precision, walk_end_m integer,
  stops_count integer, verification text)
language sql stable security invoker set search_path = public as $$
  with o as (
    select ls.line_id, ls.seq, s.name, s.lat, s.lng, public.transit_dist(o_lat, o_lng, s.lat, s.lng) as dm
    from transit_line_stops ls join transit_stops s on s.id = ls.stop_id
    where s.lat between o_lat - 0.012 and o_lat + 0.012 and s.lng between o_lng - 0.012 and o_lng + 0.012),
  d as (
    select ls.line_id, ls.seq, s.name, s.lat, s.lng, public.transit_dist(d_lat, d_lng, s.lat, s.lng) as dm
    from transit_line_stops ls join transit_stops s on s.id = ls.stop_id
    where s.lat between d_lat - 0.012 and d_lat + 0.012 and s.lng between d_lng - 0.012 and d_lng + 0.012),
  best as (
    select distinct on (o.line_id) o.line_id, o.name bn, o.lat blat, o.lng blng, o.dm wo, d.name an, d.lat alat, d.lng alng, d.dm wd, d.seq - o.seq n
    from o join d on d.line_id = o.line_id and d.seq > o.seq
    where o.dm <= max_walk and d.dm <= max_walk
    order by o.line_id, (o.dm + d.dm), d.seq - o.seq)
  select l.id, l.network, l.mode, l.code, l.name, l.fare_fcfa, b.bn, b.blat, b.blng, round(b.wo)::int,
    b.an, b.alat, b.alng, round(b.wd)::int, b.n, l.verification
  from best b join transit_lines l on l.id = b.line_id
  order by (b.wo + b.wd), b.n
  limit 6
$$;
grant execute on function public.plan_trip(double precision, double precision, double precision, double precision, integer) to anon, authenticated;

create or replace function public.admin_set_transit_status(p_network text, p_status text)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'forbidden'; end if;
  if p_status not in ('draft','published','rejected') then raise exception 'bad status'; end if;
  update transit_lines set status = p_status where network = p_network;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.admin_set_transit_status(text, text) from public, anon;
grant execute on function public.admin_set_transit_status(text, text) to authenticated;

-- Ajouts appliqués ensuite : colonne via text[] sur transit_lines, fonctions lines_for_place(text[]) et nearest_stations(lat, lng, max_m)
-- (voir migrations Supabase « transit_lines_for_place » et « transit_nearest_stations »).
alter table public.transit_lines add column if not exists via text[] not null default '{}';
