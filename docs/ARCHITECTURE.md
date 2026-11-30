# Architecture

```
Navigateur / Capacitor (React + TS, PWA)
   │  supabase-js (clé publique anon, protégée par RLS)
   ▼
Supabase : PostgreSQL (RLS) · Auth · Storage · Edge Functions
   ├─ create-payment     (JWT requis ; montant lu dans pro_tiers)
   ├─ payment-webhook    (signature HMAC, rejeu bloqué)
   └─ delete-account     (JWT requis)
Services externes : tuiles OpenStreetMap · Open-Meteo (météo, sans clé) · prestataire de paiement (à brancher)
```

## Choix
- **Un seul backend managé** (Supabase) : budget de départ limité, peu de pièces mobiles.
- **Logique sensible dans la base** (fonctions SQL `SECURITY DEFINER`) : vérification, approbation de propositions, traitement des webhooks sont atomiques et testés sur un vrai PostgreSQL.
- **Lecture offline** : réseau d'abord, repli sur copie locale signalée « données enregistrées le … » (jamais présentée comme fraîche). Tuiles de carte et appels REST aussi mis en cache par le service worker.
- **Chargement différé** de la carte, de l'espace pro et de l'administration.

## Schéma (`supabase/migrations/`)
`profiles`, `user_roles` (rôles séparés : pas d'auto-promotion), `categories` (hiérarchiques, FR/EN), `sources` (provenance, licence, confiance, date), `establishments` (contraintes : coordonnées dans l'emprise du Sénégal, un prix exige une date, « vérifié » exige vérificateur + date + source, unicité nom+commune+adresse normalisés), `opening_hours`, `price_history`, `photos` (modérées), `favorites`, `reports`, `edit_proposals`, `pro_tiers` (source de vérité des montants), `pro_accounts`, `payments`, `payment_events` (unicité `(provider, event_id)`), `tips` (datés, sourcés), `communes` (référentiel officiel de 57 collectivités, lecture publique, écriture admin), `emergency_numbers` (numéro + source + date de consultation, publié ou non, écriture admin, journalisée), `audit_log` (triggers). Le champ `establishments.commune` reste du texte (les sources divergent sur les graphies) ; l'interface propose la liste officielle et l'import avertit si une commune n'y figure pas.

Recherche : `search_establishments()` — insensible aux accents et à la casse, tri par distance ou pertinence, jamais par statut pro.

## Données
Aucune fiche publiée n'est livrée. `supabase/seed/categories.sql` ne contient que la structure des catégories ; les migrations contiennent les référentiels sourcés (communes, trois numéros d'urgence). L'annuaire se construit via `import:run` (source obligatoire, brouillon, non vérifié) puis modération. Provenance et limites : `docs/DATA-SOURCES.md`.
