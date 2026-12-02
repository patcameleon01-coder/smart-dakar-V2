-- Formulaire de contact public (page À propos) : message rangé dans les signalements, sans fiche associée.
-- Même garde-fou que les signalements sans compte : 5 messages par appareil et par jour.
create or replace function public.contact_anonymous(p_message text, p_reply_to text, p_anon uuid)
returns void language plpgsql security definer set search_path = public as $$
declare msg text := trim(coalesce(p_message, ''));
begin
  if p_anon is null then raise exception 'Message incomplet'; end if;
  if char_length(msg) not between 10 and 2000 then raise exception 'Message de 10 à 2000 caractères'; end if;
  if p_reply_to is not null and char_length(p_reply_to) > 160 then raise exception 'Adresse de réponse trop longue'; end if;
  if (select count(*) from public.reports where anon_id = p_anon and created_at > now() - interval '1 day') >= 5 then
    raise exception 'Trop de messages aujourd''hui, merci de réessayer demain' using errcode = '42501';
  end if;
  insert into public.reports (establishment_id, reporter_id, anon_id, type, message)
  values (null, null, p_anon, 'other',
          '[Contact] ' || msg || case when coalesce(trim(p_reply_to), '') <> '' then E'\n— Réponse à : ' || trim(p_reply_to) else '' end);
end $$;
revoke execute on function public.contact_anonymous(text, text, uuid) from public;
grant execute on function public.contact_anonymous(text, text, uuid) to anon, authenticated;
