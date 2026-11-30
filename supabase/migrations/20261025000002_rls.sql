-- Smart Dakar — sécurité au niveau des lignes (RLS)
-- Règle : toute table exposée a RLS activé. Les écritures sensibles (paiements, rôles, audit)
-- ne sont possibles que côté serveur (service_role) ou via des fonctions SECURITY DEFINER dédiées.

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.sources enable row level security;
alter table public.establishments enable row level security;
alter table public.opening_hours enable row level security;
alter table public.price_history enable row level security;
alter table public.photos enable row level security;
alter table public.favorites enable row level security;
alter table public.reports enable row level security;
alter table public.edit_proposals enable row level security;
alter table public.pro_tiers enable row level security;
alter table public.pro_accounts enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.tips enable row level security;
alter table public.audit_log enable row level security;

-- Privilèges de base : on retire le superflu aux rôles API.
revoke all on public.payments, public.payment_events, public.audit_log from anon, authenticated;
grant select on public.payments to authenticated;
grant select on public.audit_log to authenticated;       -- filtré par RLS (admin)
grant select on public.payment_events to authenticated;  -- filtré par RLS (staff)
revoke all on public.profiles, public.user_roles, public.favorites, public.reports,
  public.edit_proposals, public.pro_accounts from anon;

-- ---------------------------------------------------------------------------
-- Profils et rôles
-- ---------------------------------------------------------------------------
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff(auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy roles_select on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy roles_admin_insert on public.user_roles for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin'));
create policy roles_admin_update on public.user_roles for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy roles_admin_delete on public.user_roles for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- ---------------------------------------------------------------------------
-- Référentiels publics
-- ---------------------------------------------------------------------------
create policy categories_read on public.categories for select to anon, authenticated using (true);
create policy categories_admin_write on public.categories for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create policy sources_read on public.sources for select to anon, authenticated using (true);
create policy sources_staff_write on public.sources for all to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

create policy pro_tiers_read on public.pro_tiers for select to anon, authenticated using (true);

create policy tips_read on public.tips for select to anon, authenticated
  using (published or public.is_staff(auth.uid()));
create policy tips_staff_write on public.tips for all to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

-- ---------------------------------------------------------------------------
-- Établissements : lecture publique des fiches publiées uniquement
-- ---------------------------------------------------------------------------
create policy est_read on public.establishments for select to anon, authenticated
  using (status = 'published' or owner_id = auth.uid() or public.is_staff(auth.uid()));
create policy est_insert on public.establishments for insert to authenticated
  with check (auth.uid() is not null);   -- le trigger force brouillon / non vérifié / propriétaire
create policy est_update on public.establishments for update to authenticated
  using (owner_id = auth.uid() or public.is_staff(auth.uid()))
  with check (owner_id = auth.uid() or public.is_staff(auth.uid()));
create policy est_delete on public.establishments for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- Tables dépendantes : visibles si la fiche parente est visible ; modifiables par propriétaire ou personnel.
create policy hours_read on public.opening_hours for select to anon, authenticated
  using (exists (select 1 from public.establishments e where e.id = establishment_id));
create policy hours_write on public.opening_hours for all to authenticated
  using (exists (select 1 from public.establishments e
                 where e.id = establishment_id and (e.owner_id = auth.uid() or public.is_staff(auth.uid()))))
  with check (exists (select 1 from public.establishments e
                 where e.id = establishment_id and (e.owner_id = auth.uid() or public.is_staff(auth.uid()))));

create policy prices_read on public.price_history for select to anon, authenticated
  using (exists (select 1 from public.establishments e where e.id = establishment_id));
create policy prices_write on public.price_history for all to authenticated
  using (exists (select 1 from public.establishments e
                 where e.id = establishment_id and (e.owner_id = auth.uid() or public.is_staff(auth.uid()))))
  with check (exists (select 1 from public.establishments e
                 where e.id = establishment_id and (e.owner_id = auth.uid() or public.is_staff(auth.uid()))));

create policy photos_read on public.photos for select to anon, authenticated
  using (moderation = 'accepted' or uploaded_by = auth.uid() or public.is_staff(auth.uid()));
create policy photos_insert on public.photos for insert to authenticated
  with check (uploaded_by = auth.uid() and moderation = 'open');
create policy photos_staff_update on public.photos for update to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy photos_delete on public.photos for delete to authenticated
  using (uploaded_by = auth.uid() or public.is_staff(auth.uid()));

-- ---------------------------------------------------------------------------
-- Favoris, signalements, propositions
-- ---------------------------------------------------------------------------
create policy fav_all_own on public.favorites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy reports_insert on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'open' and resolved_by is null);
create policy reports_select on public.reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_staff(auth.uid()));
create policy reports_staff_update on public.reports for update to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

create policy proposals_insert on public.edit_proposals for insert to authenticated
  with check (proposer_id = auth.uid() and status = 'open' and reviewed_by is null);
create policy proposals_select on public.edit_proposals for select to authenticated
  using (proposer_id = auth.uid() or public.is_staff(auth.uid()));
create policy proposals_staff_update on public.edit_proposals for update to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

-- ---------------------------------------------------------------------------
-- Pro, paiements, audit
-- ---------------------------------------------------------------------------
create policy pro_select on public.pro_accounts for select to authenticated
  using (owner_id = auth.uid() or public.is_staff(auth.uid()));
create policy pro_insert on public.pro_accounts for insert to authenticated
  with check (
    owner_id = auth.uid()
    and status = 'pending_payment'
    and activated_at is null
    and exists (select 1 from public.establishments e where e.id = establishment_id and e.owner_id = auth.uid())
  );
create policy pro_staff_update on public.pro_accounts for update to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

create policy payments_select on public.payments for select to authenticated
  using (user_id = auth.uid() or public.is_staff(auth.uid()));
create policy payment_events_select on public.payment_events for select to authenticated
  using (public.is_staff(auth.uid()));
create policy audit_select on public.audit_log for select to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- ---------------------------------------------------------------------------
-- Stockage des photos (bucket borné en taille et en type MIME)
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('establishment-photos', 'establishment-photos', true, 2097152,
            array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do nothing;

    execute $p$create policy photos_bucket_read on storage.objects for select to anon, authenticated
      using (bucket_id = 'establishment-photos')$p$;
    -- Écriture limitée au dossier de l'utilisateur : <uid>/fichier
    execute $p$create policy photos_bucket_insert on storage.objects for insert to authenticated
      with check (bucket_id = 'establishment-photos' and (storage.foldername(name))[1] = auth.uid()::text)$p$;
    execute $p$create policy photos_bucket_delete on storage.objects for delete to authenticated
      using (bucket_id = 'establishment-photos'
             and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff(auth.uid())))$p$;
  end if;
end $$;
