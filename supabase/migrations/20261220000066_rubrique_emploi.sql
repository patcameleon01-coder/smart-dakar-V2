-- Rubrique « Emploi et carrières » : regroupe les catégories utiles à qui cherche du travail.
-- Parents d'origine (pour revenir en arrière) : centres-appel, recrutement → services ; emploi-insertion → administration.
-- formation-pro reste sous education (demande du 20/12/2026).
insert into public.categories (slug, icon, sort_order, name_fr, name_en)
values ('emploi', 'briefcase', 60, 'Emploi et carrières', 'Jobs & careers')
on conflict (slug) do update set icon = excluded.icon, sort_order = excluded.sort_order, name_fr = excluded.name_fr, name_en = excluded.name_en;

-- Les rubriques suivantes se décalent d'un rang (éducation, tourisme, prière, logement, transport, sécurité).
update public.categories set sort_order = sort_order + 10
where parent_id is null and slug in ('education','tourisme','lieux-de-priere','logement','transport','securite') and sort_order < 120;

update public.categories c set parent_id = p.id
from public.categories p
where p.slug = 'emploi' and c.slug in ('centres-appel','recrutement','emploi-insertion');
