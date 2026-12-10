-- Confirmation des lieux (« ce lieu existe / n'existe plus ») : plus de plafond quotidien pour l'administrateur ;
-- tous les autres gardent la limite de 20 avis par jour et par appareil.
create or replace function public.confirm_place(p_est uuid, p_ok boolean, p_anon uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_est is null or p_anon is null or p_ok is null then raise exception 'Avis incomplet'; end if;
  if not exists (select 1 from public.establishments where id = p_est and status = 'published') then raise exception 'Fiche introuvable'; end if;
  if not (auth.uid() is not null and public.has_role(auth.uid(), 'admin'))
     and (select count(*) from public.place_confirmations where anon_id = p_anon and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Trop d''avis aujourd''hui, merci de réessayer demain' using errcode = '42501';
  end if;
  insert into public.place_confirmations (establishment_id, anon_id, ok) values (p_est, p_anon, p_ok)
  on conflict (establishment_id, anon_id) do update set ok = excluded.ok, created_at = now();
  perform public.refresh_trust(p_est);
end $$;
revoke execute on function public.confirm_place(uuid, boolean, uuid) from public;
grant execute on function public.confirm_place(uuid, boolean, uuid) to anon, authenticated;
