-- Les visites de l'équipe (administrateurs, modérateurs) ne comptent pas dans les statistiques.
-- 1) Un appel fait en étant connecté comme membre de l'équipe n'est jamais enregistré.
-- 2) L'appareil d'un membre de l'équipe est mémorisé (identifiant anonyme) : même déconnecté, ses visites ne comptent plus,
--    et ses visites passées sont retirées des statistiques.

create table if not exists public.excluded_devices (
  anon_id uuid primary key,
  user_id uuid,
  created_at timestamptz not null default now()
);
alter table public.excluded_devices enable row level security;
-- aucune politique : lecture et écriture uniquement par les fonctions ci-dessous.

create or replace function public.exclude_my_device(p_anon uuid)
 returns integer
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare n integer := 0; m integer := 0;
begin
  if p_anon is null or auth.uid() is null or not public.is_staff(auth.uid()) then return 0; end if;
  insert into public.excluded_devices(anon_id, user_id) values (p_anon, auth.uid()) on conflict (anon_id) do nothing;
  delete from public.app_events where anon_id = p_anon; get diagnostics n = row_count;
  delete from public.establishment_events where anon_id = p_anon; get diagnostics m = row_count;
  return n + m;
end $function$;
revoke all on function public.exclude_my_device(uuid) from public, anon;
grant execute on function public.exclude_my_device(uuid) to authenticated;

create or replace function public.track_app_event(p_anon uuid, p_kind text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if p_anon is null or p_kind not in ('visit','standalone','install') then return; end if;
  if auth.uid() is not null and public.is_staff(auth.uid()) then return; end if;
  if exists (select 1 from public.excluded_devices where anon_id = p_anon) then return; end if;
  if (select count(*) from public.app_events where created_at > now() - interval '1 hour') >= 3000 then return; end if;
  insert into public.app_events(anon_id, kind) values (p_anon, p_kind) on conflict do nothing;
end $function$;

create or replace function public.track_establishment_event(p_est uuid, p_anon uuid, p_kind text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_day date := (now() at time zone 'Africa/Dakar')::date;
begin
  if p_kind not in ('view','call','whatsapp','directions','website','share') or p_anon is null then return; end if;
  if auth.uid() is not null and public.is_staff(auth.uid()) then return; end if;
  if exists (select 1 from public.excluded_devices where anon_id = p_anon) then return; end if;
  if not exists (select 1 from establishments where id = p_est and status = 'published') then return; end if;
  if (select count(*) from establishment_events
        where establishment_id = p_est and kind = p_kind and day = v_day
          and created_at > now() - interval '1 minute') >= 20 then return; end if;
  if (select count(*) from establishment_events
        where establishment_id = p_est and kind = p_kind and day = v_day) >= 1000 then return; end if;
  insert into establishment_events (establishment_id, anon_id, kind) values (p_est, p_anon, p_kind)
  on conflict do nothing;
end $function$;
