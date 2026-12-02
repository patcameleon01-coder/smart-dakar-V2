-- Nombre de fiches publiées par catégorie (catégorie mère : total de ses sous-catégories).
-- Sert à masquer les catégories encore vides au lieu d'afficher « Aucun résultat ».
create or replace function public.category_counts()
returns table (slug text, n bigint)
language sql stable security invoker set search_path = public as $$
  select c.slug,
         (select count(*) from public.establishments e
          join public.categories x on x.id = e.category_id
          where e.status = 'published' and (x.id = c.id or x.parent_id = c.id))
  from public.categories c
$$;
grant execute on function public.category_counts() to anon, authenticated;
