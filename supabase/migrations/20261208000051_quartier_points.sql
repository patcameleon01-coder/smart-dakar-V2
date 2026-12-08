-- Point de référence « chez moi » quand le quartier choisi n'a pas encore de coordonnées :
-- centre d'activité de sa commune (moyenne des fiches publiées géolocalisées précisément, au moins 5).
-- Positions OSM ajoutées à 12 quartiers (backup.osm_places_20261208 ; commune vérifiée par point dans le polygone).
create or replace view public.commune_points with (security_invoker = true) as
select e.commune, avg(e.lat)::float8 as lat, avg(e.lng)::float8 as lng, count(*)::int as n
from public.establishments e
where e.status = 'published' and e.lat is not null and e.geo_precision = 'exact' and e.commune is not null
group by e.commune having count(*) >= 5;
grant select on public.commune_points to anon, authenticated;
