-- Revue complète des doublons (2026-12-02). 8 doublons certains archivés (réversible), photos rattachées à la fiche conservée,
-- anciennes adresses redirigées (audit 'duplicate_archived'). Les cas incertains restent publiés (voir ETAT.md).
-- Correction : la Polyclinique Louis Pasteur (Rufisque) portait le numéro de l'Institut Pasteur ; numéro de la liste BCEAO.
create temp table dup(keep_slug text, drop_slug text, copy_website boolean) on commit drop;
insert into dup values
  ('musee-theodore-monod-d-art-africain-ifan-4d80',               'musee-theodore-monod-d-art-africain-c9796', true),
  ('cciad-chambre-de-commerce-d-industrie-et-d-agriculture--8dfb', 'osm-ministeres-n7140823925',               false),
  ('osm-ecoles-w343324086',                                       'osm-ecoles-n5951115219',                   false),
  ('osm-poste-n4102509090',                                       'osm-poste-n4887972386',                    false),
  ('auberge-espace-thialy-365be',                                 'espace-thialy-8444c',                      false),
  ('poste-de-sante-unite-26-618f9',                               'poste-de-sante-unite26-e1a9d',             false),
  ('terminus-dakar-dem-dikk-p11-41d80',                           'terminus-dakar-dem-dik-5bc60',             false),
  ('osm-mosquees-w532436451',                                     'osm-mosquees-w532436450',                  false);

do $do$
declare r record; k uuid; d uuid; dn text; dw text;
begin
  if (select count(*) from public.establishments where status = 'published') < 1000 then return; end if; -- base de test
  for r in select * from dup loop
    select id into k from public.establishments where slug = r.keep_slug and status = 'published';
    select id, name, website into d, dn, dw from public.establishments where slug = r.drop_slug and status = 'published';
    if k is null or d is null then raise exception 'doublon introuvable : % / %', r.keep_slug, r.drop_slug; end if;
    if r.copy_website then update public.establishments set website = coalesce(website, dw) where id = k; end if;
    update public.photos set establishment_id = k, is_primary = false where establishment_id = d;
    update public.favorites f set establishment_id = k where establishment_id = d
      and not exists (select 1 from public.favorites g where g.establishment_id = k and g.user_id = f.user_id);
    update public.establishments set status = 'archived', updated_at = now() where id = d;
    insert into public.audit_log (action, entity, entity_id, diff)
    values ('duplicate_archived', 'establishments', d::text, jsonb_build_object('kept', k, 'name', dn));
  end loop;

  update public.establishments set phone = '+221 33 836 59 59', phone_source = null, updated_at = now()
  where name = 'Polyclinique Louis Pasteur La Référence' and status = 'published' and phone = '+221 33 839 92 00';
end $do$;
