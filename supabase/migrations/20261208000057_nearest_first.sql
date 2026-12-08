-- 08/12/2026 : la proximité devient le premier critère de tri ; « ouvert » n'est plus qu'un filtre facultatif.
-- Ordre : domaine recherché, fiches sponsorisées du domaine, puis distance (pour une recherche par type ou sans mot),
-- ou pertinence du nom puis distance (pour une recherche par nom).
do $$
declare d text;
begin
  d := pg_get_functiondef('public.search_establishments(text,text,text,double precision,double precision,integer,integer,integer,integer,text,boolean)'::regprocedure);
  if position('nearest_first' in d) > 0 then return; end if;
  d := regexp_replace(d,
    '\n\s*rank,\n\s*case when scored\.is_open is true then 0 when scored\.is_open is null then 1 else 2 end /\* open_first \*/,\n\s*dist nulls last,',
    E'\n    case when typed.is_type or coalesce(q, '''') = '''' then 0 else rank end /* nearest_first */,\n    dist nulls last,\n    rank,');
  if position('nearest_first' in d) = 0 then raise exception 'search_establishments : tri introuvable'; end if;
  execute d;
end $$;
