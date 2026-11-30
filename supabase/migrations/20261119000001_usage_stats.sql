-- Mesure d'audience anonyme (aucune donnée personnelle) + statistiques réservées aux administrateurs.
create table if not exists public.app_events (
  id bigint generated always as identity primary key,
  anon_id uuid not null,
  kind text not null check (kind in ('visit','standalone','install')),
  day date not null default current_date,
  created_at timestamptz not null default now(),
  unique (anon_id, kind, day)
);
alter table public.app_events enable row level security;
revoke all on public.app_events from anon, authenticated;
create index if not exists app_events_kind_day on public.app_events(kind, day);
-- track_app_event(uuid, text) : insertion dédupliquée par appareil, type et jour (anon + authenticated).
-- admin_usage_stats() : lecture agrégée, réservée au rôle admin (SECURITY DEFINER + contrôle user_roles).
-- Corps des fonctions : voir la migration appliquée « usage_stats » (Supabase).
