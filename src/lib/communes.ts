/**
 * Communes de la région de Dakar : repli hors ligne et référence pour l'import.
 * Source : portail officiel Vie publique (Gouvernement du Sénégal), page « Région de Dakar »,
 * consultée le 2026-11-07 — 5 départements, 57 collectivités. Source unique avec la migration
 * `20261107000001_reference_data.sql` ; un test vérifie que les deux listes sont identiques.
 */
export const COMMUNES_SOURCE_URL = 'https://www.vie-publique.sn/collectivites-territoriales/regions/dakar'

export const COMMUNES_BY_DEPARTMENT: Record<string, string[]> = {
  Dakar: [
    'Biscuiterie', 'Cambérène', 'Dakar', 'Dakar-Plateau', 'Dieuppeul-Derklé', 'Fann-Point E-Amitié', 'Gorée', 'Grand Dakar',
    'Grand Yoff', 'Gueule Tapée-Fass-Colobane', 'H.L.M', 'Hann-Bel Air', 'Médina', 'Mermoz-Sacré Cœur', 'Ngor', 'Ouakam',
    'Parcelles Assainies', "Patte D'Oie", 'Sicap-Liberté', 'Yoff',
  ],
  Guédiawaye: ['Golf Sud', 'Guédiawaye', 'Médina Gounass', 'Ndiarème Limamoulaye', 'Sam Notaire', 'Wakhinane Nimzatt'],
  'Keur Massar': ['Jaxaay-Parcelles', 'Keur Massar Nord', 'Keur Massar Sud', 'Malika', 'Yeumbeul Nord', 'Yeumbeul Sud'],
  Pikine: [
    'Dalifort', 'Diamagueune-Sicap Mbao', 'Djidah Thiaroye Kao', 'Guinaw Rail Nord', 'Guinaw Rail Sud', 'Mbao', 'Pikine',
    'Pikine Est', 'Pikine Nord', 'Pikine Ouest', 'Thiaroye Gare', 'Thiaroye sur Mer', 'Tivaouane-Diacksao',
  ],
  Rufisque: [
    'Bambilor', 'Bargny', 'Diamniadio', 'Rufisque', 'Rufisque Est', 'Rufisque Nord', 'Rufisque Ouest', 'Sangalkam',
    'Sébikotane', 'Sendou', 'Tivaouane Peulh-Niagha', 'Yenne',
  ],
}

export interface CommuneSeed { name: string; department: string }

export const COMMUNES: CommuneSeed[] = Object.entries(COMMUNES_BY_DEPARTMENT).flatMap(([department, names]) =>
  names.map((name) => ({ name, department })),
)

/** Compare sans tenir compte de la casse, des accents ni de la ponctuation. */
export const normCommune = (s: string | null | undefined): string =>
  (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim()

const KNOWN = new Set(COMMUNES.map((c) => normCommune(c.name)))
export const isKnownCommune = (name: string | null | undefined): boolean => KNOWN.has(normCommune(name))
