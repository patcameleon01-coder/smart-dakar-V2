-- Précision de la position : 'exact' (bâtiment) ou 'street' (rue de l'adresse connue, à quelques centaines de mètres près).
alter table public.establishments
  add column if not exists geo_precision text not null default 'exact' check (geo_precision in ('exact', 'street'));

-- Hôpital Abass Ndao : position Wikidata (Centre Hospitalier Abass Ndao), concordante avec l'avenue Cheikh Anta Diop.
-- Ambassades et consulats : position de la rue indiquée dans leur adresse (géocodage OpenStreetMap / Nominatim, 2026-12-02).
-- Les quartiers trop vagues (Fann Résidence, Point E, Almadies…) et les résultats incohérents ont été écartés.
with v(nm, lat, lng, prec, src) as (values
  ('Hôpital Abass Ndao', 14.68504, -17.45409, 'exact', 'Wikidata'),
  ('Ambassade d''Argentine', 14.69798, -17.46312, 'street', 'OSM Nominatim : Rue 3, Point E'),
  ('Ambassade d''Israël', 14.66953, -17.43206, 'street', 'OSM Nominatim : Place de l''Indépendance'),
  ('Ambassade des Comores', 14.66156, -17.43711, 'street', 'OSM Nominatim : Rue Galliéni'),
  ('Ambassade du Canada', 14.66156, -17.43711, 'street', 'OSM Nominatim : Rue Galliéni'),
  ('Ambassade du Luxembourg', 14.69002, -17.47124, 'street', 'OSM Nominatim : Rue David Diop'),
  ('Consulat de Monaco', 14.66868, -17.42989, 'street', 'OSM Nominatim : Rue Amadou Assane Ndoye'),
  ('Consulat du Bangladesh', 14.66968, -17.42945, 'street', 'OSM Nominatim : Avenue Hassan II'),
  ('Consulat du Mexique', 14.66968, -17.42945, 'street', 'OSM Nominatim : Avenue Hassan II'),
  ('Nonciature apostolique (Saint-Siège)', 14.69236, -17.47289, 'street', 'OSM Nominatim : Rue Aimé Césaire'),
  ('Ambassade de Grèce', 14.69338, -17.45943, 'street', 'OSM Nominatim : Rue de Diourbel'),
  ('Consulat de Suède', 14.74542, -17.46405, 'street', 'OSM Nominatim : CICES')
), upd as (
  update public.establishments e set lat = v.lat, lng = v.lng, geo_precision = v.prec
  from v where e.name = v.nm and e.status = 'published' and e.lat is null
  returning e.id, v.nm, v.lat, v.lng, v.prec, v.src
)
insert into public.audit_log (actor_id, action, entity, entity_id, diff)
select null, 'gps_added', 'establishments', id::text, jsonb_build_object('name', nm, 'lat', lat, 'lng', lng, 'precision', prec, 'source', src) from upd;
