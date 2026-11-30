-- Lot B : modération des images. Bucket privé, colonnes de modération, un seul cliché principal par fiche.
-- (Appliquée via MCP le 24/11/2026 ; voir ETAT.md.)
alter table public.photos
  add column if not exists caption text check (caption is null or char_length(caption) <= 200),
  add column if not exists position int not null default 0,
  add column if not exists is_primary boolean not null default false,
  add column if not exists source text check (source is null or char_length(source) <= 200),
  add column if not exists moderated_by uuid,
  add column if not exists moderated_at timestamptz,
  add column if not exists moderation_note text check (moderation_note is null or char_length(moderation_note) <= 500);
create unique index if not exists photos_one_primary on public.photos (establishment_id) where is_primary and moderation = 'accepted';
create index if not exists photos_est_idx on public.photos (establishment_id, moderation, position);
create or replace function public.photos_before_write() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if new.moderation is distinct from old.moderation or new.is_primary is distinct from old.is_primary
       or new.position is distinct from old.position or new.caption is distinct from old.caption then
      if not public.is_staff(auth.uid()) then raise exception 'moderation reserved to staff'; end if;
      new.moderated_by := auth.uid(); new.moderated_at := now();
    end if;
    if new.moderation <> 'accepted' then new.is_primary := false; end if;
  end if;
  if new.is_primary then
    update public.photos set is_primary = false where establishment_id = new.establishment_id and id <> new.id and is_primary;
  end if;
  return new;
end $$;
drop trigger if exists photos_before_write on public.photos;
create trigger photos_before_write before insert or update on public.photos for each row execute function public.photos_before_write();
revoke all on function public.photos_before_write() from public, anon, authenticated;
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    update storage.buckets set public = false where id = 'establishment-photos';
    drop policy if exists photos_bucket_read on storage.objects;
    execute $p$create policy photos_bucket_read on storage.objects for select using (
      bucket_id = 'establishment-photos' and (
        (storage.foldername(name))[1] = (select auth.uid())::text
        or public.is_staff((select auth.uid()))
        or exists (select 1 from public.photos p where p.storage_path = storage.objects.name and p.moderation = 'accepted')
      )
    )$p$;
  end if;
end $$;
