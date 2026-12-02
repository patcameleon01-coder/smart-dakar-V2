-- Appliquée le 2026-12-02 (choix utilisateur « Les deux ») : transition jusqu'au 1er juin 2027 pour les fiches validées en lot.
update public.trust_settings set value = '2027-06-01' where key = 'legacy_grace_until';
select public.refresh_trust(null);
