# ETAT — Smart Dakar v2 (checkpoint 2026-11-16 09:20 UTC)

Accord de Mabanza : améliorer le code + corriger la base + enrichir les données. "Finalise" = livrer.
Limite d'usage atteinte 2 fois quand 4 agents tournaient en parallèle → travailler UNE étape à la fois.

## Base de départ (vérifiée)
- typecheck OK, 69 tests OK (npm test), build OK (rapport 08/11).
- Supabase v2 : dgcijuuxccuirsrqjids. 16 fiches TER/BRT en brouillon, 0 publiée.
- NE PAS déplacer les extensions hors de public (casse des fonctions testées, cf. AUDIT-REPORT).
- NE PAS révoquer has_role/is_staff pour anon (utilisées par la RLS).

## Étapes
- [x] 1. Migration DB appliquée en ligne 02:05 UTC (projet restauré). Vérifié : 17 index FK, 42 politiques, données intactes (16 fiches). Reste seulement 7 avertissements "multiple permissive" (non traités volontairement : risque de masquer les brouillons au personnel).
- [~] 2. Code : carte OK (pas de XSS, clavier OK), index.html viewport OK. Reste : meta OG/apple-touch-icon, relecture pages.
- [x] 3a. Santé : 14 fiches insérées en brouillon non vérifié (30 fiches en base au total, 0 publiée). Reste admin/ambassades etc. : à faire en session suivante (BRIEF + /tmp/gen2.py : régénérer, voir ETAT).
- [x] 5. 16/11 15:50 UTC : 30 fiches publiées (non vérifiées), visibles anon via search_establishments. Manque : coordonnées GPS (29/30), communes, téléphones. Thèmes admin/éducation/banques fait (18-19/11, dpl_ELmDC1iC7M75xvpw3ycWH8kvr91C)s.
- [x] 4. Build + tests + zip livré (smart-dakar-v2-final.zip). vercel.json ajouté (équivalent netlify.toml).

## Données
data/seed/sante-2026-11-15.csv OK. Autres thèmes fait (18-19/11, dpl_ELmDC1iC7M75xvpw3ycWH8kvr91C)s.
- [x] 6. 16/11 22:00 UTC : 185 fiches publiées (non vérifiées) dont 155 avec GPS. 155 reprises de l'ancien projet v1 (pixqyaqpzrvlxqgiftdr, source "Base Smart Dakar v1", confiance 1). Écartés : 4 doublons, 4 exemples fictifs, tél +228 douteux. MapPage charge jusqu'à 6 pages. Non repris : horaires (110 lieux v1, jsonb), neighborhoods (12), transport_* v1 (24 lignes/25 terminaux sans GPS, "à vérifier").

7. Mot de passe : minimum 10 caractères à l'inscription et au changement (Auth.tsx, fr/en.json, config.toml). Connexion : pas de minimum côté champ. Côté serveur, à régler dans le tableau de bord Supabase (Minimum password length = 10). Leaked-password protection : offre Pro uniquement.

8. Horaires : 26 fiches ont maintenant des horaires structurés (opening_hours), repris de la v1 uniquement quand le texte était explicite (« Lun–Ven », « tous les jours », « 24h/24 »). Minuit saisi 23:59. Les ~75 autres textes (sans jours précis, « sur rendez-vous », « selon événements »…) ne sont pas repris pour ne rien inventer.

9. Design : refonte visuelle (app.css) — en-tête avec liseré tricolore, hero vert dégradé, tuiles de catégories avec pastilles colorées, cartes élevées, navigation basse floutée avec indicateur actif, animations douces (désactivées si prefers-reduced-motion), thème sombre cohérent. Aucun changement de structure ni de texte.

10. Refonte visuelle complète (nov. 2026) : tokens de design, en-tête avec accès SOS permanent et sélecteur FR/EN segmenté, hero d'accueil, tuiles de catégories, cartes, navigation basse (mobile) / flottante (ordinateur), états de chargement (squelettes) et résultats vides, fiche avec action principale « Appeler », thème sombre dédié. Vérifié sur captures mobile/ordinateur, clair/sombre, FR/EN (aucun débordement horizontal détecté). Non vérifié : rendu sur vrais appareils, Leaflet avec vraies tuiles, formulaires Pro/Admin avec vraies données.

11. Drapeau + classification (18/11/2026) : drapeau SVG du Sénégal (src/components/Flag.tsx, étoile verte centrée, décoratif/aria optionnel) dans l'en-tête et l'accueil, favicon + icônes PWA régénérés. categories.ts : 11 catégories principales inchangées, 87 sous-catégories (50+ ajoutées, slugs existants conservés ; `artisans` renommé « Autres artisans et réparateurs », fourre-tout final). Services du quotidien détaillé en 8 sous-catégories ; garages, pneus, dépannage, lavage sous Transport. Sous-catégories = frères sous la catégorie principale (le filtre RPC ne descend que d'un niveau, pas de changement de schéma). gen-seed.ts : icône par sous-catégorie + mise à jour icône/ordre à la relecture. Seed régénéré via `npm run gen:seed`, appliqué en base v2 par upsert. Aucune fiche créée.

12. (18/11/2026) Recherche v2 (SQL : plusieurs mots, synonymes, fautes légères, filtre quartier ; migration 20261118000001), flux de paiement protégé (migration 20261118000002 : paiement réel => « pending_review », validation admin via approve_pro_account, journal d'audit, plus d'UPDATE direct par le personnel), onglet admin « Comptes pro », bouton Urgence flottant (masqué sur urgences/connexion/contribuer/pro/admin), puces de sous-catégories, repères OrgMark (code pays/initiales, sans logo inventé), micro-interactions + retour haptique volontaire. BASE : appliqué en v2. FRONT : à redéployer sur Vercel (fait (18-19/11, dpl_ELmDC1iC7M75xvpw3ycWH8kvr91C) : fichiers modifiés volumineux).

## 19/11 — Onglet admin « Fréquentation »
- DB : table app_events, RPC track_app_event (anonyme) et admin_usage_stats (admin seul). Migration 20261119000001.
- Front : src/lib/analytics.ts, src/components/UsageStats.tsx, onglet dans Admin.tsx, note dans Confidentialité.
- Déployé : dpl_7yh65batTwJqKnvZPc8g5BkdEftJ (READY, alias smart-dakar-v2-final.vercel.app).
- Limites : compte des appareils (pas des personnes) ; installs sous-estimées (iOS) ; désinstallation indétectable ; compteurs à zéro au départ.
- Section 9 : seulement UCAD (site) + brouillon commissariat central de Dakar (non vérifié).

## 19/11 — Audit sécurité
- Audit : RLS active sur 20/20 tables, fonctions de paiement réservées à service_role, fonctions admin vérifient le rôle, aucun secret dans le code (seule la clé anon publique), 0 vulnérabilité npm, bucket photos limité (2 Mo, jpeg/png/webp, dossier propre).
- Corrigé en base : quotas anti-spam, garde-fou audience, listing photos fermé.
- Reste : en-têtes HSTS/COOP + CSP object-src (vercel.json, à déployer avec la prochaine version) ; mots de passe compromis = offre Pro Supabase ; has_role/is_staff exécutables par anon (nécessaire aux politiques RLS) ; extensions dans public (déplacement risqué, faible).
- Prochaine étape demandée : dispositif de publicités payantes (admin seul).

## 19/11 — Publicités payantes
- Onglet admin « Publicités » : créer (prix calculé côté serveur selon la durée), enregistrer le paiement (réf. Wave/OM), publier, archiver. Tout est audité ; seul un admin connecté peut écrire.
- Bandeau « Publicité » sur l'accueil : seulement annonces payées + publiées + en cours, lien https uniquement.
- Forfaits (table ad_packs, fixés par Mabanza) : 1 jour 2000, 7 jours 10000, 30 jours 30000 FCFA ; prix = meilleure combinaison (8 j = 12000).
- Déployé : dpl_GsVbh43mhLiYvNLZumim2hkq7aJo (READY) avec en-têtes HSTS, COOP, CSP object-src.
- 19/11 : forfaits publicité déployés (dpl_35wZWs158jZ3uYonbFpY7LcuZe78, READY).
- 19/11 : remises de durée (table ad_discounts : 30 j -10 %, 60 j -15 %, 90 j -20 %) ; prix monotone. Pas de redéploiement front (aperçu via RPC ad_quote).
- 20/11 : texte d'aide publicités (remises) déployé : dpl_HXkPjsAHXNRRc8nukRxdduFHKZhH (READY).

## 20/11 — Données sectorielles (formel/informel) : état
- Recherche officielle : l'ANSD (SES 2019 santé ; RGE 2016) ne publie que des statistiques agrégées, pas de liste nominative. e-NINEA = plateforme d'immatriculation, pas un annuaire ouvert. Aucune fiche créée.
- 3 sources enregistrées (table sources) : ANSD SES 2019 (4), ANSD RGE 2016 (4), BCEAO liste cliniques/pharmacies de référence (2, non datée, non importée).
- Repères sourcés : Dakar 2019 = 10 EPS3, 1 EPS2, 3 EPS1, 24 centres de santé, 126 postes de santé, 65 cliniques privées ; RGE 2016 = 407 882 unités, informel ≈ 97 %.
- Suite possible : lister les structures nominatives via le ministère de la Santé / carte sanitaire (à demander), ou le futur RGE-2.
- 20/11 : Perplexity (outil connecté) = import de tableaux de bord uniquement, pas de recherche. Essai OpenStreetMap/Overpass (hôpitaux, cliniques de Dakar) : serveur public saturé (502) puis miroir injoignable ; arrêt volontaire (service bénévole, usage automatisé déconseillé). Piste : export OSM manuel (Geofabrik Sénégal, licence ODbL, attribution obligatoire) importé en brouillons non vérifiés, confiance 2.

## Import OSM (2026-11-20)
- Source: OpenStreetMap contributors (ODbL), confiance 2, extrait dakar_banlieues.pbf (4391 POI nommés parsés).
- Lot 1 importé: 135 fiches en BROUILLON / non vérifiées (7 doublons ignorés sur 142 retenues): hôpitaux, commissariats/gendarmeries, universités/écoles sup., justice, mairies.
- Écartés volontairement: entrées OSM douteuses (noms génériques, erreurs de tag). Téléphones normalisés (contrainte ^\+?[0-9 ]{8,18}$).
- À faire (admin): valider/corriger les brouillons dans l'onglet Fiches. Lots restants possibles: pharmacies (~370), écoles, médecins, banques.

## Import dossier d'enrichissement PDF (2026-11-20)
- 87 fiches BROUILLON non vérifiées: 77 ambassades/consulats de Dakar (hors zone exclus, 21 déjà présents ignorés) + 10 magasins Auchan (Dakar/Pikine). Source EmbassyPages/Auchan, aucune adresse/GPS/tél. inventé pour les missions.
- Non importé (pas de rubrique): ANSD, GéoSénégal, Sénégal Ouvert (catalogues); lignes Dem Dikk (pas de modèle ligne/arrêts, 7 fiches existantes conservées); Auchan Thiès/M'bour/Saly hors zone.

## Dossier actualisé (2026-11-20, annexe audit)
- 16 fiches existantes mises à jour (adresse/téléphone officiels; GPS seulement France et Belgique; Guinée: ancien GPS effacé, à re-géocoder): 11 ambassades, HPD, CESTI, CFJ, BEM, COUD(adresse).
- Non appliqué: tél. Espagne (2 numéros officiels contradictoires), tél. COUD (diffère de la fiche), tél. Le Dantec (non vérifié), 15 Auchan (déjà importés, sans GPS), contact Dem Dikk direction (pas de fiche), catalogues. Fiches restent « non vérifiées ».

## Pharmacies OSM (2026-11-20)
- 283 fiches BROUILLON non vérifiées (OSM/ODbL): 28 avec téléphone, 31 avec adresse, toutes avec GPS. Exclus: entrées non nommées pharmacie, grossiste PNA.

## Matrice CSV (2026-11-20)
- 30 fiches: commune + site officiel ajoutés (20 fiches du CSV + 10 Auchan). Tél. COUD remplacé par +221 78 539 00 75 (source officielle; ancien n°non corroboré). Reste non appliqué: tél. Espagne (conflit), tél. Le Dantec (non vérifié), GPS OSM « à reconfirmer ».

## Complétion hôpitaux (2026-11-20)
- Recherche Firecrawl (18 hôpitaux). Appliqué seulement ce qui vient de sites officiels: Hôpital Militaire Ouakam, Institut Pasteur, HED Diamniadio (adresse/tél/site), HOGIP (site). Non appliqué (annuaires tiers medpages/dimomed/goafrica/yelu, peu fiables): Le Dantec, Fann, HPD, Abass Ndao, Dalal Jamm, Roi Baudouin, CHN Pikine, Y.M. Diop, Elisabeth Diouf. Introuvable: Albert Royer, Ph. M. Senghor, Keur Massar, Psy Thiaroye. ESANTE ne donne ni adresse ni tél.
- Pharmacies: source Exphar (1032 entrées) inaccessible en bloc; en attente (export manuel ou agent payant).

## Commissariats (2026-11-21)
- 9 téléphones ajoutés (Point E, Médina, Dieuppeul, Bel-Air, Rebeuss, Grand Yoff, Parcelles, Gorée, HLM 5). Source: page officielle diplomatie.gouv.fr « En cas d urgence » (Dakar). Commissariat central: 2 numéros (fiche: 33 823 25 29; page FR: 33 842 33 41) non modifié. Non couverts: Sûreté urbaine, Plateau, COUD (pas de fiche), banlieue. DGPN: 33 889 36 61 (policenationale.gouv.sn).

## Annuaires tiers acceptés (2026-11-21)
- Source « Annuaires tiers » (trust 1, à confirmer) créée. 6 fiches complétées (Fann, CHN Pikine, Roi Baudouin, Y.M. Diop, Elisabeth Diouf, CS Dabakh; champs vides seulement) + 5 fiches créées en brouillon (Abass Ndao, Dalal Jamm, Sûreté urbaine, Commissariat Plateau, Commissariat COUD) + BNSP pompiers (urgences, brouillon).
- 8 gendarmeries déplacées de commissariats vers la catégorie gendarmeries. Le Dantec: 2 tél. contradictoires, non modifié.
- Constaté: Ambassades Brésil/Canada/Cap-Vert sont « verified »+publiées (action admin) avec source_id Annuaires tiers (étiquette à vérifier).
- Reste à faire: pompiers (casernes), éducation, banques, pharmacies (Exphar).

## Pharmacies — recherche par nom (2026-11-21)
- 7 lots Firecrawl agent (≈285 noms + coordonnées GPS pour lever l'ambiguïté). Sources: annuaires tiers (dimomed, goafricaonline, medpages, annuaire-senegal, yandex, pharlix, ARP) = trust 1, "à confirmer".
- Écrit uniquement dans les champs vides (adresse/téléphone), jamais d'écrasement. source_id OSM conservé. Tout reste draft / unverified.
- Résultat: 192/285 avec adresse, 161/285 avec téléphone, 148 avec les deux.
- Écartés (incohérence GPS/quartier ou doublon de numéro): Abdourahmane, Ahmed Achou Tidjani, Kermel, Seydina Mouhamed, Seydou Nourou Tall, Serigne Saliou Mbacke, Hann Yarakh (tél), Pape Keba Thiam (tél), de l'aéroport.
- Reste ~90 pharmacies sans adresse (noms trop génériques / absentes des annuaires). Piste: export Exphar ou arp.sn/officines.

## Sous-catégorie « Pharmacies de nuit » + enrichissement du reste (2026-11-21)
- categories.ts: ajout `pharmacies-de-nuit` (sous Santé, icône moon) → `npm run gen:seed` → appliqué en base. Front non redéployé (catégorie lue depuis la base).
- 3 fiches seulement, sources explicites 24h/24: Aimé Césaire + Demba Koïta (liste BCEAO), Mame Ndiaré (site officiel). Déplacées de `pharmacies`. Restent brouillon/non vérifiées. « Pharmacie 24h Sotrac » (Yandex seul, sans fiche en base) non créée.
- Même méthode (agent Firecrawl par nom + GPS, champs vides seulement): banques (phone 55→18 manquants), universités, hôpitaux, justice, mairies, commissariats/gendarmerie.
- Écartés: téléphones en doublon suspect (BDK = Afrika Banque), Pikine mairie (indicatif 32), adresses génériques (« Dakar, Sénégal »), ENO Dakar/Mermoz (GPS incohérent).
- Reste: ambassades (77 sans adresse), supermarchés, TER/BRT, ~92 pharmacies sans adresse. Crédits Firecrawl bas (refresh ~3h).

## Redéploiement front (2026-11-22)
- Déploiement production dpl_HT9iG7zWfExRW3WMD6jWFi6YqW8H : READY, alias smart-dakar-v2-final.vercel.app. Inclut la sous-catégorie « Pharmacies de nuit ».
- Tentatives précédentes en ERREUR (install non exécuté). Correctif : projectSettings explicites (rootDirectory src, installCommand npm install, buildCommand npm run build, outputDirectory dist, Node 22.x) + forceNew.

## Ambassades — recherche par nom (2026-11-22)
- 61 fiches ambassades/délégation/nonciature complétées (adresse, téléphone, site) depuis embassypages.com ; vides seulement remplis ; brouillon non vérifié conservé.
- 6 téléphones non appliqués (format « a / b » ambigu). Irlande et Somalie : aucune adresse trouvée. Royaume-Uni : téléphone seul. Consulats (13) non traités.
- Reste : consulats, mairies, commissariats, TER/BRT, ~92 pharmacies sans adresse, supermarchés.

## Consulats, TER, BRT (2026-11-22)
- 14 consulats/Ordre de Malte complétés (embassypages.com), brouillon non vérifié. BRT Petersen : adresse « Allées Papa Gueye Fall » (mapcarta).
- TER (14 gares) : aucune adresse publique trouvée (seul le PDF d'horaires SETER) → laissées vides. BRT Préfecture de Guédiawaye : adresse trop vague, non appliquée.
- Reste : mairies (23), commissariats (22), ~92 pharmacies, supermarchés.

## Mairies et commissariats — recherche par nom (2026-11-22)
- 22 fiches complétées (5 mairies : téléphone ; 17 postes de police : adresse et/ou téléphone). Sources : senegel.org, voyage-senegal.info, openalfa, ambassade d'Espagne (liste sécurité), cites-unies-france. Brouillon non vérifié conservé.
- Non appliqués : adresses limitées au seul nom de commune, téléphone Wakhinane Nimzat (33 821 00 00, douteux). Reste sans info : ~18 mairies, ~5 commissariats.
- Reste global : ~92 pharmacies sans adresse, supermarchés, gares TER.

## Pharmacies — 2e passe (2026-11-22)
- 65 pharmacies complétées (adresse et/ou téléphone) via annuaires (senpages, annuaire-senegal, goafricaonline, medpages, openalfa…). Adresses limitées à un nom de quartier/commune non appliquées. Brouillon non vérifié conservé.
- Pharmacies : 31 sans adresse (sur 282), 82 sans téléphone.
- Reste : supermarchés, ~18 mairies, gares TER. Alternative pour les pharmacies restantes : liste Exphar / registre ARP fournis par l'utilisateur.

## Supermarchés (2026-11-22)
- 15 fiches, toutes avec adresse. Téléphone ajouté : Auchan Scat Urbam 1 (+221 33 843 73 04, source Waze/auchan.sn). 9 Auchan restent sans téléphone (aucune source fiable trouvée).
- Phase d'enrichissement terminée pour ce qui est trouvable ; reste : ~31 pharmacies sans adresse, ~18 mairies, gares TER (sources manquantes).

## Transports : lignes AFTU/Dem Dikk/TER/BRT + « Comment s'y rendre » (22/11/2026)
- Base : tables transit_lines / transit_stops / transit_line_stops (RLS en `(select auth.uid())`), RPC plan_trip, lines_for_place, nearest_stations, admin_set_transit_status. Les RPC lines_for_place et nearest_stations n'existent que comme migrations appliquées, pas en fichiers (à exporter).
- Données : géométrie réelle (OSM/ODbL) pour Dem Dikk 1, 4, 7, 8, 9, 10, 23, 121, BRT B1 et 13 gares TER. AFTU : liste 2015 incomplète (terminus + via, sans coordonnées) -> repérage par texte seulement. Tout est en BROUILLON non vérifié.
- Front : TripPlanner (fiche lieu + page Transports), page /lignes, onglet admin « Transports » (Publier / Repasser en brouillon par réseau). Estimations étiquetées (détour 1,3, marche 80 m/min), aucun tarif inventé.
- Déployé : dpl_8YGzLmA8R4ZEXtnPYinJHVPRFnE7 (READY, production). Admin.tsx déployé sans saut de ligne final (hash différent, sans effet).
- À faire par l'admin : Admin > Transports > Publier chaque réseau ; rien n'est public avant.
- Suite possible : plus de géométrie OSM, autres sources AFTU, lien depuis l'accueil, adresses/coordonnées des gares TER.

## AFTU : source officielle (23/11/2026)
- Source trouvée : aftu-senegal.org/infos-pratiques/ (une page d'itinéraire par ligne, datée 2026, rues et repères dans l'ordre ; ~78 lignes : 1-5, 24-26, 28-35, 37-83 ; 27 et 36 sans page publique ; 84-91 sans page).
- Importées en brouillon non vérifié (7 lignes complètes) : 1, 2, 3, 30, 57, 58, 59 (via = repères de l'itinéraire, source_url + date de la page). 3 et 30 remplacent la liste 2015.
- Reste ~70 lignes : scrape page par page (outil query = 5 crédits/page, réponse parfois tronquée, ex. ligne 4) ou agent Firecrawl avec maxCredits plus élevé (reprise possible : threadId 01a204b0-5154-7767-9f55-0e08c852a35a). Les sous-agents ont buté sur la limite d'usage.
- Lignes 4 et 5 : la liste 2015 (Petersen-Yoff) est à vérifier face à la page officielle avant publication.

## AFTU : toutes les lignes importées (23/11/2026)
- 63 lignes AFTU depuis les pages officielles aftu-senegal.org (pages datées 21/05 au 14/07/2026) + ligne 36 (ancienne source 2015). Total 64, toutes en draft / unverified.
- Sans page officielle : 27 et 36 (36 gardée depuis 2015), 84 à 91.
- Données = terminus et repères/rues par texte (pas de coordonnées) : lines_for_place reste indicatif, pas arrêt par arrêt.
- Reste : publier (Admin → Transports → Publier) après relecture humaine. Défauts connus : quelques repères tronqués à la source (ex. ligne 2 « Rue P »).

## Lot A — installation, onboarding, accueil personnalisé (24/11/2026)
- Livré et déployé (dpl_4zEJ52aDQRRKrumfFhgTtysW5ptV, READY) : bouton « Installer Smart Dakar » (prompt natif, aide iOS), onboarding 4 étapes facultatif (profil, pays, objectifs, zones), accueil personnalisé (message de bienvenue, raccourcis par profil), page /preferences, effacement dans Profil.
- Préférences stockées sur l'appareil (lib/prefs.ts), pas de table Supabase. Tests : 80 OK, tsc OK.
- Non fait : APK/stores (aucun APK signé), synchro des préférences en base, recommandations par pays/objectifs/zones (stockés, pas encore exploités), mention des préférences dans la politique de confidentialité.
- Lots restants : B images + modération, C WhatsApp + juridique, D guides + découverte du jour + collections.

## Lot D (partiel) — guides + découverte du jour (24/11/2026)
- Déployé : dpl_2ERhqLksVcQ1UMBQSRLAQB8hRDjk (READY). Pages /guides et /guides/:profil (4 guides, sections liées aux catégories réelles, avertissement « à vérifier »), « La découverte du jour » sur l'accueil (rotation quotidienne d'une fiche publiée, non sponsorisée). Tests 82 OK.
- Non fait : conseils par pays d'origine (contenu à sourcer, rien d'inventé), collections personnalisées, notifications, exploitation des objectifs/zones de l'onboarding.

## Lot B — Images + modération (déployé 24/11, dpl_9AjT3pPygZKW1Xz2vjq6HJTscnVF, READY)
- Migration 20261124000001_photos_moderation.sql (bucket establishment-photos PRIVÉ ; colonnes caption/position/is_primary/source/moderated_*; 1 image principale max par fiche ; policy lecture : dossier propriétaire OU staff OU image acceptée).
- Front : lib/image.ts (type réel par octets, 10 Mo max, redimensionnement 1600 px, réencodage = EXIF/GPS supprimés, sortie ≤ 2 Mo), Gallery (images approuvées, liens signés 1 h, zoom clavier), PhotoUpload (connexion + confirmation des droits), PhotosAdmin (onglet « Images » staff : approuver/rejeter/suspendre/principale/légende/ordre/supprimer).
- Tests : 85 OK (dont image.test.ts), tsc OK, build OK.
- Limites : pas d'analyse automatique du contenu (ni antivirus) au-delà du type/taille ; quota via trigger quota_photos existant.
- Déploiement Vercel : rootDirectory du projet = "src" (ne pas passer projectSettings sans le rappeler) ; en cas d'erreur « vite: command not found » → redéployer avec forceNew (cache corrompu).
- Reste : lot C (statut WhatsApp, politique de confidentialité/CGU, relecture juriste), lot D restant (conseils pays, collections, notifications).

## Mission « base géographique exhaustive » — Lot 1 : plages + parcs + loisirs (25/11/2026)
- Extraction OSM (dakar_banlieues.pbf) : 325 objets, seulement 100 nommés ; recoupés avec au-senegal.com, Le Soleil (17/09/2025, arrêté 08/06/2022), Le Petit Journal Dakar, étude Surfrider/Institut Pasteur (RFI 24/04/2026).
- 28 fiches importées en BROUILLON non vérifié (12 plages, 12 parcs/espaces verts, 4 loisirs) + horaires Hann et Village des tortues. 4 sources ajoutées. Niveau de fiabilité A-D écrit dans description_fr (pas de colonne dédiée).
- Plages : jamais présentées comme sûres ; divergence signalée (Ngor : autorisée selon arrêté mais polluée selon étude 2026).
- Non faits / à examiner : plages Rufisque, Bargny, Yoff, Cambérène, Guédiawaye, Malika, Soumbédioune ; Plage Ab-Gokh et « 2ème plage » (commune incertaine) ; zoos privés, fermes pédagogiques, aires de jeux de centres commerciaux, fitness plein air ; fiches Fun City/Magic Land à confirmer ; GPS = centroïde OSM, pas l'entrée réelle.
- À signaler : 8 fiches OSM (stades, Terrou-Bi…, 4 plages) sont « verified » avec une seule source OSM → à repasser en non vérifié si on applique la règle A-D.
- Lots restants de la mission : banques (sièges), Brioche Dorée, sport, supermarchés, marchés ; CSV/JSON/SQL/carte à produire à la fin.

## Mission base géographique — Lots 2-4 (25/11/2026)
- Banques: 6 sièges mis à jour avec source officielle (CBAO, SG, Ecobank, BOA, SUNU ex-BICIS, LBA); sièges UBA/Banque Atlantique/Orabank ajoutés (GPS approximatif); ancienne agence principale Banque Atlantique = closed; quartier renseigné partout (subcategory siege_social/agence).
- Brioche Dorée: 9 points par quartier (niveau C, GPS = centre de quartier, doublons possibles Mermoz/Sacré-Cœur/VDN). Aucune liste officielle trouvée.
- Supermarchés: Exclusive, Pridoux, Utile, Casino, Carrefour(Faya, niveau D) ajoutés; 10 Auchan sans GPS passés en "pending".
- Marchés (Kermel, Malien, Soumbédioune, Sandaga, Colobane, Thiaroye) + stades (Demba Diop, Iba Mar Diop, L.S. Senghor): niveau B/C, position approximative.
- Incident: dégradation accidentelle de ~494 fiches OSM en unverified, rétablie (verified_at = source_checked_on, date d'origine perdue).
- Reste: marchés périphériques/quartiers, terrains synthétiques, adresses exactes Brioche, autres Casino/Super U/China Mall, FBNBank/BIS/Crédit du Sénégal HQ, exports CSV/JSON et rapports finaux.

## Import OSM exhaustif (25/11/2026) — banques, Brioche, marchés, supermarchés, sport
- Source: dakar_banlieues.pbf (OSM/ODbL), coordonnées réelles, quartier déduit par proximité, publié "unverified" (niveau C), slugs osm-<type>-<id>. Dédoublonnage par distance (~130 m) + nom.
- Totaux publiés: banques 369 (309 agences OSM), sport 117, marchés 66, supermarchés 85, restaurants 28 (24 Brioche Dorée OSM).
- Anciennes fiches approximatives remplacées: archivées (Brioche x8, marchés Soumbédioune/Colobane).
- Table/fonction temporaires supprimées. Reste: exports CSV/JSON + rapports, vérification terrain, adresses/horaires, FBNBank/BIS/Crédit du Sénégal sièges, pharmacies/écoles non revus.

## Dédoublonnage global (26/11/2026)
- Supermarchés : fiches OSM génériques renommées « Marque — quartier » ; coordonnées OSM rapprochées sur Auchan Point E / Point E 2 / Sacré-Cœur / Scat Urbam 1 (approximatif) ; doublons OSM supprimés.
- Suppression de doublons (même nom + même catégorie à ≤350–450 m, garde la fiche la plus fiable, fusion téléphone/site/adresse), pharmacies (Ouagou Niayes, Machallah, Sangalkam), commissariat Guédiawaye, stades OSM, agences OSM doublonnant des fiches vérifiées, marchés Kermel/Zing/« Marché alimentaire », Mini Marché génériques.
- Homonymes distincts (≥350 m) conservés et renommés « (site n) » (Brioche Dorée, agences OSM, Exclusive, Auchan Ouakam).
- Limites : doublons à noms différents sans téléphone ni GPS commun invisibles au test ; agences de même banque dans un même quartier à <350 m fusionnées (vraies agences voisines possibles) ; Ecobank Av. L. S. Senghor vs Ecobank Dakar Centre/Médina à trancher ; divergences GPS Keur Gorgui, Stade Demba Diop notées en description.
- 26/11 (2e passe) : règle durcie à 500 m ; 17 doublons de plus supprimés (dont variantes d'orthographe de marque pour les banques) ; base à 1 236 fiches.

## Finalisation (26/11/2026)
- Protections en base : trigger bloquant la suppression des fiches vérifiées (sauf `app.allow_verified_delete`='on') ; journal `establishments_deleted_log`.
- RPC admin : admin_list_deleted, admin_restore_deleted, admin_export_geo ; vue `v_export_geo` (niveaux A–D).
- Front : onglet admin « Supprimées » (bouton Restaurer) et export par catégorie avec niveau de fiabilité.
- Déploiement prod : dpl_556t3oiNhCHGuchRvrB24bEx8rKw (READY, alias smart-dakar-v2-final.vercel.app).
- Vercel : le projet est désormais à la racine (rootDirectory null, install `npm install`, build `npm run build`, sortie `dist`) ; fichiers envoyés sans préfixe `src/` superflu.

## Design A2 « Atlas affiné » (27/11/2026)
- Design retenu : A2 (carte d'abord, couleurs du drapeau). Appliqué via src/styles/atlas.css (jetons, barre tricolore, navigation, tuiles de catégories, badges) + polices Archivo et IBM Plex Mono embarquées (@fontsource, CSP sans Google Fonts).
- Déployé : dpl_Do7YbMkKfE1Y4irCp9ZnBzSi9Ljg (READY, alias smart-dakar-v2-final.vercel.app). Envoyé sans package-lock.json (npm install).
- ATTENTION : le déploiement réutilise app.css, Lines.tsx, lotd.fr/en.json tels que précédemment en ligne (sha 028a7543…, 5e83c9ff…, 981adedf…, bbe04538…) ; les versions locales diffèrent et doivent être rééquilibrées au prochain déploiement complet.

## Carte + fiche A2 (27/11/2026)
- Déployé : dpl_Cn4ktaLruQdJGw3N8FFa9BUzp44E (READY, alias smart-dakar-v2-final.vercel.app).
- Carte : balises en goutte (vert vérifié / jaune à confirmer / rouge sélectionné), anneau 500 m, point de position pulsant, zoom restylé.
- Fiche : cachet de fiabilité + bloc « Mission » (fiches non vérifiées).
- Reste : rééquilibrer app.css/Lines.tsx/lotd.*.json (versions live ≠ locales), test i18n admin.export.category/all.
- 27/11 soir : correctif carte grise (tuiles bloquées par la CSP : connect-src sans *.tile.openstreetmap.org, le service worker récupère les tuiles via fetch). vercel.json corrigé, déployé dpl_AEkGTt2oGAAwtSKx8bRkurQTH2fp (READY).
- 27/11 nuit : amas de fiches (clusters) aux couleurs A2 (vert/jaune/rouge), dpl_BBy3sJjXWT7KLqYNfzzWgss1d6Ec READY.
- 27/11 nuit : finitions A2 (motif wax, animations d'entrée, focus visible, cibles 44 px, mode sombre carte) dpl_5eAMQj1D9jXNgSAPG4HjaN1DtquG.

## Ouvert maintenant + partage WhatsApp (dpl_6xuuUC7V…, READY, prod)
- Migration `search_open_now` : search_establishments(+only_open, +is_open), fuseau Africa/Dakar.
- Filtre « Ouvert maintenant » (?ouvert=1), badge Ouvert/Fermé sur les cartes, note si peu d'horaires (29/1206 fiches ont des horaires).
- Bouton « Partager sur WhatsApp » sur la fiche. i18n : namespace `now` (lote.*.json).
- app.css, Lines.tsx, lotd.*.json redéployés depuis la version locale.
- Reste : test i18n `admin.export.category/all` (préexistant).

## Thème « instrument » (29/11)
- Palette 3 « Drapeau discret », style sobre : filets 1 px, pas d'ombres ni dégradés, vert = action, jaune = à confirmer, rouge = urgence, bande tricolore 3 px.
- Archivo + IBM Plex Mono ; emojis retirés (onboarding, installation, accueil) ; points de carte et tampon de fiche en SVG.
- Déployé : dpl_BMfNrHxoxEwWmkWVDLpZEKDAwXwp (READY, prod).
- Non vérifié visuellement en ligne : recherche et fiche (Supabase injoignable depuis le sandbox).
- Test i18n `admin.export.category/all` toujours en échec (préexistant).

## Restauration relief (29/11)
- Pins de carte en goutte (SVG), émojis (onboarding, installer, bonjour 👋, bienvenue 🌍), ombres et dégradés restaurés ; palette sobre, polices et mise en page conservées.
- Déployé : dpl_4tDNWSasb7RLocnZLqEFPnrr8C84 (READY, production, alias smart-dakar-v2-final.vercel.app).
- Cause des échecs de déploiement : icônes + 9 petits fichiers absents du store Vercel (refs invalides) → uploadés/inlinés.
- Non vérifié visuellement : pages recherche/fiche (Supabase inaccessible depuis le sandbox). Émojis hello/first = suppositions.

## Import OSM — 7 familles de lieux (29/11/2026)
- Source: dakar_banlieues.pbf (OSM/ODbL), publié « unverified » niveau C, quartier déduit par proximité, jamais d'adresse inventée. Fonction d'import temporaire supprimée.
- Ajoutés: stations-service 164, bureaux de change 30 (nouvelle sous-catégorie bureaux-de-change), KFC 3, mosquées 928, églises 63, autres cultes 17, écoles publiques (présumées d'après nom/tag, à confirmer) 118, mairies/état civil 19, ministères/institutions/douanes 67, services fiscaux 9, préfectures 5, Senelec/Sen'Eau/SDE 11, postes 18, DAF/passeports 2, auto-écoles 10.
- Limites: OSM ne distingue pas les écoles publiques/privées (statut présumé); permis de conduire et CNI/passeport: pas d'adresse officielle trouvée en ligne (CAPP Karangë, DAF listés seulement si présents dans OSM); mosquées sans nom = « Mosquée — quartier (site n) ».
- Non fait: 79 points money_transfer (Wari, etc.) — importables; horaires.
- 29/11 (suite): mosquées OSM sans adresse exacte (928, aucune n'en avait) passées en « archived » (réversible, restaurables via l'admin) ; stations-service : règle « <100 m conservées si entreprise différente » appliquée (1 station Shell doublon archivée, 165 publiées).
- 29/11 (suite 2): sur demande, 391 mosquées OSM avec un nom restaurées (publiées, sans adresse, non vérifiées) ; 537 mosquées sans nom restent archivées.

## Design A2 « Atlas affiné » seul, palette adoucie (30/11/2026)
- Demande : « Juste atlas affiné pas avec trop de couleurs vives ». A2 remplace le thème « instrument » (src/styles/atlas.css réécrit).
- Jetons adoucis : vert #2f7a55, jaune #e2cf7a, rouge #b5524a, encre #17332a, fond #f6f4ea (sombre : vert #5fb88a, fond #0e1712). Pins et cachet alignés.
- Conservé de A2 : barre tricolore 4 px, Archivo + IBM Plex Mono, rayons 16 px, boutons pilules, tuiles de catégories en aplats légers vert/jaune/rouge, badges teintés, hero vert profond + motif wax discret, entrées animées, focus visible, cibles 44 px, carte sombre, clusters aux couleurs du drapeau (adoucies).
- Déployé : dpl_5jZkxGaNAPV6a7pc423aGbii1vga (production). Vérifié en local (accueil, onboarding) ; recherche/fiche non vérifiables (Supabase inaccessible du sandbox).
- Refs Vercel : seuls les fichiers uploadés en store sont réutilisables ; les 20 fichiers du lot « inl » doivent être renvoyés en inline à chaque déploiement.

## Outil de validation admin (30/11/2026) — CODÉ, NON DÉPLOYÉ
- Base : migration `admin_validation_queue` (file triée par complétude) + `admin_verify_many` (appliquée sur Supabase).
- Code : src/components/ValidationAdmin.tsx, api.ts (adminValidationQueue, adminVerifyMany), onglet « Validation » dans Admin.tsx. Build OK, tests OK (sauf l'ancien test i18n admin.export.*).
- À faire : déployer. L'envoi fichier par fichier via le connecteur Vercel est trop lourd et a produit des déploiements incomplets (échecs de build, la production n'a pas bougé). Solution proposée : pousser le dépôt sur GitHub et relier le projet Vercel pour des déploiements automatiques.


## 01/12/2026 — Design « Basket » (style Daily Basket, couleurs du Sénégal)
- Poppins remplace Archivo/IBM Plex Mono ; src/styles/basket.css chargé après atlas.css (habillage seul).
- Nouveaux écrans : démarrage (logo + chargement), 2 écrans d'introduction avec illustrations SVG originales (Illustrations.tsx), connexion à onglets + « Continuer sans compte », accueil (recherche, bandeau découverte du jour, catégories en pastilles, grille « Près de vous »), fiche avec en-tête visuel et barre Appeler/Itinéraire, nav basse avec bouton Carte central.
- Textes : i18n/lotf.{fr,en}.json. Pas de connexion par SMS ni Google/Apple/Facebook (fournisseurs non configurés dans Supabase).

- 01/12/2026 : photos libres Wikimedia Commons (lot test monuments/musées/plages) : 14 fiches, photos en attente (moderation open) à valider dans Admin → Images. storage_path = URL thumb.wikimedia.org (+ ?sd=id pour l unicité), affichée sans signature (isFreeLicensePhoto), CSP img-src élargie à upload/thumb.wikimedia.org, crédit auteur + licence en légende (PhotoHero sur la fiche).
- 01/12/2026 : photo principale aussi sur les cartes (recherche, accueil, favoris, découverte du jour) via lib/primaryPhotos.ts (requêtes regroupées).
- 01/12/2026 : +35 photos libres (Wikidata/Commons, liens Special:FilePath?width=960, en attente de validation) ; drapeau du pays en photo de profil pour les ambassades sans photo (FlagHero, vignettes), CSP + commons.wikimedia.org.
- 01/12/2026 : photos externes en direct sur la fiche (lib/externalPhotos.ts) : Google Places (VITE_GOOGLE_MAPS_KEY) puis Mapillary (VITE_MAPILLARY_TOKEN), inactives sans clé ; invitation « Ajoutez la première photo » ; CSP élargie (places.googleapis.com, googleusercontent, fbcdn, graph.mapillary.com).
- 01/12/2026 : Mapillary actif (jeton VITE_MAPILLARY_TOKEN sur les 2 projets Vercel, appli « Smart Dakar » sur le compte alfredo12, lecture seule) ; vues de rue aussi dans les cartes de résultats (useStreetPhoto), rayon 65 m puis 140 m. Google Places en attente (MFA + facturation Google Cloud non faits) ; « fait avec les moyens du bord ».
- 01/12/2026 : +8 photos libres via Openverse (Sandaga, Kermel, Soumbédioune, Océanium, Terrou-Bi, Lac Rose, Place du Souvenir, CICES), en attente de validation ; live.staticflickr.com autorisé. Refus : photos sans licence libre (réseaux sociaux, presse), même créditées.
- 01/12/2026 : vues de rue Mapillary retirées (code + jeton Vercel) à la demande de Mabanza ; les 57 photos libres restent en attente de validation. Règle : demander l autorisation avant tout déploiement.
- 01/12/2026 : emblèmes des fiches sans photo (lib/emblems.ts) : drapeau (ambassades), symbole pharmacie original (public/logos/pharmacie.svg), armoiries du Sénégal (ministères, préfectures, justice, impôts, immigration), logos Commons/Wikidata P154 (TotalEnergies, Shell, OLA, Ecobank, BOA, Société Générale, Auchan, KFC, AXA). Pas de logo libre : CBAO, BICIS, PAMECAS, Brioche Dorée, Crédit Mutuel, BIS, UBA… En attente d autorisation de déploiement.
- 01/12/2026 : +20 logos (Commons via Wikidata et recherche Chrome) : CBAO, Banque Atlantique, BCEAO, Orange, Casino, Brioche Dorée, Petrosen, Novotel, ibis, Pullman, Radisson, Dem Dikk, TER (cat. ter), UCAD (cat. universites), ISM, Institut français, Mozdahir, Croix-Rouge, RTS, UNICEF ; test emblems.test.ts. Sans logo libre : Carrefour, Super U, Senelec, Sen Eau, PAMECAS, BICIS, UBA… En attente d autorisation de déploiement.
- 01/12/2026 : mise en attente de paiement manuelle (choix de Mabanza : aucune fiche masquée en masse) ; onglet Admin « En attente de paiement » + bouton admin sur chaque fiche ; migration 20261201000001_payment_holds appliquée.
- 01/12/2026 : pharmacies de garde (table pharmacy_duty, saisie admin « Gardes » avec rapprochement pg_trgm, page /pharmacies-de-garde, badge, raccourci accueil) ; éditeur d horaires sur la fiche (personnel/propriétaire) ; approbation groupée des photos libres ; SEO : api/lieu (meta, OG, JSON-LD), api/sitemap, api/robots (fonctions Edge Vercel). En attente d autorisation de déploiement.

## 2026-12-02 — Mise en ligne (accord : « finalise tout »)
- Déployé sur smart-dakar-v2 et smart-dakar-v2-final (commit cc059af) : pharmacies de garde, éditeur d'horaires, approbation groupée des photos libres, pages /lieu/:slug avec titre + JSON-LD, sitemap (2 533 URL), robots.
- Index ajouté : pharmacy_duty.created_by (migration 20261202000001, appliquée).
- Test transports aligné (« Dakar » seul exclu volontairement). 91/91 tests OK.
- Description SEO : la note « Donnée OpenStreetMap… » n'est plus publiée, remplacée par une description générée.
- Reste côté utilisateur : valider les 57 photos (Admin → Images), saisir les gardes (Admin → Gardes), confirmer les horaires des 3 pharmacies « de nuit », soumettre le sitemap à Google Search Console.

## 2026-12-02 (2) — 8 améliorations (accord : « Tout mettre en ligne »)
- Base : phone_source / hours_source (« à confirmer »), déclencheurs de confirmation, report_anonymous (5/jour/appareil, 20/jour/fiche), index.
- Données OSM (API officielle, lues le 2026-12-02) : +12 téléphones (78 autres fiches avaient déjà un numéro, non écrasé), horaires sur 50 fiches (314 créneaux). 3 formats d'horaires non standard ignorés.
- Fiche : note d'import remplacée par une phrase lisible, source OSM liée, badge ouvert/fermé (0 = dimanche), signalement sans compte + raccourcis.
- Liens directs sans écran d'accueil imposé ; bouton Urgence masqué sur les fiches (SOS déjà dans l'en-tête).
- Accessibilité : 0 violation axe sur 14 écrans, clair et sombre. Premier chargement 216 → 191 Ko.
- Sécurité : fonctions admin toutes protégées (_require_admin / is_staff) ; has_role/is_staff laissées ouvertes car utilisées par les règles de lecture publique. À faire par l'utilisateur : activer « Leaked password protection » dans Supabase → Authentication.

## 2026-12-02 (3) — 6 propositions appliquées et déployées (commit 4fa5cfa), puis test critique
- Recherche v4 en base (synonymes → catégories, seuil 0,6, tri par type de lieu, total_count) ; category_counts() ; 8 doublons archivés (audit_log).
- Noms « #n » conservés : lieux distincts à la même adresse approximative (contrainte establishments_dedupe_idx).
- Test critique : voir le rapport du 2 décembre dans la conversation (GPS manquant sur hôpitaux/TER/pompiers, « Vérifié » sur 1 214 fiches OSM, pages légales brouillon, lang=fr en anglais, « pharmacie de garde » liste 278 pharmacies, 404 en 200, recherches en langage naturel sans résultat).

## 2026-12-02 (4) — Corrections du test critique, déployées (commit 0bee603) et contrôlées en ligne
- Recherche v5 (intentions ouvert/open/24h, garde → page des gardes), fiche épurée, 404 réel + redirection des doublons (resolve_slug),
  pages légales avec éditeur « Smart Dakar » + formulaire de contact (contact_anonymous), découverte du jour stable.
- Données : 61 téléphones, 5 fautes, 26 majuscules, 2 descriptions, 18 positions GPS (OSM, concordance avec l'adresse), 10 gares TER republiées,
  SAMU sourcé sur sante.gouv.sn + numéro vert 800 00 50 50.
- Reste : 56 fiches sans position (surtout 36 ambassades, Abass Ndao, siège BNSP, commissariats central/Plateau, BRT, gare AIBD) ;
  17 et 18 sans source officielle sénégalaise trouvée ; badge « Vérifié » conservé (choix utilisateur) ; relecture juridique recommandée.

## 2026-12-02 (5) — Vérification automatique (règle stricte), positions, numéros d'urgence
- trust (verified/community/to_check) calculé par refresh_trust : source ≥ 3, fiche gérée par l'établissement, ou 3 visiteurs ;
  signalements → to_check. Recalcul nocturne pg_cron « refresh-trust-daily » (03:17 UTC) + immédiat après avis/signalement.
  Transition : aucune (choix utilisateur, règle stricte) → 53 vérifiées, 2 473 à confirmer. Réglable dans Admin → À vérifier.
- « Ces informations sont-elles exactes ? » sur chaque fiche (confirm_place, 1 avis/appareil/fiche, 20/jour).
- Admin : onglet « À vérifier » par défaut (seules les fiches signalées/contestées).
- Positions : Abass Ndao (Wikidata) + 11 ambassades/consulats au niveau de la rue (geo_precision='street', mention sur la fiche). Reste 44 sans position.
- 17 sourcé (communiqué DGPN 9 oct. 2026), numéro vert police 800 00 17 00 ; 18 : site officiel BNSP ne l'affiche pas (dit sur la fiche).
- Recherche : badge calculé renvoyé (trust), tri par trust ; « hôpital » → catégorie hôpitaux.

## 2026-12-02 (6) — Validation automatique : transition + contrôle Google Maps (préparé)
- Transition appliquée : legacy_grace_until = 2027-06-01 → 1 396 vérifiées (53 sources officielles + 1 343 validées en lot), 1 130 à confirmer.
- Wikidata écarté : correspondances = copies des mêmes données OSM (0–1 m) ou quartiers. Pas de liste officielle des pharmacies téléchargeable.
- Contrôle d'existence Google Maps : table place_checks + places_to_check / ingest_place_checks (service_role) + règle refresh_trust
  (trouvé ≤ 45 j → vérifié ; fermé → à vérifier) APPLIQUÉS en base. Restent à déployer (accord requis) : fonction Supabase
  verify-places, planification nocturne pg_cron/pg_net (migration 20261202000018), front (résumé Admin).
- Seule action utilisateur : secret GOOGLE_PLACES_SERVER_KEY dans Supabase (Places API (New) activée, facturation active).

## (7) Spécialités et particularités — 2026-12-02 (préparé, NON appliqué en ligne)
- Migration 20261202000019_specialties_highlights.sql : colonnes highlights[] + highlights_source ; catégorie centres-commerciaux (Sea Plaza, Dakar City, China Mall → Mermoz) ; 29 fiches sourcées (BCEAO, ministère Santé, presse) ; spécialité lue dans le nom pour ~90 autres ; recherche par spécialité (cardiologue, ophtalmo, yeux, pédiatre, gynéco, dialyse, cancer, mall…).
- Front : section « À savoir avant d'y aller » + ligne Spécialité (Detail.tsx). Tests : 114 OK, build OK.
- Doublons : 5 archivés EN LIGNE (migration 20261202000020, accord « Archiver les doublons »), redirections vérifiées via resolve_slug.
- Attente : accord pour appliquer 000019 en ligne et déployer (question non répondue). 26/26 noms vérifiés présents.

## (8) Itinéraires v2 + revue doublons — 2026-12-02
- EN LIGNE : migration 000019 (spécialités) appliquée, commit 404e9cb déployé sur les 2 sites (READY). Vérifié en visiteur : section « À savoir » visible après mise à jour du service worker ; redirection des doublons archivés OK.
- PRÊT, NON appliqué (refus du garde-fou, accord explicite requis) :
  * 000021 : 8 doublons certains (Musée Théodore Monod ×2, CCIAD ×2, CEM Unité 19 ×2, Poste Guédiawaye ×2, Espace Thialy ×2, Poste de santé Unité 26 ×2, Terminus DDD P11 ×2, Mosquée de hobbi ×2) + numéro Polyclinique Louis Pasteur (BCEAO 33 836 59 59).
  * 000022 : plan_trip_v2 (direct + 1 correspondance sur tracé, durée estimée), transit_segments. Front TripPlanner v2 prêt (non poussé).
- APPLIQUÉ : 000023 transit_geocode (574 repères AFTU/DDD à géocoder via Photon depuis pg_net). Géocodage : 6/574 ; Photon renvoie 503 si > ~5 requêtes simultanées → besoin d'une tâche cron temporaire (refusée sans accord).
- Ensuite : build.py (Viterbi) à porter en SQL ou exécuter sur l'export de transit_geocode → arrêts « approx » → rebuild_transit_segments().
- Cas à trancher par l'utilisateur : Keur Bibou / Le Petit Marrakech (même tél., même rue) ; Yoffoise / Sabara (même tél.) ; Cathédrale du Souvenir africain (monument + église, même bâtiment).

## (9) Itinéraires v2 EN BASE — 2026-12-02
- Appliqué (accord « 1, 2, 3 ») : 8 doublons archivés + n° Polyclinique Louis Pasteur corrigé ; plan_trip_v2 + transit_segments ; géocodage Nominatim des repères (411/574 trouvés), tâche cron « transit-geocode » SUPPRIMÉE à la fin.
- Tracés approx : AFTU 50/64 lignes, Dem Dikk sans tracé OSM 17/22 (585 repères). Non tracées (données insuffisantes) : AFTU 1,2,25,26,29,3,31,36,39,4,45,5,54,56,62,65,74 (liste à revoir) ; DDD 15,18,20,228,319.
- transit_place_line(line) : DP + contrôles (≥4 repères, ≥50 %, localité nommée ⇒ candidat à < 4,5 km, sauts ≤ 9 km, détour ≤ 3×+3 km). Après tout import : select rebuild_transit_segments().
- Front (TripPlanner v2, PlanCard) prêt, tests 119 OK — déploiement à faire après accord.

## (10) Itinéraires rapides — 2026-12-02 23:45
- 000026 appliqué (accord via la demande Supabase) : transit_transfers précalculé (11 727 points), plan_trip_v2 en 0,08 s (12 s avant). rebuild_transit_segments() ≈ 27 s, à relancer après tout import de lignes.
- Testé en visiteur (Chrome) : Parcelles → Hôpital Principal = BRT B1 puis Dem Dikk 16B (≈ 55 min), étapes détaillées OK.
- Local, non déployé : libellé « position approximative » rendu générique (AFTU + Dem Dikk).

## (11) Tracés routiers + adresse fine — 2026-12-03
- EN BASE : 027 (Dem Dikk 501/502/503/TO1 + noms de rues), 028 (transit_routes, tracé OSRM échantillonné tous les 200 m), 029 (colonnes loc_* + repère), 030/030_1 (tâche de fond `smart-dakar-background`, répertoire OSM local : osm_gazetteer ≈ 3 100 lieux, osm_roads ≈ 1 500 rues), 031 (points de passage v3 : repères via OSM, rues sur leur tracé), 032 (adresse fine calculée depuis OSM : rue ≤ 60 m, quartier ≤ 900 m, secteur ≤ 2,5 km).
- Nominatim a bloqué nos requêtes (code 629) → géocodage inverse remplacé par le calcul local (locate_from_osm), appelé en fin de tâche de fond.
- La tâche de fond se supprime seule à la fin (rebuild_transit_segments, locate_from_osm, refresh_landmarks). Si pg_net bloque : select net.worker_restart().
- Front local (non déployé, accord requis) : marche ≤ 500 m puis repli 900 m signalé, bloc « Pour trouver l'endroit ».
- 033 correspondances par grille (rebuild 22 s, 68 458 points), 034 noms d'arrêts (OSM), 035-037 points de passage v4→v6 (rue suivie sur sa portion entre deux repères ; corrige AFTU 4 : VDN au lieu de l'autoroute). v6 APPLIQUÉ mais tracés NON recalculés : il faut `delete from transit_routes where true;` puis relancer le cron `smart-dakar-background` (3 s) — la demande de confirmation Supabase est restée sans réponse.
- Adresse fine en ligne : 1 272 fiches avec rue, 1 566 avec quartier, 1 954 avec repère ; 281 sans aucune indication.
- Déployé : commit 78ac18c (READY sur les 2 sites).

## (12) Quartiers + tracés v6 — 2026-12-03 04:40
- EN BASE : 038 quartiers (245 : 228 lieux OSM + 17 cités par les fiches, communes exclues ; commune rattachée pour 123), recherche par quartier élargie à loc_quarter/loc_district ; 039 classement (changement = +10 min, meilleur trajet direct toujours proposé).
- Tracés recalculés en v6 : 84 construits, 6 rejetés (AFTU 35, 36, 50, 82 ; DDD 16A, 228). AFTU 4 passe par la VDN (665 m du SAMU Sud Foire).
- Déployé 0e5bc57 (2 sites READY) ; vérifié en visiteur : 245 quartiers proposés, « Sud Foire » → 26 lieux. Commit local suivant (039 + état) non poussé.

## (13) Quartiers et communes officiels — 2026-12-03
- Source quartiers : ANSD, Répertoire des localités (RGPHAE 2013), région de Dakar, 1 431 quartiers/villages (supabase/data/ansd_quartiers_dakar_2013.txt, récupéré page par page sur ansd.sn). Table quartiers remplacée (plus d'OSM ni de noms libres). 131 quartiers sans commune actuelle (ex-communes Keur Massar et Pikine Sud, découpées depuis) : rattachés au département.
- Communes : limites OSM admin_level 8 (53 communes) → commune_at(lat,lng). Fiches : 2 467/2 513 avec commune officielle (sinon retirée, gardée dans commune_raw). Quartier de fiche gardé seulement si officiel ET de la même commune (230 fiches) ; valeur d'origine dans neighborhood_raw. Quartier calculé (loc_quarter) : officiel seulement (447) ; loc_district = commune officielle.
- Fonctions : place_key, quartier_pretty, ingest_commune_boundaries(jsonb), apply_official_places() (rejouable).
- Doublon révélé par l'index de dédoublonnage : « Centre de santé Cheikh Ahmadou Bamba Backé », avenue Blaise Diagne (Médina) ×2 — à archiver (accord requis).

## (14) Particularités sourcées — 2026-12-03
- Communes : maire et population 2023 (Vie-Publique.sn) dans communes.mayor/population_2023. Mairies : 50 fiches enrichies (enrich_mairies) ; 8 sans ajout car nom et position contradictoires (Baobab, Dalifort-Foirail, Grand Mbao, Dieuppeul, Hamo5, Medina Gounass, Commune de Jaxaay, Etat Civil Patte d'Oie).
- Pharmacies : 12 fiches avec adresse BCEAO (+1 téléphone). Autres catégories (ministères, poste, impôts, pharmacies restantes) : pas de source officielle exploitable sans la clé Google Places.

## (15) Banques — 3 déc. 2026
- CBAO : 33 fiches enrichies depuis le localisateur officiel (14 nouvelles agences positionnées). 8 agences officielles ont une fiche à 250–500 m : vérifier si doublons.
- Société Générale : 17 fiches mises à jour (adresse, téléphone officiels). 6 agences officielles sans fiche ni coordonnées.
- Doublon probable : « SGBS — agence Almadies » et « SGBS Agence Almadies ».
- Banque Atlantique : siège + Almadies mis à jour (liste officielle sans coordonnées). Ecobank : localisateur non exploitable.
- CMS : 7 fiches mises à jour (coordonnées officielles trop imprécises). SUNU Bank : carte officielle hors service. Gendarmerie : pas de liste officielle publiée.
- BOA : 12 fiches mises à jour. Orabank : 2 mises à jour, 2 ajoutées. PAMECAS : 14 mises à jour, 18 ajoutées.
- Doublons réglés : 7 agences CBAO ajoutées (pas des doublons), fiche « CBAO Groupe Attijariwafa Bank » = siège, « SGBS — agence Almadies » archivée.
- Suite : Ecobank, SUNU Bank (sources officielles indisponibles) ; gendarmeries (pas de liste officielle).
- Commissariats : 14 fiches enrichies (liste ambassade d'Autriche, 2016), téléphone de Gorée corrigé, doublon Wakhinane Nimzatt archivé. Aucune liste officielle sénégalaise trouvée.
- DGID : 4 centres ajoutés (CME, Grand-Dakar, Pikine, Dakar-Liberté). Restent sans position fiable : CPR, Diamniadio, Guédiawaye, Keur Massar, Ngor-Almadies, Parcelles Assainies.
- Pharmacies : horaires réglementaires (lun–sam 8h–23h, arrêté 26/10/2026) sur ~270 fiches ; mention sur la fiche et règle officielle sur la page Pharmacies de garde. Calendrier de garde Dakar : pas de source officielle en ligne — saisie hebdo via l'onglet admin « Gardes » à partir de la liste de l'Ordre/SPPS.
- Gardes : 17 pharmacies 24 h/24 (Pharmanuit) + planning de Yoff (APPZY via Pharmanuit). Tâche planifiée chaque samedi 05:37 (trig_01V5ErC2k9eRwW63ao5iYKiD). Page Pharmacies de garde : texte mis à jour + accès permanent aux pharmacies 24 h/24.
- Horaires structurés : 50 fiches (banques CBAO/Orabank, DGID, ministère, mairie) → « ouvert maintenant ». Affichage groupé par jour (plusieurs créneaux, « 24 h/24 »).
- Partage WhatsApp : texte enrichi sur la fiche (adresse, téléphone, itinéraire, lien), liste des pharmacies de garde, chaque itinéraire de bus (src/lib/share.ts + tests).

## (16) Site officiel unique — 3 déc. 2026
- Adresse officielle : https://smart-dakar-v2-final.vercel.app (installée sur le téléphone de Mabanza). api/_seo.ts : SITE (canonique, sitemap, robots) ; aperçus = robots Disallow.
- smart-dakar-v2.vercel.app redirige (301) vers la version finale (vercel.json, redirection par hôte). Ce projet reste relié à GitHub uniquement pour servir la redirection.
- La version finale ne se déploie pas seule : redéployer à la main (create_deployment, sha de main) après chaque push, tant qu'elle n'est pas reliée à GitHub dans Vercel.
- Sauvegarde externe : workflow backup.yml corrigé ; en attente des secrets SUPABASE_DB_URL et BACKUP_PASSPHRASE.
- Sécurité (migration 042) : fonctions de déclencheur et commune_at retirées de l'API publique, search_path figé sur tp_*, index en double supprimé. Vérifié : plan_trip_v2 et pharmacies_on_duty OK en anonyme.
- Santé : 71 % des fiches avec téléphone (61 % avant) ; +50 pharmacies (Pharmanuit). Reste : 59 cliniques sans téléphone.

- Cliniques : 6 téléphones ajoutés depuis la liste BCEAO (cf. notes migration 041).
- Photos : 7 fiches touristiques illustrées (Wikimedia Commons, licences libres).
- Services de l'État : 33 fiches avec horaires réglementaires (décret 96-677), note dédiée sur la fiche.
- Anglais : 473/473 descriptions rédigées traduites (les notes OSM restent générées automatiquement).
- Avis des visiteurs : note 1–5 par appareil + commentaire modéré (table place_ratings, RPC rate_place / rating_summary, onglet Admin « Avis ») ; moyenne affichée à partir de 3 notes.
- Accueil : vitrine « Lieux emblématiques » (10 lieux, colonnes featured_rank/tagline/kicker/image/image_pos/credit ; l’ancien drapeau featured n’est plus lu par l’accueil).
- Mise à jour automatique de l’appli installée : rechargement dès qu’une nouvelle version prend la main (sauf saisie en cours), vérification au retour dans l’appli et toutes les 30 min. Version 0.2.2.
- Écran d’accueil « Trouvez tout à Dakar » : photo aérienne de la place de l’Indépendance fournie par l’utilisateur (public/onboarding-dakar.webp, 399×501), taille adaptée à tous les écrans.
- Onboarding : écran « Déplacez-vous » avec photo Sunu BRT (fournie par l’utilisateur) ; « Qui êtes-vous ? » avec 5 profils (Sénégalais ajouté en 1er) illustrés par des SVG originaux (ProfileArt.tsx).
- Banques : logos de marque partagés sur 88 fiches (SGBS 24, BIS 16, CMS 28, ACEP 11, Coris 4, Orabank 3, FBNBank 2) via chemins suffixés « # » (supabase/data/brand_logos_2026-12-03.sql).
- Orabank : logo fourni par l’utilisateur servi par l’appli (public/brand/orabank.webp), 4 fiches ; isBrandAsset() accepte /brand/*.
- Doublons : 24 fiches en double fusionnées puis archivées (détail dans les notes de la migration 041).

## Vérification complète — 2026-12-03 (soir)
- Code : tsc OK, 141 tests OK, build OK ; dépendances prod 0 vulnérabilité ; 5 restantes = outils de build uniquement (commit local 94c6802, non poussé).
- Base : 2 597 fiches publiées ; 0 slug en double, 0 fiche sans catégorie, 0 hors zone, vitrine OK, 7 gardes actives jusqu'au 11/12.
- Horaires « 00:00–00:00 » / passage minuit (159 lignes) : gérés correctement par isOpenAt et l'affichage « 24h/24 ».
- Corrigé : téléphone Radisson Diamniadio (+221 33 879 27 27, sourcé). Le site Radisson indique l'hôtel fermé jusqu'à nouvel ordre — à décider.
- Restent sans coordonnées : 29 ambassades + 15 fiches (Auchan ×4, commissariats ×4, BRT ×2, BNSP, COUS, 2 centres de santé, Gare TER AIBD) — absentes de la carte.
- Supabase : aucun avertissement critique ; fonctions admin protégées par _require_admin ; option « mots de passe compromis » désactivée (réglage du tableau de bord).
- Site en ligne : 22 pages testées sans erreur JS, images de la vitrine OK, sitemap 2 606 URL, robots OK.

## Géolocalisation des fiches sans coordonnées — 2026-12-03
- 31 fiches placées après recherche Google Maps dans Chrome, chaque résultat comparé à l'adresse de la fiche (geo_precision 'exact'; 'street' pour Norvège et Suède placées à l'adresse partagée Rue du Portugal, et pour la BNSP à la caserne Malick Sy).
- Doublon fusionné : « Auchan Virage » archivée, gardée « Auchan — Virage (Ngor) » (+ site web).
- 12 restent sans position : Libye et Namibie (adresse Google ≠ fiche), Danemark (Google ne connaît qu'un consulat au Plateau), Qatar, Haïti, Maurice, Consulat Norvège, Philippines, Sri Lanka, Ordre de Malte, Centre de santé Brigham & Younger, Sûreté urbaine (même bâtiment que le Commissariat central ?).

## 8 décembre 2026 — espace personnel, quartiers, nouvelles rubriques (branche test-espace-perso, non publiée)
- Onboarding : un « Sénégalais » ne voit plus la question du pays (pays = SN automatiquement) ; champ « Votre quartier ».
- Thème clair par défaut (le choix « système » reste possible dans le profil).
- « Mon espace » (accueil + profil) : statut, nationalité, quartier ; pour un étranger : heure de son pays, taux 1 000 FCFA → sa monnaie
  (euro : parité fixe 655,957 ; autres : open.er-api.com, cache 12 h, CSP mise à jour) ; prix des fiches convertis entre parenthèses.
- Quartiers : 40 noms usuels ajoutés avec position (Nominatim/OSM) ; la recherche par quartier trouve aussi les fiches à ≤ 700 m
  (migration 20261208000045) ; « pharmacie Ouest Foire » utilise le quartier comme filtre géographique.
- Données (déjà en ligne) : 133 lieux Google Maps (19 centres d'appels, 30 recrutement/intérim, 36 opticiens, 12 centres commerciaux,
  8 centres d'affaires, 16 jeux pour enfants, 4 Yum-Yum, 10 Mammamia) + ASCOMA Sénégal ; colonne email (migration 20261208000046).
  Liste des pharmacies agréées ASCOMA : non publiée en ligne (remise aux assurés).
- Marchés : particularités de Syndicat, Zinc, Tilène, HLM, Soumbédioune ; « Sandicat » fusionné avec Syndicat.
- Ambassades : Thaïlande déménagée (Aurore Building, Almadies), Ghana (route de l'Aéroport), téléphones/e-mails officiels ajoutés.

## 08/12/2026 (suite) — branche test-espace-perso (non publiée)
- Doublons : 0 nom numéroté, 0 homonyme par rubrique ; 15 doublons physiques archivés (journal backup.renames_20261208, audit_log duplicate_archived) ; index unique (rubrique, nom normalisé) sur les fiches publiées + contrainte anti « #n ».
- Recherche : ouverts d'abord puis distance (migration 048). Accueil « Près de chez vous » : GPS, sinon quartier des préférences, sinon centre de sa commune (vue commune_points, migration 051). listQuartiers paginé (le serveur coupait à 1 000 lignes).
- Salutation selon l'heure de Dakar + pseudo (métadonnée auth `pseudo`, modifiable dans Profil et à l'inscription).
- Idées du week-end (samedi/dimanche) selon météo Open-Meteo + objectifs ; bouton « Autres idées ».
- Découverte du jour : uniquement `emblematic = true` (41 lieux, migration 049).
- Rubrique Cimetières (26 fiches, OSM + Google Maps ; statut municipal d'après Le Soleil, juin 2025) — migration 050.
- À faire : géolocaliser les ~1 340 quartiers sans coordonnées ; tester le pseudo avec un compte réel.

## 2026-12-23 — Robots : plus comptés, robots.txt fermé (déployé, commit 035135d)
- Constat : pic de visites du 23/12 = ShapBot (≈14 000 requêtes, 16:58–17:14 UTC, 695 événements `visit` gonflés dans app_events). Visiteurs réels ≈ normal.
- analytics.ts : `isAutomated()` (navigator.webdriver ou UA bot/crawl/headless/curl/python-requests…) → plus de `visit`/`standalone`/`install`/stat de fiche pour les robots. Tests : src/lib/analytics.bot.test.ts. Contrôle Chrome : visiteur normal compté 1 fois, ShapBot non compté.
- api/robots.ts : ShapBot, GPTBot, ClaudeBot, CCBot, Google-Extended, PerplexityBot, Bytespider, Amazonbot, Ahrefs, Semrush… en Disallow: /. Googlebot, Bing et aperçus de liens (WhatsApp, Facebook, Telegram…) restent autorisés (référencement + partage). Test : tests/functions/robots.test.ts.
- Pare-feu Vercel : NON appliqué (l'intégration MCP n'a pas accès : 404 « Seawall Config not found »). À faire par Mabanza : reconnecter l'intégration Vercel, ou activer Firewall › Bot Protection / AI Bots dans le tableau de bord.
- 23/12 22:30 : 695 faux événements ShapBot (16:58–17:14 UTC, recoupés avec les journaux Supabase : 694 POST ShapBot) + 1 événement de test supprimés d'app_events → 56 visites réelles le 23/12. Moteurs de recherche et aperçus de liens laissés ouverts (choix de Mabanza). Reste : exception par IP (IP à fournir), pare-feu Vercel à reconnecter.

## 2026-12-23 (soir) — Barrière anti-robots devant le site (déployée, commit cc5d069)
- middleware.ts (Vercel Routing Middleware, sans import : un import relatif sans extension faisait planter le middleware en 500 MIDDLEWARE_INVOCATION_FAILED, vu sur l'aperçu avant la prod). Refuse en 403 (no-store) : robots d'IA/extraction connus (ShapBot, GPTBot, ClaudeBot, CCBot, Perplexity, Bytespider, Amazonbot, Ahrefs, Semrush…), scripts (python-requests, curl, wget, HeadlessChrome, Playwright…), tout UA « bot/crawl/spider/scrap » non listé, UA vide. Autorisés : navigateurs, Google, Bing, DuckDuckGo, Apple, Yandex, Baidu, aperçus (WhatsApp, Facebook, Telegram, X, LinkedIn, Slack, Discord). /robots.txt reste lisible par tous. Fichiers /assets, /icons, /logos, /locales exclus du contrôle.
- En-tête de test : x-simule-agent (ne peut que rendre la requête plus suspecte). Tests : tests/functions/botGuard.test.ts (44).
- Contrôle Chrome en production : ShapBot/GPTBot/robot inconnu/python-requests = 403 ; navigateur, Googlebot, WhatsApp, facebookexternalhit = 200. Attention : un fetch('/') depuis un navigateur ayant déjà le service worker répond depuis le cache (faux 200) → tester avec ?controle=N.
- Limites : un robot qui ment sur son identité passe ; accès direct à l'API Supabase avec la clé publique non filtré ; pare-feu Vercel toujours inaccessible (404 Seawall, y compris en création PUT).
- Branches de test restées sur GitHub (suppression refusée 403) : test/anti-robots, test/barriere-robots.

## 2026-12-24 — Rubrique « Orphelinats et pouponnières » (base en ligne, migration 067 ; code non poussé)
- 12 fiches publiées (5 recoupées, 7 « à vérifier »), 4 brouillons (Guédiawaye ×2, Grace And Mercy, Keur Sokhna Diarra). Mots-clés de recherche ajoutés.
- Écartés : Le refuge des cœurs (Bayakh, hors région), Maison Rose et Centre de premier accueil (adresses de refuge, discrétion), Fatima Zahra (aucune adresse), Serigne Abass Grand Yoff (classé site religieux).
- À décider : masquer l'invitation à ajouter une photo sur ces fiches (enfants).

## 2026-12-24 (suite) — Rubrique « Aide et protection de l'enfance » (base en ligne ; code non poussé)
- Migration `aide_enfance` appliquée directement sur Supabase (SQL conservé dans supabase_migrations.schema_migrations, pas de fichier local).
- 35 fiches publiées, 5 brouillons (Casa di Ibrahima, Apehs, Sourire des enfants, Éclats de Sourire, Enfants Soleil Malika = fermé en mars 2026). 6 fiches sans position.
- Urgences : 116 (Ginddi) et 800 805 805 (AJS). Exclus volontairement : Maison Rose, Centre de premier accueil (adresses de refuge).

## 2026-12-24 — Partage : aperçus de lien
- middleware.ts : toutes les messageries/réseaux autorisés (Snapchat, Viber, TikTok, Reddit, Bluesky… étaient refusés). Consigne de Mabanza : ne jamais bloquer le partage.
- Image par défaut public/partage.jpg (1200×630) dans index.html ; api/lieu.ts met la photo acceptée de la fiche si elle existe (lien signé 7 j pour le stockage privé). Tests : lieu.test.ts.
- Pare-feu Vercel réglé par Mabanza le 24/12 : Bot Protection = Journal, Bots IA = Refuser.

## 2026-12-24 — Vœux de fête sur l'accueil
- src/lib/festive.ts (calendrier : fêtes fixes, Pâques calculé, fêtes musulmanes via calendrier Umm al-Qura, vœu sur 3 jours), FestiveBanner.tsx, textes festive.* dans lotg.*.json. Décor guirlande (SeasonArt.tsx, choix n° 1 de Mabanza) du 20/12 au 31/01. Décors 2 (nuit) et 3 (baobab) : commit 2b1b7de.

## 25/12/2026 — Liste réseau Ascoma (PDF du 02/02/2026), région de Dakar
- 391 prestataires uniques après dédoublonnage. 162 fiches créées et publiées, 62 fiches existantes complétées, 95 brouillons « à confirmer ».
- Règle : liste + Google Maps ou annuaire public = `community` ; lieu trouvé mais numéro/adresse différents = `to_check` ; liste seule = `draft`.
- 20 fiches publiées sans position GPS (aucune inventée).
- Non créées, « définitivement fermé » sur Google : Clinique Kelebana, cabinet dentaire Noël Akondé, laboratoire Balab.
- À faire quand Chrome est reconnecté : seconde recherche Google Maps des 95 brouillons, GPS manquants, contrôle visuel du site.
- Astuce Maps : après une recherche, attendre que le nom de l'URL /maps/place/ corresponde au titre du panneau (sinon fiche précédente).
- Suite (Chrome reconnecté) : 58 brouillons confirmés et publiés → 220 fiches publiées, 37 brouillons restants ; 18 positions ajoutées, 2 fiches encore sans GPS (Esculape 2000, Sunu Dentiste) ; centres de radiologie déplacés dans « Laboratoires et imagerie ». Contrôle visuel fait en production.
- Fermés d'après Google (gardés en brouillon) : Plateau médical Le Nil, Pharmacie Ndingala.
- Piège Maps : une requête contenant « et » peut ouvrir le mode itinéraire et bloquer la boucle.
- Mentions « Agréé … » dans `highlights` (392 fiches publiées + 37 brouillons) : Ascoma 336 (02/2026), TransVie 152 (annuaire 2026), GGA Sénégal 178 (05/2025), IPM Ridwan 200 (2023). Croisement par numéro de téléphone, sinon nom exact + adresse. Recherche possible : « dentiste ascoma ».
- Corrigé : Pharmacie de l'aéroport (fermée) → Pharmacie Lexper (même lien) ; numéro faux retiré de la Pharmacie de la Corniche ; Pharmacie de l'Islam créée. Aucun code modifié, donc aucun déploiement.
- 25/12 16:32 : encadré « Assurances acceptées » (haut de fiche) et badge sur les cartes, en production (commit 75bf4d4, dpl_98tc9T6knJ8Swocor5K7T8JtxpT1). Sur l'adresse de test, le premier chargement direct d'une fiche est vide à cause de la protection Vercel (pas en production).

## 2026-12-25 — Lignes Dem Dikk relevées par Mabanza (base seule, pas de déploiement)
- Ajout R01A et R01B (source : vidéo Dem Dikk 16/05/2024). TO1 retracée depuis le terminus Ouakam.
- 233 corrigée : demdikk.sn recopie le trajet de la 232 ; arrêts repris de Moovit.
- Positions corrigées : Marché Sandaga (avant 14.6725,-17.435), Monument de la Renaissance (avant 14.723,-17.49).
- highlights « Bus Dem Dikk… » sur 5 fiches. T05KO, T010, T050 introuvables : photo demandée.
- Doublon gare-petersen-3d4a archivé (accord de Mabanza). Aucun code à déployer : prod = 75bf4d4.
- À proposer : la recherche classe la proximité avant le nom (« petersen » ne montre pas la gare en tête).
- Recherche : Mabanza a refusé la modification du classement (25/12) — ne pas y toucher.
- Politique de confidentialité FR/EN EN PRODUCTION (main 8651d5e, dpl_HFcTLYyFq5fc8wHQHzkowuh7mYAW), texte dans src/pages/privacyContent.ts. Restent à fournir par Mabanza : nom, adresse, e-mail éditeur, récépissé CDP. Tout nouveau service ou donnée = mettre à jour ce fichier.

## 2026-12-27 — Marché Barak (base seule)
- osm-market-a1612236494 renommé « Marché Barak » (avant « Marché Barack »), autres noms dans highlights (cherchables). Fonction de recherche inchangée.
- Ajout ipg-isti-sacre-coeur et ipg-isti-keur-massar (site officiel ipg-isti.com). Keur Massar placé sur la station Shell (repère officiel) ; le point OSM 14.7749589,-17.3077394 est à ~1 km, non retenu. Position à confirmer sur place.
- 27/12 : 11 fiches écoles ajoutées (source « Écoles supérieures de Dakar — sites officiels… ») + 6 complétées. Non ajoutées : IPP (siège Almadies Zone 8, pas de position), EC2LT (adresse et OSM discordants). À trancher : fiche ensup-afrique-dakar (Sacré-Cœur) peut-être ancien site.
- 27/12, lot 2 : 16 écoles supérieures ajoutées (source « Écoles supérieures de Dakar, lot 2 »). Écartées car adresse/carte discordantes : ESTIM, Sup'Management, ESGE, HEC Dakar. Sans adresse sûre : CPFA, Institut Paul Corréa, ENFEFS. ISS : siège Médina non localisé.
- ESGIB existait déjà (esgib-sup-386e, avant 14.7225,-17.463, catégorie education) : corrigée et gardée ; esgib-dakar archivée. Toujours contrôler les doublons par téléphone/sigle AVANT un ajout.

## 2026-12-27 — Recherche : filtre de quartier corrigé (accord de Mabanza, EN PRODUCTION)
- main 554d73d, dpl_Fo7MWfjrvnWyUg4AzNCrMKUpVNhf. Cause : splitQuartier transformait « petersen » / « ipg keur massar » en simple filtre. Remplace la note du 25/12 (la cause n'était pas le classement).
- src/lib/openSearch.ts searchQuarterAware : noms correspondants d'abord, recherche complète si le quartier ne donne rien.
- Testé avec /usr/bin/google-chrome d'ici + réponses réelles de la base (Chrome de Mabanza non relié ; supabase.co bloqué depuis le shell).
- Connus : « isti », « sup info », « sup de co » en mots séparés trouvent mal.

## 2026-12-27 — Hôpitaux et cliniques complétés (base seulement, pas de déploiement)
- 16 téléphones ajoutés (surtout annuaire dimomed.com, une seule source ; HLM : 3 sources). Reste sans numéro : 6 hôpitaux, 32 cliniques. Tél : hôpitaux 22/28, cliniques 147/179.
- Horaires 24h/24 : Principal, Fann, Abass Ndao, Clinique Nest (urgences), USM (centre d'appel). Lignes directes des urgences (liste ambassade d'Allemagne 2023) : Principal, Fann, HOGIP.
- Institut Pasteur : point OSM à Grand Yoff faux, déplacé avenue Pasteur (14.6600,-17.4361, déduit des n° 24 et 31, precision street).
- Le Dantec : livraison annoncée avril 2027, radiothérapie rouverte.
- Laissés vides exprès : polyclinique de Rufisque (nom ambigu), Tawfekh (2 numéros), Ya Salam (Mbao ≠ Fann Hock), Serigne Saliou.

## 2026-12-27 — Suite : 32 autres téléphones (base seulement)
- 21 pharmacies, Poste de santé Deggo, CS Annette Mbaye d'Erneville, Dr Taha, Sen Dentiste (dimomed.com) ; 4 ministères (primature.sn), Douanes, CSS (sites officiels), Assemblée nationale (Go Africa).
- Horaires : Douanes lun-ven 8h-17h, CSS lun-ven 7h30-16h (Sénégal Services).
- Adresses officielles 2026 notées en points clés : Éducation (Diamniadio), Télécoms et Justice (Building administratif). Position des fiches NON déplacée.
- Matlaboul Chifa I : numéro retiré (deux numéros possibles : Rufisque / Diamniadio).
- Non écrits car le numéro est déjà sur une autre fiche : Pharmacie Cheikh Issa (= HLM Grand Médine ?), Pharmacie Serigne Saliou (doublon probable de Serigne Saliou Mbacke).
- Rien trouvé : mairies, commissariats. Dimomed est épuisé pour la région. Gros restes : banques 209, stations 152, hébergements 120, supermarchés 52.

## 2026-12-27 — Banques et 3 ministères (base seulement)
- 179 agences sur 209 ont un numéro : 178 numéros CENTRAUX de la banque (phone_source « Numéro central : … », point clé qui le dit), 1 ligne directe (BOA Paul Holle 33 865 63 13).
- ACEP (11 fiches) : pas de fixe, service client 201 201 en point clé (source : publication LinkedIn du DG).
- Restent sans numéro : 30, dont ACEP 11. Enseignes probablement disparues, à vérifier avant archivage : BRS x2, Banque Régionale du Sénégal Thiaroye, ICB x2, BNP Mermoz. FBNBank : numéros contradictoires, laissé vide.
- Déplacés : Éducation nationale -> Sphère Habib Thiam ; Justice et Télécoms -> Building administratif (lignes de bus recalculées par trigger establishment_transit_auto).
- Horaires : Baobab Point E seulement. BOA « 16h ou 16h30 » trop flou, non écrit.
- 27/12, accord de Mabanza : 6 agences de banques disparues archivées (réversible, status -> published) : osm-bank-n2446026466, n2444349347 (BRS), n2444659736 (BRS Thiaroye), n2448014846, n2439171699 (ICB), n2444544715 (BNP Mermoz).

## 2026-12-27 — Recherche par sigle : correction PRÊTE, PAS EN LIGNE (attend l'accord)
- Causes : sous-chaînes (« isti » dans statistique et Christian), noms collés (SUPDECO / « sup de co », SUP'INFO / « supinfo »).
- Migration supabase/migrations/20261227000068_search_exact_names.sql ; copie de test lab.se_new (schéma lab non exposé, à supprimer après publication : drop schema lab cascade).
- 24 recherches comparées avant/après : sigles corrigés, recherches courantes sans régression. Aucun déploiement Vercel requis (base seulement).
- Constat : une recherche prend environ 2,2 s côté base (avant comme après) ; piste : texte normalisé précalculé.
- 27/12 : migration 068 (noms exacts) APPLIQUÉE en production (accord de Mabanza), « isti » vérifié.
- Vitesse : cause = texte de fiche recalculé à chaque comparaison ; « offset 0 » dans la sous-requête h le calcule une fois. lab.se_fast : ~310 ms au lieu de ~2 400 ms, résultats identiques sur 5 recherches. PAS ENCORE EN LIGNE : dernière vérification (rubriques, ouvert maintenant, autour de moi) bloquée par une confirmation Supabase restée sans réponse. Ensuite : appliquer, écrire la migration 069, drop schema lab cascade.
- 27/12 : migration 069 (vitesse) APPLIQUÉE en production. Texte ~2 400 -> ~315 ms ; texte + quartier ~2 990 -> ~80 ms. 20 appels comparés, sortie identique ligne à ligne. Schéma de test lab : à supprimer (drop schema lab cascade).

## 2026-12-27 — Recherche rapide, suite
- Migration 070 (tx : synonymes préparés une fois) APPLIQUÉE : ~315 -> ~125 ms, 14 appels identiques. Schéma lab supprimé.
- Application (PAS DÉPLOYÉ, attend l'accord) : délai de frappe 300 -> 220 ms (150 ms = 9 appels au lieu d'1, rejeté), recherche précédente arrêtée (AbortController), même recherche gardée 2 min en mémoire, liste des 1 500 quartiers dessinée seulement filtres ouverts, index des quartiers calculé une fois, preconnect Supabase.
- Chrome d'ici, CPU /6, réseau simulé 200 ms : dernière lettre -> résultats 1 030 -> 700 ms ; recherche refaite 1 000 -> 320 ms. 277 tests OK.
- 27/12 04:37 : DÉPLOYÉ en production (accord de Mabanza). main f46c2b0, dpl_8rvRKGVYq2rF522A49KL9SG3tkNJ READY. Retour arrière : 554d73d.

## 2026-12-27 — Ouverture plus rapide + souhait festif fixe (PAS DÉPLOYÉ, attend l'accord)
- FestiveBanner : bouton × et clé sd:festive-closed retirés ; reste affiché toute la fête (nouvel an jusqu'au 31 janvier).
- index.html : écran d'ouverture (.boot) au lieu d'une page vide ; clair seulement, comme l'appli par défaut.
- useLoaded(..., { copy, clean }) : dernière copie du téléphone montrée tout de suite (catégories, à l'affiche, conseils, vignettes, découverte du jour, lieux proches SANS état ouvert/fermé), puis donnée fraîche.
- withCache diskMs : quartiers et points de communes relus au réseau au plus 1 fois par jour (un nouveau quartier apparaît donc sous 24 h).
- Chrome d'ici, CPU /6, 1,6 Mb/s, 350 ms par réponse : premier affichage 2,1 -> 0,8 s ; accueil rempli à la réouverture 2,6 -> 1,8 s ; 282 tests OK.
- 27/12 05:18 : DÉPLOYÉ en production (accord de Mabanza). main 2f43923, dpl_7eQTx1P5RmtZusNg4viLMyzeZirE, nouvelle page servie vérifiée. Retour arrière : f46c2b0.
- 01/01 10:45 : section « Sorties du jour » sur l'accueil, uniquement le 1er janvier 2027 (11 lieux fixes, horaires non garantis). Tests : 285 OK, Chrome vérifié. Déploiement demandé par Mabanza (« vas-y »).
- 01/01 10:49 : section « Sorties du jour » prolongée jusqu'au dimanche 3 janvier 2027 inclus (tests 286 OK). Déploiement accordé par Mabanza (« oui »).
