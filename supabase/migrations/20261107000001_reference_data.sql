-- Smart Dakar — référentiels : communes (découpage administratif) et numéros d'urgence.
-- Règle : chaque ligne porte sa source et sa date de consultation. Lecture publique, écriture réservée à l'administration.

-- ---------------------------------------------------------------------------
-- Communes de la région de Dakar
-- Source : portail officiel Vie publique (Gouvernement du Sénégal) — 5 départements, 57 collectivités.
-- La page ne distingue pas « commune » et « commune d'arrondissement » : aucun type n'est donc stocké.
-- ---------------------------------------------------------------------------
create table public.communes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null unique,
  department text not null,
  source_url text not null,
  consulted_on date not null,
  created_at timestamptz not null default now()
);
create index communes_department_idx on public.communes (department, name);

insert into public.communes (slug, name, department, source_url, consulted_on)
select trim(both '-' from regexp_replace(public.norm_text(v.name), '[^a-z0-9]+', '-', 'g')),
       v.name, v.department,
       'https://www.vie-publique.sn/collectivites-territoriales/regions/dakar', date '2026-11-07'
from (values
  ('Biscuiterie', 'Dakar'),
  ('Cambérène', 'Dakar'),
  ('Dakar', 'Dakar'),
  ('Dakar-Plateau', 'Dakar'),
  ('Dieuppeul-Derklé', 'Dakar'),
  ('Fann-Point E-Amitié', 'Dakar'),
  ('Gorée', 'Dakar'),
  ('Grand Dakar', 'Dakar'),
  ('Grand Yoff', 'Dakar'),
  ('Gueule Tapée-Fass-Colobane', 'Dakar'),
  ('H.L.M', 'Dakar'),
  ('Hann-Bel Air', 'Dakar'),
  ('Médina', 'Dakar'),
  ('Mermoz-Sacré Cœur', 'Dakar'),
  ('Ngor', 'Dakar'),
  ('Ouakam', 'Dakar'),
  ('Parcelles Assainies', 'Dakar'),
  ('Patte D''Oie', 'Dakar'),
  ('Sicap-Liberté', 'Dakar'),
  ('Yoff', 'Dakar'),
  ('Golf Sud', 'Guédiawaye'),
  ('Guédiawaye', 'Guédiawaye'),
  ('Médina Gounass', 'Guédiawaye'),
  ('Ndiarème Limamoulaye', 'Guédiawaye'),
  ('Sam Notaire', 'Guédiawaye'),
  ('Wakhinane Nimzatt', 'Guédiawaye'),
  ('Jaxaay-Parcelles', 'Keur Massar'),
  ('Keur Massar Nord', 'Keur Massar'),
  ('Keur Massar Sud', 'Keur Massar'),
  ('Malika', 'Keur Massar'),
  ('Yeumbeul Nord', 'Keur Massar'),
  ('Yeumbeul Sud', 'Keur Massar'),
  ('Dalifort', 'Pikine'),
  ('Diamagueune-Sicap Mbao', 'Pikine'),
  ('Djidah Thiaroye Kao', 'Pikine'),
  ('Guinaw Rail Nord', 'Pikine'),
  ('Guinaw Rail Sud', 'Pikine'),
  ('Mbao', 'Pikine'),
  ('Pikine', 'Pikine'),
  ('Pikine Est', 'Pikine'),
  ('Pikine Nord', 'Pikine'),
  ('Pikine Ouest', 'Pikine'),
  ('Thiaroye Gare', 'Pikine'),
  ('Thiaroye sur Mer', 'Pikine'),
  ('Tivaouane-Diacksao', 'Pikine'),
  ('Bambilor', 'Rufisque'),
  ('Bargny', 'Rufisque'),
  ('Diamniadio', 'Rufisque'),
  ('Rufisque', 'Rufisque'),
  ('Rufisque Est', 'Rufisque'),
  ('Rufisque Nord', 'Rufisque'),
  ('Rufisque Ouest', 'Rufisque'),
  ('Sangalkam', 'Rufisque'),
  ('Sébikotane', 'Rufisque'),
  ('Sendou', 'Rufisque'),
  ('Tivaouane Peulh-Niagha', 'Rufisque'),
  ('Yenne', 'Rufisque')
) as v(name, department);

-- ---------------------------------------------------------------------------
-- Numéros d'urgence : jamais saisis de mémoire. Publiés seulement avec source, date et mention de vérification.
-- ---------------------------------------------------------------------------
create table public.emergency_numbers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  number text not null check (number ~ '^\+?[0-9 ]{2,20}$'),
  label_fr text not null,
  label_en text not null,
  note_fr text,
  note_en text,
  source_name text not null,
  source_url text not null,
  consulted_on date not null,
  sort_order smallint not null default 100,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger emergency_numbers_updated before update on public.emergency_numbers
  for each row execute function public.set_updated_at();
create trigger audit_emergency_numbers after insert or update or delete on public.emergency_numbers
  for each row execute function public.audit_row();

-- Sécurité : lecture publique ; écriture réservée à l'administration.
alter table public.communes enable row level security;
alter table public.emergency_numbers enable row level security;
revoke insert, update, delete, truncate on public.communes, public.emergency_numbers from anon;

create policy communes_read on public.communes for select to anon, authenticated using (true);
create policy communes_admin_write on public.communes for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create policy emergency_read on public.emergency_numbers for select to anon, authenticated
  using (published or public.is_staff(auth.uid()));
create policy emergency_admin_write on public.emergency_numbers for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- Données initiales : trois numéros relevés de façon concordante dans deux guides publiés en 2026.
-- Le 800 00 20 20 est volontairement exclu : les deux guides lui attribuent des services différents.
insert into public.emergency_numbers
  (slug, number, label_fr, label_en, note_fr, note_en, source_name, source_url, consulted_on, sort_order, published)
values
  ('police-secours', '17', 'Police secours', 'Police emergency',
   'Relevé dans deux guides concordants (Senego, Expat.com mis à jour le 07/04/2026) ; non vérifié auprès d''un texte officiel.',
   'Listed consistently in two guides (Senego, Expat.com updated 7 April 2026); not checked against an official text.',
   'Senego — Numéros d''urgence', 'https://senego.com/services/numeros-urgence', date '2026-11-07', 10, true),
  ('sapeurs-pompiers', '18', 'Sapeurs-pompiers', 'Fire brigade',
   'Relevé dans deux guides concordants (Senego, Expat.com mis à jour le 07/04/2026) ; non vérifié auprès d''un texte officiel.',
   'Listed consistently in two guides (Senego, Expat.com updated 7 April 2026); not checked against an official text.',
   'Senego — Numéros d''urgence', 'https://senego.com/services/numeros-urgence', date '2026-11-07', 20, true),
  ('samu', '1515', 'SAMU (urgences médicales)', 'SAMU (medical emergencies)',
   'Relevé dans deux guides concordants (Senego, Expat.com mis à jour le 07/04/2026, qui cite aussi le 15) ; non vérifié auprès d''un texte officiel.',
   'Listed consistently in two guides (Senego, Expat.com updated 7 April 2026, which also mentions 15); not checked against an official text.',
   'Senego — Numéros d''urgence', 'https://senego.com/services/numeros-urgence', date '2026-11-07', 30, true);
