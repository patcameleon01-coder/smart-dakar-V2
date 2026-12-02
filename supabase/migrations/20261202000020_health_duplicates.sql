-- 5 doublons de santé archivés (accord utilisateur : « Archiver les doublons »). Réversible : status = 'archived'.
-- La fiche conservée reçoit les données utiles de l'autre ; l'ancienne adresse redirige (resolve_slug, audit 'duplicate_archived').
create temp table dup(keep_slug text, drop_slug text, copy text[]) on commit drop;
insert into dup values
  ('centre-de-sante-cheikh-ahmadou-bamba-backe-84ah', 'centre-de-sante-cheikh-ahmadou-bamba-backe-2a52d', array['address']),
  ('centre-de-sante-dakar-plateau-rxqk',              'centre-de-sante-dakar-plateau-7ee24',              array['phone']),
  ('clinique-du-cap-37cb',                            'clinique-du-cap-manuel-008d3',                     array['latlng']),
  ('medic-kane-f30c3',                                'clinique-medic-kane-9292',                         array['description']),
  ('hopital-general-idrissa-pouye-hogip-qu7q',        'hopital-general-de-grand-yoff-34699',              array[]::text[]);

do $do$
declare r record; k public.establishments; d public.establishments;
begin
  if (select count(*) from public.establishments where status = 'published') < 1000 then return; end if; -- base de test
  for r in select * from dup loop
    select * into k from public.establishments where slug = r.keep_slug and status = 'published';
    select * into d from public.establishments where slug = r.drop_slug and status = 'published';
    if k.id is null or d.id is null then raise exception 'doublon introuvable : % / %', r.keep_slug, r.drop_slug; end if;
    update public.establishments set
      address        = case when 'address' = any(r.copy) then coalesce(address, d.address) else address end,
      phone          = case when 'phone' = any(r.copy) then coalesce(phone, d.phone) else phone end,
      phone_source   = case when 'phone' = any(r.copy) and phone is null then d.phone_source else phone_source end,
      lat            = case when 'latlng' = any(r.copy) then d.lat else lat end,
      lng            = case when 'latlng' = any(r.copy) then d.lng else lng end,
      description_fr = case when 'description' = any(r.copy) then coalesce(description_fr, d.description_fr) else description_fr end,
      updated_at = now()
    where id = k.id;
    update public.establishments set status = 'archived', updated_at = now() where id = d.id;
    insert into public.audit_log (action, entity, entity_id, diff)
    values ('duplicate_archived', 'establishments', d.id::text, jsonb_build_object('kept', k.id, 'name', d.name));
  end loop;
end $do$;
