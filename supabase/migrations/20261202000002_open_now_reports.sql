-- 1) Provenance des téléphones et horaires repris d'OpenStreetMap : affichés « à confirmer » tant qu'un humain ne les a pas validés.
alter table public.establishments
  add column if not exists phone_source text,
  add column if not exists hours_source text;

-- Toute saisie d'horaires par un membre de l'équipe ou le propriétaire vaut confirmation.
create or replace function public.opening_hours_confirmed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    update public.establishments set hours_source = null where id = new.establishment_id and hours_source is not null;
  end if;
  return new;
end $$;
drop trigger if exists opening_hours_confirmed on public.opening_hours;
create trigger opening_hours_confirmed after insert on public.opening_hours
  for each row execute function public.opening_hours_confirmed();

-- Un téléphone modifié par un humain n'est plus « à confirmer ».
create or replace function public.phone_confirmed() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and new.phone is distinct from old.phone then new.phone_source := null; end if;
  return new;
end $$;
drop trigger if exists phone_confirmed on public.establishments;
create trigger phone_confirmed before update of phone on public.establishments
  for each row execute function public.phone_confirmed();

-- 2) L'état ouvert/fermé est déjà calculé par search_establishments (is_open) ; index pour ses jointures.
create index if not exists opening_hours_est_idx on public.opening_hours (establishment_id);

-- 3) Signalement sans compte : identifiant anonyme de l'appareil, limité pour éviter les abus.
alter table public.reports alter column reporter_id drop not null;
alter table public.reports add column if not exists anon_id uuid;
create index if not exists reports_anon_idx on public.reports (anon_id, created_at) where anon_id is not null;
create index if not exists reports_est_idx on public.reports (establishment_id);

create or replace function public.report_anonymous(p_est uuid, p_type public.report_type, p_message text, p_anon uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_anon is null or p_est is null then raise exception 'Signalement incomplet'; end if;
  if char_length(trim(coalesce(p_message, ''))) not between 5 and 1000 then raise exception 'Message de 5 à 1000 caractères'; end if;
  if not exists (select 1 from public.establishments where id = p_est and status = 'published') then raise exception 'Fiche introuvable'; end if;
  if (select count(*) from public.reports where anon_id = p_anon and created_at > now() - interval '1 day') >= 5 then
    raise exception 'Trop de signalements aujourd''hui, merci de réessayer demain' using errcode = '42501';
  end if;
  if (select count(*) from public.reports where establishment_id = p_est and anon_id is not null and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Cette fiche a déjà reçu beaucoup de signalements aujourd''hui' using errcode = '42501';
  end if;
  insert into public.reports (establishment_id, reporter_id, anon_id, type, message)
  values (p_est, null, p_anon, p_type, trim(p_message));
end $$;
revoke execute on function public.report_anonymous from public;
grant execute on function public.report_anonymous to anon, authenticated;
