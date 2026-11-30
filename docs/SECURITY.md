# Sécurité

## Modèle
- **RLS activée sur toutes les tables** ; le public ne lit que les fiches `published`.
- **Rôles** dans `user_roles`, modifiables par un admin uniquement. Les boutons d'admin masqués dans l'interface ne sont qu'un confort : la protection est serveur.
- **Un propriétaire ne peut pas** publier sa fiche, se vérifier, changer source/propriétaire/slug/« mis en avant ». Toute modification de contenu remet la fiche en « non vérifiée ». Le rôle `pro` ne donne aucun pouvoir supplémentaire.
- **Paiements** : montant lu côté serveur (`pro_tiers`) ; idempotence par clé unique ; webhook authentifié (HMAC-SHA256, comparaison en temps constant), rejeu ignoré, montant comparé ; le statut n'est activé que par le webhook, et uniquement en mode `live`. Aucune donnée de carte stockée.
- **Secrets** : jamais dans le frontend. `service_role` et secrets de paiement uniquement dans les Edge Functions / environnement serveur.
- **Fichiers** : bucket limité à 2 Mo et JPEG/PNG/WebP, écriture dans `<uid>/…` uniquement, photos modérées avant affichage.
- **Compte** : messages identiques que le compte existe ou non (réinitialisation) ; suppression de compte par fonction serveur.
- **Export CSV** : neutralisation de l'injection de formules.
- **En-têtes** (Netlify) : CSP, X-Frame-Options, nosniff, Permissions-Policy.

## Testé automatiquement (`tests/db/rls.test.ts`, vrai PostgreSQL via PGlite, migrations réelles)
Lecture anonyme limitée aux fiches publiées · usurpation du propriétaire et publication directe neutralisées · auto-vérification refusée (propriétaire et rôle pro) · modification de contenu annule la vérification · aucune auto-attribution de rôle · paiements non écrivables par le client · compte pro « actif » non créable par le client · journal d'audit réservé à l'admin · favoris privés · signalements visibles auteur/personnel · montant serveur · idempotence · signature invalide sans effet · montant divergent refusé · rejeu ignoré · mode test n'active rien · fonctions de paiement inaccessibles aux utilisateurs · recherche (accents, distance, rayon).

## Limites connues (non testées ici)
- Limitation de débit : celle de Supabase Auth s'applique ; pas de limitation applicative propre sur les signalements.
- Les politiques de stockage (`storage.objects`) et Supabase Auth réel ne sont pas rejouées par les tests (émulation minimale) : à vérifier sur un projet réel (voir LAUNCH-CHECKLIST).
- CSP à ajuster à l'URL Supabase réelle.

## Durcissement du 30/11/2026
- Base : droits d'écriture retirés au rôle `anon` ; fonctions d'administration non appelables sans connexion (et vérifiées en interne par `_require_admin` / `is_staff`) ; limites de taille ajoutées sur les textes des fiches.
- Clés : aucun secret dans le dépôt ; `.env*` ignorés (sauf `.env.example`) ; variables publiques `VITE_*` définies dans Vercel ; `service_role` et secrets de paiement uniquement en secrets d'Edge Functions.
- Edge Functions : CORS limité à `ALLOWED_ORIGINS` (le module à `*` a été supprimé) ; entrées validées (UUID, fournisseur, clé d'idempotence) ; signature HMAC en temps constant ; montant calculé en base.
- Sauvegardes : copie quotidienne interne (schéma `backup`, 14 jours, `pg_cron`) + workflow GitHub `backup.yml` pour une copie externe chiffrée.
- À régler dans les tableaux de bord : limites de tentatives de connexion et mot de passe compromis (Supabase > Authentication), HTTPS forcé (déjà actif sur Vercel + HSTS).
