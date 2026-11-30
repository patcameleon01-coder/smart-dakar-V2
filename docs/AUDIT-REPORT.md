# Rapport d'audit — état réel au 08/11/2026

## Résultats obtenus (exécutés le 08/11/2026, non déclarés)
- `tsc -b` (TypeScript strict) : exit 0, 0 erreur.
- `vitest run` : **7 fichiers, 69 tests réussis** (dont les contrôles base de données/RLS/paiements/référentiels sur un vrai PostgreSQL via PGlite qui rejoue toutes les migrations ; i18n FR/EN ; géo ; formats ; validation et import ; cache hors ligne ; communes).
- `npm run build` : exit 0, PWA générée (20 entrées précachées, ~856 Ko). Carte, espace pro et administration chargés à la demande.
- Analyse du bundle `dist/` : aucune clé secrète. La seule occurrence de `sb_secret_` est le test de préfixe de la bibliothèque supabase-js, sans valeur de clé. La clé embarquée est une clé **publique** (`sb_publishable_…`) ; `.env.production` ne contient que des valeurs publiques.
- Parcours navigateur (Chromium, mobile 390 px, mode démo) exécuté le 31/10 : bienvenue FR/EN, accueil, consentement de localisation, recherche et filtrage, fiche, carte Leaflet, redirections `/admin` et `/pro` sans session, bascule FR/EN, pages légales. **Non rejoué** après l'ajout de la page Urgences et du filtre de communes (07/11) : ces écrans sont couverts par la vérification de types, le build et les tests de la couche données, pas par un parcours navigateur.

## Backend réel (projet Supabase « Smart Dakar v2 », `dgcijuuxccuirsrqjids`, eu-west-3)
Projet créé neuf et indépendant de l'ancien projet « Smart Dakar ». Migrations appliquées : `schema`, `rls`, `functions`, `harden_functions`, `reference_data` (07/11). Bucket `establishment-photos` (2 Mo, JPEG/PNG/WebP).

Contenu relevé en base le 08/11/2026 :
| Table | Lignes | Remarque |
|---|---|---|
| `categories` | 57 | structure seulement |
| `communes` | 57 | toutes avec source et date (vie-publique.sn, consulté le 07/11) |
| `emergency_numbers` | 3 publiés | 17, 18, 1515 — mention « non vérifié auprès d'un texte officiel » |
| `establishments` | 16 | **toutes en brouillon, non vérifiées, 0 publiée, 0 vérifiée**, 0 sans source (gares TER et terminus BRT) |
| `tips` | 2 publiés | datés et sourcés (TER Dakar–AIBD ; SunuBRT) |
| `sources` | 3 | presse, confiance 2, divergences notées |
| utilisateurs / paiements | 0 / 0 | aucune donnée fictive |

Contrôles réalisés sur ce vrai Postgres : trigger d'inscription · anonyme limité aux fiches publiées, sans écriture, sans accès à `payments`, sans appel de `audit_row`/webhook · recherche (casse, accents, commune) · auto-vérification, auto-publication, auto-attribution de rôle et compte pro « actif » refusés · `verify_establishment`/`create_payment_intent` refusés à un propriétaire · favoris privés · audit réservé à l'admin · vérification admin avec source · modification par le propriétaire = retour à « non vérifié ». Vue anonyme après le dernier import : 0 fiche, 57 communes, 3 urgences, 2 conseils, 3 sources ; écritures anonymes refusées.

Conseillers de sécurité Supabase (relus le 08/11) : 4 avertissements « extension dans `public` » (`pg_trgm`, `unaccent`, `cube`, `earthdistance` ; les déplacer casserait des fonctions testées, sans risque identifié) ; `has_role` et `is_staff` appelables par `anon` et `authenticated` (nécessaire aux politiques RLS ; ne révèle que le rôle d'un UUID donné) ; `approve_edit_proposal` et `verify_establishment` appelables par `authenticated` (contrôle du rôle de staff **dans** la fonction, testé). Aucun nouveau constat depuis l'ajout des référentiels.

**Non vérifié** : depuis le sandbox, supabase.co est injoignable ; le trajet navigateur → API REST/Auth/Stockage n'a donc jamais été exécuté ici. La base a été contrôlée par SQL, pas par le client.

## Terminé et testé
Schéma + RLS + fonctions SQL · recherche (accents, distance, rayon, filtre commune) · protection des champs de vérification · logique de paiement côté base (montant serveur, idempotence, signature, rejeu, mode test) · validation/dédoublonnage d'import (CSV/JSON) et avertissement sur commune hors référentiel · référentiels communes et urgences (lecture publique, écriture admin seule, journalisés) · i18n FR/EN cohérent · cache hors ligne avec signalement « données anciennes ».
Correctif : `npm run import:*` plantait sous `tsx` (`import.meta.env` indéfini dans `config.ts`) ; corrigé, contrôle à blanc des 16 fiches : 16 valides, 0 rejet.

## Implémenté mais NON testé contre un service réel
Auth Supabase (inscription, connexion, réinitialisation) · parcours navigateur ↔ API · politiques `storage.objects` · export admin · suppression de compte · météo Open-Meteo · installation PWA et mode hors ligne en conditions réelles · page Urgences et filtre de communes dans un navigateur · Capacitor (config seule : plateformes non ajoutées).

## Bloqué par des accès / décisions / sources
- **Réglages Auth du projet** (non accessibles par l'outil) : URL du site, redirections, confirmation d'e-mail, SMTP réel. **Premier administrateur** à créer (ADMIN-GUIDE) ; sans lui, les 16 brouillons ne peuvent pas être relus ni publiés.
- **Edge Functions** non déployées : `delete-account` exige le secret `ALLOWED_ORIGINS` ; `create-payment` / `payment-webhook` attendent le prestataire.
- **Paiements Wave / Orange Money / carte** : `create-payment` crée l'intention avec le montant serveur mais **n'appelle aucun prestataire** ; `parsePayload` est à adapter au format du prestataire. Compte marchand à ouvrir. Tant que `VITE_PAYMENT_PROVIDERS` est vide, l'interface annonce que le paiement est désactivé.
- **Sources lues impossibles** (aucun contournement) : Wikidata SPARQL (trafic automatisé refusé), `informationsanitaire.sec.gouv.sn` et `terdakar.sn` (`robots.txt`). Les recherches approfondies déléguées à des sous-agents ont été interrompues par une limite d'usage et **n'ont pas été remplacées par des données de mémoire**.
- **Fournisseur de tuiles** adapté à un usage commercial.
- **Licences non vérifiées** : OpenStreetMap (ODbL), conditions commerciales d'Open-Meteo.

## Annuaire : ce qui manque encore
Hôpitaux et santé, ministères, ambassades, éducation, culture, tourisme, banques, coordonnées des gares. Le détail, les sources à consulter et les divergences relevées sont dans `DATA-SOURCES.md`. Les numéros d'urgence et la liste des gares demandent une confirmation par un texte ou l'exploitant officiel ; le 800 00 20 20 est exclu faute de source cohérente.

## À faire avant le lancement public
Voir `LAUNCH-CHECKLIST.md`.

## Remarque sur le dépôt
Deux fichiers de test présents dans le dossier à mon arrivée (`scripts/lib/importer.test.ts`, `src/i18n/i18n.test.ts`) définissaient une API d'import et des noms de clés i18n différents de mes premiers choix ; j'ai aligné le code dessus.


## Mise à jour du 16/11/2026
- **Base en ligne** (projet v2, restauré après une pause automatique pour inactivité) : migration `20261116000001_perf_indexes_rls.sql` appliquée — 17 index sur clés étrangères, politiques RLS réécrites avec `(select auth.uid())`. Vérifié ensuite : 42 politiques, données intactes. Les avertissements « extension dans public », « fonctions SECURITY DEFINER » et « politiques permissives multiples » restent volontairement non traités (voir ci-dessus ; les fusionner pourrait masquer les brouillons au personnel).
- **Tests** : 8 fichiers, 72 tests réussis (nouveaux : couverture des index, absence d'`auth.uid()` ligne par ligne, conservation des descriptions à l'import). `tsc` et `npm run build` : exit 0.
- **Importeur** : `toDbRow` conserve désormais `subcategory`, `description_fr`, `description_en` ; `import-run` conserve URL, licence, confiance et date de la source.
- **Annuaire** : 14 fiches santé ajoutées en **brouillon, non vérifiées** (`data/seed/sante-2026-11-15.csv`). 3 sources officielles lues directement (HOGIP, SAMU National, COUS) dont 2 recontrôlées ; 11 fiches du portail esante.sn (mention « informations non vérifiées par la CSSDOS »), souvent réduites au nom. Total en base : 30 fiches, 0 publiée.
- **Non lu** : sante.gouv.sn (maintenance), sites officiels de Fann, Hôpital Principal, Pikine (introuvables). Divergence à trancher : esante.sn affiche « SAMU 3535 », samu.sn indique le 1515.
- **Toujours à faire** : administration/ambassades, éducation/culture/tourisme, banques/services (voir `data/BRIEF-recherche.md`) ; premier administrateur ; réglages Auth ; relecture juridique.
