-- « Découverte du jour » : uniquement des lieux très fréquentés, touristiques ou emblématiques de Dakar.
alter table public.establishments add column if not exists emblematic boolean not null default false;
create index if not exists establishments_emblematic_idx on public.establishments (emblematic) where emblematic;
update public.establishments set emblematic = true
where status = 'published' and (featured_rank is not null or name in (
  'Mémorial de Gorée','Place du Souvenir africain','Pointe des Almadies','Plage de la Pointe des Almadies',
  'Musée Théodore Monod d''Art africain (IFAN)','Musée historique du Sénégal','Musée Léopold Sédar Senghor','Musée des Forces Armées Sénégalaises','Musée de la Mer',
  'Grand Théâtre National de Dakar','Théâtre National Daniel Sorano','Village des Arts de Dakar','Centre International de Conférences Abdou Diouf',
  'Parc forestier et zoologique de Hann','Îles de la Madeleine','Place de l''Indépendance','Le Bois Sacré','Village des tortues de Noflaye (Centre de protection des tortues du Sénégal)',
  'Plage de Ngor','Plage de l''Anse Bernard','Plage du débarcadère (Gorée)','Plage de Yoff',
  'Cathédrale du Souvenir Africain','Marché Sandaga','Marché Tilène','Marché HLM 5','Sea Plaza Shopping Mall','Dakar Arena (stade couvert)',
  'Statue Nelson Mandela (Gorée)','Monument aux morts Demba et Dupont','Canons de Saint-Michel','Fort d''Estrée'));
