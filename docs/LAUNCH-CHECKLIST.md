# Avant le lancement public

**Bloquants**
- [x] Projet Supabase créé ; migrations + catégories appliquées (31/10/2026).
- [ ] Premier administrateur créé ; URL du site + redirections Auth ; confirmation d'e-mail ; SMTP réel.
- [ ] Vérifier sur le projet réel : RLS (tentatives avec un compte non privilégié), politiques `storage.objects`, e-mails Auth et redirections.
- [ ] Textes légaux relus par un juriste et complétés (éditeur, contact, droit applicable) — `Legal.tsx` / i18n `legal.*`.
- [ ] Annuaire initial : 16 fiches TER/BRT importées en brouillon (07/11/2026, presse) ; à recouper avec l'exploitant avant publication. Reste à constituer : santé, administration, ambassades, éducation, culture, tourisme, banques (voir `docs/DATA-SOURCES.md`).
- [ ] Numéros d'urgence 17 / 18 / 1515 confirmés par un texte officiel (aujourd'hui : deux guides concordants) ; 800 00 20 20 à trancher.
- [ ] Gares TER : noms et ordre confirmés auprès de l'exploitant (la presse et Wikipédia divergent).
- [ ] Fournisseur de tuiles commercial (`VITE_TILE_URL`) et attribution.
- [ ] CSP `netlify.toml` ajustée à l'URL Supabase réelle.
- [ ] Sauvegarde automatique activée **et restauration testée** sur un projet de test.

**Si le paiement pro est activé**
- [ ] Compte marchand validé ; prestataire branché dans `create-payment` ; `parsePayload` adapté ; secret webhook défini.
- [ ] Paiements de bout en bout en mode `test` (réussi, échoué, annulé, doublon, rejeu), puis un paiement réel de faible montant avant `PAYMENT_MODE=live`.
- [ ] Mentions de facturation / reçus selon la réglementation applicable.

**Qualité**
- [ ] Test sur un Android d'entrée de gamme en 3G (Lighthouse, accessibilité au lecteur d'écran).
- [ ] `npm audit` sans vulnérabilité élevée ; CI verte.
- [ ] Monitoring d'erreurs et alertes (Supabase logs, Netlify).
- [ ] Publier au moins quelques conseils (`tips`) sourcés et datés.
