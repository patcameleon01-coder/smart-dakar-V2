-- Zéro doublon visible : deux fiches publiées d'une même rubrique ne peuvent plus porter le même nom
-- (à la casse et aux accents près), et les noms numérotés « #2 », « (site 3) » sont refusés.
-- Nettoyage du 08/12/2026 (journal : backup.renames_20261208) : 64 fiches renommées d'après leur rue ou un repère (+ 21 suffixées de leur commune),
-- 83 fiches sans nom propre indiscernables archivées, 2 doublons physiques fusionnés.
create unique index if not exists establishments_published_name_uniq
  on public.establishments (category_id, public.norm_text(name)) where status = 'published';
alter table public.establishments drop constraint if exists establishments_no_numbered_name;
alter table public.establishments add constraint establishments_no_numbered_name
  check (status <> 'published' or (name !~ '#\s*\d' and name !~* '\(site \d+\)')) not valid;
