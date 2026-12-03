-- Tracés routiers des lignes AFTU / Dem Dikk (sans tracé OpenStreetMap) : l'itinéraire officiel (repères ET rues, dans
-- l'ordre) est placé sur la carte, puis relié par le réseau routier réel (OSRM, données © OpenStreetMap contributors).
-- Le tracé obtenu est échantillonné tous les ~200 m : chaque point porte le nom de la rue et, s'il y en a un à moins de
-- 300 m, celui du repère officiel. C'est ce tracé continu qui permet de proposer une montée / descente à ≤ 500 m.

create table if not exists public.transit_routes (
  line_id uuid primary key references public.transit_lines(id) on delete cascade,
  waypoints jsonb not null,
  with_roads boolean not null default true,
  req_id bigint,
  status text not null default 'pending' check (status in ('pending', 'requested', 'built', 'rejected', 'failed')),
  distance_m double precision,
  straight_m double precision,
  roads text[],
  note text,
  built_at timestamptz
);
alter table public.transit_routes enable row level security;

-- Points de passage d'une ligne : programmation dynamique sur TOUS les éléments de l'itinéraire (repères et rues).
-- Rue introuvable ou incohérente : simplement ignorée (le routage routier reliera les points voisins).
create or replace function public.transit_line_waypoints(p_line uuid, p_with_roads boolean default true)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  via text[]; v text; isroad bool; nm text[] := '{}'; rd bool[] := '{}'; la float8[] := '{}'; lo float8[] := '{}'; pe float8[] := '{}'; ok bool[] := '{}';
  c record; i int; j int; k int; kk int; n int := 0; base int; qt text[]; ov float8; skipc float8;
  cost float8[]; prv int[]; best float8; bp int; d float8; endi int; endc float8; path int[] := '{}'; res jsonb := '[]';
  MAXJ constant float8 := 9000;
begin
  select l.via into via from transit_lines l where l.id = p_line;
  if via is null then return '[]'; end if;
  foreach v in array via loop
    v := trim(both ' –-' from v);
    continue when v ~* '^(rond$|rond[- ]point$|ba$|case$|g\.dakar|retour|passage|peage|piste|ancienne piste)';
    isroad := v ~* '^(av\M|av\.|avenue|bd\M|bld|boulevard|route|rte|rue|autoroute|auto route|vdn|voie|all[ée]es|corniche|rocade|branche|prolongement|deux voies|2 voies)';
    continue when isroad and not p_with_roads;
    -- rues sans valeur de repère : numérotées (« Rue 9 », il y en a partout) ou très longues (autoroute, VDN, nationale, corniche)
    continue when isroad and (v ~* '^(rue|rte|route)\s+([0-9]+\w*|[a-z])(\s|$|\()' or v ~* '^(autoroute|auto route|vdn|voie de d[ée]gagement|route nationale|rn\M|corniche|branche|prolongement|deux voies|2 voies)');
    nm := nm || v; rd := rd || isroad; base := n * 4; n := n + 1;
    qt := tp_tokens(regexp_replace(v, '\(.*?\)', ' ', 'g'));
    for k in 0..3 loop la := la || 0::float8; lo := lo || 0::float8; pe := pe || 0::float8; ok := ok || false; end loop;
    k := 0;
    for c in select (x ->> 'lat')::float8 lat, (x ->> 'lng')::float8 lng, x ->> 'k' kind, x ->> 'name' cname, x ->> 'dist' cdist, o - 1 rnk
             from transit_geocode g, jsonb_array_elements(g.results) with ordinality e(x, o)
             where g.name = v and jsonb_typeof(g.results) = 'array' order by o loop
      exit when k > 3;
      continue when not (c.lat between 14.60 and 14.90 and c.lng between -17.56 and -17.05);
      ov := (select count(*) from unnest(qt) t where t = any (tp_tokens(c.cname)))::float8 / greatest(1, cardinality(qt));
      continue when ov = 0 and not exists (select 1 from unnest(qt) t where t = any (tp_tokens(c.cdist)));
      continue when exists (select 1 from (values
          ('rufisque', 14.7224, -17.2775), ('bargny', 14.6906, -17.2271), ('guediawaye', 14.7747, -17.3944), ('pikine', 14.7555, -17.3950),
          ('thiaroye', 14.7597, -17.3804), ('keur massar', 14.7793, -17.3074), ('yeumbeul', 14.7685, -17.3527), ('malika', 14.7882, -17.3333),
          ('mbao', 14.7375, -17.3215), ('jaxaay', 14.7649, -17.2821), ('sangalkam', 14.8075, -17.2496), ('camberene', 14.7613, -17.4295),
          ('ngor', 14.7450, -17.5112), ('ouakam', 14.7205, -17.4854)) loc(w, clat, clng)
        where public.norm_text(v) ~ ('(^|[^a-z])' || loc.w || '([^a-z]|$)') and tp_dist(loc.clat, loc.clng, c.lat, c.lng) > 4500);
      la[base + k + 1] := c.lat; lo[base + k + 1] := c.lng; ok[base + k + 1] := true;
      pe[base + k + 1] := c.rnk * 300 + case when c.kind = 'highway' and not isroad then 800 else 0 end + (1 - ov) * 900
        + case when not isroad and (select count(*) from unnest(tp_tokens(c.cname)) t where t <> all (qt)) >= 2 then 1500 else 0 end;
      k := k + 1;
    end loop;
  end loop;
  if n = 0 then return '[]'; end if;
  cost := array_fill(1e18::float8, array[n * 4]); prv := array_fill(-1, array[n * 4]);
  for i in 0..n - 1 loop
    for k in 0..3 loop
      continue when not ok[i * 4 + k + 1];
      -- éléments ignorés avant celui-ci : 2 500 par repère, 1 000 par rue
      skipc := (select coalesce(sum(case when rd[x] then 1000 else 2500 end), 0) from generate_series(1, i) x);
      best := skipc + pe[i * 4 + k + 1]; bp := -1;
      for j in 0..i - 1 loop
        skipc := (select coalesce(sum(case when rd[x] then 1000 else 2500 end), 0) from generate_series(j + 2, i) x);
        for kk in 0..3 loop
          continue when not ok[j * 4 + kk + 1] or cost[j * 4 + kk + 1] >= 1e17;
          d := tp_dist(la[j * 4 + kk + 1], lo[j * 4 + kk + 1], la[i * 4 + k + 1], lo[i * 4 + k + 1]);
          continue when d > MAXJ or d < (i - j - 1) * 250;
          if cost[j * 4 + kk + 1] + 0.25 * d + skipc + pe[i * 4 + k + 1] < best then
            best := cost[j * 4 + kk + 1] + 0.25 * d + skipc + pe[i * 4 + k + 1]; bp := j * 4 + kk;
          end if;
        end loop;
      end loop;
      cost[i * 4 + k + 1] := best; prv[i * 4 + k + 1] := bp;
    end loop;
  end loop;
  endi := -1; endc := 1e18;
  for i in 0..n * 4 - 1 loop
    continue when not ok[i + 1];
    d := cost[i + 1] + (select coalesce(sum(case when rd[x] then 1000 else 2500 end), 0) from generate_series(i / 4 + 2, n) x);
    if d < endc then endc := d; endi := i; end if;
  end loop;
  while endi >= 0 loop path := endi || path; endi := prv[endi + 1]; end loop;
  -- une rue n'est gardée comme point de passage que si son point est dans le couloir (≤ 700 m) entre les repères voisins
  for j in 1..cardinality(path) loop
    i := path[j];
    if rd[i / 4 + 1] then
      k := null; kk := null;
      for bp in reverse j - 1..1 loop if not rd[path[bp] / 4 + 1] then k := path[bp]; exit; end if; end loop;
      for bp in j + 1..cardinality(path) loop if not rd[path[bp] / 4 + 1] then kk := path[bp]; exit; end if; end loop;
      if k is not null and kk is not null then
        continue when (tp_proj(la[i + 1], lo[i + 1], la[k + 1], lo[k + 1], la[kk + 1], lo[kk + 1])).dist > 700;
      else
        -- en bout d'itinéraire (pas de repère des deux côtés) : gardée si un point voisin est à moins de 3 km
        continue when not ((j > 1 and tp_dist(la[i + 1], lo[i + 1], la[path[j - 1] + 1], lo[path[j - 1] + 1]) <= 3000)
                        or (j < cardinality(path) and tp_dist(la[i + 1], lo[i + 1], la[path[j + 1] + 1], lo[path[j + 1] + 1]) <= 3000));
      end if;
    end if;
    res := res || jsonb_build_object('name', nm[i / 4 + 1], 'road', rd[i / 4 + 1], 'lat', la[i + 1], 'lng', lo[i + 1]);
  end loop;
  return res;
end $$;

-- File d'attente : un appel OSRM par ligne (1 requête à la fois, service public).
create or replace function public.transit_route_enqueue(p_n int default 1)
returns int language plpgsql security definer set search_path = public, extensions as $$
declare r record; n int := 0; coords text;
begin
  for r in select line_id, waypoints from transit_routes where status = 'pending' order by line_id limit p_n loop
    select string_agg(round((w ->> 'lng')::numeric, 6) || ',' || round((w ->> 'lat')::numeric, 6), ';' order by o) into coords
    from jsonb_array_elements(r.waypoints) with ordinality t(w, o);
    update transit_routes set status = 'requested', req_id = net.http_get(
      url := 'https://router.project-osrm.org/route/v1/driving/' || coords,
      params := '{"overview":"false","steps":"true","geometries":"geojson"}'::jsonb,
      headers := '{"User-Agent": "SmartDakar/1.0 (guide urbain de Dakar; traces de lignes de bus)"}'::jsonb,
      timeout_milliseconds := 30000)
    where line_id = r.line_id;
    n := n + 1;
  end loop;
  perform net.wake();
  return n;
end $$;

-- Lecture de la réponse OSRM : contrôle de vraisemblance puis écriture du tracé échantillonné.
create or replace function public.transit_route_collect()
returns int language plpgsql security definer set search_path = public, extensions as $$
declare
  r record; resp jsonb; route jsonb; st record; p record; total float8; straight float8; n int := 0;
  plat float8; plng float8; acc float8; seqn int; sid uuid; nm text;
begin
  for r in select t.line_id, t.waypoints, t.with_roads, x.status_code, x.content
           from transit_routes t join net._http_response x on x.id = t.req_id where t.status = 'requested' loop
    if r.status_code is distinct from 200 then
      update transit_routes set status = 'pending', req_id = null where line_id = r.line_id;  -- nouvel essai
      continue;
    end if;
    resp := r.content::jsonb; route := resp -> 'routes' -> 0;
    if route is null then
      update transit_routes set status = 'failed', note = coalesce(resp ->> 'message', 'pas de route'), built_at = now() where line_id = r.line_id;
      continue;
    end if;
    total := (route ->> 'distance')::float8;
    select coalesce(sum(tp_dist((a ->> 'lat')::float8, (a ->> 'lng')::float8, (b ->> 'lat')::float8, (b ->> 'lng')::float8)), 0) into straight
    from (select w a, lead(w) over (order by o) b from jsonb_array_elements(r.waypoints) with ordinality t(w, o)) z where b is not null;
    -- détours aberrants (point mal placé, demi-tours) : on refait sans les rues, puis on abandonne plutôt que d'inventer
    if total > 1.6 * straight + 2500 then
      if r.with_roads then
        update transit_routes set waypoints = transit_line_waypoints(r.line_id, false), with_roads = false, status = 'pending', req_id = null,
          note = format('détour %s m pour %s m à vol d''oiseau : nouvel essai sans les rues', round(total), round(straight))
        where line_id = r.line_id;
      else
        update transit_routes set status = 'rejected', distance_m = total, straight_m = straight, built_at = now(),
          note = format('détour %s m pour %s m à vol d''oiseau', round(total), round(straight)) where line_id = r.line_id;
      end if;
      continue;
    end if;
    -- remplace l'ancien tracé « approx » de la ligne
    delete from transit_line_stops ls using transit_stops s where ls.line_id = r.line_id and s.id = ls.stop_id and s.precision = 'approx';
    delete from transit_stops s where s.precision = 'approx' and not exists (select 1 from transit_line_stops x where x.stop_id = s.id);
    seqn := 0; acc := 1e9; plat := null;
    for st in select s from jsonb_array_elements(route -> 'legs') with ordinality l(leg, lo), jsonb_array_elements(leg -> 'steps') with ordinality s2(s, so) order by lo, so loop
      for p in select (c ->> 1)::float8 lat, (c ->> 0)::float8 lng from jsonb_array_elements(st.s -> 'geometry' -> 'coordinates') with ordinality q(c, o) order by o loop
        if plat is not null then acc := acc + tp_dist(plat, plng, p.lat, p.lng); end if;
        plat := p.lat; plng := p.lng;
        continue when acc < 200;
        acc := 0;
        nm := null;
        -- nom : repère officiel à moins de 300 m, sinon la rue
        select w ->> 'name' into nm from jsonb_array_elements(r.waypoints) w
          where not (w ->> 'road')::bool and tp_dist((w ->> 'lat')::float8, (w ->> 'lng')::float8, p.lat, p.lng) < 300
          order by tp_dist((w ->> 'lat')::float8, (w ->> 'lng')::float8, p.lat, p.lng) limit 1;
        nm := coalesce(nm, nullif(st.s ->> 'name', ''), nullif(st.s ->> 'ref', ''));
        insert into transit_stops (name, lat, lng, source, precision)
        values (nm, p.lat, p.lng, 'Tracé routier de l''itinéraire officiel (OSRM, © OpenStreetMap contributors, ODbL) — arrêts non matérialisés', 'approx')
        returning id into sid;
        insert into transit_line_stops (line_id, seq, stop_id) values (r.line_id, seqn, sid);
        seqn := seqn + 1;
      end loop;
    end loop;
    -- dernier point (terminus)
    if plat is not null and acc > 0 then
      select w ->> 'name' into nm from jsonb_array_elements(r.waypoints) w order by tp_dist((w ->> 'lat')::float8, (w ->> 'lng')::float8, plat, plng) limit 1;
      insert into transit_stops (name, lat, lng, source, precision)
      values (nm, plat, plng, 'Tracé routier de l''itinéraire officiel (OSRM, © OpenStreetMap contributors, ODbL) — arrêts non matérialisés', 'approx')
      returning id into sid;
      insert into transit_line_stops (line_id, seq, stop_id) values (r.line_id, seqn, sid);
    end if;
    update transit_routes set status = 'built', distance_m = total, straight_m = straight, built_at = now(),
      roads = (select array_agg(distinct s ->> 'name') from jsonb_array_elements(route -> 'legs') l, jsonb_array_elements(l -> 'steps') s where coalesce(s ->> 'name', '') <> '')
    where line_id = r.line_id;
    n := n + 1;
  end loop;
  return n;
end $$;

revoke execute on function public.transit_line_waypoints(uuid, boolean) from public, anon, authenticated;
revoke execute on function public.transit_route_enqueue(int) from public, anon, authenticated;
revoke execute on function public.transit_route_collect() from public, anon, authenticated;

