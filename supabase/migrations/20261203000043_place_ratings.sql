-- Avis des visiteurs : une note de 1 à 5 par appareil et par fiche (modifiable), avec un commentaire facultatif.
-- La note compte tout de suite dans la moyenne ; le commentaire n'est affiché qu'après acceptation par un modérateur.
create table if not exists public.place_ratings (
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  anon_id uuid not null,
  stars smallint not null check (stars between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 280),
  moderation public.workflow_status not null default 'open',
  moderated_by uuid,
  moderated_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (establishment_id, anon_id)
);
create index if not exists place_ratings_anon_idx on public.place_ratings (anon_id, created_at);
create index if not exists place_ratings_mod_idx on public.place_ratings (moderation, created_at) where comment is not null;
alter table public.place_ratings enable row level security;
-- Aucune lecture ni écriture directe : tout passe par les fonctions ci-dessous.

create or replace function public.rate_place(p_est uuid, p_stars integer, p_comment text, p_anon uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare c text := nullif(btrim(coalesce(p_comment, '')), '');
begin
  if p_est is null or p_anon is null or p_stars is null or p_stars not between 1 and 5 then raise exception 'Avis incomplet'; end if;
  if c is not null and char_length(c) > 280 then raise exception 'Commentaire trop long (280 caractères maximum)'; end if;
  if not exists (select 1 from public.establishments where id = p_est and status = 'published') then raise exception 'Fiche introuvable'; end if;
  if (select count(*) from public.place_ratings where anon_id = p_anon and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Trop d''avis aujourd''hui, merci de réessayer demain' using errcode = '42501';
  end if;
  insert into public.place_ratings (establishment_id, anon_id, stars, comment) values (p_est, p_anon, p_stars, c)
  on conflict (establishment_id, anon_id) do update
    set stars = excluded.stars, comment = excluded.comment, created_at = now(),
        moderation = case when excluded.comment is distinct from place_ratings.comment then 'open'::public.workflow_status else place_ratings.moderation end,
        moderated_by = case when excluded.comment is distinct from place_ratings.comment then null else place_ratings.moderated_by end,
        moderated_at = case when excluded.comment is distinct from place_ratings.comment then null else place_ratings.moderated_at end;
end $$;
revoke execute on function public.rate_place(uuid, integer, text, uuid) from public;
grant execute on function public.rate_place(uuid, integer, text, uuid) to anon, authenticated;

-- Moyenne et nombre de notes, plus les 5 derniers commentaires acceptés (sans identifiant d'appareil).
create or replace function public.rating_summary(p_est uuid)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'avg', (select round(avg(stars)::numeric, 1) from public.place_ratings where establishment_id = p_est),
    'count', (select count(*) from public.place_ratings where establishment_id = p_est),
    'comments', coalesce((select jsonb_agg(jsonb_build_object('stars', stars, 'comment', comment, 'at', created_at) order by created_at desc)
      from (select stars, comment, created_at from public.place_ratings
            where establishment_id = p_est and comment is not null and moderation = 'accepted'
            order by created_at desc limit 5) x), '[]'::jsonb))
$$;
revoke execute on function public.rating_summary(uuid) from public;
grant execute on function public.rating_summary(uuid) to anon, authenticated;

-- Modération des commentaires (modérateurs et administrateurs).
create or replace function public.ratings_for_moderation(p_status public.workflow_status)
returns table (establishment_id uuid, anon_id uuid, name text, slug text, stars smallint, comment text, created_at timestamptz)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.is_staff(auth.uid()) then raise exception 'Accès refusé' using errcode = '42501'; end if;
  return query select r.establishment_id, r.anon_id, e.name, e.slug, r.stars, r.comment, r.created_at
    from public.place_ratings r join public.establishments e on e.id = r.establishment_id
    where r.comment is not null and r.moderation = p_status order by r.created_at desc limit 200;
end $$;
revoke execute on function public.ratings_for_moderation(public.workflow_status) from public, anon;
grant execute on function public.ratings_for_moderation(public.workflow_status) to authenticated;

create or replace function public.moderate_rating(p_est uuid, p_anon uuid, p_status public.workflow_status)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.is_staff(auth.uid()) then raise exception 'Accès refusé' using errcode = '42501'; end if;
  update public.place_ratings set moderation = p_status, moderated_by = auth.uid(), moderated_at = now()
    where establishment_id = p_est and anon_id = p_anon;
end $$;
revoke execute on function public.moderate_rating(uuid, uuid, public.workflow_status) from public, anon;
grant execute on function public.moderate_rating(uuid, uuid, public.workflow_status) to authenticated;
