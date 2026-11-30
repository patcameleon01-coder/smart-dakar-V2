-- Performance : (1) index sur les clés étrangères non couvertes ; (2) politiques RLS qui appellent auth.uid()
-- une seule fois par requête (initplan) au lieu d'une fois par ligne.
-- Aucune politique n'est élargie : seule l'écriture de l'expression change (même sémantique).
-- Les extensions restent dans `public` et has_role/is_staff restent appelables (voir docs/AUDIT-REPORT.md).

-- 1. Index couvrant chaque clé étrangère simple du schéma public qui n'en a pas.
do $$
declare
  r record;
  idx_name text;
begin
  for r in
    select c.conrelid::regclass as tbl, c.conrelid as tbl_oid, c.conkey as cols,
           (select string_agg(a.attname, '_' order by k.ord)
              from unnest(c.conkey) with ordinality as k(attnum, ord)
              join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum) as colnames,
           (select string_agg(quote_ident(a.attname), ', ' order by k.ord)
              from unnest(c.conkey) with ordinality as k(attnum, ord)
              join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum) as collist
    from pg_constraint c
    join pg_namespace n on n.oid = c.connamespace
    where c.contype = 'f' and n.nspname = 'public'
      and not exists (
        select 1 from pg_index i
        where i.indrelid = c.conrelid
          and i.indisvalid
          and (i.indkey::int2[])[0:array_length(c.conkey, 1) - 1] = c.conkey
      )
  loop
    idx_name := left(replace(r.tbl::text, 'public.', '') || '_' || r.colnames || '_fk_idx', 63);
    execute format('create index if not exists %I on %s (%s)', idx_name, r.tbl, r.collist);
  end loop;
end $$;

-- 2. Politiques RLS : auth.uid() -> (select auth.uid()). Les politiques déjà converties sont ignorées.
do $$
declare
  p record;
  new_using text;
  new_check text;
  stmt text;
begin
  for p in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (coalesce(qual, '') ~ 'auth\.uid\(\)' or coalesce(with_check, '') ~ 'auth\.uid\(\)')
      and coalesce(qual, '') !~* 'select auth\.uid\(\)'
      and coalesce(with_check, '') !~* 'select auth\.uid\(\)'
  loop
    new_using := case when p.qual is null then null
                 else regexp_replace(p.qual, 'auth\.uid\(\)', '(select auth.uid())', 'g') end;
    new_check := case when p.with_check is null then null
                 else regexp_replace(p.with_check, 'auth\.uid\(\)', '(select auth.uid())', 'g') end;
    stmt := format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    if new_using is not null then stmt := stmt || format(' using (%s)', new_using); end if;
    if new_check is not null then stmt := stmt || format(' with check (%s)', new_check); end if;
    execute stmt;
  end loop;
end $$;
