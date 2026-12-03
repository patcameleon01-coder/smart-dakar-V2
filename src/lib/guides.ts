import type { ProfileKind } from './prefs'

/** Guides par profil : sections qui renvoient vers les catégories réelles de l'annuaire (aucune donnée inventée). */
export const GUIDES: Record<ProfileKind, { sections: { key: string; cats: string[] }[] }> = {
  native: { sections: [
    { key: 'admin', cats: ['administration', 'mairies', 'services-fiscaux', 'commissariats'] },
    { key: 'health', cats: ['pharmacies', 'pharmacies-de-nuit', 'hopitaux', 'centres-de-sante'] },
    { key: 'money', cats: ['banques', 'mobile-money', 'paiement-factures', 'microfinance'] },
    { key: 'move', cats: ['transport', 'aftu', 'dakar-dem-dikk', 'ter', 'brt'] },
    { key: 'home', cats: ['plomberie-electricite', 'nettoyage-domicile', 'reparation-appareils'] },
    { key: 'leisure', cats: ['restaurants', 'sport', 'parcs', 'plages'] },
  ] },
  student: { sections: [
    { key: 'study', cats: ['universites', 'ecoles', 'bibliotheques', 'formation-pro'] },
    { key: 'housing', cats: ['foyers-etudiants', 'residences', 'locations'] },
    { key: 'health', cats: ['pharmacies', 'centres-de-sante', 'hopitaux'] },
    { key: 'move', cats: ['transport', 'aftu', 'dakar-dem-dikk', 'ter', 'brt'] },
    { key: 'work', cats: ['coworking', 'copie-impression', 'restaurants'] },
    { key: 'admin', cats: ['administration', 'banques'] },
  ] },
  resident: { sections: [
    { key: 'shop', cats: ['supermarches', 'centres-commerciaux', 'marches', 'boulangeries'] },
    { key: 'health', cats: ['pharmacies', 'pharmacies-de-nuit', 'hopitaux', 'centres-de-sante'] },
    { key: 'money', cats: ['banques', 'distributeurs', 'mobile-money', 'paiement-factures'] },
    { key: 'move', cats: ['transport', 'aftu', 'dakar-dem-dikk', 'taxis'] },
    { key: 'home', cats: ['plomberie-electricite', 'nettoyage-domicile', 'reparation-appareils'] },
    { key: 'admin', cats: ['administration', 'mairies', 'commissariats'] },
    { key: 'leisure', cats: ['restaurants', 'sport', 'parcs', 'loisirs'] },
  ] },
  tourist: { sections: [
    { key: 'see', cats: ['monuments', 'musees', 'plages', 'centres-culturels'] },
    { key: 'stay', cats: ['hebergements'] },
    { key: 'eat', cats: ['restaurants', 'sorties'] },
    { key: 'move', cats: ['aeroport-port', 'taxis', 'transport', 'location-voitures'] },
    { key: 'buy', cats: ['galeries-artisanat', 'marches'] },
    { key: 'safe', cats: ['urgences', 'commissariats', 'pharmacies-de-nuit', 'ambassades'] },
  ] },
  entrepreneur: { sections: [
    { key: 'formal', cats: ['administration', 'services-fiscaux', 'justice', 'emploi-insertion'] },
    { key: 'money', cats: ['banques', 'microfinance', 'assurances', 'mobile-money'] },
    { key: 'space', cats: ['coworking', 'agences-immobilieres', 'locations'] },
    { key: 'services', cats: ['copie-impression', 'assistance-juridique', 'poste'] },
    { key: 'meet', cats: ['restaurants', 'hebergements'] },
  ] },
}

/** Index stable du jour (UTC, Dakar est à UTC+0) : la découverte change une fois par jour. */
export function dayIndex(date = new Date()): number {
  return Math.floor(date.getTime() / 86_400_000)
}
