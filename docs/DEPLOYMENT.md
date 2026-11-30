# Déploiement

## 1. Supabase
> **Déjà fait** pour le projet `dgcijuuxccuirsrqjids` (migrations, catégories, bucket). Restent les points 3 à 5 ci-dessous. Les clés publiques sont dans `.env.production`.

1. Créez un projet (un par environnement : dev, test, prod).
2. Appliquez les migrations dans l'ordre : `supabase/migrations/*.sql` (CLI : `supabase link` puis `supabase db push`), puis `supabase/seed/categories.sql`.
3. Auth : activez la confirmation d'e-mail, définissez l'URL du site et les URL de redirection (`https://VOTRE-DOMAINE`, `/nouveau-mot-de-passe`).
4. Edge Functions : `supabase functions deploy create-payment payment-webhook delete-account`. Secrets : `supabase secrets set ALLOWED_ORIGINS=https://VOTRE-DOMAINE PAYMENT_PROVIDERS=… PAYMENT_WEBHOOK_SECRET=… PAYMENT_MODE=test`.
5. Créez le premier administrateur (ADMIN-GUIDE).

## 2. Web (Netlify)
`netlify.toml` est prêt. Variables : `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, optionnel `VITE_WEATHER_API_BASE=https://api.open-meteo.com/v1/forecast`, `VITE_PAYMENT_PROVIDERS` (vide tant qu'aucun prestataire n'est réellement branché). Ne jamais définir `VITE_DEMO_DATA` en production (ignoré en build de production). Adapter la CSP à l'URL Supabase.

## 3. Android / iOS (Capacitor)
```bash
npm i @capacitor/android @capacitor/ios
npx cap add android && npm run build && npx cap sync
npx cap open android      # Android Studio : signature, publication Play Store
```
iOS exige un Mac avec Xcode et un compte développeur Apple. Le dossier `android/`/`ios/` est ignoré par git par défaut : retirez-le de `.gitignore` si vous voulez le versionner.

## 4. Cartographie
Les tuiles publiques d'OpenStreetMap ne conviennent pas à un fort trafic commercial. Avant le lancement, passez à un fournisseur de tuiles (MapTiler, Stadia, auto-hébergement…) via `VITE_TILE_URL`, et mettez à jour l'attribution.

## 5. Sauvegarde et restauration
- Activez les sauvegardes quotidiennes Supabase (plan payant) ou exécutez `pg_dump "$DATABASE_URL" -Fc -f backup.dump` (planifié).
- Restauration : `pg_restore --clean --no-owner -d "$DATABASE_URL" backup.dump` sur un projet de test **d'abord**. **Aucune restauration n'a encore été testée** : à faire avant le lancement.

## 6. Dépannage
| Symptôme | Piste |
|---|---|
| « Service non connecté » | variables `VITE_SUPABASE_*` absentes au build (redéployer après les avoir définies) |
| Liste vide | aucune fiche `published` ; vérifier le statut dans l'administration |
| Connexion impossible après inscription | e-mail non confirmé ; vérifier les URL de redirection Auth |
| Carte grise | tuiles bloquées (réseau/CSP `img-src`) ; la liste reste utilisable |
| Paiement « en cours » indéfiniment | prestataire non branché (voir AUDIT-REPORT) ou webhook non reçu : table `payment_events` |
| Ancienne version après déploiement | service worker : recharger deux fois ou vider les données du site |
