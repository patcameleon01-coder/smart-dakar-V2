# Smart Dakar

Guide pratique gratuit de Dakar (PWA React + TypeScript + Vite, backend Supabase). Bilingue FR/EN, mobile-first, utilisable hors ligne sur les données déjà consultées.

**Principe produit** : l'annuaire et les informations essentielles sont gratuits et le restent. Le statut professionnel (paiement unique, sans expiration) ne donne aucun avantage de classement ni de vérification.

## Démarrage local

```bash
npm install
cp .env.example .env.local        # renseigner VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
npm run dev
```

Sans Supabase configuré, l'application affiche des états explicites (« service non connecté »). Pour parcourir l'interface avec des fiches **fictives** (jamais en production) : `VITE_DEMO_DATA=true npm run dev`.

## Commandes

| Commande | Rôle |
|---|---|
| `npm run dev` | serveur de développement |
| `npm run build` | typecheck + build de production + service worker |
| `npm test` | tests unitaires, i18n et base de données (RLS, paiements) |
| `npm run typecheck` | TypeScript strict |
| `npm run gen:seed` | régénère `supabase/seed/categories.sql` |
| `npm run import:check -- fichier` | contrôle à blanc d'un CSV/JSON (aucune écriture) |
| `npm run import:run -- fichier [--publish]` | import en brouillon, non vérifié |

## Documentation

- `docs/ARCHITECTURE.md` — architecture, schéma, décisions
- `docs/SECURITY.md` — modèle de sécurité et ce qui est testé
- `docs/ADMIN-GUIDE.md` — premier administrateur, modération, import de données
- `docs/DEPLOYMENT.md` — Supabase, Netlify, Android/iOS, sauvegardes, dépannage
- `docs/DATA-SOURCES.md` — d'où vient chaque donnée, divergences, sources bloquées, ce qui manque
- `docs/AUDIT-REPORT.md` — état réel : terminé/testé, non connecté, bloqué, à faire
- `docs/LAUNCH-CHECKLIST.md` — à faire avant le lancement public
