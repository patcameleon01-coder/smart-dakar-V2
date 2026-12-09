-- Vignettes illustrées de la page d'accueil (rubrique « Mobilité et transports »),
-- modifiables par l'administrateur : libellé, lien, image et crédit.

create table if not exists public.home_tiles (
  id uuid primary key default gen_random_uuid(),
  section text not null default 'mobility' check (section in ('mobility')),
  label_fr text not null check (char_length(btrim(label_fr)) between 1 and 40),
  label_en text check (label_en is null or char_length(label_en) <= 40),
  href text not null check (href ~ '^/[A-Za-z0-9/_?=&%.#-]*$' and char_length(href) <= 200),
  image_url text not null check (
    image_url ~ '^https://(upload|thumb)\.wikimedia\.org/'
    or image_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/home-tiles/'
    or image_url ~ '^/[A-Za-z0-9/_.-]+$'
  ),
  image_credit text check (image_credit is null or char_length(image_credit) <= 160),
  position smallint not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists home_tiles_section_idx on public.home_tiles (section, position);

alter table public.home_tiles enable row level security;

drop policy if exists home_tiles_read on public.home_tiles;
create policy home_tiles_read on public.home_tiles for select
  using (active or public.has_role((select auth.uid()), 'admin'));
drop policy if exists home_tiles_ins on public.home_tiles;
create policy home_tiles_ins on public.home_tiles for insert
  with check (public.has_role((select auth.uid()), 'admin'));
drop policy if exists home_tiles_upd on public.home_tiles;
create policy home_tiles_upd on public.home_tiles for update
  using (public.has_role((select auth.uid()), 'admin'))
  with check (public.has_role((select auth.uid()), 'admin'));
drop policy if exists home_tiles_del on public.home_tiles;
create policy home_tiles_del on public.home_tiles for delete
  using (public.has_role((select auth.uid()), 'admin'));

grant select on public.home_tiles to anon, authenticated;
grant insert, update, delete on public.home_tiles to authenticated;

-- Vignettes de départ : photos Wikimedia Commons sous licence libre (auteur et licence affichés).
insert into public.home_tiles (section, label_fr, label_en, href, image_url, image_credit, position)
select 'mobility', v.fr, v.en, v.href, v.img, v.credit, v.pos
from (values
  ('TER', 'TER', '/categorie/ter', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Train_Express_R%C3%A9gional_de_Dakar.jpg/330px-Train_Express_R%C3%A9gional_de_Dakar.jpg', 'Pamgueye — CC BY-SA 4.0 · Wikimedia Commons', 1),
  ('BRT', 'BRT', '/categorie/brt', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/Bus_Rapid_Transit.jpg/330px-Bus_Rapid_Transit.jpg', 'Serigne20 — CC0 · Wikimedia Commons', 2),
  ('Dakar Dem Dikk', 'Dakar Dem Dikk', '/categorie/dakar-dem-dikk', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4b/Bus_Dakar_Dem_Dikk_dans_les_rues_de_Dakar_au_S%C3%A9n%C3%A9gal_le_21_juillet_2021.jpg/330px-Bus_Dakar_Dem_Dikk_dans_les_rues_de_Dakar_au_S%C3%A9n%C3%A9gal_le_21_juillet_2021.jpg', 'Martin a1999a — CC BY-SA 4.0 · Wikimedia Commons', 3),
  ('Minibus AFTU', 'AFTU minibuses', '/lignes', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Bus_AFTU_du_Senegal.jpg/330px-Bus_AFTU_du_Senegal.jpg', 'MZ — CC BY-SA 4.0 · Wikimedia Commons', 4)
) as v(fr, en, href, img, credit, pos)
where not exists (select 1 from public.home_tiles where section = 'mobility');

-- Stockage public des images ajoutées par l'administrateur.
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('home-tiles', 'home-tiles', true, 2097152, array['image/webp', 'image/jpeg'])
    on conflict (id) do nothing;
    drop policy if exists home_tiles_obj_read on storage.objects;
    execute $p$create policy home_tiles_obj_read on storage.objects for select using (bucket_id = 'home-tiles')$p$;
    drop policy if exists home_tiles_obj_ins on storage.objects;
    execute $p$create policy home_tiles_obj_ins on storage.objects for insert with check (bucket_id = 'home-tiles' and public.has_role((select auth.uid()), 'admin'))$p$;
    drop policy if exists home_tiles_obj_del on storage.objects;
    execute $p$create policy home_tiles_obj_del on storage.objects for delete using (bucket_id = 'home-tiles' and public.has_role((select auth.uid()), 'admin'))$p$;
  end if;
end $$;
