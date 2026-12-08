-- Les organisations (ONU, UNICEF, Banque mondiale…) quittent « Services au quotidien » pour « Administration » :
-- nouvelle rubrique « Organisations internationales et ONU » ; l'ANPEJ (agence publique) rejoint « Emploi et insertion des jeunes ».
insert into public.categories (slug, parent_id, icon, sort_order, name_fr, name_en)
select 'organisations-internationales', id, 'globe', 10, 'Organisations internationales et ONU', 'International organisations & UN' from public.categories where slug = 'administration'
on conflict (slug) do nothing;

update public.establishments e set category_id = (select id from public.categories where slug = 'organisations-internationales')
where e.category_id = (select id from public.categories where slug = 'services')
  and e.name in ('Banque mondiale — Bureau de Dakar', 'Bureau du Coordonnateur résident des Nations Unies', 'FAO Sénégal',
                 'OIM — Organisation Internationale pour les Migrations', 'OMS — Organisation Mondiale de la Santé', 'ONU Femmes Sénégal',
                 'PNUD Sénégal', 'UNICEF Sénégal', 'UNODC Sénégal');

update public.establishments e set category_id = (select id from public.categories where slug = 'emploi-insertion')
where e.category_id = (select id from public.categories where slug = 'services')
  and e.name = 'ANPEJ — Agence Nationale pour la Promotion de l''Emploi des Jeunes';
