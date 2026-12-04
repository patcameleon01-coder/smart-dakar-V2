-- Mairies : particularités sourcées (Vie-Publique.sn, tableau « Communes de la région de Dakar », consulté le 3 décembre 2026) :
-- maire en fonction et population (RGPH 2023) de chaque commune. Une mairie n'est rattachée à une commune que si son nom la
-- désigne ET que sa position est dans cette commune (ou dans la ville qui la contient) ; annexes et centres d'état civil :
-- rattachement seulement, sans maire.
alter table public.communes add column if not exists mayor text, add column if not exists population_2023 int,
  add column if not exists facts_url text, add column if not exists facts_checked_on date;

update public.communes c set mayor = v.m, population_2023 = v.p, facts_url = v.u, facts_checked_on = date '2026-12-03'
from (values
  ('Bambilor', 'Ndiagne DIOP', 61100, 'https://www.vie-publique.sn/collectivites-territoriales/communes/bambilor'),
  ('Bargny', 'Djibril FAYE', 69242, 'https://www.vie-publique.sn/collectivites-territoriales/communes/bargny'),
  ('Biscuiterie', 'Djibril WADE', 74025, 'https://www.vie-publique.sn/collectivites-territoriales/communes/biscuiterie'),
  ('Cambérène', 'DOUNE Pathé MBENGUE', 71432, 'https://www.vie-publique.sn/collectivites-territoriales/communes/camberene'),
  ('Dakar', null, null, 'https://www.vie-publique.sn/collectivites-territoriales/communes/dakar'),
  ('Dakar-Plateau', 'Alioune NDOYE', 34951, 'https://www.vie-publique.sn/collectivites-territoriales/communes/dakar-plateau'),
  ('Dalifort', 'Mamadou MBENGUE', 39096, 'https://www.vie-publique.sn/collectivites-territoriales/communes/dalifort'),
  ('Diamagueune-Sicap Mbao', 'Cheikh Aliou BEYE', 139376, 'https://www.vie-publique.sn/collectivites-territoriales/communes/diamagueune-sicap-mbao'),
  ('Diamniadio', 'Mamadou Moulaï GUEYE', 47759, 'https://www.vie-publique.sn/collectivites-territoriales/communes/diamniadio'),
  ('Dieuppeul-Derklé', 'Cheikh GUEYE', 38725, 'https://www.vie-publique.sn/collectivites-territoriales/communes/dieuppeul-derkle'),
  ('Djidah Thiaroye Kao', 'Mamadou GUEYE', 100128, 'https://www.vie-publique.sn/collectivites-territoriales/communes/djidah-thiaroye-kao'),
  ('Fann-Point E-Amitié', 'Palla SAMB', 20115, 'https://www.vie-publique.sn/collectivites-territoriales/communes/fann-point-e-amitie'),
  ('Golf Sud', 'Khadija Maecor DIOUF', 114069, 'https://www.vie-publique.sn/collectivites-territoriales/communes/golf-sud'),
  ('Gorée', 'Augustin SENGHOR', 1691, 'https://www.vie-publique.sn/collectivites-territoriales/communes/goree'),
  ('Grand Dakar', 'Jean Baptiste DIOUF', 47334, 'https://www.vie-publique.sn/collectivites-territoriales/communes/grand-dakar'),
  ('Grand Yoff', 'Madiop DIOP', 186775, 'https://www.vie-publique.sn/collectivites-territoriales/communes/grand-yoff'),
  ('Guédiawaye', 'AHMED AIDARA', null, 'https://www.vie-publique.sn/collectivites-territoriales/communes/guediawaye'),
  ('Gueule Tapée-Fass-Colobane', 'Abdoul Aziz PAYE', 59227, 'https://www.vie-publique.sn/collectivites-territoriales/communes/gueule-tapee-fass-colobane'),
  ('Guinaw Rail Nord', 'Waldiodio Ndiaye', 30303, 'https://www.vie-publique.sn/collectivites-territoriales/communes/guinaw-rail-nord'),
  ('Guinaw Rail Sud', 'Abdoulaye DIOP', 40185, 'https://www.vie-publique.sn/collectivites-territoriales/communes/guinaw-rail-sud'),
  ('H.L.M', 'Moustapha DIOP', 42975, 'https://www.vie-publique.sn/collectivites-territoriales/communes/h-l-m'),
  ('Hann-Bel Air', 'Babacar MBENGUE', 86908, 'https://www.vie-publique.sn/collectivites-territoriales/communes/hann-bel-air'),
  ('Jaxaay-Parcelles', 'Abdoul Aziz DIANE', 71036, 'https://www.vie-publique.sn/collectivites-territoriales/communes/jaxaay-parcelles'),
  ('Keur Massar Nord', 'Amadou SARR', 224765, 'https://www.vie-publique.sn/collectivites-territoriales/communes/keur-massar-nord'),
  ('Keur Massar Sud', 'Mamadou DIATTA', 105362, 'https://www.vie-publique.sn/collectivites-territoriales/communes/keur-massar-sud'),
  ('Malika', 'Momar Talla GADIAGA', 56707, 'https://www.vie-publique.sn/collectivites-territoriales/communes/malika'),
  ('Mbao', 'Abdou Karim SALL', 149456, 'https://www.vie-publique.sn/collectivites-territoriales/communes/mbao'),
  ('Médina', 'Ahmadou Bamba FALL', 82544, 'https://www.vie-publique.sn/collectivites-territoriales/communes/medina'),
  ('Médina Gounass', 'Baïdi BA', 36588, 'https://www.vie-publique.sn/collectivites-territoriales/communes/medina-gounass-guediawaye'),
  ('Mermoz-Sacré Cœur', 'Alioune TALL', 38598, 'https://www.vie-publique.sn/collectivites-territoriales/communes/mermoz-sacre-coeur'),
  ('Ndiarème Limamoulaye', 'Dr Mor Woré GUEYE', 36024, 'https://www.vie-publique.sn/collectivites-territoriales/communes/ndiareme-limamoulaye'),
  ('Ngor', 'Magueye NDIAYE', 17706, 'https://www.vie-publique.sn/collectivites-territoriales/communes/ngor'),
  ('Ouakam', 'Abdou Aziz GUEYE', 100541, 'https://www.vie-publique.sn/collectivites-territoriales/communes/ouakam'),
  ('Parcelles Assainies', 'Aboubacar Djiamil SANE', 167671, 'https://www.vie-publique.sn/collectivites-territoriales/communes/parcelles-assainies'),
  ('Patte D''Oie', 'Maimouna DIEYE', 46821, 'https://www.vie-publique.sn/collectivites-territoriales/communes/patte-d-oie'),
  ('Pikine', 'Abdoulaye TIMBO', null, 'https://www.vie-publique.sn/collectivites-territoriales/communes/pikine'),
  ('Pikine Est', 'Issakha K.A DIOP', 32717, 'https://www.vie-publique.sn/collectivites-territoriales/communes/pikine-est'),
  ('Pikine Nord', 'Amadou DIARRA', 49088, 'https://www.vie-publique.sn/collectivites-territoriales/communes/pikine-nord'),
  ('Pikine Ouest', 'Cheikh DIOP', 57240, 'https://www.vie-publique.sn/collectivites-territoriales/communes/pikine-ouest'),
  ('Rufisque', 'Dr Omar CISSE', null, 'https://www.vie-publique.sn/collectivites-territoriales/communes/rufisque'),
  ('Rufisque Est', 'Elimane SAKHO SEMBENE', 84754, 'https://www.vie-publique.sn/collectivites-territoriales/communes/rufisque-est'),
  ('Rufisque Nord', 'Assane KASSE', 126253, 'https://www.vie-publique.sn/collectivites-territoriales/communes/rufisque-nord'),
  ('Rufisque Ouest', 'Alioune MAR', 84452, 'https://www.vie-publique.sn/collectivites-territoriales/communes/rufisque-ouest'),
  ('Sam Notaire', 'Aminata KANTE', 80566, 'https://www.vie-publique.sn/collectivites-territoriales/communes/sam-notaire'),
  ('Sangalkam', 'Alpha Bocar khouma', 110958, 'https://www.vie-publique.sn/collectivites-territoriales/communes/sangalkam'),
  ('Sébikotane', 'Alioune POUYE', 42839, 'https://www.vie-publique.sn/collectivites-territoriales/communes/sebikotane'),
  ('Sendou', 'Arona NDOYE', 4045, 'https://www.vie-publique.sn/collectivites-territoriales/communes/sendou'),
  ('Sicap-Liberté', 'Souleymane CAMARA', 41079, 'https://www.vie-publique.sn/collectivites-territoriales/communes/sicap-liberte'),
  ('Thiaroye Gare', 'Mbaye SENE', 25037, 'https://www.vie-publique.sn/collectivites-territoriales/communes/thiaroye-gare'),
  ('Thiaroye sur Mer', 'El Mamadou NDIAYE', 61079, 'https://www.vie-publique.sn/collectivites-territoriales/communes/thiaroye-sur-mer'),
  ('Tivaouane Peulh-Niagha', 'Momar Sokhna DIOP', 152043, 'https://www.vie-publique.sn/collectivites-territoriales/communes/tivaouane-peulh-niagha'),
  ('Tivaouane-Diacksao', 'Moussa FALL', 40892, 'https://www.vie-publique.sn/collectivites-territoriales/communes/tivaouane-diacksao'),
  ('Wakhinane Nimzatt', 'Racine TALLA', 105461, 'https://www.vie-publique.sn/collectivites-territoriales/communes/wakhinane-nimzatt'),
  ('Yenne', 'Massamba MBENGUE', 34892, 'https://www.vie-publique.sn/collectivites-territoriales/communes/yenne'),
  ('Yeumbeul Nord', 'Babacar NDAO', 204375, 'https://www.vie-publique.sn/collectivites-territoriales/communes/yeumbeul-nord'),
  ('Yeumbeul Sud', 'Modou Bara GAYE', 108069, 'https://www.vie-publique.sn/collectivites-territoriales/communes/yeumbeul-sud'),
  ('Yoff', 'Seydina Issa SAMB', 119351, 'https://www.vie-publique.sn/collectivites-territoriales/communes/yoff')
) v(n, m, p, u)
where place_key(c.name) = place_key(v.n);

create or replace function public.enrich_mairies() returns int
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  with m as (
    select e.id, e.name, e.commune ecom,
           (e.name ~* '(annexe|etat[- ]?civil|état[- ]?civil|centre secondaire)') annexe,
           trim(regexp_replace(e.name, '^\s*(annexe\s+)?(mairie|h[oô]tel\s+de\s+ville|commune)\s*(\(.*?\))?\s*(—|-|de la|de l''|des|du|de|d'')?\s*', '', 'i')) rest
    from establishments e join categories k on k.id = e.category_id
    where k.slug = 'mairies' and e.status = 'published'
  ), best as (
    select m.*, c.name cname, c.department, c.mayor, c.population_2023, c.facts_url,
           0 s_unused
    from m cross join lateral (
      select c.* from communes c
      where (not m.annexe) or c.name = m.ecom      -- annexe / état civil : commune lue sur la carte
      order by greatest(similarity(place_key(c.name), place_key(m.rest)), case when replace(place_key(c.name), ' ', '') = replace(place_key(m.rest), ' ', '') then 1 else 0 end) desc limit 1) c
  ), best2 as (
    select b0.*, case when b0.annexe then 1 else b0.s0 end s from (
      select b.*, greatest(similarity(place_key(b.cname), place_key(b.rest)), case when replace(place_key(b.cname), ' ', '') = replace(place_key(b.rest), ' ', '') then 1 else 0 end) s0
      from best b) b0
  )
  update establishments e set
    highlights = case when b.annexe then array['Service de la commune de ' || b.cname || ' (département de ' || b.department || ')']
                 else array_remove(array[
                   'Mairie de la commune de ' || b.cname || ' (département de ' || b.department || ')',
                   case when b.mayor is not null then 'Maire : ' || b.mayor end,
                   case when b.population_2023 is not null then 'Commune de ' || replace(to_char(b.population_2023, 'FM999,999,999'), ',', ' ') || ' habitants (recensement 2023)' end], null) end,
    highlights_source = 'Vie-Publique.sn, fiche de la commune ' || b.cname || ' (consulté le 3 décembre 2026) : ' || coalesce(b.facts_url, 'https://www.vie-publique.sn/collectivites-territoriales/regions/dakar'),
    description_fr = case when e.description_fr is null or e.description_fr ilike 'Donnée OpenStreetMap%'
                          then case when b.annexe then 'Service de la commune de ' || b.cname || ', département de ' || b.department || ', région de Dakar.'
                                    else 'Mairie de la commune de ' || b.cname || ', département de ' || b.department || ', région de Dakar.' end
                          else e.description_fr end
  from best2 b
  where b.id = e.id and b.s >= 0.5
    and (b.ecom = b.cname or b.cname in ('Dakar', 'Pikine', 'Guédiawaye', 'Rufisque') or b.ecom is null);
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.enrich_mairies() from public, anon, authenticated;

-- Appliqué en ligne le 3 décembre 2026 : select enrich_mairies(); (50 mairies et services d'état civil), puis corrections à la main :
-- « Ville de Dakar - Centre d'État-Civil Principal » → service de la Ville de Dakar ; « Etat Civil — Patte d'Oie » (position en
-- Grand Yoff, nom contradictoire) → rien ajouté ; « Mairie Tivaoune Peul » → Tivaouane Peulh-Niagha.
-- Pharmacies (BCEAO, « Liste des cliniques privées et pharmacies de référence de Dakar ») : adresse publiée ajoutée en
-- particularité pour 12 pharmacies au nom identique ; téléphone ajouté seulement s'il manquait (Pharmacie Mota) ; numéro
-- différent signalé comme « Autre numéro publié » (Guigon, du Guet).
-- Recherches Chrome (3 décembre 2026), appliquées en ligne :
-- * Mairies dont nom et position divergeaient, rattachées par source : Mairie de Baobab → Mermoz-Sacré Cœur (cité Sicap Baobab) ;
--   Dalifort-Foirail → Dalifort (mairiedalifort.sn : km 1 route de Cambérène, rue DF 72, lun.–ven. 8 h–17 h, +221 33 832 06 30) ;
--   Grand Mbao → Mbao ; Dieuppeul → Dieuppeul-Derklé ; Medina Gounass (+221 33 871 72 41, marchespublics.sn) ; Commune de Jaxaay → Jaxaay-Parcelles.
--   Non résolues : Mairie Hamo5, Etat Civil — Patte d'Oie.
-- * Ministères (sites officiels) : Économie-Finances (finances.gouv.sn/contact : rue René Ndiaye x av. Carde, +221 33 889 21 00,
--   lun.–ven. 8 h–17 h) ; Fonction publique (fonctionpublique.gouv.sn : 52 rue Vincens x Abdou Karim Bourgi, +221 33 839 66 00).
-- * Pharmacies BCEAO complémentaires : Aimé Césaire et Demba Koïta (ouvertes 24 h/24, 7 j/7), Mandela, Touba (Cité Bellevue).
-- Recherches Chrome, 2e passe (3 décembre 2026), appliquées en ligne :
-- * Impôts (DGID, https://www.dgid.sn/contact) : siège 31 rue de Thiong x Vincens, +221 33 889 20 02, lun.–ven. 8 h–17 h ;
--   CSF Rufisque route des HLM ; Allo DGID 78 831 11 11 / 78 851 11 11 sur les 5 fiches DGID.
-- * La Poste (carte officielle « Bureaux de Poste de Dakar », Google My Maps mid=1D0BsJWnpkEWSQuDxiG0EJq7eyUk, liée depuis
--   https://www.laposte.sn/trouver-un-bureau/) : 13 fiches rapprochées à moins de 250 m (nom officiel + repère + service client
--   33 839 34 34) ; 7 bureaux ajoutés (Ponty, Liberté, Grand Yoff, VDN-Nafa, Building administratif, Rufisque, Gorée), slugs *-laposte.

-- 3 déc. 2026 — banques (données appliquées en direct, sources officielles) :
--  * CBAO : 42 agences du localisateur officiel https://cbaobank.com/fr/trouver-une-agence
--    (fichier supabase/data/cbao_agences_dakar_2026-12-03.txt) ; 19 fiches existantes rapprochées
--    à ≤250 m enrichies (horaires, adresse, téléphone), 14 agences ajoutées (slug *-agence,
--    position du site officiel), 8 agences laissées de côté (fiche CBAO existante à 250–500 m :
--    Siège, Indépendance, Jaurès, Malick Sy, Peytavin, Clair de Lune, Yoff Apecsy, Pikine 1).
--  * Société Générale Sénégal : 17 fiches mises à jour (adresse, téléphone) d'après
--    https://societegenerale.sn/fr/locations-details/agences-de-dakar/ — la page ne donne pas
--    de coordonnées, donc aucune agence ajoutée (Lamine Guèye, Point E, Sicap Baobabs,
--    Zone industrielle, Autoport, Centenaire restent à positionner).
--  * Banque Atlantique : siège et agence Almadies mis à jour d'après
--    https://www.banqueatlantique.net/sen/reseau-dagences/ (liste sans coordonnées ; les autres
--    agences officielles ne correspondent pas avec certitude aux fiches existantes).
--  * Ecobank : localisateur officiel (ecobank.com/sn/.../locator) à carte dynamique, coordonnées
--    non lisibles ; rien modifié.
--  * Crédit Mutuel du Sénégal : 7 fiches (Cité Millionnaire, Guédiawaye, Hann Maristes 1, Ouakam,
--    Keur Massar, Diamniadio, Bargny) mises à jour d'après le fichier officiel du localisateur
--    (cms.sn, plugin Super Store Finder) ; ses coordonnées sont arrondies à 0,01° (~1 km) et parfois
--    fausses, donc non utilisées.
--  * SUNU Bank (ex-BICIS) : carte officielle hors service (widget Elfsight « APP_VIEWS_LIMIT_REACHED »).
--  * Gendarmerie : gendarmerie.sn ne publie pas de liste des brigades avec adresses/téléphones.
--  * BOA-Sénégal : 12 fiches mises à jour d'après le PDF officiel « Réseau d'agences »
--    (https://www.boasenegal.com/wp-content/uploads/2025/10/Reseau-BOA-SN.pdf, sans coordonnées).
--  * Orabank : siège et Almadies mis à jour ; agences HLM et Soprim ajoutées (positions du site
--    officiel). Positions ZI, Sacré-Cœur 3 et Pikine non reprises (erronées sur le site).
--  * PAMECAS : 37 points de la région de Dakar (fichier supabase/data/pamecas_points_dakar_2026-12-03.txt,
--    tiré de window.PM_AGENCES sur https://pamecas.sn/listes_agences.php) ; 14 fiches mises à jour,
--    18 ajoutées. Points écartés car coordonnées en double sur le site : Fass, Route de Boune,
--    Sangalkam, Yène.
--  * Doublons : les 8 agences CBAO mises de côté sont distinctes des fiches voisines (déjà rattachées
--    à d'autres agences) ; 7 ajoutées, et « CBAO Groupe Attijariwafa Bank » (1, place de
--    l'Indépendance) devient le siège avec la position officielle. « SGBS — agence Almadies »
--    (route de la Corniche) archivée : une seule agence Almadies dans la liste officielle.
--  * Commissariats : 14 fiches enrichies (tous les numéros, repères) d'après la liste de
--    l'ambassade d'Autriche à Dakar (état avril 2016, mention « à vérifier ») ; téléphone du poste
--    de Gorée corrigé (33 821 48 24 ; l'ancien numéro était celui de Yeumbeul) ;
--    « Commissariat de Wakhinane Nimzatt » archivé (doublon à 49 m du commissariat de Guédiawaye).
--  * DGID : 4 centres ajoutés (CME 1-2, CSF Grand-Dakar, CSF Pikine aux positions précises de la
--    carte officielle https://www.dgid.sn/contact ; CSF Dakar-Liberté à la position OpenStreetMap).
--    Les autres CSF de la carte officielle ont des positions arrondies (~100 m à 1 km) ou fausses
--    (Parcelles Assainies placé aux Almadies) : non ajoutés.
--  * Pharmacies : horaires réglementaires lundi–samedi 08:00–23:00 (weekday 1..6) ajoutés aux
--    ~270 pharmacies publiées sans horaires (hors 24 h/24), hours_source = 'reglementaire',
--    d'après l'arrêté n° 034185 du 26 octobre 2026 (ARP / ministère de la Santé, art. 3) :
--    https://arp.sn/publications/arrete-n-034185-du-26-octobre-2026-fixant-les-conditions-d-organisation-des-services-de-garde-des-officines-de-pharmacie
--    Gardes : l'arrêté confie le calendrier à l'Ordre des pharmaciens (art. 2) ; aucun calendrier
--    Dakar publié en ligne par l'Ordre ou le SPPS trouvé (seulement des agrégateurs privés).
--  * Gardes (option choisie par Mabanza : reprise de Pharmanuit, source citée) :
--    - 17 pharmacies 24 h/24 (https://pharmanuit.com/pharmacie-24h-24-dakar/) : horaires 7j/7
--      00:00–23:59, hours_source 'pharmanuit', catégorie 'pharmacies-de-nuit' (18 au total) ;
--      8 fiches créées (slug *-pharmanuit).
--    - Gardes de la zone de Yoff (seule zone publiant un planning daté, APPZY) : 7 lignes
--      pharmacy_duty (source 'Pharmanuit — …'), lues dans data-garde-24h / data-dimanches.
--    - Mise à jour automatique : tâche planifiée chaque samedi 05:37 (Dakar), id trig_01V5ErC2k9eRwW63ao5iYKiD.
--  * Horaires structurés (hours_source 'officiel') : 50 fiches, 319 créneaux, convertis depuis les
--    horaires officiels déjà cités dans highlights (CBAO 39, Orabank 4, DGID 5, ministère, mairie).
--    Non convertis : La Poste (horaires du service client, pas des bureaux), PAMECAS (horaires du siège).
--  * Santé (3 déc. 2026, après-midi) : 125 pharmacies lues sur Pharmanuit (fichier
--    supabase/data/pharmanuit_pharmacies_2026-12-03.txt) : 17 téléphones ajoutés à des fiches existantes
--    (même nom à ≤300 m), 50 pharmacies créées (slug *-pharmanuit, horaires réglementaires).
--    Hôpital de Fann : 33 869 18 18 (page officielle) ; Albert Royer : 33 859 47 47 (annuaire, à confirmer).
--    Fiches santé avec téléphone : 61 % → 71 % (462 fiches).

-- Téléphones de cliniques (source : BCEAO, « List of private clinics and pharmacies reference in Dakar »,
-- https://www.bceao.int/sites/default/files/inline-files/Liste_medecins_A4.pdf) — 6 fiches, phone_source = BCEAO :
-- Clinique Internationale Madame Diouf Marie-Louise 33 824 44 21 ; La Croix Bleue 33 824 51 82 ; Clinique Ya-Sin 33 851 82 33 ;
-- Clinique Lansar 33 837 56 83 ; Clinique Ya Salam 33 823 67 63 ; Clinique de l'amitié 33 869 64 90.
-- Correspondances ambiguës écartées : Medic'Kane, du Plateau, Nest, du Golf.
-- Photos Wikimedia Commons (licences libres vérifiées, crédit en légende, moderation = accepted) — 7 fiches :
-- Jardin public de Rufisque (CC0), Village des tortues de Noflaye (CC BY-SA 4.0), Réserve botanique de Noflaye (CC BY-SA 4.0),
-- Stade Demba Diop (CC BY 3.0), Plage de la Pointe des Almadies (CC BY 2.0), Plage de Hann (CC0), Plage de Ouakam (CC BY 4.0).
-- Écartées : carte postale coloniale (Anse Bernard) et photos ne montrant pas le lieu.
-- Horaires des services de l'État (décret n° 96-677 du 7 août 1996 modifiant le décret n° 91-982 : lun.–ven. 8 h–13 h 30 et 14 h 30–17 h)
-- appliqués à 33 ministères/directions/inspections sans horaires, hours_source = 'reglementaire-admin' (agences, douanes, Assemblée, Palais exclus).
-- Descriptions anglaises : les 473 descriptions rédigées (hors notes d'import OpenStreetMap, déjà remplacées à l'affichage
-- par une phrase générée dans la langue choisie) ont désormais leur version description_en.
-- Modèles traduits par règle SQL (ambassades, mairies, agences bancaires, PAMECAS, Poste, Pharmanuit, Auchan, DGID) ;
-- 165 textes libres traduits un par un : supabase/data/description_en_2026-12-03.py.
-- Doublons fusionnés (03/12/2026, 24 fiches archivées) : la fiche la plus complète est gardée et récupère
-- téléphone/site/adresse/description/horaires (et photos si elle n'en avait pas) ; coordonnées OSM (bâtiment) reprises
-- pour Cathédrale du Souvenir africain, Mosquée de la Divinité, Massalikoul Djinane. Groupes : Cathédrale (3), Divinité,
-- Massalikoul Djinane, Mosquée de Gibraltar 1, BIS Grand Yoff/Médina/Plateau, CBAO Point E, Crédit du Sénégal Parcelles,
-- Ecobank HLM, PAMECAS Ouakam, UBA Plateau, SGBS Cambérène, Mairies Yoff/Grand Dakar/Pikine, CS Abdoul Aziz Sy Dabakh,
-- Pharmacie Lydior (Laty Dior), Village des tortues, Marché de Malika, École élémentaire Sangalkam, Oilibya Point E,
-- Station Total Gueule Tapée. Laissés en l'état (à vérifier) : CBAO Parcelles (3), Pharmacie Point E / du Point E,
-- AXA Assurance, Marché de Thiaroye, Police de Thiaroye, Mosquée Gueule Tapée.
-- 04/12/2026 :
--  * Redirections : 29 liens « duplicate_archived » ajoutés dans audit_log (fusions du 03/12, Auchan Virage,
--    Marché de Thiaroye, Centre de santé Dakar-Plateau) → resolve_slug ouvre la fiche conservée (48 au total).
--  * Doublons : « Marché de Thiaroye » (position approximative) archivé au profit de la fiche OSM a784584566 (renommée) ;
--    « CBAO — agence Parcelles Assainies » n4712003402 = agence Grand Médine (liste officielle CBAO : même
--    téléphone 33 855 87 60) → renommée, position officielle. Gardés distincts : Pharmacie Point E / du Point E
--    (adresses et téléphones différents, ~1 km), AXA (agences distinctes), Police de Thiaroye / Police Thiaroye
--    (~900 m, téléphones différents), CBAO n2449887381 (absente de la liste officielle, à vérifier).
--  * Communes : 146 fiches sans commune ou « Dakar » générique rattachées à leur commune par position
--    (limites OSM commune_boundaries ; contrôle : 92 % d'accord sur les fiches déjà renseignées).
--  * Positions : 8 des 31 positions trouvées via Google Maps remplacées par l'objet OpenStreetMap correspondant
--    (Palestine, BRT Petersen et Préfecture de Guédiawaye, Annette Mbaye, Commissariat du COUD, Commissariat du
--    Plateau, caserne BNSP, gare TER AIBD). Les 23 autres n'existent pas dans OSM (à décider).
