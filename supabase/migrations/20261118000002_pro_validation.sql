-- Paiement ≠ publication ≠ vérification. Un paiement RÉEL confirmé par le serveur (webhook signé, montant exact)
-- met le compte pro « en attente de validation » ; seule une validation explicite d'un administrateur
-- (approve_pro_account) l'active, accorde le rôle pro et journalise la décision. Aucune fiche n'est publiée ni
-- « vérifiée » par ce flux (establishments_protect réserve ces champs au personnel).
-- NB : ALTER TYPE ... ADD VALUE doit être validé avant usage ; en rejeu, exécuter cette ligne seule en premier.
alter type public.pro_status add value if not exists 'pending_review' before 'active';

create or replace function public.process_payment_webhook(
  p_provider text, p_event_id text, p_provider_ref text, p_status public.payment_status,
  p_amount_xof integer, p_signature_valid boolean, p_payload jsonb
) returns text
language plpgsql security definer set search_path = public as $$
declare
  pay public.payments;
  inserted int;
begin
  insert into public.payment_events (provider, event_id, signature_valid, payload)
  values (p_provider, p_event_id, p_signature_valid, p_payload)
  on conflict (provider, event_id) do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then return 'replay'; end if;
  if not p_signature_valid then return 'rejected_signature'; end if;

  select * into pay from public.payments
   where provider = p_provider and provider_ref = p_provider_ref for update;
  if not found then return 'unknown_payment'; end if;

  update public.payment_events set payment_id = pay.id
   where provider = p_provider and event_id = p_event_id;

  if pay.status = 'succeeded' then return 'already_succeeded'; end if;

  if p_status = 'succeeded' then
    if p_amount_xof is distinct from pay.amount_xof then
      update public.payments set status = 'failed' where id = pay.id;
      return 'amount_mismatch';
    end if;
    update public.payments set status = 'succeeded' where id = pay.id;
    if pay.mode = 'live' then
      update public.pro_accounts set status = 'pending_review'
       where id = pay.pro_account_id and status = 'pending_payment';
      return 'paid_pending_review';
    end if;
    return 'succeeded_test_mode';
  end if;

  update public.payments set status = p_status where id = pay.id;
  return 'status_updated';
end $$;
revoke execute on function public.process_payment_webhook from public, anon, authenticated;
grant execute on function public.process_payment_webhook to service_role;

create or replace function public.approve_pro_account(p_account uuid, p_note text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  acct public.pro_accounts;
begin
  if auth.uid() is null or not exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    raise exception 'Réservé aux administrateurs' using errcode = '42501';
  end if;
  select * into acct from public.pro_accounts where id = p_account for update;
  if not found or acct.status <> 'pending_review' then
    raise exception 'Compte introuvable ou non en attente de validation';
  end if;
  if not exists (select 1 from public.payments where pro_account_id = acct.id and status = 'succeeded' and mode = 'live') then
    raise exception 'Aucun paiement réel confirmé pour ce compte';
  end if;
  update public.pro_accounts set status = 'active', activated_at = now() where id = acct.id;
  if acct.owner_id is not null then
    insert into public.user_roles (user_id, role) values (acct.owner_id, 'pro') on conflict do nothing;
  end if;
  insert into public.audit_log (actor_id, action, entity, entity_id, diff)
  values (auth.uid(), 'pro_account_validated', 'pro_accounts', acct.id::text, jsonb_build_object('note', p_note));
end $$;
revoke execute on function public.approve_pro_account from public, anon;
grant execute on function public.approve_pro_account to authenticated;

create or replace function public.reject_pro_account(p_account uuid, p_note text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    raise exception 'Réservé aux administrateurs' using errcode = '42501';
  end if;
  update public.pro_accounts set status = 'suspended' where id = p_account and status in ('pending_review', 'pending_payment');
  if not found then raise exception 'Compte introuvable ou déjà traité'; end if;
  insert into public.audit_log (actor_id, action, entity, entity_id, diff)
  values (auth.uid(), 'pro_account_rejected', 'pro_accounts', p_account::text, jsonb_build_object('note', p_note));
end $$;
revoke execute on function public.reject_pro_account from public, anon;
grant execute on function public.reject_pro_account to authenticated;

-- Plus de mise à jour directe du statut par le personnel : tout passe par les fonctions ci-dessus.
drop policy if exists pro_staff_update on public.pro_accounts;
