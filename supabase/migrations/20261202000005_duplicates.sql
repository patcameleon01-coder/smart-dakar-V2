-- Appliquée le 2026-12-02 sous le nom archive_true_duplicates (accord : « Archiver les vrais doublons »).
-- 8 doublons réels archivés (réversible) : même nom et catégorie à < 80 m, même téléphone, lieu unique compté deux fois,
-- Lac Rose enregistré sous deux noms. Trace : audit_log, action 'duplicate_archived'.
-- Les noms « … #n » sont conservés : ce sont des lieux distincts à la même adresse approximative
-- (contrainte establishments_dedupe_idx) ; il faut des noms ou adresses précis pour les distinguer.
select 1;
