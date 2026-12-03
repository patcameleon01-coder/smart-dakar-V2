-- Logos de marque partagés entre agences (demande de l'administrateur, 03/12/2026).
-- À exécuter APRÈS la publication du code qui gère les chemins suffixés « # » (signPhotoUrls/storageKey).
with brands(pat, excl, file, caption) as (values
  ('(sgbs|soci[ée]t[ée] g[ée]n[ée]rale)', '^$', '1f07b892-1511-4dad-aa9c-f7bc3afe4544/9d0dbea6-aa55-499b-887c-fb31b128528f.webp', 'Logo Société Générale'),
  ('(banque islamique|\ybis\y)', '^CEM ', '1f07b892-1511-4dad-aa9c-f7bc3afe4544/f86f4c3d-ae5a-4748-bd29-f866acdb0e6b.webp', 'Logo Banque Islamique du Sénégal'),
  ('coris', '^$', '1f07b892-1511-4dad-aa9c-f7bc3afe4544/2c0fbf6e-5931-46aa-881a-b590575d59cc.webp', 'Logo Coris Bank International'),
  ('(fbn ?bank)', '^$', '1f07b892-1511-4dad-aa9c-f7bc3afe4544/9a9a9a1f-f0de-405f-a516-245e2c98a8fb.webp', 'Logo FBNBank'))
insert into photos (establishment_id, storage_path, alt_text, caption, moderation, is_primary, position, moderated_at, moderation_note)
select e.id, b.file || '#' || e.slug, b.caption, b.caption, 'accepted', true, 0, now(), 'Logo de marque partagé (demande de l''administrateur, 03/12/2026)'
from brands b join establishments e on e.status = 'published' and e.name ~* b.pat and e.name !~* b.excl
where not exists (select 1 from photos p where p.establishment_id = e.id and (p.storage_path = b.file or p.storage_path like b.file || '#%'));
