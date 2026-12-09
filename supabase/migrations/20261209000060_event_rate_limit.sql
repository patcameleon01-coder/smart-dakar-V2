-- Sécurité : on ne peut plus gonfler les statistiques d'une fiche en changeant d'identifiant anonyme en boucle.
-- Plafond : 20 événements du même type par fiche et par minute, 1 000 par jour (au-delà, ignorés sans erreur).
create or replace function public.track_establishment_event(p_est uuid, p_anon uuid, p_kind text)
returns void language plpgsql security definer set search_path = public as $$
declare v_day date := (now() at time zone 'Africa/Dakar')::date;
begin
  if p_kind not in ('view','call','whatsapp','directions','website','share') or p_anon is null then return; end if;
  if not exists (select 1 from establishments where id = p_est and status = 'published') then return; end if;
  if (select count(*) from establishment_events
        where establishment_id = p_est and kind = p_kind and day = v_day
          and created_at > now() - interval '1 minute') >= 20 then return; end if;
  if (select count(*) from establishment_events
        where establishment_id = p_est and kind = p_kind and day = v_day) >= 1000 then return; end if;
  insert into establishment_events (establishment_id, anon_id, kind) values (p_est, p_anon, p_kind)
  on conflict do nothing;
end $$;
revoke execute on function public.track_establishment_event(uuid, uuid, text) from public;
grant execute on function public.track_establishment_event(uuid, uuid, text) to anon, authenticated;
