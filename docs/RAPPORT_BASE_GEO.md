# Smart Dakar — Rapport de la base géographique et commerciale (26/11/2026)

Ce rapport ne prétend pas à l'exhaustivité : il décrit ce qui est en base, avec quel niveau de preuve, et ce qui reste à chercher.

## 1. Volume (fiches non archivées : 1 253)

| Catégorie | Fiches | Vérifiées | Sans GPS | Sans adresse réelle | Sans téléphone | Issues d'OSM |
|---|---|---|---|---|---|---|
| banques | 351 | 58 | 0 | 245 | 302 | 290 |
| pharmacies | 278 | 248 | 0 | 29 | 79 | 0 |
| sport | 115 | 0 | 0 | 109 | 113 | 114 |
| ambassades | 100 | 99 | 78 | 3 | 8 | 0 |
| supermarchés | 71 | 14 | 4 | 47 | 58 | 55 |
| marchés | 62 | 2 | 0 | 51 | 61 | 58 |
| mairies | 39 | 10 | 0 | 23 | 20 | 0 |
| universités | 31 | 23 | 0 | 6 | 8 | 0 |
| hôpitaux | 28 | 19 | 7 | 9 | 15 | 0 |
| commissariats | 28 | 24 | 4 | 7 | 8 | 0 |
| restaurants (dont Brioche Dorée) | 27 | 3 | 0 | 22 | 25 | 23 |
| plages / parcs / loisirs | 16 / 12 / 12 | 16 / 11 / 8 | 0 | 12 / 12 / 4 | 16 / 9 / 9 | 0 |
| autres (≈ 80 fiches) | — | — | — | — | — | — |

## 2. Niveaux de fiabilité (calculés dans la vue `v_export_geo`)

- **A (9)** : fiche vérifiée et source officielle (confiance ≥ 4) — sièges bancaires officiels, etc.
- **B (592)** : fiche vérifiée, source de confiance moyenne (annuaires, portails).
- **C (638)** : source unique non vérifiée, surtout OpenStreetMap (position réelle, quartier déduit du centre de quartier le plus proche, donc approximatif).
- **D (14)** : sans GPS ou source peu fiable ; à confirmer.

## 3. Règles appliquées

- Aucune coordonnée inventée ; une position issue d'OSM est signalée dans la description de la fiche.
- Divergences conservées en description (Auchan Keur Gorgui ≈ 1,3 km, Stade Demba Diop ≈ 500 m).
- Doublon = même nom + même catégorie à ≤ 500 m (règle de Mabanza ; pour les banques, même marque quelle que soit l’orthographe : BOA = Bank of Africa, CMS = Crédit Mutuel, etc.), ou même téléphone et même adresse ; on garde la fiche la plus fiable et on fusionne téléphone, site et adresse.
- Homonymes distincts (> 500 m) conservés et suffixés « (site n) ».
- Fiches génériques (« Auchan », « Casino »…) renommées « Marque — quartier ».

## 4. Exports (CSV / JSON)

Vue SQL `public.v_export_geo` (accès réservé à l'admin Supabase, pas d'accès public) :
Supabase → Table Editor → `v_export_geo` → filtrer `categorie` → Export (CSV ou JSON).
Colonnes : categorie, sous_categorie, nom, quartier, commune, adresse, telephone, site_web, lat, lng, niveau_fiabilite, source, source_url, source_verifiee_le, verification, statut, origine, slug.

## 5. Schéma et index géographiques

- Tables : `establishments` (lat, lng, status, verification, source_id, source_checked_on…), `sources` (trust_level, url, consulted_on), `categories`.
- Index ajouté : `establishments_geo_idx (lat, lng) WHERE status <> 'archived' AND lat IS NOT NULL` (recherche « près de moi » par boîte englobante).
- Évolution possible : extension PostGIS + colonne `geography(Point,4326)` avec index GiST pour les distances exactes et le tri par proximité.

## 6. Limites connues

- Doublons à noms différents, sans téléphone ni position commune : invisibles à ces tests.
- Agences voisines de la même banque à moins de 500 m fusionnées (règle voulue, une vraie agence voisine reste possible).
- Ecobank Avenue L. S. Senghor et Ecobank Dakar Centre / Médina : même numéro, adresses différentes, non tranché.
- Fiches OSM : adresses, horaires et téléphones souvent absents ; magasins ou agences fermés possibles.
- Adresses de siège non trouvées : FBNBank, BIS, Crédit du Sénégal. Siège Banque Atlantique : adresse déduite (niveau B).

## 7. Recherches restantes

1. Adresses exactes et horaires des Brioche Dorée et des supermarchés (relevé terrain ou sites officiels).
2. Positions réelles des Auchan Point E 2, Soprim, Virage, Pikine, Scat Urbam 2 (sans GPS ou GPS approximatif).
3. Autres Casino, Super U, China Mall : points non encore trouvés.
4. Sièges FBNBank, BIS, Crédit du Sénégal.
5. Trancher les deux Ecobank (ci-dessus).
6. Passer en revue les fiches OSM douteuses (stades, Terrou-Bi, Plage Anse Bernard, Île de Ngor) avant toute vérification.
7. Validation admin des brouillons restants.
