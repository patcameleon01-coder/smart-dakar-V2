-- Adresse d'une fiche archivée comme doublon → adresse de la fiche conservée (pour rediriger au lieu d'une impasse).
create or replace function public.resolve_slug(p_slug text)
returns text language sql stable security definer set search_path = public as $$
  select k.slug
  from public.establishments d
  join public.audit_log a on a.action = 'duplicate_archived' and a.entity_id = d.id::text
  join public.establishments k on k.id = (a.diff ->> 'kept')::uuid and k.status = 'published'
  where d.slug = p_slug and d.status = 'archived'
  limit 1
$$;
revoke execute on function public.resolve_slug(text) from public;
grant execute on function public.resolve_slug(text) to anon, authenticated;
