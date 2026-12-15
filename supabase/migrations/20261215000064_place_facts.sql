-- Faits vérifiés d'une fiche (spécialité, histoire, distinctions, réussite scolaire, filières, agréments, partenaires, sources).
-- Rempli uniquement avec des informations confirmées par au moins deux sources.
alter table public.establishments add column if not exists facts jsonb;
comment on column public.establishments.facts is 'Faits vérifiés (2 sources) : specialty_fr/en, story_fr/en, founded, awards[], results[], programs[], accreditations[], partners[], sources[], checked_on';
