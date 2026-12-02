-- Contrôle automatique d'existence des lieux (recherche Google Maps Places, 100 fiches par jour, re-contrôle tous les 30 jours).
-- Conditions Google : on ne conserve que l'identifiant de lieu Google (place_id, autorisé sans limite) et notre propre verdict.
-- Aucune donnée Google (nom, position, adresse, avis) n'est enregistrée ni affichée.
create table if not exists public.place_checks (
  establishment_id uuid primary key references public.establishments (id) on delete cascade,
  google_place_id text,
  status text not null check (status in ('found', 'not_found', 'closed')),
  checked_at timestamptz not null default now()
);
alter table public.place_checks enable row level security; -- aucune lecture publique directe

-- Prochaines fiches à contrôler : jamais contrôlées d'abord, puis les plus anciennes (plus de 30 jours).
-- Réservées au service interne (fonction Supabase « verify-places », clé de service injectée par la plateforme).
create or replace function public.places_to_check(p_limit integer default 100)
returns table (id uuid, name text, lat double precision, lng double precision, category text, commune text)
language plpgsql stable security definer set search_path = public as $$
begin
  return query
    select e.id, e.name, e.lat, e.lng, c.name_fr, e.commune
    from public.establishments e
    join public.categories c on c.id = e.category_id
    left join public.place_checks k on k.establishment_id = e.id
    where e.status = 'published' and e.lat is not null
      and (k.checked_at is null or k.checked_at < now() - interval '30 days')
    order by k.checked_at nulls first, e.id
    limit least(greatest(p_limit, 1), 200);
end $$;
revoke execute on function public.places_to_check(integer) from public, anon, authenticated;
grant execute on function public.places_to_check(integer) to service_role;

-- Résultats du contrôle : [{ "id": "...", "status": "found|not_found|closed", "place_id": "..." }]
create or replace function public.ingest_place_checks(p_rows jsonb)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer := 0; r jsonb;
begin
  for r in select * from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) loop
    if (r->>'status') not in ('found', 'not_found', 'closed') then continue; end if;
    insert into public.place_checks (establishment_id, google_place_id, status, checked_at)
    values ((r->>'id')::uuid, nullif(r->>'place_id', ''), r->>'status', now())
    on conflict (establishment_id) do update set google_place_id = excluded.google_place_id, status = excluded.status, checked_at = now();
    perform public.refresh_trust((r->>'id')::uuid);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function public.ingest_place_checks(jsonb) from public, anon, authenticated;
grant execute on function public.ingest_place_checks(jsonb) to service_role;

-- Règle de confiance avec le contrôle d'existence.
do $do$
declare d text;
begin
  d := pg_get_functiondef('public.refresh_trust(uuid)'::regprocedure);
  d := replace(d, $a$      e.owner_id is not null as owned,$a$, $a$      e.owner_id is not null as owned,
      (select k.status from public.place_checks k where k.establishment_id = e.id and k.checked_at > now() - interval '45 days') as chk,$a$);
  d := replace(d, $a$        when closed_reps > 0 or reps >= 2 or (no >= 2 and no > yes) then 'to_check'$a$,
                  $a$        when closed_reps > 0 or chk = 'closed' or reps >= 2 or (no >= 2 and no > yes) then 'to_check'$a$);
  d := replace(d, $a$        when lvl >= 3 or owned or (yes >= 3 and no * 3 <= yes) then 'verified'$a$,
                  $a$        when lvl >= 3 or owned or chk = 'found' or (yes >= 3 and no * 3 <= yes) then 'verified'$a$);
  d := replace(d, $a$        when closed_reps > 0 then 'Signalé comme fermé'$a$,
                  $a$        when closed_reps > 0 then 'Signalé comme fermé'
        when chk = 'closed' then 'Indiqué fermé définitivement lors du contrôle automatique'$a$);
  d := replace(d, $a$        when owned then 'Fiche gérée par l''établissement'$a$,
                  $a$        when owned then 'Fiche gérée par l''établissement'
        when chk = 'found' then 'Existence confirmée par contrôle automatique'$a$);
  if position($a$chk = 'found'$a$ in d) = 0 or position('as chk' in d) = 0 or position($a$chk = 'closed' or$a$ in d) = 0 then
    raise exception 'patch incomplet';
  end if;
  execute d;
end $do$;

-- Résumé administrateur enrichi : résultats du contrôle automatique.
drop function if exists public.admin_trust_summary();
create function public.admin_trust_summary()
returns table (verified bigint, community bigint, to_check bigint, grace_until text, checked bigint, found bigint, not_found bigint, closed bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff(auth.uid()) then raise exception 'Réservé à la modération' using errcode = '42501'; end if;
  return query
    select count(*) filter (where e.trust = 'verified'), count(*) filter (where e.trust = 'community'),
           count(*) filter (where e.trust = 'to_check'),
           (select value from public.trust_settings where key = 'legacy_grace_until'),
           (select count(*) from public.place_checks),
           (select count(*) from public.place_checks where status = 'found'),
           (select count(*) from public.place_checks where status = 'not_found'),
           (select count(*) from public.place_checks where status = 'closed')
    from public.establishments e where e.status = 'published';
end $$;
revoke execute on function public.admin_trust_summary() from public, anon;
grant execute on function public.admin_trust_summary() to authenticated;
