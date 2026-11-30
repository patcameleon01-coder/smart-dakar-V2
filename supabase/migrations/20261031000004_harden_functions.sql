-- Smart Dakar — durcissement des fonctions (appliqué au projet réel le 31/10/2026 sous le nom « harden_functions »).
-- Les fonctions de déclencheur ne doivent pas être appelables depuis l'API ; les fonctions utilitaires fixent leur search_path.

revoke execute on function public.audit_row() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.protect_establishment_fields() from public, anon, authenticated;

alter function public.norm_text(text) set search_path = public;
alter function public.set_updated_at() set search_path = public;
