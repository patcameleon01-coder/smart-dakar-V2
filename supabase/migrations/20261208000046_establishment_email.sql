-- Adresse e-mail publique d'un établissement (contact ou candidatures), affichée sur la fiche.
alter table public.establishments add column if not exists email text
  check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[a-z]{2,}$');
