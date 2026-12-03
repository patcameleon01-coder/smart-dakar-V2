-- « Comment trouver l'endroit » : pour chaque fiche géolocalisée, la rue et le quartier exacts au point de la fiche
-- (géocodage inverse Nominatim, © OpenStreetMap contributors, ODbL) et le repère connu le plus proche (fiches Smart Dakar).
alter table public.establishments
  add column if not exists loc_street text,
  add column if not exists loc_quarter text,
  add column if not exists loc_district text,
  add column if not exists loc_landmark text,
  add column if not exists loc_landmark_m int,
  add column if not exists loc_checked_at timestamptz;

create table if not exists public.geo_reverse (
  establishment_id uuid primary key references public.establishments(id) on delete cascade,
  lat double precision not null, lng double precision not null,
  req_id bigint, tries int not null default 0, result jsonb, done_at timestamptz
);
alter table public.geo_reverse enable row level security;

insert into public.geo_reverse (establishment_id, lat, lng)
select id, lat, lng from public.establishments where status = 'published' and lat is not null and lng is not null
on conflict (establishment_id) do nothing;

create or replace function public.geo_reverse_enqueue(p_n int default 1)
returns int language plpgsql security definer set search_path = public, extensions as $$
declare r record; n int := 0;
begin
  for r in select establishment_id, lat, lng from geo_reverse where result is null and req_id is null and tries < 3 order by tries, establishment_id limit p_n loop
    update geo_reverse set tries = tries + 1, req_id = net.http_get(
      url := 'https://nominatim.openstreetmap.org/reverse',
      params := jsonb_build_object('format', 'jsonv2', 'lat', r.lat::text, 'lon', r.lng::text, 'zoom', '18', 'addressdetails', '1', 'accept-language', 'fr'),
      headers := '{"User-Agent": "SmartDakar/1.0 (guide urbain de Dakar; adresse des fiches)"}'::jsonb,
      timeout_milliseconds := 20000)
    where establishment_id = r.establishment_id;
    n := n + 1;
  end loop;
  perform net.wake();
  return n;
end $$;

-- Applique la réponse : rue et quartier au point exact ; repère = fiche notable la plus proche (≤ 250 m).
create or replace function public.geo_reverse_collect()
returns int language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  update geo_reverse g set result = x.content::jsonb -> 'address', done_at = now()
  from net._http_response x
  where x.id = g.req_id and g.result is null and x.status_code = 200 and left(ltrim(x.content), 1) = '{' and (x.content::jsonb ? 'address');
  update geo_reverse g set req_id = null
  from net._http_response x where x.id = g.req_id and g.result is null;

  update establishments e set
    loc_street = nullif(coalesce(g.result ->> 'road', g.result ->> 'pedestrian', g.result ->> 'footway', g.result ->> 'path'), ''),
    loc_quarter = nullif(coalesce(g.result ->> 'neighbourhood', g.result ->> 'quarter', g.result ->> 'suburb', g.result ->> 'hamlet'), ''),
    loc_district = nullif(coalesce(g.result ->> 'city_district', g.result ->> 'suburb', g.result ->> 'town', g.result ->> 'city'), ''),
    loc_checked_at = g.done_at,
    neighborhood = coalesce(e.neighborhood, nullif(coalesce(g.result ->> 'neighbourhood', g.result ->> 'quarter', g.result ->> 'suburb'), ''))
  from geo_reverse g
  where g.establishment_id = e.id and g.result is not null and (e.loc_checked_at is null or e.loc_checked_at < g.done_at);
  get diagnostics n = row_count;
  return n;
end $$;

-- Repère le plus proche : calculé sur nos fiches (aucun appel extérieur), relancé après chaque import.
create or replace function public.refresh_landmarks()
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with notable as (
    select e.id, e.name, e.lat, e.lng from establishments e join categories c on c.id = e.category_id
    where e.status = 'published' and e.lat is not null and e.name !~ '#\d+$' and e.name !~* '^(arr[eê]t|terminus)\M'
      and c.slug in ('pharmacies','pharmacies-de-nuit','mosquees','eglises','hopitaux','cliniques','marches','supermarches','centres-commerciaux',
                     'stations-service','banques','monuments','musees','universites','administration','mairies','commissariats','poste','gares-routieres','hebergements')
  ), best as (
    select distinct on (e.id) e.id, n.name, tp_dist(e.lat, e.lng, n.lat, n.lng) d
    from establishments e join notable n on n.id <> e.id
      and n.lat between e.lat - 0.003 and e.lat + 0.003 and n.lng between e.lng - 0.003 and e.lng + 0.003
    where e.status = 'published' and e.lat is not null
    order by e.id, tp_dist(e.lat, e.lng, n.lat, n.lng)
  )
  update establishments e set loc_landmark = b.name, loc_landmark_m = round(b.d)::int
  from best b where b.id = e.id and b.d <= 250 and b.d >= 15;
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.geo_reverse_enqueue(int) from public, anon, authenticated;
revoke execute on function public.geo_reverse_collect() from public, anon, authenticated;
revoke execute on function public.refresh_landmarks() from public, anon, authenticated;

select public.refresh_landmarks();
