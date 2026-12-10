-- Journal des modifications allégé : pour une mise à jour, on ne garde que les champs réellement modifiés
-- (avant / après), sans les champs purement techniques. Les créations et suppressions restent complètes.
create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  o jsonb; n jsonb; d_old jsonb := '{}'::jsonb; d_new jsonb := '{}'::jsonb; k text;
  ignored constant text[] := array['updated_at', 'loc_checked_at', 'trust_at'];
begin
  if tg_op = 'UPDATE' then
    o := to_jsonb(old); n := to_jsonb(new);
    for k in select jsonb_object_keys(n) loop
      if not (k = any (ignored)) and (n -> k) is distinct from (o -> k) then
        d_old := d_old || jsonb_build_object(k, o -> k);
        d_new := d_new || jsonb_build_object(k, n -> k);
      end if;
    end loop;
    if d_new = '{}'::jsonb then return new; end if; -- rien d'utile n'a changé
    insert into public.audit_log (actor_id, action, entity, entity_id, diff)
    values (auth.uid(), tg_op, tg_table_name, n ->> 'id', jsonb_build_object('old', d_old, 'new', d_new));
    return new;
  end if;
  insert into public.audit_log (actor_id, action, entity, entity_id, diff)
  values (
    auth.uid(), tg_op, tg_table_name,
    coalesce((to_jsonb(new) ->> 'id'), (to_jsonb(old) ->> 'id')),
    case tg_op when 'INSERT' then jsonb_build_object('new', to_jsonb(new)) else jsonb_build_object('old', to_jsonb(old)) end
  );
  return coalesce(new, old);
end $$;

-- Entrées déjà enregistrées : même règle (on garde ce qui a changé, on retire les copies complètes).
with c as (
  select a.id,
    (select coalesce(jsonb_object_agg(k, a.diff -> 'old' -> k), '{}'::jsonb) from jsonb_object_keys(a.diff -> 'new') k
      where not (k = any (array['updated_at', 'loc_checked_at', 'trust_at'])) and (a.diff -> 'new' -> k) is distinct from (a.diff -> 'old' -> k)) d_old,
    (select coalesce(jsonb_object_agg(k, a.diff -> 'new' -> k), '{}'::jsonb) from jsonb_object_keys(a.diff -> 'new') k
      where not (k = any (array['updated_at', 'loc_checked_at', 'trust_at'])) and (a.diff -> 'new' -> k) is distinct from (a.diff -> 'old' -> k)) d_new
  from public.audit_log a
  where a.action = 'UPDATE' and a.diff ? 'old' and a.diff ? 'new' and jsonb_typeof(a.diff -> 'new') = 'object'
)
update public.audit_log a set diff = jsonb_build_object('old', c.d_old, 'new', c.d_new)
from c where a.id = c.id and c.d_new <> '{}'::jsonb;

-- Mises à jour sans changement utile (purement techniques) : retirées du journal.
with c as (
  select a.id from public.audit_log a
  where a.action = 'UPDATE' and jsonb_typeof(a.diff -> 'new') = 'object'
    and not exists (
      select 1 from jsonb_object_keys(a.diff -> 'new') k
      where not (k = any (array['updated_at', 'loc_checked_at', 'trust_at'])) and (a.diff -> 'new' -> k) is distinct from (a.diff -> 'old' -> k)
    )
)
delete from public.audit_log a using c where a.id = c.id;
