-- Smart Dakar — schéma principal
-- Principes : identifiants stables (uuid), contraintes d'intégrité, séparation public/privé,
-- aucune donnée inventée (champs nullables = « Non renseigné » côté interface).

create extension if not exists pg_trgm with schema public;
create extension if not exists unaccent with schema public;
create extension if not exists cube with schema public;
create extension if not exists earthdistance with schema public;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('user', 'pro', 'moderator', 'admin');
create type public.listing_status as enum ('draft', 'published', 'archived', 'closed');
create type public.verification_status as enum ('unverified', 'pending', 'verified', 'rejected');
create type public.report_type as enum ('error', 'closed', 'duplicate', 'fraud', 'other');
create type public.workflow_status as enum ('open', 'in_review', 'accepted', 'rejected');
create type public.pro_tier as enum ('individual', 'medium', 'large');
create type public.pro_status as enum ('pending_payment', 'active', 'suspended');
create type public.payment_status as enum ('pending', 'succeeded', 'failed', 'cancelled');

-- ---------------------------------------------------------------------------
-- Utilitaires
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Profils et rôles (les rôles sont dans une table à part : un utilisateur ne peut pas s'auto-promouvoir)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  preferred_lang text not null default 'fr' check (preferred_lang in ('fr', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

create or replace function public.has_role(uid uuid, r public.app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = uid and role = r)
$$;

create or replace function public.is_staff(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles where user_id = uid and role in ('moderator', 'admin')
  )
$$;

-- Création automatique du profil + rôle « user » à l'inscription.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 80), ''));
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Catégories (hiérarchiques, bilingues)
-- ---------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  parent_id uuid references public.categories (id) on delete restrict,
  icon text not null default 'map-pin',
  sort_order int not null default 0,
  name_fr text not null,
  name_en text not null,
  created_at timestamptz not null default now()
);
create index categories_parent_idx on public.categories (parent_id);

-- ---------------------------------------------------------------------------
-- Sources de données (provenance, conditions d'utilisation, niveau de confiance)
-- ---------------------------------------------------------------------------
create table public.sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  url text,
  license_terms text,                       -- conditions d'utilisation / licence constatées
  trust_level smallint not null default 1 check (trust_level between 1 and 5),
  consulted_on date,                        -- date de consultation
  notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Établissements
-- ---------------------------------------------------------------------------
create table public.establishments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(name) between 2 and 160),
  category_id uuid not null references public.categories (id) on delete restrict,
  subcategory text,
  description_fr text,
  description_en text,
  address text,
  neighborhood text,
  commune text,
  lat double precision check (lat between 12.3 and 16.8),     -- emprise approximative du Sénégal
  lng double precision check (lng between -17.7 and -11.3),
  phone text check (phone is null or phone ~ '^\+?[0-9 ]{8,18}$'),
  whatsapp text check (whatsapp is null or whatsapp ~ '^\+?[0-9 ]{8,18}$'),
  website text check (website is null or website ~* '^https?://'),
  payment_methods text[] not null default '{}',
  services text[] not null default '{}',
  price_min integer check (price_min >= 0),
  price_max integer check (price_max >= price_min),
  price_currency text not null default 'XOF',
  price_as_of date,                          -- un prix sans date n'est jamais présenté comme actuel
  status public.listing_status not null default 'draft',
  featured boolean not null default false,   -- « lieu emblématique » : décision éditoriale du personnel
  verification public.verification_status not null default 'unverified',
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  source_id uuid references public.sources (id) on delete set null,
  source_checked_on date,
  owner_id uuid references auth.users (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint coords_together check ((lat is null) = (lng is null)),
  constraint verified_has_meta check (
    verification <> 'verified' or (verified_at is not null and verified_by is not null and source_id is not null)
  ),
  constraint price_has_date check (price_min is null or price_as_of is not null)
);
create trigger establishments_updated before update on public.establishments
  for each row execute function public.set_updated_at();

create index establishments_category_idx on public.establishments (category_id) where status = 'published';
create index establishments_commune_idx on public.establishments (commune) where status = 'published';
create index establishments_name_trgm on public.establishments using gin (name gin_trgm_ops);
create index establishments_geo_idx on public.establishments
  using gist (ll_to_earth(lat, lng)) where lat is not null and status = 'published';
create index establishments_owner_idx on public.establishments (owner_id);

-- unaccent() n'est pas IMMUTABLE : on l'encapsule pour pouvoir l'utiliser dans un index.
create or replace function public.norm_text(t text) returns text
language sql immutable parallel safe as $$
  select lower(public.unaccent('public.unaccent'::regdictionary, coalesce(t, '')))
$$;

-- Détection de doublons : même nom normalisé, même commune, même adresse.
create unique index establishments_dedupe_idx on public.establishments
  (public.norm_text(name), public.norm_text(commune), public.norm_text(address));

-- ---------------------------------------------------------------------------
-- Détails : horaires, historique de prix, photos
-- ---------------------------------------------------------------------------
create table public.opening_hours (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),    -- 0 = dimanche
  opens time not null,
  closes time not null,
  unique (establishment_id, weekday, opens)
);

create table public.price_history (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  label text not null,
  amount integer not null check (amount >= 0),
  currency text not null default 'XOF',
  observed_on date not null,
  source_id uuid references public.sources (id) on delete set null,
  created_at timestamptz not null default now()
);
create index price_history_est_idx on public.price_history (establishment_id, observed_on desc);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  storage_path text not null unique,
  alt_text text,
  uploaded_by uuid references auth.users (id) on delete set null,
  moderation public.workflow_status not null default 'open',
  created_at timestamptz not null default now()
);
create index photos_est_idx on public.photos (establishment_id) where moderation = 'accepted';

-- ---------------------------------------------------------------------------
-- Favoris
-- ---------------------------------------------------------------------------
create table public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, establishment_id)
);

-- ---------------------------------------------------------------------------
-- Signalements et propositions de modification
-- ---------------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid references public.establishments (id) on delete set null,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  type public.report_type not null,
  message text not null check (char_length(message) between 5 and 2000),
  status public.workflow_status not null default 'open',
  resolution_note text,
  resolved_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger reports_updated before update on public.reports
  for each row execute function public.set_updated_at();
create index reports_status_idx on public.reports (status, created_at);

create table public.edit_proposals (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid references public.establishments (id) on delete cascade,  -- null = nouvelle fiche
  proposer_id uuid not null references auth.users (id) on delete cascade,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) < 20000),
  status public.workflow_status not null default 'open',
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now()
);
create index edit_proposals_status_idx on public.edit_proposals (status, created_at);

-- ---------------------------------------------------------------------------
-- Espace professionnel : paiement unique, sans expiration ni renouvellement
-- ---------------------------------------------------------------------------
create table public.pro_tiers (
  tier public.pro_tier primary key,
  price_xof integer not null check (price_xof > 0),    -- source de vérité du montant (jamais le client)
  label_fr text not null,
  label_en text not null
);
insert into public.pro_tiers (tier, price_xof, label_fr, label_en) values
  ('individual', 5000,  'Professionnel individuel', 'Individual professional'),
  ('medium',     10000, 'Restaurant ou structure moyenne', 'Restaurant or mid-size business'),
  ('large',      15000, 'Hôtel, école privée ou grande structure', 'Hotel, private school or large business');

create table public.pro_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete set null,   -- conservé à la suppression du compte (obligations comptables)
  establishment_id uuid not null unique references public.establishments (id) on delete cascade,
  tier public.pro_tier not null references public.pro_tiers (tier),
  status public.pro_status not null default 'pending_payment',
  activated_at timestamptz,
  created_at timestamptz not null default now(),
  constraint active_has_date check (status <> 'active' or activated_at is not null)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  pro_account_id uuid not null references public.pro_accounts (id) on delete restrict,
  user_id uuid references auth.users (id) on delete set null,   -- le paiement est conservé, anonymisé, si le compte est supprimé
  provider text not null,
  provider_ref text,
  amount_xof integer not null check (amount_xof > 0),
  currency text not null default 'XOF' check (currency = 'XOF'),
  status public.payment_status not null default 'pending',
  idempotency_key text not null unique,
  mode text not null default 'test' check (mode in ('test', 'live')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_ref)
);
create trigger payments_updated before update on public.payments
  for each row execute function public.set_updated_at();
create index payments_pro_idx on public.payments (pro_account_id);

-- Journal brut des webhooks : l'unicité (provider, event_id) empêche tout rejeu.
create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  payment_id uuid references public.payments (id) on delete set null,
  signature_valid boolean not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  unique (provider, event_id)
);

-- ---------------------------------------------------------------------------
-- Contenus pratiques (conseils nouveaux arrivants) — toujours datés et sourcés
-- ---------------------------------------------------------------------------
create table public.tips (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  topic text not null,
  title_fr text not null,
  title_en text not null,
  body_fr text not null,
  body_en text not null,
  source_url text,
  as_of date not null,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger tips_updated before update on public.tips
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Journal d'audit (alimenté par triggers et par les fonctions serveur uniquement)
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  diff jsonb,
  at timestamptz not null default now()
);
create index audit_log_entity_idx on public.audit_log (entity, entity_id, at desc);

create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log (actor_id, action, entity, entity_id, diff)
  values (
    auth.uid(),
    tg_op,
    tg_table_name,
    coalesce((to_jsonb(new) ->> 'id'), (to_jsonb(old) ->> 'id')),
    case tg_op
      when 'INSERT' then jsonb_build_object('new', to_jsonb(new))
      when 'DELETE' then jsonb_build_object('old', to_jsonb(old))
      else jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new))
    end
  );
  return coalesce(new, old);
end $$;

create trigger audit_establishments after insert or update or delete on public.establishments
  for each row execute function public.audit_row();
create trigger audit_user_roles after insert or update or delete on public.user_roles
  for each row execute function public.audit_row();
create trigger audit_pro_accounts after insert or update or delete on public.pro_accounts
  for each row execute function public.audit_row();
create trigger audit_payments after insert or update on public.payments
  for each row execute function public.audit_row();
create trigger audit_reports after update on public.reports
  for each row execute function public.audit_row();
create trigger audit_edit_proposals after update on public.edit_proposals
  for each row execute function public.audit_row();

-- ---------------------------------------------------------------------------
-- Garde-fous métier
-- ---------------------------------------------------------------------------
-- Seul le personnel (modérateur/admin) ou le service serveur peut toucher à la vérification,
-- à la source, au propriétaire ou au statut de publication. Le statut Pro ne donne AUCUN pouvoir ici.
create or replace function public.protect_establishment_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() est null pour le service serveur (service_role / migrations) : autorisé.
  if auth.uid() is null or public.is_staff(auth.uid()) then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.verification := 'unverified';
    new.verified_at := null;
    new.verified_by := null;
    new.status := 'draft';
    new.featured := false;
    new.owner_id := auth.uid();
    new.created_by := auth.uid();
  else
    if new.verification is distinct from old.verification
       or new.verified_at is distinct from old.verified_at
       or new.verified_by is distinct from old.verified_by
       or new.source_id is distinct from old.source_id
       or new.owner_id is distinct from old.owner_id
       or new.status is distinct from old.status
       or new.featured is distinct from old.featured
       or new.slug is distinct from old.slug then
      raise exception 'Champ réservé à la modération' using errcode = '42501';
    end if;
    -- Toute modification par un propriétaire repasse la fiche en « non vérifiée » si le contenu change.
    if (to_jsonb(new) - 'updated_at') is distinct from (to_jsonb(old) - 'updated_at') then
      new.verification := 'unverified';
      new.verified_at := null;
      new.verified_by := null;
    end if;
  end if;
  return new;
end $$;
create trigger establishments_protect before insert or update on public.establishments
  for each row execute function public.protect_establishment_fields();
