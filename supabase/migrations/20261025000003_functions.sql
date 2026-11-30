-- Smart Dakar — fonctions métier (recherche, modération, paiements)

-- ---------------------------------------------------------------------------
-- Recherche : nom, catégorie, commune, proximité, prix. SECURITY INVOKER => la RLS s'applique.
-- Aucun critère de classement lié au statut Pro : l'ordre dépend uniquement de la pertinence ou de la distance.
-- ---------------------------------------------------------------------------
create or replace function public.search_establishments(
  q text default null,
  cat_slug text default null,
  in_commune text default null,
  user_lat double precision default null,
  user_lng double precision default null,
  radius_m integer default null,
  max_price integer default null,
  page_size integer default 20,
  page_offset integer default 0
) returns table (
  id uuid, slug text, name text, category_slug text, commune text, neighborhood text,
  address text, lat double precision, lng double precision, phone text,
  verification public.verification_status, price_min integer, price_max integer,
  price_as_of date, updated_at timestamptz, distance_m double precision
)
language sql stable security invoker set search_path = public as $$
  select e.id, e.slug, e.name, c.slug, e.commune, e.neighborhood, e.address, e.lat, e.lng, e.phone,
         e.verification, e.price_min, e.price_max, e.price_as_of, e.updated_at,
         case when user_lat is not null and user_lng is not null and e.lat is not null
              then earth_distance(ll_to_earth(user_lat, user_lng), ll_to_earth(e.lat, e.lng)) end
  from public.establishments e
  join public.categories c on c.id = e.category_id
  where e.status = 'published'
    and (cat_slug is null or c.slug = cat_slug
         or c.parent_id = (select id from public.categories where slug = cat_slug))
    and (in_commune is null or public.norm_text(e.commune) = public.norm_text(in_commune))
    and (q is null or q = ''
         or public.norm_text(e.name) like '%' || public.norm_text(q) || '%'
         or public.norm_text(e.neighborhood) like '%' || public.norm_text(q) || '%'
         or public.norm_text(e.commune) like '%' || public.norm_text(q) || '%'
         or e.name % q)
    and (max_price is null or e.price_min is null or e.price_min <= max_price)
    and (radius_m is null or user_lat is null or e.lat is null
         or earth_distance(ll_to_earth(user_lat, user_lng), ll_to_earth(e.lat, e.lng)) <= radius_m)
  order by
    case when user_lat is not null and user_lng is not null and e.lat is not null
         then earth_distance(ll_to_earth(user_lat, user_lng), ll_to_earth(e.lat, e.lng)) end nulls last,
    similarity(e.name, coalesce(q, '')) desc,
    e.name
  limit least(greatest(page_size, 1), 50) offset greatest(page_offset, 0)
$$;
grant execute on function public.search_establishments to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Modération : accepter une proposition (champs en liste blanche uniquement)
-- ---------------------------------------------------------------------------
create or replace function public.approve_edit_proposal(proposal_id uuid, note text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  p public.edit_proposals;
  est_id uuid;
  new_slug text;
begin
  if not public.is_staff(auth.uid()) then
    raise exception 'Réservé à la modération' using errcode = '42501';
  end if;
  select * into p from public.edit_proposals where id = proposal_id for update;
  if not found or p.status not in ('open', 'in_review') then
    raise exception 'Proposition introuvable ou déjà traitée';
  end if;

  if p.establishment_id is not null then
    update public.establishments e set
      address        = coalesce(p.payload ->> 'address', e.address),
      neighborhood   = coalesce(p.payload ->> 'neighborhood', e.neighborhood),
      commune        = coalesce(p.payload ->> 'commune', e.commune),
      phone          = coalesce(p.payload ->> 'phone', e.phone),
      whatsapp       = coalesce(p.payload ->> 'whatsapp', e.whatsapp),
      website        = coalesce(p.payload ->> 'website', e.website),
      description_fr = coalesce(p.payload ->> 'description_fr', e.description_fr),
      description_en = coalesce(p.payload ->> 'description_en', e.description_en),
      lat            = coalesce((p.payload ->> 'lat')::double precision, e.lat),
      lng            = coalesce((p.payload ->> 'lng')::double precision, e.lng)
    where e.id = p.establishment_id;
    est_id := p.establishment_id;
  else
    new_slug := regexp_replace(public.norm_text(p.payload ->> 'name'), '[^a-z0-9]+', '-', 'g')
                || '-' || substr(gen_random_uuid()::text, 1, 6);
    insert into public.establishments (slug, name, category_id, address, neighborhood, commune,
                                       phone, whatsapp, website, lat, lng, status, created_by)
    values (new_slug, p.payload ->> 'name', (p.payload ->> 'category_id')::uuid,
            p.payload ->> 'address', p.payload ->> 'neighborhood', p.payload ->> 'commune',
            p.payload ->> 'phone', p.payload ->> 'whatsapp', p.payload ->> 'website',
            (p.payload ->> 'lat')::double precision, (p.payload ->> 'lng')::double precision,
            'draft', p.proposer_id)
    returning id into est_id;   -- reste en brouillon : la publication est une décision distincte
  end if;

  update public.edit_proposals
     set status = 'accepted', reviewed_by = auth.uid(), reviewed_at = now(), review_note = note
   where id = proposal_id;
  return est_id;
end $$;
revoke execute on function public.approve_edit_proposal from public, anon;
grant execute on function public.approve_edit_proposal to authenticated;

create or replace function public.verify_establishment(est_id uuid, src_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff(auth.uid()) then
    raise exception 'Réservé à la modération' using errcode = '42501';
  end if;
  update public.establishments
     set verification = 'verified', verified_at = now(), verified_by = auth.uid(),
         source_id = src_id, source_checked_on = current_date
   where id = est_id;
end $$;
revoke execute on function public.verify_establishment from public, anon;
grant execute on function public.verify_establishment to authenticated;

-- ---------------------------------------------------------------------------
-- Paiements : créer l'intention (montant déterminé par le SERVEUR) et traiter les webhooks.
-- Ces fonctions ne sont exécutables que par service_role (Edge Functions).
-- ---------------------------------------------------------------------------
create or replace function public.create_payment_intent(
  p_user uuid, p_pro_account uuid, p_provider text, p_idempotency_key text, p_mode text
) returns public.payments
language plpgsql security definer set search_path = public as $$
declare
  acct public.pro_accounts;
  amount integer;
  pay public.payments;
begin
  select * into acct from public.pro_accounts where id = p_pro_account and owner_id = p_user;
  if not found then raise exception 'Compte professionnel introuvable'; end if;
  if acct.status = 'active' then raise exception 'Statut déjà actif'; end if;

  select price_xof into amount from public.pro_tiers where tier = acct.tier;

  -- Idempotence : même clé => même paiement, jamais de doublon.
  select * into pay from public.payments where idempotency_key = p_idempotency_key;
  if found then return pay; end if;

  insert into public.payments (pro_account_id, user_id, provider, amount_xof, idempotency_key, mode)
  values (p_pro_account, p_user, p_provider, amount, p_idempotency_key, p_mode)
  returning * into pay;
  return pay;
end $$;

create or replace function public.process_payment_webhook(
  p_provider text, p_event_id text, p_provider_ref text, p_status public.payment_status,
  p_amount_xof integer, p_signature_valid boolean, p_payload jsonb
) returns text
language plpgsql security definer set search_path = public as $$
declare
  pay public.payments;
  inserted int;
begin
  -- 1. Journaliser l'événement. Un rejeu (même event_id) est détecté ici et ignoré.
  insert into public.payment_events (provider, event_id, signature_valid, payload)
  values (p_provider, p_event_id, p_signature_valid, p_payload)
  on conflict (provider, event_id) do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then return 'replay'; end if;

  -- 2. Signature invalide => aucun effet métier.
  if not p_signature_valid then return 'rejected_signature'; end if;

  select * into pay from public.payments
   where provider = p_provider and provider_ref = p_provider_ref for update;
  if not found then return 'unknown_payment'; end if;

  update public.payment_events set payment_id = pay.id
   where provider = p_provider and event_id = p_event_id;

  if pay.status = 'succeeded' then return 'already_succeeded'; end if;

  if p_status = 'succeeded' then
    -- 3. Le montant rapporté doit correspondre EXACTEMENT au montant attendu côté serveur.
    if p_amount_xof is distinct from pay.amount_xof then
      update public.payments set status = 'failed' where id = pay.id;
      return 'amount_mismatch';
    end if;
    update public.payments set status = 'succeeded' where id = pay.id;
    -- Les paiements « test » n'activent aucun statut professionnel réel.
    if pay.mode = 'live' then
      update public.pro_accounts set status = 'active', activated_at = now() where id = pay.pro_account_id;
      if pay.user_id is not null then
        insert into public.user_roles (user_id, role) values (pay.user_id, 'pro') on conflict do nothing;
      end if;
      return 'activated';
    end if;
    return 'succeeded_test_mode';
  end if;

  update public.payments set status = p_status where id = pay.id;
  return 'status_updated';
end $$;

revoke execute on function public.create_payment_intent from public, anon, authenticated;
revoke execute on function public.process_payment_webhook from public, anon, authenticated;
grant execute on function public.create_payment_intent to service_role;
grant execute on function public.process_payment_webhook to service_role;
