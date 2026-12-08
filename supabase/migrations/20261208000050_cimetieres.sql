-- Cimetières de la région de Dakar (musulmans, chrétiens, municipaux).
-- Positions : OpenStreetMap (landuse=cemetery, tags religion) recoupé avec les fiches publiques Google Maps (08/12/2026).
-- Statut municipal et ouverture : Le Soleil, entretien avec le directeur des services techniques de la Ville de Dakar (juin 2025) :
-- quatre cimetières de la Ville, deux en service (Saint-Lazare de Béthanie, Bakhiya de Yoff), deux fermés (Bel-Air, Abattoirs/Soumbédioune, fermé depuis 1974).
insert into public.sources (name, url, trust_level, consulted_on)
select 'Le Soleil — gestion des cimetières de la Ville de Dakar (juin 2025)', 'https://lesoleil.sn/actualites/societe-fait-divers/nous-allons-vers-lutilisation-de-steles-uniformes-dans-les-cimetieres/', 3, date '2026-12-08'
where not exists (select 1 from public.sources where url = 'https://lesoleil.sn/actualites/societe-fait-divers/nous-allons-vers-lutilisation-de-steles-uniformes-dans-les-cimetieres/');

insert into public.categories (slug, parent_id, icon, sort_order, name_fr, name_en)
select 'cimetieres', id, 'place-of-worship', 4, 'Cimetières (musulmans, chrétiens, municipaux)', 'Cemeteries (Muslim, Christian, municipal)' from public.categories where slug = 'lieux-de-priere'
on conflict (slug) do nothing;

with src as (select id from public.sources where name ilike '%openstreetmap%' order by created_at limit 1),
cat as (select id from public.categories where slug = 'cimetieres'),
v(name, lat, lng, fr, en, municipal) as (values
 ('Cimetière musulman de Yoff (Bakhiya)', 14.75760, -17.45659, 'Cimetière musulman de la Ville de Dakar, en service. Aussi appelé cimetière de Bakhiya, dans la cité Djily Mbaye.', 'Muslim cemetery run by the City of Dakar, in use. Also called Bakhiya cemetery, in the Djily Mbaye estate.', true),
 ('Cimetière catholique Saint-Lazare de Béthanie', 14.72883, -17.47425, 'Cimetière catholique de la Ville de Dakar, en service.', 'Catholic cemetery run by the City of Dakar, in use.', true),
 ('Cimetière de Bel-Air', 14.70019, -17.42412, 'Cimetière chrétien de la Ville de Dakar, l''un des plus anciens de la ville, fermé aux nouvelles inhumations. Il abrite un carré militaire.', 'Christian cemetery run by the City of Dakar, one of the oldest in the city, closed to new burials. It includes a military plot.', true),
 ('Cimetière des Abattoirs (Soumbédioune)', 14.67515, -17.45617, 'Cimetière musulman historique de la Ville de Dakar sur la corniche de Soumbédioune, fermé aux inhumations depuis 1974.', 'Historic Muslim cemetery run by the City of Dakar on the Soumbédioune cliffs, closed to burials since 1974.', true),
 ('Cimetière musulman de Ouakam', 14.72192, -17.49301, 'Cimetière musulman.', 'Muslim cemetery.', false),
 ('Cimetière de Ngor', 14.74978, -17.51464, 'Cimetière musulman du village de Ngor.', 'Muslim cemetery of Ngor village.', false),
 ('Cimetière de Cambérène', 14.77017, -17.42591, 'Cimetière de Cambérène.', 'Cambérène cemetery.', false),
 ('Cimetière Mbelelane (Yoff)', 14.75979, -17.47745, 'Cimetière musulman de Yoff, route de l''Aéroport.', 'Muslim cemetery in Yoff, airport road.', false),
 ('Cimetière de Yoff Layène', 14.76078, -17.46861, 'Cimetière musulman de Yoff Layène.', 'Muslim cemetery in Yoff Layène.', false),
 ('Cimetière musulman de Hann', 14.72645, -17.42814, 'Cimetière musulman de Hann.', 'Muslim cemetery in Hann.', false),
 ('Cimetière de Hann Village', 14.72108, -17.43779, 'Cimetière de Hann Village.', 'Hann Village cemetery.', false),
 ('Cimetière musulman de Pikine', 14.75587, -17.40001, 'Cimetière musulman de Pikine.', 'Muslim cemetery in Pikine.', false),
 ('Cimetière de Thiaroye', 14.76213, -17.38084, 'Cimetière de Thiaroye.', 'Thiaroye cemetery.', false),
 ('Cimetière militaire de Thiaroye', 14.74617, -17.37397, 'Cimetière militaire de Thiaroye.', 'Thiaroye military cemetery.', false),
 ('Cimetière musulman de Diamaguène', 14.75146, -17.35612, 'Cimetière musulman de Diamaguène, aussi appelé cimetière de Diamaguène Fora.', 'Muslim cemetery in Diamaguène, also called Diamaguène Fora cemetery.', false),
 ('Cimetière du Joola', 14.75050, -17.33141, 'Cimetière du Joola.', 'Joola cemetery.', false),
 ('Cimetière de Malika', 14.79543, -17.33614, 'Cimetière de Malika.', 'Malika cemetery.', false),
 ('Cimetière de Keur Massar Village', 14.78456, -17.30629, 'Cimetière de Keur Massar Village.', 'Keur Massar Village cemetery.', false),
 ('Cimetière de Grand Mbao', 14.73117, -17.31681, 'Cimetière de Grand Mbao.', 'Grand Mbao cemetery.', false),
 ('Cimetière Yeumbeul Layène', 14.77008, -17.35930, 'Cimetière de Yeumbeul Layène.', 'Yeumbeul Layène cemetery.', false),
 ('Cimetière Yeumbeul Thierno Ndiaye', 14.76561, -17.36683, 'Cimetière de Yeumbeul Thierno Ndiaye.', 'Yeumbeul Thierno Ndiaye cemetery.', false),
 ('Cimetière de Boune', 14.76574, -17.33716, 'Cimetière de Boune.', 'Boune cemetery.', false),
 ('Cimetière musulman de Tivaouane Peulh', 14.81098, -17.27783, 'Cimetière musulman de Tivaouane Peulh.', 'Muslim cemetery in Tivaouane Peulh.', false),
 ('Cimetière catholique de Niaga', 14.81162, -17.25898, 'Cimetière catholique.', 'Catholic cemetery.', false),
 ('Cimetière de Thiawlène (Rufisque)', 14.70564, -17.25676, 'Cimetière musulman de Thiawlène.', 'Muslim cemetery in Thiawlène.', false),
 ('Cimetière de Bargny', 14.69896, -17.22508, 'Cimetière musulman de Bargny.', 'Muslim cemetery in Bargny.', false))
insert into public.establishments (slug, name, category_id, lat, lng, geo_precision, commune, description_fr, description_en, status, verification, trust, source_id)
select trim(both '-' from regexp_replace(public.norm_text(v.name), '[^a-z0-9]+', '-', 'g')), v.name, cat.id, v.lat, v.lng, 'exact', public.commune_at(v.lat, v.lng),
       v.fr, v.en, 'published', 'unverified', 'community',
       case when v.municipal then (select id from public.sources where url = 'https://lesoleil.sn/actualites/societe-fait-divers/nous-allons-vers-lutilisation-de-steles-uniformes-dans-les-cimetieres/') else src.id end
from v, cat, src
where not exists (select 1 from public.establishments e where public.norm_text(e.name) = public.norm_text(v.name));

