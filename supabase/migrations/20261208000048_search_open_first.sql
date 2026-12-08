-- Résultats : à pertinence égale, d'abord les lieux ouverts maintenant, puis ceux dont on ignore les horaires,
-- puis les lieux fermés ; à l'intérieur de chaque groupe, du plus proche au plus éloigné.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.search_establishments(text,text,text,double precision,double precision,integer,integer,integer,integer,text,boolean)'::regprocedure);
  if position('open_first' in d) = 0 then
    d := replace(d, E'    rank,\n    dist nulls last,', E'    rank,\n    case when scored.is_open is true then 0 when scored.is_open is null then 1 else 2 end /* open_first */,\n    dist nulls last,');
    if position('open_first' in d) = 0 then raise exception 'motif introuvable'; end if;
    execute d;
  end if;
end $$;
