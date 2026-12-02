-- Placement des repères d'itinéraire (AFTU, Dem Dikk sans tracé OSM) sur la carte, ligne par ligne.
-- Pour chaque ligne : parmi les positions proposées par le géocodeur (OpenStreetMap), on retient la suite la plus cohérente
-- (programmation dynamique : placer le plus de repères possible, à distance égale le chemin le plus court ; sauts > 7 km interdits).
-- Une ligne n'est tracée que si au moins 4 repères et la moitié de ses repères ponctuels sont placés, et si le tracé
-- ne fait pas plus de 3 fois (+3 km) la distance entre ses extrémités. Rien n'est inventé : les autres lignes restent sans tracé.

create or replace function public.tp_tokens(s text) returns text[] language sql immutable as $$
  select coalesce(array_agg(distinct t), '{}') from unnest(regexp_split_to_array(public.norm_text(coalesce(s, '')), '[^a-z0-9]+')) t
  where length(t) > 1 and t not in ('de','du','des','la','le','les','et','au','aux','sur','dakar','senegal')
$$;

create or replace function public.transit_place_line(p_line uuid)
returns int language plpgsql security definer set search_path = public as $$
declare
  via text[]; v text; nm text[] := '{}'; la float8[] := '{}'; lo float8[] := '{}'; pe float8[] := '{}'; ok bool[] := '{}';
  c record; i int; j int; k int; kk int; n int := 0; base int; qt text[]; ov float8;
  cost float8[]; prv int[]; best float8; bp int; d float8; total float8; endi int; endc float8; path int[] := '{}';
  SKIP constant float8 := 2500; MAXJ constant float8 := 9000; first_id int; last_id int; seqn int := 0; sid uuid;
begin
  select l.via into via from transit_lines l where l.id = p_line;
  if via is null then return 0; end if;
  -- un éventuel tracé « approx » précédent est retiré d'abord : une ligne rejetée ne garde pas un ancien tracé
  delete from transit_line_stops ls using transit_stops s where ls.line_id = p_line and s.id = ls.stop_id and s.precision = 'approx';
  delete from transit_stops s where s.precision = 'approx' and not exists (select 1 from transit_line_stops x where x.stop_id = s.id);
  -- 1. candidats (4 par repère au plus), aplatis : index = i*4 + k (i à partir de 0)
  foreach v in array via loop
    v := trim(both ' –-' from v);
    continue when v ~* '^(av\M|av\.|avenue|bd\M|bld|boulevard|route|rte|rue|retour|autoroute|auto route|vdn|voie|all[ée]es|corniche|rocade|branche|prolongement|deux voies|2 voies|piste|ancienne piste|passage|peage|rond$|rond[- ]point$|ba$|case$|g\.dakar)';
    nm := nm || v; base := n * 4; n := n + 1;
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
      -- repère qui nomme une localité (« Fass Rufisque », « Cherif (Rufisque) ») : le candidat doit être dans cette localité
      continue when exists (select 1 from (values
          ('rufisque', 14.7224, -17.2775), ('bargny', 14.6906, -17.2271), ('guediawaye', 14.7747, -17.3944), ('pikine', 14.7555, -17.3950),
          ('thiaroye', 14.7597, -17.3804), ('keur massar', 14.7793, -17.3074), ('yeumbeul', 14.7685, -17.3527), ('malika', 14.7882, -17.3333),
          ('mbao', 14.7375, -17.3215), ('jaxaay', 14.7649, -17.2821), ('sangalkam', 14.8075, -17.2496), ('camberene', 14.7613, -17.4295),
          ('ngor', 14.7450, -17.5112), ('ouakam', 14.7205, -17.4854)) loc(w, clat, clng)
        where public.norm_text(v) ~ ('(^|[^a-z])' || loc.w || '([^a-z]|$)') and tp_dist(loc.clat, loc.clng, c.lat, c.lng) > 4500);
      la[base + k + 1] := c.lat; lo[base + k + 1] := c.lng; ok[base + k + 1] := true;
      -- nom du candidat chargé de mots absents du repère (« Poste de santé Médina Gounass » pour « Poste Médina ») : pénalisé
      pe[base + k + 1] := c.rnk * 300 + case when c.kind = 'highway' then 800 else 0 end + (1 - ov) * 900
        + case when (select count(*) from unnest(tp_tokens(c.cname)) t where t <> all (qt)) >= 2 then 1500 else 0 end;
      k := k + 1;
    end loop;
  end loop;
  if n = 0 then return 0; end if;
  -- 2. programmation dynamique
  cost := array_fill(1e18::float8, array[n * 4]); prv := array_fill(-1, array[n * 4]);
  for i in 0..n - 1 loop
    for k in 0..3 loop
      continue when not ok[i * 4 + k + 1];
      best := i * SKIP + pe[i * 4 + k + 1]; bp := -1;
      for j in 0..i - 1 loop
        for kk in 0..3 loop
          continue when not ok[j * 4 + kk + 1] or cost[j * 4 + kk + 1] >= 1e17;
          d := tp_dist(la[j * 4 + kk + 1], lo[j * 4 + kk + 1], la[i * 4 + k + 1], lo[i * 4 + k + 1]);
          continue when d > MAXJ or d < (i - j - 1) * 300; -- des repères sautés supposent de la distance entre deux repères placés
          if cost[j * 4 + kk + 1] + 0.25 * d + (i - j - 1) * SKIP + pe[i * 4 + k + 1] < best then
            best := cost[j * 4 + kk + 1] + 0.25 * d + (i - j - 1) * SKIP + pe[i * 4 + k + 1]; bp := j * 4 + kk;
          end if;
        end loop;
      end loop;
      cost[i * 4 + k + 1] := best; prv[i * 4 + k + 1] := bp;
    end loop;
  end loop;
  endi := -1; endc := 1e18;
  for i in 0..n * 4 - 1 loop
    if ok[i + 1] and cost[i + 1] + (n - 1 - i / 4) * SKIP < endc then endc := cost[i + 1] + (n - 1 - i / 4) * SKIP; endi := i; end if;
  end loop;
  while endi >= 0 loop path := endi || path; endi := prv[endi + 1]; end loop;
  -- 3. contrôles
  if cardinality(path) < 4 or cardinality(path) < 0.5 * n then return 0; end if;
  total := 0;
  for i in 1..cardinality(path) - 1 loop
    total := total + tp_dist(la[path[i] + 1], lo[path[i] + 1], la[path[i + 1] + 1], lo[path[i + 1] + 1]);
  end loop;
  first_id := path[1]; last_id := path[cardinality(path)];
  if total > 3 * tp_dist(la[first_id + 1], lo[first_id + 1], la[last_id + 1], lo[last_id + 1]) + 3000 then return 0; end if;
  -- 4. écriture
  foreach i in array path loop
    insert into transit_stops (name, lat, lng, source, precision)
    values (nm[i / 4 + 1], la[i + 1], lo[i + 1],
            'Repère de l''itinéraire officiel, position géocodée (Nominatim / © OpenStreetMap contributors, ODbL) — approximative', 'approx')
    returning id into sid;
    insert into transit_line_stops (line_id, seq, stop_id) values (p_line, seqn, sid);
    seqn := seqn + 1;
  end loop;
  return seqn;
end $$;
revoke execute on function public.transit_place_line(uuid) from public, anon, authenticated;
