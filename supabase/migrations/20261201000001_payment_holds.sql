-- Fiches commerciales en suspens jusqu'au paiement (décision de l'administrateur, 01/12/2026).
-- Une fiche en suspens passe en brouillon (invisible du public) avec payment_hold = true ;
-- seul un administrateur peut la mettre en suspens ou la publier après paiement. Tout est journalisé.
alter table public.establishments
  add column if not exists payment_hold boolean not null default false,
  add column if not exists payment_hold_at timestamptz;
create index if not exists establishments_payment_hold_idx on public.establishments (payment_hold) where payment_hold;

create or replace function public.admin_is() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin')
$$;
revoke execute on function public.admin_is from public, anon;
grant execute on function public.admin_is to authenticated;

create or replace function public.admin_payment_holds()
returns table (id uuid, slug text, name text, category_slug text, neighborhood text, commune text, phone text, payment_hold_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.admin_is() then raise exception 'Réservé aux administrateurs' using errcode = '42501'; end if;
  return query
    select e.id, e.slug, e.name, c.slug, e.neighborhood, e.commune, e.phone, e.payment_hold_at
    from public.establishments e join public.categories c on c.id = e.category_id
    where e.payment_hold order by c.slug, e.name;
end $$;
revoke execute on function public.admin_payment_holds from public, anon;
grant execute on function public.admin_payment_holds to authenticated;

create or replace function public.release_payment_hold(p_id uuid, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.admin_is() then raise exception 'Réservé aux administrateurs' using errcode = '42501'; end if;
  update public.establishments set payment_hold = false, payment_hold_at = null, status = 'published'
    where id = p_id and payment_hold;
  if not found then raise exception 'Fiche introuvable ou non en attente de paiement'; end if;
  insert into public.audit_log (actor_id, action, entity, entity_id, diff)
    values (auth.uid(), 'payment_hold_released', 'establishments', p_id::text, jsonb_build_object('note', p_note));
end $$;
revoke execute on function public.release_payment_hold from public, anon;
grant execute on function public.release_payment_hold to authenticated;

create or replace function public.set_payment_hold(p_id uuid, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.admin_is() then raise exception 'Réservé aux administrateurs' using errcode = '42501'; end if;
  update public.establishments set payment_hold = true, payment_hold_at = now(), status = 'draft'
    where id = p_id and not payment_hold;
  if not found then raise exception 'Fiche introuvable ou déjà en attente'; end if;
  insert into public.audit_log (actor_id, action, entity, entity_id, diff)
    values (auth.uid(), 'payment_hold_set', 'establishments', p_id::text, jsonb_build_object('note', p_note));
end $$;
revoke execute on function public.set_payment_hold from public, anon;
grant execute on function public.set_payment_hold to authenticated;
