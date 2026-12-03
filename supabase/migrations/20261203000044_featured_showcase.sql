-- Vitrine « Lieux emblématiques » : ordre, accroche bilingue et visuel choisis par l'équipe.
-- Colonnes lues uniquement par la nouvelle vitrine de l'accueil (le drapeau featured reste en place pour l'ancien affichage).
alter table public.establishments
  add column if not exists featured_rank smallint,
  add column if not exists featured_tagline_fr text check (featured_tagline_fr is null or char_length(featured_tagline_fr) <= 90),
  add column if not exists featured_tagline_en text check (featured_tagline_en is null or char_length(featured_tagline_en) <= 90),
  add column if not exists featured_image text check (featured_image is null or featured_image ~ '^https://(commons|upload|thumb)\.wikimedia\.org/'),
  add column if not exists featured_credit text;
create index if not exists establishments_featured_rank_idx on public.establishments (featured_rank) where featured_rank is not null;
alter table public.establishments add column if not exists featured_kicker_fr text check (featured_kicker_fr is null or char_length(featured_kicker_fr) <= 40), add column if not exists featured_kicker_en text check (featured_kicker_en is null or char_length(featured_kicker_en) <= 40);
-- Le visuel peut aussi être une photo approuvée de l'appli (espace privé, lien signé à l'affichage).
alter table public.establishments drop constraint if exists establishments_featured_image_check;
alter table public.establishments add constraint establishments_featured_image_check check (featured_image is null or featured_image ~ '^https://(commons|upload|thumb)\.wikimedia\.org/' or featured_image ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|jpe?g|png)$');
alter table public.establishments add column if not exists featured_image_pos text check (featured_image_pos is null or featured_image_pos ~ '^\d{1,3}% \d{1,3}%$');
