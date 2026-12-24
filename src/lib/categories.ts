/**
 * Arborescence des catégories : source unique.
 * - utilisée comme repli d'interface (icônes, libellés) ;
 * - transformée en seed SQL par `npm run gen:seed` → supabase/seed/categories.sql.
 * Ce sont des catégories (structure), pas des données d'établissements.
 */
export interface CategorySeed {
  slug: string
  fr: string
  en: string
  icon: string
  /** `icon` facultatif : à défaut, la sous-catégorie hérite de l'icône de sa catégorie principale. */
  children?: { slug: string; fr: string; en: string; icon?: string }[]
}

export const CATEGORY_SEED: CategorySeed[] = [
  {
    slug: 'administration', fr: 'Administration et services publics', en: 'Administration & public services', icon: 'landmark',
    children: [
      { slug: 'ministeres', fr: 'Ministères et institutions', en: 'Ministries & institutions' },
      { slug: 'prefectures', fr: 'Préfectures et sous-préfectures', en: 'Prefectures & sub-prefectures' },
      { slug: 'mairies', fr: 'Mairies et communes', en: 'Town halls & communes' },
      { slug: 'ambassades', fr: 'Ambassades et consulats', en: 'Embassies & consulates' },
      { slug: 'services-fiscaux', fr: 'Services fiscaux', en: 'Tax services' },
      { slug: 'justice', fr: 'Justice et tribunaux', en: 'Justice & courts' },
      { slug: 'poste', fr: 'La Poste et courrier', en: 'Post office & mail', icon: 'message' },
      { slug: 'immigration', fr: 'Immigration et titres de séjour', en: 'Immigration & residence permits', icon: 'globe' },
      { slug: 'organisations-internationales', fr: 'Organisations internationales et ONU', en: 'International organisations & UN', icon: 'globe' },
    ],
  },
  {
    slug: 'sante', fr: 'Santé et urgences', en: 'Health & emergency', icon: 'heart-pulse',
    children: [
      { slug: 'hopitaux', fr: 'Hôpitaux', en: 'Hospitals' },
      { slug: 'centres-de-sante', fr: 'Centres et postes de santé', en: 'Health centres' },
      { slug: 'pharmacies', fr: 'Pharmacies', en: 'Pharmacies' },
      { slug: 'pharmacies-de-nuit', fr: 'Pharmacies de nuit', en: 'Night pharmacies', icon: 'moon' },
      { slug: 'laboratoires', fr: 'Laboratoires et imagerie', en: 'Labs & imaging' },
      { slug: 'cliniques', fr: 'Cliniques et cabinets', en: 'Clinics & practices' },
      { slug: 'urgences', fr: "Services d'urgence", en: 'Emergency services' },
      { slug: 'dentistes', fr: 'Dentistes et soins dentaires', en: 'Dentists & dental care' },
      { slug: 'opticiens', fr: 'Opticiens et ophtalmologie', en: 'Opticians & eye care' },
    ],
  },
  {
    slug: 'banque', fr: 'Banque et services financiers', en: 'Banking & finance', icon: 'banknote',
    children: [
      { slug: 'banques', fr: 'Banques et agences', en: 'Banks & branches' },
      { slug: 'distributeurs', fr: 'Distributeurs de billets', en: 'ATMs' },
      { slug: 'mobile-money', fr: 'Points mobile money', en: 'Mobile money points' },
      { slug: 'transfert-argent', fr: "Transferts d'argent internationaux", en: 'International money transfers' },
      { slug: 'assurances', fr: 'Assurances', en: 'Insurance' },
      { slug: 'microfinance', fr: 'Microfinance et coopératives', en: 'Microfinance & cooperatives' },
    ],
  },
  {
    slug: 'commerce', fr: 'Alimentation et commerce', en: 'Food & shopping', icon: 'shopping-basket',
    children: [
      { slug: 'supermarches', fr: 'Supermarchés et supérettes', en: 'Supermarkets & grocers' },
      { slug: 'centres-commerciaux', fr: 'Centres commerciaux', en: 'Shopping centres' },
      { slug: 'marches', fr: 'Marchés', en: 'Markets' },
      { slug: 'boulangeries', fr: 'Boulangeries et pâtisseries', en: 'Bakeries & pastry shops' },
      { slug: 'restaurants', fr: 'Restaurants, fast-foods et cafés', en: 'Restaurants, fast food & cafés' },
      { slug: 'magasins-specialises', fr: 'Magasins spécialisés', en: 'Specialised shops' },
      { slug: 'boucheries-poissonneries', fr: 'Boucheries et poissonneries', en: 'Butchers & fishmongers' },
      { slug: 'mode-tissus', fr: 'Vêtements, tissus et mode', en: 'Clothing, fabrics & fashion' },
      { slug: 'electronique', fr: 'Électronique et téléphones (vente)', en: 'Electronics & phones (retail)' },
      { slug: 'quincailleries', fr: 'Quincailleries et matériaux', en: 'Hardware & building supplies', icon: 'wrench' },
      { slug: 'librairies', fr: 'Librairies et papeteries', en: 'Bookshops & stationery', icon: 'graduation-cap' },
    ],
  },
  {
    slug: 'services', fr: 'Services du quotidien', en: 'Everyday services', icon: 'wrench',
    children: [
      { slug: 'stations-service', fr: 'Stations-service', en: 'Petrol stations' },
      { slug: 'paiement-factures', fr: 'Paiement Senelec et Sen’Eau', en: 'Senelec & Sen’Eau payment points' },
      { slug: 'coworking', fr: 'Centres d’affaires et coworking', en: 'Business centres & coworking' },
      { slug: 'medias', fr: 'Médias : télévision et radio', en: 'Media: TV & radio', icon: 'message' },
      { slug: 'pressing', fr: 'Pressing et blanchisserie', en: 'Dry cleaning & laundry' },
      { slug: 'plomberie-electricite', fr: 'Plomberie, électricité et serrurerie', en: 'Plumbing, electrical & locksmith' },
      { slug: 'reparation-appareils', fr: "Réparation d'appareils et climatisation", en: 'Appliance & air-conditioning repair' },
      { slug: 'reparation-telephones-informatique', fr: 'Réparation de téléphones et d’ordinateurs', en: 'Phone & computer repair' },
      { slug: 'couture-cordonnerie', fr: 'Couture, retouches et cordonnerie', en: 'Tailoring, alterations & shoe repair' },
      { slug: 'copie-impression', fr: 'Photocopie, impression et cybercafé', en: 'Copy, print & internet café' },
      { slug: 'coiffure-soins', fr: 'Coiffure et soins personnels', en: 'Hairdressing & personal care' },
      { slug: 'nettoyage-domicile', fr: 'Nettoyage et entretien à domicile', en: 'Home cleaning & maintenance' },
      { slug: 'artisans', fr: 'Autres artisans et réparateurs', en: 'Other craftspeople & repairers' },
      { slug: 'orphelinats', fr: 'Orphelinats et pouponnières', en: 'Orphanages & infant homes', icon: 'home' },
      { slug: 'aide-enfance', fr: 'Aide et protection de l’enfance', en: 'Child support & protection', icon: 'home' },
    ],
  },
  {
    slug: 'emploi', fr: 'Emploi et carrières', en: 'Jobs & careers', icon: 'briefcase',
    children: [
      { slug: 'centres-appel', fr: 'Centres d’appels', en: 'Call centres' },
      { slug: 'recrutement', fr: 'Cabinets de recrutement et intérim', en: 'Recruitment & temp agencies' },
      { slug: 'emploi-insertion', fr: 'Emploi et insertion des jeunes', en: 'Employment & youth integration' },
    ],
  },
  {
    slug: 'education', fr: 'Éducation et formation', en: 'Education & training', icon: 'graduation-cap',
    children: [
      { slug: 'formation-pro', fr: 'Formation professionnelle', en: 'Vocational training' },
      { slug: 'ecoles', fr: 'Écoles maternelles, primaires et secondaires', en: 'Nursery, primary & secondary schools' },
      { slug: 'ecoles-catholiques', fr: 'Écoles catholiques', en: 'Catholic schools' },
      { slug: 'ecoles-coraniques', fr: 'Daaras, écoles franco-arabes et instituts islamiques', en: 'Quranic schools (daaras), Franco-Arabic schools & Islamic institutes' },
      { slug: 'universites', fr: 'Universités et instituts', en: 'Universities & institutes' },
      { slug: 'langues', fr: 'Écoles de langues et soutien scolaire', en: 'Language schools & tutoring' },
      { slug: 'creches', fr: 'Crèches et garderies', en: 'Nurseries & daycare' },
      { slug: 'bibliotheques', fr: 'Bibliothèques et centres de documentation', en: 'Libraries & resource centres' },
    ],
  },
  {
    slug: 'tourisme', fr: 'Tourisme et loisirs', en: 'Tourism & leisure', icon: 'sun',
    children: [
      { slug: 'monuments', fr: 'Monuments et lieux historiques', en: 'Monuments & historic sites' },
      { slug: 'musees', fr: 'Musées et sites culturels', en: 'Museums & cultural sites' },
      { slug: 'plages', fr: 'Plages et promenades', en: 'Beaches & walks' },
      { slug: 'parcs', fr: 'Parcs et espaces de détente', en: 'Parks & relaxation areas' },
      { slug: 'hebergements', fr: 'Hôtels, auberges et hébergements', en: 'Hotels, hostels & lodging' },
      { slug: 'sorties', fr: 'Lieux de sortie', en: 'Going-out venues' },
      { slug: 'loisirs', fr: 'Activités et divertissements', en: 'Activities & entertainment' },
      { slug: 'jeux-enfants', fr: 'Parcs et jeux pour enfants', en: 'Kids’ play areas & parks' },
      { slug: 'centres-culturels', fr: 'Centres culturels et salles de spectacle', en: 'Cultural centres & performance venues' },
      { slug: 'galeries-artisanat', fr: 'Galeries d’art et artisanat', en: 'Art galleries & crafts' },
      { slug: 'sport', fr: 'Sport et salles de remise en forme', en: 'Sports & fitness' },
      { slug: 'bien-etre', fr: 'Spas et bien-être', en: 'Spas & wellness' },
      { slug: 'excursions', fr: 'Excursions, guides et agences de voyage', en: 'Tours, guides & travel agencies', icon: 'globe' },
    ],
  },
  {
    slug: 'lieux-de-priere', fr: 'Lieux de prière', en: 'Places of worship', icon: 'place-of-worship',
    children: [
      { slug: 'mosquees', fr: 'Mosquées', en: 'Mosques' },
      { slug: 'eglises', fr: 'Églises, cathédrales et paroisses', en: 'Churches, cathedrals & parishes' },
      { slug: 'cimetieres', fr: 'Cimetières (musulmans, chrétiens, municipaux)', en: 'Cemeteries (Muslim, Christian, municipal)' },
      { slug: 'autres-lieux-de-culte', fr: 'Autres lieux de culte', en: 'Other places of worship' },
    ],
  },
  {
    slug: 'logement', fr: 'Logement et immobilier', en: 'Housing & real estate', icon: 'home',
    children: [
      { slug: 'locations', fr: 'Locations, studios et appartements', en: 'Rentals, studios & apartments' },
      { slug: 'residences', fr: 'Résidences et hébergements temporaires', en: 'Residences & short stays' },
      { slug: 'agences-immobilieres', fr: 'Agences immobilières', en: 'Real-estate agencies' },
      { slug: 'foyers-etudiants', fr: 'Foyers et résidences étudiantes', en: 'Student housing' },
      { slug: 'demenagement', fr: 'Déménagement et garde-meubles', en: 'Moving & storage', icon: 'bus' },
    ],
  },
  {
    slug: 'transport', fr: 'Transport et mobilité', en: 'Transport & mobility', icon: 'bus',
    children: [
      { slug: 'ter', fr: 'TER et gares', en: 'TER & stations' },
      { slug: 'brt', fr: 'BRT et stations', en: 'BRT & stops' },
      { slug: 'dakar-dem-dikk', fr: 'Dakar Dem Dikk', en: 'Dakar Dem Dikk' },
      { slug: 'aftu', fr: 'Réseau AFTU', en: 'AFTU network' },
      { slug: 'taxis', fr: 'Taxis et transport à la demande', en: 'Taxis & ride services' },
      { slug: 'gares-routieres', fr: 'Gares routières', en: 'Bus terminals' },
      { slug: 'aeroport-port', fr: 'Aéroport, ports et traversées', en: 'Airport, ports & ferries' },
      { slug: 'location-voitures', fr: 'Location de voitures', en: 'Car rental' },
      { slug: 'garages', fr: 'Garages et mécanique automobile', en: 'Garages & car mechanics', icon: 'wrench' },
      { slug: 'pneus-vulcanisation', fr: 'Pneus et vulcanisateurs', en: 'Tyres & puncture repair', icon: 'wrench' },
      { slug: 'depannage-auto', fr: 'Dépannage et remorquage', en: 'Breakdown & towing', icon: 'wrench' },
      { slug: 'lavage-auto', fr: 'Stations de lavage auto', en: 'Car wash' },
    ],
  },
  {
    slug: 'securite', fr: 'Sécurité et informations citoyennes', en: 'Safety & civic information', icon: 'shield',
    children: [
      { slug: 'commissariats', fr: 'Commissariats et postes de police', en: 'Police stations' },
      { slug: 'gendarmeries', fr: 'Gendarmeries', en: 'Gendarmeries' },
      { slug: 'secours', fr: 'Services de secours', en: 'Rescue services' },
      { slug: 'assistance-juridique', fr: 'Aide juridique et droits des citoyens', en: 'Legal aid & citizens’ rights', icon: 'info' },
    ],
  },
]

export const TOP_ICON_BY_SLUG: Record<string, string> = Object.fromEntries(
  CATEGORY_SEED.flatMap((c) => [[c.slug, c.icon], ...(c.children ?? []).map((k) => [k.slug, k.icon ?? c.icon])]),
)
