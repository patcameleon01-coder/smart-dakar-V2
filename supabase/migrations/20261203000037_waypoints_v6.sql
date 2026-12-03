-- Points de passage v6 : chaque rue de l'itinéraire située entre deux repères est suivie sur sa portion réellement
-- comprise entre eux (points du tracé OSM dans un couloir de détour ≤ 20 % + 400 m), avec deux points au quart et aux trois
-- quarts de cette portion. Seuls les noms de rue les plus ressemblants sont retenus (évite « Cheikh Anta Diop » →
-- « Cheikh Amadou Bamba »). Corrige AFTU 4 qui passait par l'autoroute au lieu de la VDN.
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
    if a is not null and b is not null then
      -- points de la rue situés dans le couloir entre les deux repères (détour ≤ 20 % + 400 m), repérés par leur avancement t
      -- sur l'axe a → b ; on en garde deux, au quart et aux trois quarts de la portion de rue parcourue.
      for f in select unnest(array[0.25, 0.75]) loop
        select z.lat, z.lng into blat, blng from (
          select c2.lat, c2.lng, row_number() over (order by c2.t) rn, count(*) over () cnt
          from (
            select pt.lat, pt.lng, (tp_proj(pt.lat, pt.lng, al, ag, bl, bg)).t t,
                   tp_dist(pt.lat, pt.lng, al, ag) + tp_dist(pt.lat, pt.lng, bl, bg) - tp_dist(al, ag, bl, bg) extra, tp_dist(al, ag, bl, bg) ab
            from (select (pa ->> 'lat')::float8 al, (pa ->> 'lng')::float8 ag, (pb ->> 'lat')::float8 bl, (pb ->> 'lng')::float8 bg
                  from jsonb_array_elements(pts) pa, jsonb_array_elements(pts) pb
                  where (pa ->> 'pos')::numeric = a and (pb ->> 'pos')::numeric = b) ends,
                 lateral (select (e ->> 0)::float8 lat, (e ->> 1)::float8 lng
                          from (select w.pts, greatest(similarity(w.norm, q), word_similarity(q, w.norm)) s, max(greatest(similarity(w.norm, q), word_similarity(q, w.norm))) over () ms
                                from osm_roads w where w.norm % q or q <% w.norm) ww, jsonb_array_elements(ww.pts) e
                          where ww.s >= 0.6 and ww.s >= ww.ms - 0.1) pt
          ) c2 where c2.extra <= 0.2 * c2.ab + 400
        ) z order by abs(z.rn - 1 - f * (z.cnt - 1)) limit 1;
        continue when not found;
        pts := pts || jsonb_build_object('name', roads[j], 'road', true, 'pos', ridx[j] + f * 0.1, 'lat', blat, 'lng', blng);
      end loop;
    else
      best_d := 1e18; blat := null;
      for r in
        select (e ->> 0)::float8 lat, (e ->> 1)::float8 lng
        from (select w.pts, greatest(similarity(w.norm, q), word_similarity(q, w.norm)) s, max(greatest(similarity(w.norm, q), word_similarity(q, w.norm))) over () ms
              from osm_roads w where w.norm % q or q <% w.norm) ww, jsonb_array_elements(ww.pts) e
        where ww.s >= 0.6 and ww.s >= ww.ms - 0.1
      loop
        select tp_dist(r.lat, r.lng, (p ->> 'lat')::float8, (p ->> 'lng')::float8) into seg_d
        from jsonb_array_elements(pts) p where (p ->> 'pos')::numeric = coalesce(a, b);
        if seg_d < best_d then best_d := seg_d; blat := r.lat; blng := r.lng; end if;
      end loop;
      continue when blat is null or best_d > 2500;
      pts := pts || jsonb_build_object('name', roads[j], 'road', true, 'pos', ridx[j], 'lat', blat, 'lng', blng);
    end if;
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
