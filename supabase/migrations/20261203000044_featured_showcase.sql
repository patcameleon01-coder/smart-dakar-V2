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
