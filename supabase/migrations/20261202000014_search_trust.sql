-- La recherche renvoie le niveau de confiance calculé (trust) et s'en sert pour le tri, à la place de la validation manuelle.
do $do$
declare d text;
begin
  d := pg_get_functiondef('public.search_establishments(text,text,text,double precision,double precision,integer,integer,integer,integer,text,boolean)'::regprocedure);
  d := replace(d, 'is_open boolean, total_count bigint)', 'is_open boolean, total_count bigint, trust text)');
  d := replace(d, 'count(*) over () as total_count', 'count(*) over () as total_count, trust');
  d := replace(d, $a$(verification = 'verified') desc,$a$, $a$(trust = 'verified') desc, (trust = 'to_check'),$a$);
  if position('total_count bigint, trust text' in d) = 0 or position($a$(trust = 'verified') desc$a$ in d) = 0 then
    raise exception 'patch incomplet';
  end if;
  execute 'drop function public.search_establishments(text,text,text,double precision,double precision,integer,integer,integer,integer,text,boolean)';
  execute d;
  execute 'grant execute on function public.search_establishments(text,text,text,double precision,double precision,integer,integer,integer,integer,text,boolean) to anon, authenticated';
end $do$;
