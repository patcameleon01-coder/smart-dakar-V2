-- Points de passage v5 : une rue située entre deux repères reçoit deux points (au tiers et aux deux tiers du trajet entre
-- les repères), pour que le tracé routier suive la rue (AFTU 4 passait par l'autoroute au lieu de la VDN). Quand plusieurs rues se
-- suivent entre les deux mêmes repères, le trajet est partagé entre elles dans l'ordre de l'itinéraire.
create or replace function public.transit_line_waypoints(p_line uuid, p_with_roads boolean default true)
returns jsonb language plpgsql stable security definer set search_path = public, extensions as $$
declare
  via text[]; v text; q text; isroad bool;
  nm text[] := '{}'; la float8[] := '{}'; lo float8[] := '{}'; pe float8[] := '{}'; ok bool[] := '{}'; idx int[] := '{}';
  roads text[] := '{}'; ridx int[] := '{}';
  c record; i int; j int; k int; kk int; n int := 0; base int; pos int := 0;
  cost float8[]; prv int[]; best float8; bp int; d float8; endi int; endc float8; path int[] := '{}';
  pts jsonb := '[]'; res jsonb := '[]'; a numeric; b numeric; f float8; fl float8; fg float8; best_d float8; blat float8; blng float8; r record; seg_d float8; extra float8; ab float8; kr int; rk int; ff float8; kept jsonb := '[]'; lastp jsonb;
  SKIP constant float8 := 2500; MAXJ constant float8 := 9000;
begin
  select l.via into via from transit_lines l where l.id = p_line;
  if via is null then return '[]'; end if;
  foreach v in array via loop
    v := trim(both ' –-' from v); pos := pos + 1;
    continue when v ~* '^(rond$|rond[- ]point$|ba$|case$|g\.dakar|retour|passage|peage|piste|ancienne piste)';
    isroad := v ~* '^(av\M|av\.|avenue|bd\M|bld|boulevard|route|rte|rue|autoroute|auto route|vdn|voie|all[ée]es|corniche|rocade|branche|prolongement|deux voies|2 voies)';
    if isroad then
      if p_with_roads then roads := roads || v; ridx := ridx || pos; end if;
      continue;
    end if;
    q := tp_expand(v);
    nm := nm || v; idx := idx || pos; base := n * 4; n := n + 1;
    for k in 0..3 loop la := la || 0::float8; lo := lo || 0::float8; pe := pe || 0::float8; ok := ok || false; end loop;
    k := 0;
    -- candidats : répertoire OSM (similarité de nom) puis géocodeur, sans doublon à moins de 150 m
    for c in
      select * from (
        select g.lat, g.lng, greatest(similarity(g.norm, q), word_similarity(q, g.norm) * 0.9) sim, 0 src
        from osm_gazetteer g where g.norm % q or q <% g.norm
        union all
        select (x ->> 'lat')::float8, (x ->> 'lng')::float8,
               greatest(similarity(public.norm_text(x ->> 'name'), q), word_similarity(q, public.norm_text(x ->> 'name')) * 0.9) * 0.95, 1
        from transit_geocode tg, jsonb_array_elements(tg.results) x
        where tg.name = v and jsonb_typeof(tg.results) = 'array'
      ) z
      where z.sim >= 0.5 and z.lat between 14.60 and 14.90 and z.lng between -17.56 and -17.05
        and not exists (select 1 from (values
          ('rufisque', 14.7224, -17.2775), ('bargny', 14.6906, -17.2271), ('guediawaye', 14.7747, -17.3944), ('pikine', 14.7555, -17.3950),
          ('thiaroye', 14.7597, -17.3804), ('keur massar', 14.7793, -17.3074), ('yeumbeul', 14.7685, -17.3527), ('malika', 14.7882, -17.3333),
          ('mbao', 14.7375, -17.3215), ('jaxaay', 14.7649, -17.2821), ('sangalkam', 14.8075, -17.2496), ('camberene', 14.7613, -17.4295),
          ('ngor', 14.7450, -17.5112), ('ouakam', 14.7205, -17.4854)) loc(w, clat, clng)
          where public.norm_text(v) ~ ('(^|[^a-z])' || loc.w || '([^a-z]|$)') and tp_dist(loc.clat, loc.clng, z.lat, z.lng) > 4500)
      order by z.sim desc, z.src limit 12
    loop
      exit when k > 3;
      continue when exists (select 1 from generate_series(0, k - 1) t where tp_dist(la[base + t + 1], lo[base + t + 1], c.lat, c.lng) < 150);
      la[base + k + 1] := c.lat; lo[base + k + 1] := c.lng; ok[base + k + 1] := true;
      pe[base + k + 1] := (1 - c.sim) * 2000 + k * 150;
      k := k + 1;
    end loop;
  end loop;
  -- programmation dynamique sur les repères (placer le plus possible, de façon cohérente)
  if n > 0 then
    cost := array_fill(1e18::float8, array[n * 4]); prv := array_fill(-1, array[n * 4]);
    for i in 0..n - 1 loop
      for k in 0..3 loop
        continue when not ok[i * 4 + k + 1];
        best := i * SKIP + pe[i * 4 + k + 1]; bp := -1;
        for j in 0..i - 1 loop
          for kk in 0..3 loop
            continue when not ok[j * 4 + kk + 1] or cost[j * 4 + kk + 1] >= 1e17;
            d := tp_dist(la[j * 4 + kk + 1], lo[j * 4 + kk + 1], la[i * 4 + k + 1], lo[i * 4 + k + 1]);
            continue when d > MAXJ or d < (i - j - 1) * 250;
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
  end if;
  foreach i in array path loop
    pts := pts || jsonb_build_object('name', nm[i / 4 + 1], 'road', false, 'pos', idx[i / 4 + 1], 'lat', la[i + 1], 'lng', lo[i + 1]);
  end loop;
  -- rues : point de la rue (tracé OSM) le plus proche du couloir entre les repères placés de part et d'autre
  for j in 1..coalesce(cardinality(roads), 0) loop
    continue when roads[j] ~* '^(rue|rte|route)\s+([0-9]+\w*|[a-z])(\s|$|\()';  -- « Rue 9 » : homonymes partout
    a := null; b := null;
    select max(z.pi) into a from (select (p ->> 'pos')::numeric pi from jsonb_array_elements(pts) p where not (p ->> 'road')::boolean) z where z.pi < ridx[j];
    select min(z.pi) into b from (select (p ->> 'pos')::numeric pi from jsonb_array_elements(pts) p where not (p ->> 'road')::boolean) z where z.pi > ridx[j];
    continue when a is null and b is null;
    q := tp_expand(roads[j]);
    select count(*), count(*) filter (where x < ridx[j]) + 1 into kr, rk from unnest(ridx) x where (a is null or x > a) and (b is null or x < b);
    -- entre deux repères : deux points de la rue (au tiers et aux deux tiers du trajet), pour que le tracé suive bien la rue
    foreach f in array case when a is not null and b is not null then array[1.0 / 3, 2.0 / 3] else array[0.5] end loop
      best_d := 1e18; blat := null; ff := ((rk - 1) + f) / kr;
      for r in
        select (pt ->> 0)::float8 lat, (pt ->> 1)::float8 lng
        from osm_roads w, jsonb_array_elements(w.pts) pt
        where (w.norm % q or q <% w.norm) and greatest(similarity(w.norm, q), word_similarity(q, w.norm)) >= 0.6
      loop
        if a is not null and b is not null then
          select (pa ->> 'lat')::float8 + ((pb ->> 'lat')::float8 - (pa ->> 'lat')::float8) * ff,
                 (pa ->> 'lng')::float8 + ((pb ->> 'lng')::float8 - (pa ->> 'lng')::float8) * ff
            into fl, fg
          from jsonb_array_elements(pts) pa, jsonb_array_elements(pts) pb where (pa ->> 'pos')::numeric = a and (pb ->> 'pos')::numeric = b;
          select tp_dist(r.lat, r.lng, fl, fg),
                 tp_dist(r.lat, r.lng, (pa ->> 'lat')::float8, (pa ->> 'lng')::float8) + tp_dist(r.lat, r.lng, (pb ->> 'lat')::float8, (pb ->> 'lng')::float8)
                   - tp_dist((pa ->> 'lat')::float8, (pa ->> 'lng')::float8, (pb ->> 'lat')::float8, (pb ->> 'lng')::float8),
                 tp_dist((pa ->> 'lat')::float8, (pa ->> 'lng')::float8, (pb ->> 'lat')::float8, (pb ->> 'lng')::float8)
            into seg_d, extra, ab
          from jsonb_array_elements(pts) pa, jsonb_array_elements(pts) pb where (pa ->> 'pos')::numeric = a and (pb ->> 'pos')::numeric = b;
          continue when extra > 0.4 * ab + 600;
        else
          select tp_dist(r.lat, r.lng, (p ->> 'lat')::float8, (p ->> 'lng')::float8) into seg_d
          from jsonb_array_elements(pts) p where (p ->> 'pos')::numeric = coalesce(a, b);
        end if;
        if seg_d < best_d then best_d := seg_d; blat := r.lat; blng := r.lng; end if;
      end loop;
      continue when blat is null or best_d > case when a is not null and b is not null then greatest(1200, 0.35 * ab) else 2500 end;
      pts := pts || jsonb_build_object('name', roads[j], 'road', true, 'pos', ridx[j] + f * 0.1, 'lat', blat, 'lng', blng);
    end loop;
  end loop;
  select coalesce(jsonb_agg(p order by (p ->> 'pos')::numeric), '[]') into res from jsonb_array_elements(pts) p;
  -- écarte les points trop proches du précédent retenu (sauf le dernier, terminus)
  for j in 0..jsonb_array_length(res) - 1 loop
    if lastp is null or j = jsonb_array_length(res) - 1
       or tp_dist((lastp ->> 'lat')::float8, (lastp ->> 'lng')::float8, (res -> j ->> 'lat')::float8, (res -> j ->> 'lng')::float8) >= 350 then
      kept := kept || (res -> j); lastp := res -> j;
    end if;
  end loop;
  return kept;
end $$;
revoke execute on function public.transit_line_waypoints(uuid, boolean) from public, anon, authenticated;
