-- « Bons réflexes avant de partir » pour toutes les fiches : exactement 2 conseils (FR + EN),
-- calculés à la lecture à partir des seules informations de la fiche (téléphone, site, horaires,
-- repère, description sourcée, rubrique). Aucun horaire, numéro ou fait local n'est inventé.
create or replace function public.establishment_reflexes(p_id uuid)
returns jsonb language plpgsql stable set search_path = public as $$
declare
  e public.establishments; cat text; has_hours boolean; d text;
  a1 text; t1 text; a1e text; t1e text; a2 text; t2 text; a2e text; t2e text;
  site text;
begin
  select * into e from public.establishments where id = p_id and status = 'published';
  if not found then return null; end if;
  select slug into cat from public.categories where id = e.category_id;
  select exists (select 1 from public.opening_hours h where h.establishment_id = e.id) into has_hours;
  d := lower(coalesce(e.description_fr, ''));
  site := regexp_replace(coalesce(e.website, ''), '^https?://(www\.)?([^/]+).*$', '\2');

  -- 1er réflexe : vérifier avant de se déplacer, avec le moyen de contact réellement connu.
  if e.phone is not null then
    a1 := 'Appelez avant de vous déplacer'; t1 := 'confirmez l''ouverture et les horaires au ' || e.phone || '.';
    a1e := 'Call before you go'; t1e := 'confirm opening hours and availability at ' || e.phone || '.';
  elsif e.website is not null then
    a1 := 'Consultez le site officiel'; t1 := 'vérifiez les horaires et les conditions d''accès sur ' || site || ' avant de partir.';
    a1e := 'Check the official website'; t1e := 'confirm hours and access conditions on ' || site || ' before you go.';
  elsif has_hours then
    a1 := 'Vérifiez les horaires indiqués'; t1 := 'ils peuvent changer, notamment les jours fériés ; confirmez-les auprès d''une source fiable.';
    a1e := 'Double-check the listed hours'; t1e := 'they can change, especially on public holidays; confirm them with a reliable source.';
  else
    a1 := 'Renseignez-vous avant de partir'; t1 := 'cette fiche n''indique ni numéro ni horaires ; vérifiez l''ouverture auprès d''une source fiable.';
    a1e := 'Ask before you go'; t1e := 'this listing has no phone number or hours; confirm it is open with a reliable source.';
  end if;

  -- 2e réflexe : conseil pratique propre au lieu ou à sa rubrique.
  if cat = 'plages' and d like '%plages interdites%' then
    a2 := 'Ne vous baignez pas'; t2 := 'cette plage figure parmi les plages interdites à la baignade (liste relayée par Le Soleil, 17/09/2025).';
    a2e := 'Do not swim'; t2e := 'this beach is on the list of beaches where swimming is banned (reported by Le Soleil, 17/09/2025).';
  elsif cat = 'plages' and d like '%plages autorisées%' then
    a2 := 'Suivez les consignes sur place'; t2 := 'la baignade y figure parmi les plages autorisées (Le Soleil, 17/09/2025), mais l''état de la mer change : écoutez les consignes données sur place.';
    a2e := 'Follow on-site instructions'; t2e := 'it is on the list of beaches where swimming is allowed (Le Soleil, 17/09/2025), but sea conditions change: follow on-site instructions.';
  elsif cat = 'plages' then
    a2 := 'Demandez avant de vous baigner'; t2 := 'le statut de baignade de cette plage n''est pas documenté ; renseignez-vous sur place avant d''entrer dans l''eau.';
    a2e := 'Ask before swimming'; t2e := 'the swimming status of this beach is not documented; ask on site before going into the water.';
  elsif cat = 'cimetieres' and d like '%fermé%' then
    a2 := 'Sachez qu''il est fermé aux inhumations'; t2 := 'les visites de recueillement restent à confirmer auprès des services de la Ville de Dakar.';
    a2e := 'Note it is closed to burials'; t2e := 'confirm visiting arrangements with the City of Dakar services.';
  elsif cat = 'cimetieres' then
    a2 := 'Respectez le recueillement'; t2 := 'tenue sobre et discrétion ; pour une inhumation, renseignez-vous d''abord auprès des responsables du cimetière.';
    a2e := 'Be respectful'; t2e := 'dress modestly and stay discreet; for a burial, check first with the cemetery officials.';
  elsif cat in ('mosquees', 'eglises', 'autres-lieux-de-culte', 'lieux-de-priere') then
    a2 := 'Adoptez une tenue respectueuse'; t2 := 'épaules et jambes couvertes, et discrétion pendant la prière ou les offices.';
    a2e := 'Dress respectfully'; t2e := 'cover shoulders and legs, and stay quiet during prayers or services.';
  elsif cat in ('pharmacies', 'pharmacies-de-nuit') then
    a2 := 'Gardez votre ordonnance sur vous'; t2 := 'elle est nécessaire pour les médicaments prescrits ; la nuit, consultez la liste des pharmacies de garde dans l''appli.';
    a2e := 'Bring your prescription'; t2e := 'it is needed for prescribed medicines; at night, check the on-duty pharmacies list in the app.';
  elsif cat = 'urgences' then
    a2 := 'En cas d''urgence vitale, appelez les secours'; t2 := 'les numéros utiles sont sur la page Urgences de l''appli ; emportez votre pièce d''identité si possible.';
    a2e := 'In a life-threatening emergency, call for help'; t2e := 'emergency numbers are on the app''s Emergency page; bring ID if you can.';
  elsif cat in ('cliniques', 'hopitaux', 'centres-de-sante', 'laboratoires', 'opticiens') then
    a2 := 'Préparez vos documents'; t2 := 'pièce d''identité, ordonnances et résultats d''examens récents facilitent la prise en charge.';
    a2e := 'Bring your documents'; t2e := 'ID, prescriptions and recent test results make things easier.';
  elsif cat in ('banques', 'bureaux-de-change', 'assurances') then
    a2 := 'Munissez-vous d''une pièce d''identité'; t2 := 'elle est généralement demandée pour les opérations au guichet.';
    a2e := 'Bring ID'; t2e := 'it is usually required for over-the-counter transactions.';
  elsif cat = 'paiement-factures' then
    a2 := 'Prenez votre facture'; t2 := 'votre numéro de client ou de compteur évite les erreurs au moment de payer.';
    a2e := 'Bring your bill'; t2e := 'your customer or meter number avoids mistakes when paying.';
  elsif cat in ('ambassades', 'immigration') then
    a2 := 'Vérifiez s''il faut un rendez-vous'; t2 := 'de nombreux services consulaires reçoivent uniquement sur rendez-vous ; emportez votre passeport.';
    a2e := 'Check whether you need an appointment'; t2e := 'many consular services see people by appointment only; bring your passport.';
  elsif cat = 'poste' then
    a2 := 'Emportez une pièce d''identité'; t2 := 'elle est souvent demandée pour retirer un colis ou un envoi recommandé.';
    a2e := 'Bring ID'; t2e := 'it is often required to collect a parcel or registered mail.';
  elsif cat in ('mairies', 'prefectures', 'services-fiscaux', 'administration', 'ministeres', 'justice') then
    a2 := 'Emportez vos pièces justificatives'; t2 := 'pièce d''identité et copies des documents liés à votre démarche, pour éviter un second déplacement.';
    a2e := 'Bring your supporting documents'; t2e := 'ID and copies of the papers for your request, to avoid a second trip.';
  elsif cat in ('commissariats', 'gendarmeries') then
    a2 := 'Préparez les informations utiles'; t2 := 'pièce d''identité et, si vous venez signaler des faits, la date, le lieu et ce qui s''est passé.';
    a2e := 'Prepare the key details'; t2e := 'ID and, if you are reporting something, the date, place and what happened.';
  elsif cat in ('recrutement', 'centres-appel') then
    a2 := 'Ne payez rien sans reçu officiel'; t2 := 'emportez CV et pièce d''identité, et méfiez-vous de toute demande d''argent avant un contrat.';
    a2e := 'Pay nothing without an official receipt'; t2e := 'bring your CV and ID, and be wary of any request for money before a contract.';
  elsif cat = 'hebergements' then
    a2 := 'Confirmez votre réservation'; t2 := 'vérifiez le prix, les dates et les conditions d''annulation directement avec l''établissement.';
    a2e := 'Confirm your booking'; t2e := 'check price, dates and cancellation terms directly with the property.';
  elsif cat in ('gares-routieres', 'ter', 'brt', 'dakar-dem-dikk', 'transport', 'aeroport-port') then
    a2 := 'Partez en avance'; t2 := 'prévoyez une marge pour les embouteillages et l''achat du billet.';
    a2e := 'Leave early'; t2e := 'allow extra time for traffic and buying your ticket.';
  elsif cat = 'marches' then
    a2 := 'Prévoyez des petites coupures'; t2 := 'la monnaie facilite les achats ; gardez vos affaires près de vous dans la foule.';
    a2e := 'Carry small notes'; t2e := 'change makes buying easier; keep your belongings close in crowds.';
  elsif cat in ('ecoles', 'universites', 'formation-pro', 'education') then
    a2 := 'Renseignez-vous sur les inscriptions'; t2 := 'demandez les dates et les pièces à fournir avant de vous déplacer.';
    a2e := 'Ask about enrolment'; t2e := 'ask for dates and required documents before you go.';
  elsif cat in ('monuments', 'parcs', 'sport', 'jeux-enfants', 'loisirs') then
    a2 := 'Protégez-vous du soleil'; t2 := 'eau, chapeau et crème solaire, surtout aux heures chaudes.';
    a2e := 'Protect yourself from the sun'; t2e := 'water, a hat and sunscreen, especially in the hottest hours.';
  elsif e.loc_landmark is not null then
    a2 := 'Notez le repère le plus proche'; t2 := e.loc_landmark || coalesce(', à ' || e.loc_landmark_m || ' m', '') || ' ; partagez-le si quelqu''un vous rejoint.';
    a2e := 'Note the nearby landmark'; t2e := e.loc_landmark || coalesce(', ' || e.loc_landmark_m || ' m away', '') || '; share it if someone is meeting you.';
  else
    a2 := 'Préparez votre trajet'; t2 := 'ouvrez l''itinéraire depuis la fiche avant de partir.';
    a2e := 'Plan your route'; t2e := 'open directions from this listing before you leave.';
  end if;

  return jsonb_build_object(
    'fr', jsonb_build_array(jsonb_build_array(a1, t1), jsonb_build_array(a2, t2)),
    'en', jsonb_build_array(jsonb_build_array(a1e, t1e), jsonb_build_array(a2e, t2e)));
end $$;
grant execute on function public.establishment_reflexes(uuid) to anon, authenticated;
