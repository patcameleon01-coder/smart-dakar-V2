-- 2e passe de géocodage pour les repères non trouvés : on retire les mots génériques (croisement, rond-point, station…)
-- et on cherche le nom du lieu seul (ex. « Croisement Keur Massar » -> « Keur Massar »).
alter table public.transit_geocode add column if not exists pass int not null default 1;

update public.transit_geocode
set query = trim(regexp_replace(query,
      '^(croisement|carrefour|rond-point|rd point|giratoire|station|arret|arrêt|terminus|poste de police|poste|pont|echangeur|échangeur|marche|marché|gare routiere|gare de|gare des|gare|lycee|lycée|ecole|école|cite|cité|police|hopital|hôpital|sortie|entree|entrée)\s+(de |du |des |d’|d'')?', '', 'i')),
    results = null, req_id = null, tries = 0, pass = 2
where results = '[]'::jsonb and pass = 1
  and query ~* '^(croisement|carrefour|rond-point|rd point|giratoire|station|arret|arrêt|terminus|poste|pont|echangeur|échangeur|marche|marché|gare|lycee|lycée|ecole|école|cite|cité|police|hopital|hôpital|sortie|entree|entrée)\s';
