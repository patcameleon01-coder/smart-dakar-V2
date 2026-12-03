-- Durcissement (audit Supabase du 3 déc. 2026) — sans effet visible pour les utilisateurs.
-- 1. Fonctions de déclencheur : jamais appelées directement, retirées de l'API publique.
revoke execute on function public.opening_hours_confirmed() from public, anon, authenticated;
revoke execute on function public.reports_refresh_trust() from public, anon, authenticated;
-- 2. commune_at : utilisée seulement par des fonctions internes (SECURITY DEFINER), pas par l'app.
revoke execute on function public.commune_at(double precision, double precision) from public, anon, authenticated;
-- 3. Fonctions de calcul d'itinéraire (appelées par plan_trip_v2, ouvert au public) : chemin de recherche figé.
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('tp_dist', 'tp_proj', 'tp_tokens', 'tp_expand')
  loop
    execute format('alter function %s set search_path = public, pg_temp', f);
  end loop;
end $$;
-- 4. Index en double sur reports.
drop index if exists public.reports_establishment_id_fk_idx;
