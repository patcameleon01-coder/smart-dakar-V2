-- Écoles catholiques, daaras / écoles franco-arabes / instituts islamiques (région de Dakar).
-- Règle : une fiche n'est publiée que si deux sources indépendantes concordent (08/12/2026) :
--   Google Maps (fiche publique) ET OpenStreetMap (même nom, < 250 m), ou
--   Google Maps / OpenStreetMap ET la liste des établissements de l'ODEC de Dakar publiée avec les résultats du bac (PressAfrik, juillet 2024).
-- Les ~400 autres candidats repérés sur Google Maps seul restent hors ligne en attendant une seconde source.
insert into public.sources (name, url, trust_level, consulted_on)
select 'PressAfrik — classement des établissements de l''ODEC de Dakar au bac 2024', 'https://www.pressafrik.com/Bac-2024-performance-remarquable-dans-les-etablissements-catholiques-de-Dakar-avec-un-taux-de-reussite-de-94_a275828.html', 3, date '2026-12-08'
where not exists (select 1 from public.sources where url like 'https://www.pressafrik.com/Bac-2024-performance-remarquable%');

insert into public.categories (slug, parent_id, icon, sort_order, name_fr, name_en)
select v.slug, p.id, 'graduation-cap', v.ord, v.fr, v.en from public.categories p,
  (values ('ecoles-catholiques', 2, 'Écoles catholiques', 'Catholic schools'),
          ('ecoles-coraniques', 3, 'Daaras, écoles franco-arabes et instituts islamiques', 'Quranic schools (daaras), Franco-Arabic schools & Islamic institutes')) v(slug, ord, fr, en)
where p.slug = 'education'
on conflict (slug) do nothing;

with v(name, cat, lat, lng, odec, fr, en) as (values
 ('Institution Notre-Dame', 'ecoles-catholiques', 14.66442, -17.43989, true, 'Établissement catholique du Plateau, membre de l''Office diocésain de l''enseignement catholique (ODEC) de Dakar.', 'Catholic school in Plateau, part of the Dakar Diocesan Catholic Education Office (ODEC).'),
 ('Institution Sainte-Jeanne-d''Arc', 'ecoles-catholiques', 14.66541, -17.43676, true, 'Établissement catholique du Plateau, membre de l''ODEC de Dakar.', 'Catholic school in Plateau, part of Dakar''s ODEC.'),
 ('Institution Immaculée Conception', 'ecoles-catholiques', 14.67212, -17.42864, true, 'Établissement catholique de Dakar, membre de l''ODEC de Dakar.', 'Catholic school in Dakar, part of Dakar''s ODEC.'),
 ('Collège Notre-Dame du Liban', 'ecoles-catholiques', 14.72834, -17.44913, true, 'Établissement catholique, membre de l''ODEC de Dakar.', 'Catholic school, part of Dakar''s ODEC.'),
 ('Cours Sainte-Marie de Hann', 'ecoles-catholiques', 14.73268, -17.43571, true, 'Établissement catholique de Hann, membre de l''ODEC de Dakar.', 'Catholic school in Hann, part of Dakar''s ODEC.'),
 ('Collège Cardinal Hyacinthe Thiandoum', 'ecoles-catholiques', 14.74121, -17.45271, true, 'Établissement catholique de Grand Yoff, membre de l''ODEC de Dakar.', 'Catholic school in Grand Yoff, part of Dakar''s ODEC.'),
 ('Institution Saint-Louis-Marie-Grignion', 'ecoles-catholiques', 14.79466, -17.33098, true, 'Établissement catholique de Malika, membre de l''ODEC de Dakar.', 'Catholic school in Malika, part of Dakar''s ODEC.'),
 ('Complexe scolaire des Pères Maristes', 'ecoles-catholiques', 14.76444, -17.23036, true, 'Établissement catholique à Ndiakhirate, membre de l''ODEC de Dakar.', 'Catholic school in Ndiakhirate, part of Dakar''s ODEC.'),
 ('Groupe scolaire Saint-Pierre', 'ecoles-catholiques', 14.70190, -17.45197, true, 'Établissement catholique, membre de l''ODEC de Dakar (collège Saint-Pierre).', 'Catholic school, part of Dakar''s ODEC (Collège Saint-Pierre).'),
 ('École Sainte-Thérèse', 'ecoles-catholiques', 14.70194, -17.45253, false, 'École catholique.', 'Catholic school.'),
 ('École Sainte-Bernadette', 'ecoles-catholiques', 14.70998, -17.46463, false, 'École catholique.', 'Catholic school.'),
 ('École Notre-Dame du Cap-Vert', 'ecoles-catholiques', 14.74794, -17.40099, false, 'École catholique de Pikine, près de la paroisse Notre-Dame du Cap-Vert.', 'Catholic school in Pikine, near Notre-Dame du Cap-Vert parish.'),
 ('Daara de Malika', 'ecoles-coraniques', 14.79043, -17.32828, false, 'École coranique (daara).', 'Quranic school (daara).'),
 ('Lycée franco-arabe Fadilou Mbacké', 'ecoles-coraniques', 14.69987, -17.45953, false, 'Lycée franco-arabe.', 'Franco-Arabic high school.'),
 ('École franco-arabe Kawsara Laye', 'ecoles-coraniques', 14.76712, -17.42899, false, 'École franco-arabe.', 'Franco-Arabic school.'),
 ('École franco-arabe Malick Ibnou Anass', 'ecoles-coraniques', 14.77168, -17.30983, false, 'École franco-arabe.', 'Franco-Arabic school.'),
 ('École franco-arabe Darous Salam', 'ecoles-coraniques', 14.70866, -17.45559, false, 'École franco-arabe et coranique.', 'Franco-Arabic and Quranic school.'),
 ('École franco-arabe Mouhamadou Baba Touré', 'ecoles-coraniques', 14.70427, -17.44767, false, 'École franco-arabe.', 'Franco-Arabic school.'),
 ('École franco-arabe Sabilou Nadiaty', 'ecoles-coraniques', 14.77081, -17.38166, false, 'École privée franco-arabe.', 'Private Franco-Arabic school.'),
 ('École franco-arabe Ar-Radja', 'ecoles-coraniques', 14.76663, -17.30831, false, 'École privée franco-arabe.', 'Private Franco-Arabic school.'),
 ('Institut islamique de Dakar', 'ecoles-coraniques', 14.67864, -17.44338, false, 'Institut islamique.', 'Islamic institute.'))
insert into public.establishments (slug, name, category_id, lat, lng, geo_precision, commune, description_fr, description_en, status, verification, trust, source_id)
select trim(both '-' from regexp_replace(public.norm_text(v.name), '[^a-z0-9]+', '-', 'g')), v.name, c.id, v.lat, v.lng, 'exact', public.commune_at(v.lat, v.lng),
  v.fr || case when v.odec then ' Position : Google Maps et OpenStreetMap ; appartenance à l''ODEC : liste publiée avec les résultats du bac 2024.' else ' Fiche confirmée par deux sources (Google Maps et OpenStreetMap, 08/12/2026).' end,
  v.en || case when v.odec then ' Location: Google Maps and OpenStreetMap; ODEC membership: list published with 2024 exam results.' else ' Listing confirmed by two sources (Google Maps and OpenStreetMap, 08/12/2026).' end,
  'published', 'unverified', 'community',
  case when v.odec then (select id from public.sources where url like 'https://www.pressafrik.com/Bac-2024-performance-remarquable%' limit 1)
       else (select id from public.sources where name ilike 'Google Maps%' limit 1) end
from v join public.categories c on c.slug = v.cat
where not exists (select 1 from public.establishments e where public.norm_text(e.name) = public.norm_text(v.name));

-- Précision de la provenance des positions (appliqué le 08/12/2026).
update public.establishments set
 description_fr = replace(description_fr, 'Position : Google Maps et OpenStreetMap', case when name = 'Collège Notre-Dame du Liban' then 'Position : OpenStreetMap' else 'Position : Google Maps' end),
 description_en = replace(description_en, 'Location: Google Maps and OpenStreetMap', case when name = 'Collège Notre-Dame du Liban' then 'Location: OpenStreetMap' else 'Location: Google Maps' end)
where name in ('Institution Immaculée Conception', 'Collège Cardinal Hyacinthe Thiandoum', 'Institution Saint-Louis-Marie-Grignion', 'Complexe scolaire des Pères Maristes', 'Collège Notre-Dame du Liban') and status = 'published';
