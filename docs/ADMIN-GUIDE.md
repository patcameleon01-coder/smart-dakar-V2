# Guide d'administration

## Créer le premier administrateur (aucun compte codé en dur)
1. Créez votre compte normalement dans l'application (Connexion → Créer un compte) et confirmez l'e-mail.
2. Dans l'éditeur SQL Supabase (accès propriétaire du projet), exécutez :
```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'VOTRE_EMAIL' on conflict do nothing;
```
3. Reconnectez-vous : l'entrée « Administration » apparaît dans le profil. Les rôles suivants se gèrent dans l'onglet Rôles.

## Modération
- **Signalements** : examiner, accepter/refuser avec une note (visible de l'auteur dans « Mes signalements »).
- **Propositions** : « Accepter » applique uniquement les champs de la liste blanche ; une nouvelle fiche arrive en **brouillon** (la publication est une décision séparée).
- **Fiches** : publier / archiver / marquer fermé / mettre en avant. **Vérifier** exige de choisir une source. Un badge « Vérifié » n'existe que via cette action.
- **Qualité** : liste des fiches publiées avec champs manquants.
- **Export** : fiches publiées, champs publics uniquement (JSON/CSV).

## Fiches déjà en base (brouillons du 07/11/2026)
16 fiches TER/BRT attendent une relecture (onglet *Fiches*, statut brouillon, non vérifiées, avec leur source). Elles sont issues de la presse (confiance 2) et n'ont ni adresse ni coordonnées : ne les publiez qu'après recoupement avec l'exploitant. **Vérifier** reste une décision séparée, avec une source. Le détail des divergences est dans `docs/DATA-SOURCES.md`.

## Référentiels (communes, numéros d'urgence)
Les communes sont en lecture seule dans l'application. Les numéros d'urgence se modifient en SQL avec un compte admin (écriture réservée au rôle admin, journalisée) : chaque ligne exige `source_name`, `source_url` et `consulted_on`, et ne s'affiche que si `published` est vrai. N'ajoutez un numéro qu'avec une source ; retirez-le (`published = false`) s'il est contesté.

## Importer des données
1. Préparez un CSV/JSON (colonnes : voir `data/TEMPLATE.csv`) — **`source_name` obligatoire**, un prix exige `price_as_of`, valeurs inconnues vides ou `À_VÉRIFIER`.
2. `npm run import:check -- data/fichier.csv` : rapport (rejets, doublons, fiches incomplètes). Corrigez jusqu'à zéro erreur.
3. `SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… npm run import:run -- data/fichier.csv` : fiches en brouillon, non vérifiées.
4. Renseignez la source (licence, confiance) dans la table `sources`, puis publiez/vérifiez via l'administration.

Respectez les conditions d'utilisation de chaque source (OpenStreetMap : licence ODbL, attribution ; sites officiels : vérifier la réutilisation autorisée). Ne collectez rien qui soit interdit.
