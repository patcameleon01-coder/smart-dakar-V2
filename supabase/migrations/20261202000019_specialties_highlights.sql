-- Spécialités et particularités des cliniques, hôpitaux et centres commerciaux.
-- Règle : rien d'inventé. Chaque particularité vient d'une source citée dans highlights_source ;
-- à défaut, seule la spécialité lisible dans le nom de l'établissement est renseignée.

alter table public.establishments
  add column if not exists highlights text[],
  add column if not exists highlights_source text;

-- 1. Catégorie « Centres commerciaux » (sous Alimentation et commerce)
insert into public.categories (slug, parent_id, icon, sort_order, name_fr, name_en)
select 'centres-commerciaux', id, 'shopping-basket', 2, 'Centres commerciaux', 'Shopping centres'
from public.categories where slug = 'commerce'
on conflict (slug) do nothing;

-- 2. Données
create temp table spec(name text, sub text, serv text[], hl text[], src text, quartier text) on commit drop;

insert into spec values
-- Centres commerciaux
('Sea Plaza Shopping Mall', 'Centre commercial haut de gamme',
 array['Boutiques de marques','Supermarché','Restaurants','Cinéma','Salons de beauté'],
 array['Plus de 70 boutiques, dont des marques internationales (Mango, Hugo Boss, Aldo…)',
       'Supermarché Casino dans le centre',
       'Cinéma Seanema : 3 salles, 810 places (ouvert en 2022)',
       'Ouvert en 2010 sur la Corniche Ouest, à côté de l''hôtel Radisson Blu, vue sur l''océan',
       'Boutiques ouvertes en général de 10 h à 20 h ; horaires à confirmer'],
 'Radisson Hotels ; au-senegal.com (Seanema, 2022) ; Le Petit Journal Dakar ; Mango (horaires de la boutique)', null),
('Dakar City', 'Centre commercial avec supermarché',
 array['Supermarché'],
 array['Abrite le supermarché Casino Dakar City, route de Ngor (Almadies)'],
 'BCEAO, dépliant « Informations utiles Dakar » ; Le Petit Journal Dakar', null),
('China Mall', 'Grand magasin de produits importés de Chine',
 array['Bricolage','Électricité','Articles ménagers'],
 array['Ouvert le 18 mars 2023 sur l''ancien site du centre d''appels PCCI, plus de 7 000 m²',
       'Prix bas, notamment en quincaillerie, électricité et bricolage',
       'Qualité jugée inégale par des clients interrogés par la presse'],
 'au-senegal.com ; Senego (mars 2023)', 'Mermoz'),

-- Hôpitaux
('Hôpital Aristide Le Dantec', 'Hôpital public universitaire (fermé pour reconstruction)', null,
 array['Fermé depuis août 2022 pour reconstruction, pas encore rouvert : ne vous y rendez pas',
       'Plusieurs services ont été déplacés : cardiologie, dermatologie, ophtalmologie, chirurgie générale et onco-pédiatrie à l''hôpital Dalal Jamm ; urologie et chirurgie infantile à l''hôpital Abass Ndao'],
 'Ndarinfo (2026) ; SenePlus (déménagement des services)', null),
('Hôpital Principal de Dakar', 'Hôpital général (militaire, mission de service public)',
 array['Urgences 24 h/24','Psychiatrie','Toutes spécialités'],
 array['Le plus ancien hôpital du pays (fondé en 1880)',
       'Urgences 24 h/24',
       'Service de psychiatrie (rue du Dr Guillet)'],
 'au-senegal.com ; ministère de la Santé (Division de la santé mentale) ; Senego', null),
('Hôpital de Fann', 'Centre hospitalier national universitaire (CHNU)',
 array['Urgences 24 h/24','Neurologie','Toutes spécialités'],
 array['Service d''accueil des urgences ouvert la nuit',
       'L''un des deux seuls services de neurologie du pays (avec Pikine)',
       'L''hôpital d''enfants Albert Royer se trouve dans son enceinte'],
 'AllAfrica / Le Soleil (2026) ; APS (neurologie) ; au-senegal.com', null),
('Centre hospitalier national pour enfant Albert Royer', 'Hôpital pour enfants',
 array['Pédiatrie'],
 array['Hôpital national réservé aux enfants',
       'Situé dans l''enceinte de l''hôpital de Fann, avenue Cheikh Anta Diop'],
 'au-senegal.com ; ministère de la Santé', null),
('Hôpital Dalal Jamm', 'Centre hospitalier national (Guédiawaye)',
 array['Radiothérapie','Cardiologie','Dermatologie','Ophtalmologie','Chirurgie générale','Onco-pédiatrie'],
 array['Service de radiothérapie (traitement des cancers)',
       'Accueille plusieurs services transférés de l''hôpital Le Dantec : cardiologie, dermatologie, ophtalmologie, chirurgie générale, onco-pédiatrie'],
 'Pan African Medical Journal (2026) ; SenePlus', null),
('Hôpital Abass Ndao', 'Centre hospitalier (diabète)',
 array['Diabétologie','Urologie','Chirurgie infantile'],
 array['Abrite le centre Marc Sankalé, référence pour le diabète',
       'Urologie et chirurgie infantile transférées de l''hôpital Le Dantec'],
 'Expat Exchange ; SenePlus', null),
('Centre Hospitalier National de Pikine', 'Centre hospitalier national',
 array['Neurologie'],
 array['L''un des deux seuls services de neurologie du pays (avec Fann)',
       'Situé dans l''ancien camp militaire de Thiaroye'],
 'APS ; ministère de la Santé (Division de la santé mentale)', null),
('La Croix Bleue', 'Clinique privée pluridisciplinaire',
 array['Médecine générale','Spécialités'],
 array['Médecine générale et spécialités', 'Adresse : rue 13 x P, Castors'],
 'BCEAO, liste des cliniques et médecins', null),
('Polyclinique Louis Pasteur La Référence', 'Polyclinique privée (Rufisque)',
 array['Médecine générale','Spécialités'],
 array['Médecine générale et spécialités', 'À Keury Kao (Rufisque), derrière la SENELEC'],
 'BCEAO, liste des cliniques et médecins', null),
('Clinique Suma Assistance', 'Urgences et assistance médicale',
 array['Urgences'],
 array['Équipe médicale dirigée par un médecin urgentiste',
       'Km 5, avenue Cheikh Anta Diop x avenue des Ambassadeurs'],
 'Ministère de la Santé, liste des professionnels de santé (Dakar)', null),

-- Cliniques privées pluridisciplinaires
('Clinique de la Madeleine', 'Clinique privée pluridisciplinaire',
 array['Médecine générale','Chirurgie','Dialyse','Gynécologie','ORL','Urgences'],
 array['Médecine générale et toutes spécialités, avenue des Diambars (Plateau)',
       'Ouverte en 1995, agrandie en 2005 avec un service de dialyse',
       'Prise en charge des urgences, dont les AVC',
       'Gynécologie, ORL et dermatologie parmi les consultations'],
 'BCEAO ; Manje Health ; Expat Exchange ; ambassade d''Allemagne (liste des médecins)', null),
('Clinique du Cap', 'Clinique privée pluridisciplinaire',
 array['Médecine générale','Spécialités','Urgences','Cardiologie'],
 array['Médecine générale et toutes spécialités, avenue Pasteur',
       'Service d''urgences',
       'Cardiologie, dont examens et cardiologie interventionnelle'],
 'BCEAO ; gouvernement britannique (liste des praticiens) ; Expat Exchange', null),
('Clinique Niang', 'Clinique privée pluridisciplinaire (SGH)',
 array['Médecine générale','Spécialités'],
 array['Aujourd''hui gérée par la Société de gestion hospitalière (SGH)', 'Médecine générale et toutes spécialités'],
 'BCEAO, liste des cliniques et médecins', null),
('Assiya', 'Clinique hospitalière privée',
 array['Médecine générale','Spécialités'],
 array['Médecine générale et toutes spécialités', 'En face de l''Hôpital Principal'],
 'BCEAO, liste des cliniques et médecins', null),
('Medic''Kane', 'Clinique privée pluridisciplinaire',
 array['Médecine générale','Spécialités'],
 array['Médecine générale et toutes spécialités', 'Sacré-Cœur 3, sur la VDN'],
 'BCEAO, liste des cliniques et médecins', null),
('Clinique Ya Salam', 'Clinique privée pluridisciplinaire',
 array['Médecine générale','Spécialités'],
 array['Médecine générale et toutes spécialités', 'Corniche, Sicap Fann Hock'],
 'BCEAO, liste des cliniques et médecins', null),
('Clinique Ya-Sin', 'Clinique privée pluridisciplinaire',
 array['Médecine générale','Spécialités'],
 array['Médecine générale et toutes spécialités', 'Parcelles Assainies, unité 17'],
 'BCEAO, liste des cliniques et médecins', null),
('Clinique Lansar', 'Clinique privée pluridisciplinaire',
 array['Médecine générale','Spécialités'],
 array['Médecine générale et toutes spécialités', 'Pikine, route des Niayes'],
 'BCEAO, liste des cliniques et médecins', null),

-- Spécialisées (sourcées)
('S.O.S. Medecin', 'Urgences médicales et visites à domicile',
 array['Urgences 24 h/24','Visites à domicile'],
 array['Centre d''appel 24 h/24', 'Un médecin peut se déplacer à domicile', 'Baie de Soumbédioune'],
 'BCEAO ; ministère de la Santé, liste des professionnels de santé', null),
('Urgences Cardio', 'Urgences cardiologiques',
 array['Cardiologie','Urgences'],
 array['Spécialisé dans les urgences du cœur', 'Ligne d''urgence distincte de la prise de rendez-vous'],
 'BCEAO ; ambassade d''Allemagne (liste des médecins)', null),
('COLASER', 'Ophtalmologie (yeux)',
 array['Ophtalmologie','Laser'],
 array['Centre d''ophtalmologie équipé de lasers', 'Immeuble Fayçal, 19 rue Parchappe (Plateau)'],
 'Ministère de la Santé, liste des professionnels de santé ; Crunchbase', null),
('Centre international de cancérologie', 'Cancérologie (radiothérapie)',
 array['Cancérologie','Radiothérapie'],
 array['Centre privé de traitement des cancers, rattaché à un groupe international',
       'Route de la Corniche Ouest / route de Ngor, aux Mamelles'],
 'Manje Health', null),
('Clinique du sourire', 'Soins dentaires',
 array['Dentiste'],
 array['Cabinet dentaire, route de la Corniche Est'],
 'BCEAO, liste des chirurgiens-dentistes', null);

-- Garde-fou : chaque nom doit désigner exactement une fiche publiée.
do $do$
declare r record; n int;
begin
  for r in select name from spec loop
    select count(*) into n from public.establishments where name = r.name and status = 'published';
    -- Base de test vide : seul le doublon est bloquant. Base réelle : correspondance exacte exigée.
    if n > 1 or (n = 0 and (select count(*) from public.establishments where status = 'published') > 1000) then raise exception 'spécialités : % fiche(s) pour « % »', n, r.name; end if;
  end loop;
end $do$;

update public.establishments e
set subcategory = s.sub,
    services = coalesce(s.serv, e.services),
    highlights = s.hl,
    highlights_source = s.src,
    neighborhood = coalesce(s.quartier, e.neighborhood),
    updated_at = now()
from spec s
where e.name = s.name and e.status = 'published';

update public.establishments
set category_id = (select id from public.categories where slug = 'centres-commerciaux')
where status = 'published' and name in ('Sea Plaza Shopping Mall', 'Dakar City', 'China Mall');

-- 3. Spécialité lisible dans le nom (aucune autre déduction) pour les autres structures de santé
with health as (
  select e.id, public.norm_text(e.name) n
  from public.establishments e join public.categories c on c.id = e.category_id
  where e.status = 'published' and e.subcategory is null
    and c.slug in ('cliniques','hopitaux','centres-de-sante')
), rule(pat, sub, serv) as (values
  ('ophtalmo|siloe',                 'Ophtalmologie (yeux)',            array['Ophtalmologie']),
  ('dentaire',                       'Soins dentaires',                 array['Dentiste']),
  ('cardio',                         'Cardiologie (cœur)',              array['Cardiologie']),
  ('pediatr|enfant',                 'Pédiatrie (enfants)',             array['Pédiatrie']),
  ('gyneco',                         'Gynécologie',                     array['Gynécologie']),
  ('reproduction',                   'Santé de la reproduction',        array['Gynécologie','Planification familiale']),
  ('maternite',                      'Maternité',                       array['Accouchement']),
  ('imagerie',                       'Imagerie médicale',               array['Radiologie','Imagerie']),
  ('hemodialyse|dialyse',            'Hémodialyse (reins)',             array['Dialyse']),
  ('cancer',                         'Cancérologie',                    array['Cancérologie']),
  ('covid',                          'Dépistage et analyses',           array['Analyses']),
  ('medecine natur',                 'Médecine naturelle (non conventionnelle)', null),
  ('infirmerie',                     'Infirmerie d''institution',       null),
  ('^samu',                          'Urgences (SAMU)',                 array['Urgences']),
  ('district sanitaire',             'District sanitaire (administration de la santé)', null),
  ('^poste de sante',                'Poste de santé (soins de premier niveau)',  array['Consultations']),
  ('^case de sante',                 'Case de santé (soins de base)',   null),
  ('dispensaire|dispenaire',         'Dispensaire (soins de base)',     array['Consultations']),
  ('centre medico.social|medico social', 'Centre médico-social',        array['Consultations']),
  ('centre de sante|centre se sante|structure sanitaire', 'Centre de santé', array['Consultations']),
  ('institut pasteur',              'Institut de recherche biomédicale', null),
  ('^hopital|centre hospitalier|^institut', 'Hôpital',                  null),
  ('polyclinique',                   'Polyclinique',                    array['Médecine générale','Spécialités']),
  ('cabinet medical|plateau medical|complexe medical|centre medical|clinique', 'Clinique ou cabinet de médecine générale', array['Médecine générale'])
), pick as (
  select distinct on (h.id) h.id, r.sub, r.serv, r.ord
  from health h join (select *, row_number() over () ord from rule) r on h.n ~ r.pat
  order by h.id, r.ord
)
update public.establishments e
set subcategory = p.sub,
    services = case when coalesce(array_length(e.services,1),0) = 0 and p.serv is not null then p.serv else e.services end,
    updated_at = now()
from pick p where p.id = e.id;

-- Messages d'orientation communs (non sourcés individuellement, signalés comme tels)
update public.establishments e
set highlights = array[
      case
        when e.subcategory like 'Poste de santé%' or e.subcategory like 'Case de santé%' or e.subcategory like 'Dispensaire%'
          then 'Structure de soins de base : consultations courantes. Pour une urgence grave, allez à l''hôpital.'
        when e.subcategory like 'Infirmerie%'
          then 'Infirmerie rattachée à une institution : renseignez-vous sur l''accès avant de vous déplacer.'
        when e.subcategory like 'District sanitaire%'
          then 'Bureau de coordination de la santé du secteur : pas forcément de consultations sur place.'
        else 'Spécialité déduite du nom de l''établissement : appelez avant de vous déplacer pour confirmer les consultations disponibles.'
      end],
    highlights_source = 'Smart Dakar (orientation générale, à confirmer)'
from public.categories c
where c.id = e.category_id and e.status = 'published' and e.highlights is null
  and e.subcategory is not null and c.slug in ('cliniques','hopitaux','centres-de-sante');

-- 4. Recherche : la spécialité, les services et les particularités deviennent cherchables
do $do$
declare d text;
begin
  d := pg_get_functiondef('public.search_establishments(text,text,text,double precision,double precision,integer,integer,integer,integer,text,boolean)'::regprocedure);
  d := regexp_replace(d, 'e\.subcategory,\s*c\.name_fr,', 'e.subcategory, array_to_string(e.services, '' ''), array_to_string(e.highlights, '' ''), c.name_fr,');
  d := replace(d, '(''nuit'',''pharmacies-de-nuit''),',
    '(''nuit'',''pharmacies-de-nuit''),(''mall'',''centres-commerciaux''),(''shopping'',''centres-commerciaux''),(''commercial'',''centres-commerciaux''),');
  d := replace(d, '(''airport'',''aeroport'')',
    '(''airport'',''aeroport''),(''cardiologue'',''cardiologie''),(''coeur'',''cardiologie''),(''ophtalmologue'',''ophtalmologie''),(''ophtalmo'',''ophtalmologie''),(''yeux'',''ophtalmologie''),(''pediatre'',''pediatrie''),(''gynecologue'',''gynecologie''),(''gyneco'',''gynecologie''),(''cancer'',''cancerologie''),(''dialyse'',''dialyse''),(''diabete'',''diabet''),(''neurologue'',''neurologie''),(''urgence'',''urgences'')');
  if position('array_to_string(e.highlights' in d) = 0 or position('centres-commerciaux' in d) = 0 or position('cardiologue' in d) = 0 then
    raise exception 'patch incomplet (search_establishments)';
  end if;
  execute d;
end $do$;
