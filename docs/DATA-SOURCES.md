# Sources de données — état au 07/11/2026

## Principes
- Aucune donnée n'est saisie de mémoire. Chaque ligne en base porte sa source (URL) et sa date de consultation.
- Les fiches importées sont **en brouillon et « non vérifiées »**. Elles ne deviennent publiques qu'après une décision humaine (onglet *Fiches* de l'administration), et « Vérifié » exige une vraie validation avec source.
- Seuls des faits (noms, dates, tarifs) sont repris des articles de presse, jamais leur texte.
- Quand deux sources divergent, la divergence est notée dans `sources.notes`, jamais tranchée en silence.

## Ce qui est en base (projet Supabase « Smart Dakar v2 »)
| Donnée | Quantité | État | Source |
|---|---|---|---|
| Communes de la région de Dakar | 57 (5 départements) | publiées (référentiel) | portail officiel [vie-publique.sn](https://www.vie-publique.sn/collectivites-territoriales/regions/dakar), consulté le 07/11/2026 |
| Numéros d'urgence : 17, 18, 1515 | 3 | publiés, avec la mention « non vérifié auprès d'un texte officiel » | [Senego](https://senego.com/services/numeros-urgence) + [Expat.com](https://www.expat.com/en/guide/africa/senegal/37424-emergency-numbers-and-safety-in-senegal.html) (mis à jour le 07/04/2026) |
| Fiches TER (14 gares) | 14 | **brouillon, non vérifié**, sans adresse ni coordonnées | presse : [au-senegal.com](https://au-senegal.com/ter-dakar-aibd-tarifs-horaires-et-guide-pratique-pour-rejoindre-l-aeroport,18552.html) (12/10/2026) |
| Fiches BRT (2 terminus) | 2 | **brouillon, non vérifié**, sans adresse ni coordonnées | presse : [Senego](https://senego.com/sunubrt-a-dakar-lignes-tarifs-et-regles-pratiques-pour-voyager-sur-183-km_2007353.html) (29/09/2026) |
| Conseils « TER Dakar–AIBD » et « SunuBRT » | 2 | publiés, datés (12/10/2026 et 29/09/2026) et sourcés | mêmes articles + [Dakaractu](https://www.dakaractu.com/TER-la-desserte-de-l-AIBD-officiellement-mise-en-service_a276475.html) (29/09/2026) |

Le fichier `data/seed/transport-2026-11-07.csv` contient les 16 fiches au format d'import (`npm run import:check` : 16 valides, 0 rejet ; 16 avertissements « fiche incomplète » attendus).

## Divergences relevées
- **Gares du TER** : l'article de presse en liste 14 (Dakar, Colobane, Hann, Dalifort, Baux Maraîchers, Pikine, Thiaroye, Yeumbeul, Keur Mbaye Fall, PNR, Rufisque, Bargny, Diamniadio, AIBD). Wikipédia en donne 13 jusqu'à Diamniadio avec d'autres graphies (« Colobanne », « M'Bao Keur Massar ») et Rufisque avant PNR. À recouper avec l'exploitant.
- **Stations du BRT** : 23 (dont 21 sur la ligne B1) selon la presse ; Wikipédia mentionne 14 stations pour la liaison à haut niveau. Seuls les deux terminus sont en base.
- **Numéro 800 00 20 20** : Expat.com l'attribue à la Police nationale, Senego à la ligne VBG (violences basées sur le genre). Il est donc **exclu** jusqu'à confirmation officielle.
- **Tarifs du BRT** (400 / 500 FCFA) : l'article ne donne aucune date d'entrée en vigueur.

## Sources essayées et bloquées (aucun contournement)
- **Wikidata Query Service (SPARQL)** : « Automated SPARQL traffic through rotating proxies is not permitted ». Une personne peut lancer la requête elle-même avec un User-Agent descriptif ; les données Wikidata sont sous licence CC0 et conviendraient bien aux monuments, hôpitaux, universités, musées, gares avec coordonnées.
- **informationsanitaire.sec.gouv.sn** (portail de l'information sanitaire) : `robots.txt` interdit la lecture automatisée.
- **terdakar.sn** (site de l'exploitant du TER) : même interdiction. Les tarifs et horaires officiels n'ont donc pas été lus à la source.
- **Recherches approfondies déléguées** (administration, santé, éducation-culture-tourisme, banque-services, licences) : interrompues par la limite d'utilisation avant d'avoir produit quoi que ce soit. Elles n'ont **pas** été remplacées par des données de mémoire.

## Ce qui manque encore (par priorité) et où le chercher
1. **Hôpitaux et structures de santé** : liste officielle du Ministère de la Santé et de l'Action sociale ; sites des hôpitaux ; Wikidata (CC0) pour les coordonnées.
2. **Ministères et institutions** : le portail vie-publique.sn indique 26 ministères sur sa page d'accueil ; relever la composition du gouvernement dans le décret en vigueur, avec sa date.
3. **Ambassades et consulats** : liste du Ministère des Affaires étrangères et sites des représentations.
4. **Éducation, culture, tourisme, lieux de culte** : sites officiels des institutions ; Wikidata.
5. **Banques et services** : siège et lien vers le localisateur officiel de chaque établissement, plutôt que des milliers d'agences.
6. **Coordonnées des gares TER/BRT** : site de l'exploitant ou Wikidata (CC0).
7. **Numéros d'urgence** : confirmation par un texte officiel (Police nationale, BNSP, SAMU).

## Licences : points à faire valider
- **OpenStreetMap** : les données sont sous ODbL (obligation de partage à l'identique pour une base dérivée). Ne pas copier des lignes OSM dans l'annuaire sans analyse juridique ; l'affichage des tuiles demande une attribution. *Non vérifié dans cette session : faire relire par un juriste.*
- **Open-Meteo** (météo de l'accueil) : conditions d'un usage commercial *non vérifiées dans cette session* ; à contrôler puisqu'une offre Pro payante existe.
- **Articles de presse** : droits réservés. Le projet n'en reprend que des faits datés avec lien vers la source ; une source officielle remplacera ces références dès qu'elle est lue.

## Ajouter des données
1. Remplir un CSV selon `data/TEMPLATE.csv` (source obligatoire ; coordonnées seulement si la source les donne).
2. `npm run import:check -- fichier.csv` (aucune écriture).
3. `npm run import:run -- fichier.csv` (clé de service en variable d'environnement locale, jamais dans le dépôt) : brouillon, non vérifié.
4. Un administrateur relit, publie, puis vérifie avec la source (onglet *Fiches*).

## Visuels officiels (drapeaux, logos)
- Aucun logo n'est fabriqué ni copié. Sans visuel officiel dont la source et les conditions de réutilisation sont documentées, l'interface affiche un repère neutre (code pays ISO pour une ambassade, initiales pour une administration) — composant `OrgMark`.
- Pour ajouter des drapeaux exacts : utiliser une collection libre (ex. `flag-icons`, licence MIT, https://github.com/lipis/flag-icons) ou les drapeaux nationaux de Wikimedia Commons, noter l'URL de la source et la licence ici, puis passer l'URL au paramètre `src` de `OrgMark` (repli automatique si l'image ne charge pas). Un drapeau ne doit jamais être déformé : conserver le ratio 3:2 ou 4:3 d'origine.
- Statut au 18/11/2026 : l'installation de `flag-icons` n'a pas été autorisée dans cette session ; aucun visuel externe n'est donc chargé.
