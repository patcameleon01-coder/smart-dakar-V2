-- 1. Lignes Dem Dikk manquantes, d'après demdikk.sn/reseau-urbain-dakar (page modifiée le 22 août 2025, consultée le 2 déc. 2026).
insert into public.transit_lines (network, mode, code, name, terminus_a, terminus_b, via, source, source_url, source_date, status, verification)
select v.* from (values
  ('dem-dikk', 'bus', '501', '501 Palais 2 - Leclerc', 'Palais 2', 'Leclerc',
   array['Terminus Palais 2','Avenue Nelson Mandela','Avenue Léopold Sédar Senghor','Place de l''Indépendance','Esso Port Embarcadère','Terminus Leclerc'],
   'Dakar Dem Dikk — réseau urbain (demdikk.sn)', 'https://demdikk.sn/reseau-urbain-dakar/', date '2026-12-02', 'published', 'unverified'),
  ('dem-dikk', 'bus', '502', '502 Gare de Colobane (boucle UCAD)', 'Gare de Colobane', 'Gare de Colobane',
   array['Gare Colobane','Maison du Parti','Hampathé Ba','UCAD','Lycée De Lafosse','Police 4e','Rond Point Sham','Gare Colobane'],
   'Dakar Dem Dikk — réseau urbain (demdikk.sn)', 'https://demdikk.sn/reseau-urbain-dakar/', date '2026-12-02', 'published', 'unverified'),
  ('dem-dikk', 'bus', '503', '503 Gare de Colobane (boucle Bel Air - zone industrielle)', 'Gare de Colobane', 'Gare de Colobane',
   array['Gare de Colobane','Rond Point Bel Air','Môle 8','Cité Isra','Zone industrielle','Service des mines','Gare de Colobane'],
   'Dakar Dem Dikk — réseau urbain (demdikk.sn)', 'https://demdikk.sn/reseau-urbain-dakar/', date '2026-12-02', 'published', 'unverified'),
  ('dem-dikk', 'bus', 'TO1', 'TAF TAF Ouakam (TO1) Ouakam - Palais 2', 'Ouakam', 'Palais 2',
   array['Terminus Ouakam','Brioche Dorée Ouakam','Monument de la Renaissance','Corniche Ouest','Avenue Peytavin','Avenue Pompidou','Place de l''Indépendance','Avenue Léopold Sédar Senghor','Avenue Nelson Mandela','Palais 2'],
   'Dakar Dem Dikk — réseau urbain (demdikk.sn)', 'https://demdikk.sn/reseau-urbain-dakar/', date '2026-12-02', 'published', 'unverified')
) v(network, mode, code, name, terminus_a, terminus_b, via, source, source_url, source_date, status, verification)
where not exists (select 1 from public.transit_lines l where l.network = v.network and l.code = v.code);

-- 2. Tous les éléments d'itinéraire (repères ET rues) à géocoder : les rues servent de points de passage du tracé routier.
alter table public.transit_geocode add column if not exists kind text not null default 'point';
insert into public.transit_geocode (name, query, kind)
select distinct trim(both ' –-' from x.name),
       trim(regexp_replace(regexp_replace(x.name, '\(.*?\)', ' ', 'g'), '\s+', ' ', 'g')),
       case when trim(both ' –-' from x.name) ~* '^(av\M|av\.|avenue|bd\M|bld|boulevard|route|rte|rue|autoroute|auto route|vdn|voie|all[ée]es|corniche|rocade|branche|prolongement|deux voies|2 voies)' then 'road' else 'point' end
from public.transit_lines l, unnest(l.via) x(name)
where l.status = 'published' and l.network in ('aftu', 'dem-dikk')
on conflict (name) do nothing;

-- 3. Index de la 2e clé étrangère de transit_transfers (suppression d'une ligne en cascade).
create index if not exists transit_transfers_l2_idx on public.transit_transfers (l2);
