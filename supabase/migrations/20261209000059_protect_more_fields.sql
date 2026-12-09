-- Sécurité : un propriétaire de fiche (compte pro) ne peut plus modifier les champs éditoriaux et de confiance
-- (mise en avant sur l'accueil, lieu emblématique, badge de confiance, blocage de paiement, origine des horaires/téléphone).
-- Avant ce correctif, il pouvait par exemple se placer lui-même parmi les « lieux emblématiques » de l'accueil
-- ou afficher un badge « officiel ». Ces champs restent modifiables par l'équipe (is_staff).
create or replace function public.protect_establishment_fields()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  -- pg_trigger_depth() > 1 : mise à jour faite par un autre déclencheur (ex. recalcul de confiance après un signalement)
  if auth.uid() is null or public.is_staff(auth.uid()) or pg_trigger_depth() > 1 then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.verification := 'unverified';
    new.verified_at := null;
    new.verified_by := null;
    new.status := 'draft';
    new.featured := false;
    new.owner_id := auth.uid();
    new.created_by := auth.uid();
    new.emblematic := false;
    new.featured_rank := null;
    new.featured_tagline_fr := null; new.featured_tagline_en := null;
    new.featured_kicker_fr := null; new.featured_kicker_en := null;
    new.featured_image := null; new.featured_credit := null; new.featured_image_pos := null;
    new.trust := 'community'; new.trust_reason := null; new.trust_at := null;
    new.payment_hold := false; new.payment_hold_at := null;
    new.phone_source := null; new.hours_source := null; new.highlights_source := null;
    new.source_id := null; new.source_checked_on := null;
  else
    if new.verification is distinct from old.verification
       or new.verified_at is distinct from old.verified_at
       or new.verified_by is distinct from old.verified_by
       or new.source_id is distinct from old.source_id
       or new.owner_id is distinct from old.owner_id
       or new.status is distinct from old.status
       or new.featured is distinct from old.featured
       or new.slug is distinct from old.slug
       or new.emblematic is distinct from old.emblematic
       or new.featured_rank is distinct from old.featured_rank
       or new.featured_tagline_fr is distinct from old.featured_tagline_fr
       or new.featured_tagline_en is distinct from old.featured_tagline_en
       or new.featured_kicker_fr is distinct from old.featured_kicker_fr
       or new.featured_kicker_en is distinct from old.featured_kicker_en
       or new.featured_image is distinct from old.featured_image
       or new.featured_credit is distinct from old.featured_credit
       or new.featured_image_pos is distinct from old.featured_image_pos
       or new.trust is distinct from old.trust
       or new.trust_reason is distinct from old.trust_reason
       or new.trust_at is distinct from old.trust_at
       or new.payment_hold is distinct from old.payment_hold
       or new.payment_hold_at is distinct from old.payment_hold_at
       or new.hours_source is distinct from old.hours_source
       or new.highlights_source is distinct from old.highlights_source
       or new.source_checked_on is distinct from old.source_checked_on
       or (new.phone_source is distinct from old.phone_source and new.phone_source is not null) then
      raise exception 'Champ réservé à la modération' using errcode = '42501';
    end if;
    if (to_jsonb(new) - 'updated_at') is distinct from (to_jsonb(old) - 'updated_at') then
      new.verification := 'unverified';
      new.verified_at := null;
      new.verified_by := null;
    end if;
  end if;
  return new;
end $function$;
