/**
 * Politique de confidentialité, décrite d'après le fonctionnement réel de l'application (audit du 25/12/2026).
 * Toute nouvelle donnée enregistrée ou tout nouveau service externe doit être ajouté ici, dans les deux langues.
 */
export const PRIVACY_UPDATED = '2026-12-25'

/** Paragraphe, liste à puces, ou lignes « titre — détail — précision ». */
export type PrivacyBlock = string | { list: string[] } | { rows: [string, string, string?][] }
export interface PrivacySection { id: string; h: string; blocks: PrivacyBlock[] }
export interface PrivacyText { intro: string; sections: PrivacySection[] }

const fr: PrivacyText = {
  intro: 'Vous pouvez consulter Smart Dakar sans compte et sans donner votre nom. Nous ne vendons pas vos données et nous n’utilisons aucun traceur publicitaire. Cette politique explique ce que nous enregistrons, pourquoi, et comment garder le contrôle.',
  sections: [
    { id: 'loi', h: '1. Responsable et loi applicable', blocks: [
      'Le responsable du traitement est l’éditeur de Smart Dakar, à Dakar. Vous pouvez le joindre avec le formulaire de contact de la page À propos.',
      'Cette politique s’applique au site smart-dakar-v2-final.vercel.app et à l’application installée depuis ce site. La loi sénégalaise n° 2008-12 du 25 janvier 2008 sur la protection des données à caractère personnel s’applique.',
    ] },
    { id: 'donnees', h: '2. Les données que nous enregistrons', blocks: [
      { rows: [
        ['Vous consultez l’application', 'Identifiant aléatoire de l’appareil, date, type d’usage (visite, ouverture depuis l’écran d’accueil, installation).', 'Pour compter les appareils qui utilisent l’application.'],
        ['Vous ouvrez une fiche ou touchez un de ses boutons', 'Même identifiant, fiche concernée, action (vue, appel, WhatsApp, itinéraire, site, partage), date.', 'Pour mesurer l’utilité de chaque fiche.'],
        ['Vous créez un compte', 'E-mail, mot de passe chiffré, pseudo facultatif, langue, favoris.', 'Pour vous connecter et retrouver vos favoris.'],
        ['Vous notez ou confirmez un lieu', 'Note, commentaire facultatif, confirmation, identifiant de l’appareil. Votre compte n’y est pas associé.', 'Pour améliorer les fiches et limiter les abus.'],
        ['Vous signalez une erreur ou proposez une modification', 'Contenu envoyé, compte ou identifiant de l’appareil.', 'Pour corriger les fiches.'],
        ['Vous envoyez une photo', 'Photo, légende, compte utilisé.', 'Pour illustrer une fiche après vérification.'],
        ['Vous nous écrivez', 'Message, adresse de réponse facultative, identifiant de l’appareil.', 'Pour vous répondre.'],
        ['Vous demandez un statut professionnel', 'Compte, établissement, formule, montant, référence et statut du paiement.', 'Pour activer le service et tenir la comptabilité.'],
      ] },
      'L’identifiant de l’appareil est tiré au hasard. Dans nos statistiques, nous n’y associons ni nom, ni e-mail, ni adresse IP, ni position.',
      'Les données de carte bancaire et les codes de paiement mobile ne passent pas par nous : le prestataire de paiement les traite directement.',
      'Nous ne demandons aucune donnée sensible, comme la santé, la religion ou les opinions. Merci de ne pas en écrire dans vos messages, commentaires ou photos.',
    ] },
    { id: 'bases', h: '3. Sur quelle base', blocks: [
      { list: [
        'Votre accord : localisation, photos et contributions.',
        'Le service que vous demandez : compte, favoris et statut professionnel.',
        'Notre intérêt légitime : mesure d’audience, sécurité et lutte contre les abus.',
        'Nos obligations légales : pièces comptables.',
      ] },
    ] },
    { id: 'position', h: '4. Votre position', blocks: [
      'Votre position n’est demandée que si vous touchez un bouton qui en a besoin. Vous pouvez refuser : l’application fonctionne aussi avec le quartier de votre choix.',
      'Quand vous l’acceptez, elle est transmise à notre base le temps de trouver les lieux proches et de calculer les distances. Nous ne l’enregistrons pas dans notre base et nous ne gardons aucun historique de vos déplacements.',
      'Vous pouvez arrêter ce partage depuis la page Profil ou dans les réglages de votre téléphone.',
    ] },
    { id: 'appareil', h: '5. Ce qui reste sur votre appareil', blocks: [
      'L’application n’utilise pas de cookie publicitaire. Elle garde sur votre appareil :',
      { list: [
        'vos préférences : langue, thème, profil de visiteur, pays, centres d’intérêt, quartier ;',
        'vos favoris si vous n’avez pas de compte ;',
        'le point de référence de votre quartier ;',
        'une copie des dernières fiches consultées, pour l’usage sans réseau ;',
        'l’identifiant aléatoire de l’appareil et la date de la dernière visite comptée ;',
        'votre session, si vous êtes connecté.',
      ] },
      'La page Profil permet d’effacer les fiches gardées et de réinitialiser vos préférences. Pour tout effacer, y compris l’identifiant, supprimez les données du site dans les réglages de votre navigateur.',
      'Si votre navigateur envoie le signal « Ne pas suivre », nous ne mesurons pas votre utilisation.',
    ] },
    { id: 'partage', h: '6. Avec qui nous partageons des données', blocks: [
      'Nous ne vendons ni ne louons vos données. Nos administrateurs et modérateurs y accèdent seulement pour gérer l’application. Des prestataires techniques interviennent aussi :',
      { rows: [
        ['Supabase (serveurs à Paris, France)', 'Base de données, comptes, photos.', 'Données : celles de la partie 2.'],
        ['Vercel', 'Hébergement du site.', 'Données : adresse IP et données techniques de connexion.'],
        ['OpenStreetMap', 'Fond de carte.', 'Données : adresse IP et zone affichée.'],
        ['Wikimedia et Flickr', 'Certaines photos.', 'Données : adresse IP.'],
        ['Open-Meteo', 'Météo de Dakar.', 'Données : adresse IP, jamais votre position.'],
        ['ExchangeRate-API', 'Taux de change.', 'Données : adresse IP.'],
        ['Prestataire de paiement mobile', 'Paiement du statut professionnel.', 'Données : celles nécessaires au paiement.'],
      ] },
      'Si vous touchez Appeler, WhatsApp, Itinéraire ou le site d’un établissement, vous quittez Smart Dakar. La politique du service ouvert s’applique alors.',
      'Vos commentaires et vos photos deviennent visibles par tous après modération. Votre e-mail n’est jamais publié.',
      'Nous pouvons aussi communiquer des données à une autorité lorsque la loi nous y oblige.',
      'Certains de ces prestataires traitent des données hors du Sénégal, notamment en France.',
    ] },
    { id: 'durees', h: '7. Combien de temps nous gardons vos données', blocks: [
      { rows: [
        ['Compte, pseudo, favoris, signalements et propositions liés au compte', 'Jusqu’à la suppression du compte.'],
        ['Photos publiées', 'Tant que la fiche les utilise. Après suppression du compte, elles n’y sont plus reliées.'],
        ['Notes, commentaires et confirmations', 'Tant que la fiche existe, ou jusqu’à votre demande d’effacement.'],
        ['Messages envoyés sans compte', 'Le temps de traiter la demande, puis jusqu’à leur effacement par un administrateur.'],
        ['Statistiques d’utilisation', 'Tant qu’elles servent à suivre l’usage de l’application, sans nom ni e-mail.'],
        ['Paiements', 'La durée imposée par les règles comptables.'],
        ['Copies de sauvegarde quotidiennes', '14 jours environ.'],
      ] },
    ] },
    { id: 'securite', h: '8. Comment nous les protégeons', blocks: [
      { list: [
        'Les échanges entre votre appareil et nos serveurs sont chiffrés.',
        'Les mots de passe ne sont jamais enregistrés en clair.',
        'Des règles d’accès limitent chaque utilisateur à ses propres données.',
        'Les photos sont réenregistrées avant l’envoi, ce qui retire leur position GPS cachée.',
      ] },
      'Aucun système n’est infaillible. En cas d’incident touchant vos données, nous prendrons les mesures nécessaires et nous vous informerons si le risque vous concerne.',
    ] },
    { id: 'droits', h: '9. Vos droits', blocks: [
      'Vous pouvez demander à :',
      { list: [
        'savoir quelles données nous avons sur vous et en recevoir une copie ;',
        'faire corriger une information inexacte ;',
        'faire supprimer vos données ;',
        'vous opposer à leur utilisation pour un motif légitime ;',
        'retirer votre accord à tout moment.',
      ] },
      'Vous pouvez supprimer votre compte vous-même depuis la page Profil. Si un paiement est lié au compte, écrivez-nous : nous devons conserver la pièce comptable.',
      'Pour toute autre demande, utilisez le formulaire de la page À propos et laissez une adresse de réponse. Nous répondons sous 30 jours et pouvons vous demander de confirmer votre identité.',
      'Pour retrouver des données envoyées sans compte, indiquez la fiche concernée, la date et le contenu envoyé.',
      'Si notre réponse ne vous convient pas, vous pouvez saisir la Commission de protection des données personnelles du Sénégal (CDP) : www.cdp.sn.',
    ] },
    { id: 'etablissements', h: '10. Vous représentez un établissement', blocks: [
      'Les fiches contiennent des informations professionnelles : nom, adresse, téléphone, horaires. Elles viennent de sources publiques, de contributions ou de l’établissement lui-même.',
      'Si une fiche contient une erreur ou une donnée personnelle, demandez sa correction ou son retrait avec le bouton de signalement ou le formulaire de contact.',
    ] },
    { id: 'mineurs', h: '11. Mineurs', blocks: [
      'L’annuaire est accessible à tous. Un mineur doit avoir l’accord d’un parent ou de son représentant légal pour créer un compte ou envoyer une photo. Un parent peut nous demander d’effacer les données de son enfant.',
    ] },
    { id: 'modifications', h: '12. Modifications', blocks: [
      'Nous mettons cette politique à jour quand l’application ou la loi change. La date en haut de page indique la dernière version. Un changement important sera annoncé dans l’application.',
    ] },
  ],
}

const en: PrivacyText = {
  intro: 'You can browse Smart Dakar without an account and without giving your name. We do not sell your data and we use no advertising trackers. This policy explains what we store, why, and how to stay in control.',
  sections: [
    { id: 'loi', h: '1. Who is responsible, and which law applies', blocks: [
      'The data controller is the publisher of Smart Dakar, in Dakar. You can reach them with the contact form on the About page.',
      'This policy covers the website smart-dakar-v2-final.vercel.app and the app installed from it. Senegalese law no. 2008-12 of 25 January 2008 on the protection of personal data applies.',
    ] },
    { id: 'donnees', h: '2. The data we store', blocks: [
      { rows: [
        ['You browse the app', 'Random device identifier, date, kind of use (visit, opened from home screen, install).', 'To count the devices using the app.'],
        ['You open a listing or tap one of its buttons', 'Same identifier, listing, action (view, call, WhatsApp, directions, website, share), date.', 'To measure how useful each listing is.'],
        ['You create an account', 'Email, encrypted password, optional nickname, language, favourites.', 'To sign you in and keep your favourites.'],
        ['You rate or confirm a place', 'Rating, optional comment, confirmation, device identifier. Your account is not attached.', 'To improve listings and limit abuse.'],
        ['You report an error or suggest a change', 'The content you send, your account or device identifier.', 'To correct listings.'],
        ['You send a photo', 'Photo, caption, account used.', 'To illustrate a listing after review.'],
        ['You write to us', 'Message, optional reply address, device identifier.', 'To answer you.'],
        ['You request professional status', 'Account, business, plan, amount, payment reference and status.', 'To activate the service and keep accounts.'],
      ] },
      'The device identifier is random. In our statistics, we attach no name, email, IP address or location to it.',
      'Card details and mobile payment codes never pass through us: the payment provider handles them directly.',
      'We ask for no sensitive data, such as health, religion or opinions. Please do not include any in your messages, comments or photos.',
    ] },
    { id: 'bases', h: '3. On what basis', blocks: [
      { list: [
        'Your consent: location, photos and contributions.',
        'The service you ask for: account, favourites and professional status.',
        'Our legitimate interest: audience measurement, security and preventing abuse.',
        'Our legal obligations: accounting records.',
      ] },
    ] },
    { id: 'position', h: '4. Your location', blocks: [
      'We only ask for your location when you tap a button that needs it. You can refuse: the app also works with a neighbourhood you choose.',
      'If you agree, it is sent to our database only to find nearby places and work out distances. We do not store it in our database and we keep no history of your movements.',
      'You can stop sharing it from the Profile page or in your phone settings.',
    ] },
    { id: 'appareil', h: '5. What stays on your device', blocks: [
      'The app uses no advertising cookies. It keeps on your device:',
      { list: [
        'your preferences: language, theme, visitor profile, country, interests, neighbourhood;',
        'your favourites if you have no account;',
        'the reference point of your neighbourhood;',
        'a copy of the last listings you viewed, for offline use;',
        'the random device identifier and the date of the last visit counted;',
        'your session, if you are signed in.',
      ] },
      'The Profile page lets you clear saved listings and reset your preferences. To erase everything, including the identifier, clear the site data in your browser settings.',
      'If your browser sends the “Do Not Track” signal, we do not measure your use.',
    ] },
    { id: 'partage', h: '6. Who we share data with', blocks: [
      'We do not sell or rent your data. Our administrators and moderators access it only to run the app. Technical providers are also involved:',
      { rows: [
        ['Supabase (servers in Paris, France)', 'Database, accounts, photos.', 'Data: everything in part 2.'],
        ['Vercel', 'Website hosting.', 'Data: IP address and technical connection data.'],
        ['OpenStreetMap', 'Background map.', 'Data: IP address and area displayed.'],
        ['Wikimedia and Flickr', 'Some photos.', 'Data: IP address.'],
        ['Open-Meteo', 'Dakar weather.', 'Data: IP address, never your location.'],
        ['ExchangeRate-API', 'Exchange rates.', 'Data: IP address.'],
        ['Mobile payment provider', 'Payment for professional status.', 'Data: what the payment requires.'],
      ] },
      'If you tap Call, WhatsApp, Directions or a business website, you leave Smart Dakar. The policy of the service you open then applies.',
      'Your comments and photos become visible to everyone after moderation. Your email is never published.',
      'We may also disclose data to an authority when the law requires it.',
      'Some of these providers process data outside Senegal, notably in France.',
    ] },
    { id: 'durees', h: '7. How long we keep your data', blocks: [
      { rows: [
        ['Account, nickname, favourites, reports and suggestions linked to the account', 'Until the account is deleted.'],
        ['Published photos', 'As long as the listing uses them. After the account is deleted, they are no longer linked to it.'],
        ['Ratings, comments and confirmations', 'As long as the listing exists, or until you ask us to erase them.'],
        ['Messages sent without an account', 'While we handle the request, then until an administrator erases them.'],
        ['Usage statistics', 'As long as they help us follow how the app is used, with no name or email.'],
        ['Payments', 'The period set by accounting rules.'],
        ['Daily backups', 'About 14 days.'],
      ] },
    ] },
    { id: 'securite', h: '8. How we protect it', blocks: [
      { list: [
        'Traffic between your device and our servers is encrypted.',
        'Passwords are never stored in plain text.',
        'Access rules limit each user to their own data.',
        'Photos are re-encoded before upload, which removes their hidden GPS location.',
      ] },
      'No system is infallible. If an incident affects your data, we will take the necessary steps and inform you if the risk concerns you.',
    ] },
    { id: 'droits', h: '9. Your rights', blocks: [
      'You can ask to:',
      { list: [
        'know what data we hold about you and receive a copy;',
        'have inaccurate information corrected;',
        'have your data deleted;',
        'object to its use on legitimate grounds;',
        'withdraw your consent at any time.',
      ] },
      'You can delete your account yourself from the Profile page. If a payment is linked to the account, write to us: we must keep the accounting record.',
      'For any other request, use the form on the About page and leave a reply address. We answer within 30 days and may ask you to confirm your identity.',
      'To find data sent without an account, tell us the listing, the date and what you sent.',
      'If our answer does not satisfy you, you can contact Senegal’s personal data protection commission (CDP): www.cdp.sn.',
    ] },
    { id: 'etablissements', h: '10. If you represent a business', blocks: [
      'Listings contain business information: name, address, phone, opening hours. It comes from public sources, contributions or the business itself.',
      'If a listing contains an error or personal data, ask for its correction or removal with the report button or the contact form.',
    ] },
    { id: 'mineurs', h: '11. Minors', blocks: [
      'The directory is open to everyone. A minor needs the consent of a parent or legal guardian to create an account or send a photo. A parent can ask us to erase their child’s data.',
    ] },
    { id: 'modifications', h: '12. Changes', blocks: [
      'We update this policy when the app or the law changes. The date at the top shows the latest version. Any important change will be announced in the app.',
    ] },
  ],
}

export const PRIVACY = { fr, en }
