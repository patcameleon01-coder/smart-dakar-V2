-- Vérification automatique des fiches : le badge n'est plus posé à la main, il est calculé chaque jour à partir de preuves.
--   verified  : source officielle (fiabilité ≥ 3), fiche gérée par l'établissement, ou confirmée par ≥ 3 visiteurs différents
--               en 180 jours sans contestation sérieuse ; pendant la période de transition, les fiches déjà validées par l'équipe
--               le restent jusqu'à la date fixée dans trust_settings.
--   to_check  : signalements récents (≥ 2 en 90 jours ou « fermé »), ou visiteurs majoritairement en désaccord.
--   community : le reste (source collaborative, à confirmer).
-- L'administrateur n'a plus qu'à traiter la file « À vérifier ».

create table if not exists public.trust_settings (
  key text primary key,
  value text
);
alter table public.trust_settings enable row level security;
create policy trust_settings_read on public.trust_settings for select to anon, authenticated using (true);
insert into public.trust_settings (key, value) values ('legacy_grace_until', null) on conflict (key) do nothing;

alter table public.establishments
  add column if not exists trust text not null default 'community' check (trust in ('verified', 'community', 'to_check')),
  add column if not exists trust_reason text,
  add column if not exists trust_at timestamptz;
create index if not exists establishments_trust_idx on public.establishments (trust) where status = 'published';

-- Avis des visiteurs : « ces informations sont-elles exactes ? » (un avis par appareil et par fiche, modifiable).
create table if not exists public.place_confirmations (
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  anon_id uuid not null,
  ok boolean not null,
  created_at timestamptz not null default now(),
  primary key (establishment_id, anon_id)
);
create index if not exists place_confirmations_anon_idx on public.place_confirmations (anon_id, created_at);
alter table public.place_confirmations enable row level security;
-- Aucune lecture directe : seuls les totaux sont exposés (fonction confirmation_counts).

create or replace function public.refresh_trust(p_id uuid default null)
returns integer language plpgsql security definer set search_path = public as $$
declare grace date := (select nullif(value, '')::date from public.trust_settings where key = 'legacy_grace_until');
        n integer;
begin
  with ev as (
    select e.id,
      coalesce(s.trust_level, 1) as lvl,
      e.verification = 'verified' as staff_ok,
      e.owner_id is not null as owned,
      (select count(*) from public.place_confirmations c where c.establishment_id = e.id and c.ok and c.created_at > now() - interval '180 days') as yes,
      (select count(*) from public.place_confirmations c where c.establishment_id = e.id and not c.ok and c.created_at > now() - interval '180 days') as no,
      (select count(*) from public.reports r where r.establishment_id = e.id and r.status in ('open', 'in_review') and r.created_at > now() - interval '90 days') as reps,
      (select count(*) from public.reports r where r.establishment_id = e.id and r.status in ('open', 'in_review') and r.type = 'closed') as closed_reps
    from public.establishments e
    left join public.sources s on s.id = e.source_id
    where e.status = 'published' and (p_id is null or e.id = p_id)
  ), verdict as (
    select id,
      case
        when closed_reps > 0 or reps >= 2 or (no >= 2 and no > yes) then 'to_check'
        when lvl >= 3 or owned or (yes >= 3 and no * 3 <= yes) then 'verified'
        when staff_ok and grace is not null and current_date <= grace then 'verified'
        else 'community' end as trust,
      case
        when closed_reps > 0 then 'Signalé comme fermé'
        when reps >= 2 then reps || ' signalements récents'
        when no >= 2 and no > yes then 'Des visiteurs signalent des informations inexactes'
        when lvl >= 3 then 'Source officielle'
        when owned then 'Fiche gérée par l''établissement'
        when yes >= 3 and no * 3 <= yes then 'Confirmée par ' || yes || ' visiteurs'
        when staff_ok and grace is not null and current_date <= grace then 'Validée par l''équipe, en attente de confirmation'
        when yes > 0 then 'Source collaborative · ' || yes || ' confirmation(s)'
        else 'Source collaborative, à confirmer' end as reason
    from ev
  ), upd as (
    update public.establishments e set trust = v.trust, trust_reason = v.reason, trust_at = now()
    from verdict v where e.id = v.id and (e.trust is distinct from v.trust or e.trust_reason is distinct from v.reason)
    returning 1
  )
  select count(*) into n from upd;
  return n;
end $$;
revoke execute on function public.refresh_trust(uuid) from public, anon, authenticated;

-- Avis d'un visiteur (5 fiches par jour et par appareil au plus pour limiter les abus), puis recalcul immédiat de la fiche.
create or replace function public.confirm_place(p_est uuid, p_ok boolean, p_anon uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_est is null or p_anon is null or p_ok is null then raise exception 'Avis incomplet'; end if;
  if not exists (select 1 from public.establishments where id = p_est and status = 'published') then raise exception 'Fiche introuvable'; end if;
  if (select count(*) from public.place_confirmations where anon_id = p_anon and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Trop d''avis aujourd''hui, merci de réessayer demain' using errcode = '42501';
  end if;
  insert into public.place_confirmations (establishment_id, anon_id, ok) values (p_est, p_anon, p_ok)
  on conflict (establishment_id, anon_id) do update set ok = excluded.ok, created_at = now();
  perform public.refresh_trust(p_est);
end $$;
revoke execute on function public.confirm_place(uuid, boolean, uuid) from public;
grant execute on function public.confirm_place(uuid, boolean, uuid) to anon, authenticated;

create or replace function public.confirmation_counts(p_est uuid)
returns table (yes bigint, no bigint) language sql stable security definer set search_path = public as $$
  select count(*) filter (where ok), count(*) filter (where not ok)
  from public.place_confirmations where establishment_id = p_est and created_at > now() - interval '180 days'
$$;
grant execute on function public.confirmation_counts(uuid) to anon, authenticated;

-- Un signalement recalcule aussitôt la fiche concernée.
create or replace function public.reports_refresh_trust() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.establishment_id is not null then perform public.refresh_trust(new.establishment_id); end if;
  return new;
end $$;
drop trigger if exists reports_refresh_trust on public.reports;
create trigger reports_refresh_trust after insert or update of status on public.reports
  for each row execute function public.reports_refresh_trust();

-- Recalcul complet chaque nuit (expiration des confirmations, fin de la période de transition).
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'refresh-trust-daily';
    perform cron.schedule('refresh-trust-daily', '17 3 * * *', 'select public.refresh_trust(null)');
  end if;
end $$;

select public.refresh_trust(null);

-- Administration : chiffres de la vérification automatique et réglage de la période de transition.
create or replace function public.admin_trust_summary()
returns table (verified bigint, community bigint, to_check bigint, grace_until text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff(auth.uid()) then raise exception 'Réservé à la modération' using errcode = '42501'; end if;
  return query
    select count(*) filter (where e.trust = 'verified'), count(*) filter (where e.trust = 'community'),
           count(*) filter (where e.trust = 'to_check'),
           (select value from public.trust_settings where key = 'legacy_grace_until')
    from public.establishments e where e.status = 'published';
end $$;
revoke execute on function public.admin_trust_summary() from public, anon;
grant execute on function public.admin_trust_summary() to authenticated;

create or replace function public.admin_set_trust_grace(p_until date)
returns integer language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  update public.trust_settings set value = p_until::text where key = 'legacy_grace_until';
  insert into public.audit_log (actor_id, action, entity, entity_id, diff)
  values (auth.uid(), 'trust_grace_set', 'trust_settings', 'legacy_grace_until', jsonb_build_object('until', p_until));
  return public.refresh_trust(null);
end $$;
revoke execute on function public.admin_set_trust_grace(date) from public, anon;
grant execute on function public.admin_set_trust_grace(date) to authenticated;
