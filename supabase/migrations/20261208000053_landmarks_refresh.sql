-- Repères à jour après le nettoyage des doublons : 65 fiches citaient comme repère une fiche archivée ou renommée.
-- Nouveau repère = fiche publiée la plus proche (≤ 300 m), sinon aucun repère. Appliqué le 08/12/2026.
-- Garde : le journal backup.renames_20261208 n'existe qu'en production (base de test locale : rien à corriger).
do $mig$
begin
  if to_regclass('backup.renames_20261208') is null then return; end if;
  execute $sql$
with bad as (
  select e.id, e.lat, e.lng from public.establishments e
  where e.status = 'published' and e.loc_landmark is not null and e.lat is not null
    and not exists (select 1 from public.establishments p where p.status = 'published' and p.name = e.loc_landmark)
    and (exists (select 1 from public.establishments a where a.status <> 'published' and a.name = e.loc_landmark)
         or exists (select 1 from backup.renames_20261208 r where r.old_name = e.loc_landmark))),
nn as (
  select b.id, x.name, x.d from bad b
  left join lateral (select p.name, round(earth_distance(ll_to_earth(b.lat, b.lng), ll_to_earth(p.lat, p.lng)))::int d
    from public.establishments p where p.status = 'published' and p.id <> b.id and p.lat is not null
      and abs(p.lat - b.lat) < 0.004 and abs(p.lng - b.lng) < 0.004
    order by earth_distance(ll_to_earth(b.lat, b.lng), ll_to_earth(p.lat, p.lng)) limit 1) x on true)
update public.establishments e
set loc_landmark = case when nn.d <= 300 then nn.name end, loc_landmark_m = case when nn.d <= 300 then nn.d end, loc_checked_at = now()
from nn where e.id = nn.id
  $sql$;
end $mig$;
