-- Singuliers dont le pluriel de catégorie ne les contient pas (« hôpital » ≠ « hôpitaux »).
do $do$
declare d text;
begin
  d := pg_get_functiondef('public.search_establishments(text,text,text,double precision,double precision,integer,integer,integer,integer,text,boolean)'::regprocedure);
  d := replace(d, $a$('nuit','pharmacies-de-nuit'),$a$,
    $a$('nuit','pharmacies-de-nuit'),('hopital','hopitaux'),('hospital','hopitaux'),$a$);
  if position($a$('hopital','hopitaux')$a$ in d) = 0 then raise exception 'patch incomplet'; end if;
  execute d;
end $do$;
