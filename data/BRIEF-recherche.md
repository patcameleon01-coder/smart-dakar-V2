# Brief commun — recherche de fiches d'annuaire Smart Dakar (2026-11-15)

Projet : /home/claude/sd2/smart-dakar-v2. Lire d'abord : docs/DATA-SOURCES.md, data/seed/transport-2026-11-07.csv (format exact), src/lib/categories.ts (category_slug : utiliser le slug ENFANT, ex. `hopitaux`), src/lib/communes.ts (noms exacts des communes).

## Règles non négociables
- AUCUNE donnée de mémoire. Chaque valeur (nom, adresse, téléphone, site, coordonnées) vient d'une page réellement lue pendant la mission (WebFetch, WebSearch, Firecrawl). Information absente de la page → cellule VIDE.
- Jamais de coordonnées estimées, de téléphone non lu, de tarif/horaire non lu. Un prix exige price_as_of.
- Respecter robots.txt. Ne PAS essayer informationsanitaire.sec.gouv.sn, terdakar.sn, ni Wikidata SPARQL. Aucun contournement d'un blocage anti-robot.
- Aucun numéro d'urgence (traité à part ; 800 00 20 20 exclu). Aucun nom de ministre/personne.
- Faits uniquement, pas de texte recopié. description_fr / description_en : UNE phrase courte et neutre rédigée par toi, sans promesse non sourcée.
- source_trust : 4 = site officiel lu directement ; 3 = référence institutionnelle indirecte ; 2 = presse ; 1 = autre.
- source_url = page exacte lue ; source_consulted_on = 2026-11-15 ; source_license ex. « Site officiel, droits réservés : faits seulement ».
- commune : nom exact du référentiel si la source le donne, sinon vide.
- Qualité avant quantité, pas de doublons.

## Format
En-tête EXACTE : name,category_slug,subcategory,address,neighborhood,commune,lat,lng,phone,whatsapp,website,description_fr,description_en,price_min,price_max,price_as_of,source_name,source_url,source_license,source_trust,source_consulted_on

## Procédure
1. Écrire le CSV tôt, puis l'enrichir par étapes (sauvegarde avant toute limite d'usage).
2. `cd /home/claude/sd2/smart-dakar-v2 && npm run import:check -- <fichier>` ; corriger les rejets.
3. Ne toucher à aucun autre fichier, ne rien déployer, n'écrire dans aucune base.
4. Réponse finale COURTE : fiches valides/rejetées, domaines sources, ce qui n'a pas pu être lu, divergences relevées.
