import { useSyncExternalStore } from 'react'

/** Préférences de personnalisation : stockées uniquement sur l'appareil, modifiables et supprimables à tout moment. */
export type ProfileKind = 'native' | 'student' | 'tourist' | 'resident' | 'entrepreneur'
/** Ordre d'affichage : Sénégalais, étudiant, touriste, résident, entrepreneur. */
export const PROFILES: ProfileKind[] = ['native', 'student', 'tourist', 'resident', 'entrepreneur']
export const GOALS = ['health', 'housing', 'discover', 'restaurant', 'move', 'study', 'work', 'entrepreneur', 'services', 'leisure', 'admin'] as const
export type Goal = (typeof GOALS)[number]
export const ZONES = ['plateau', 'almadies', 'yoff', 'ouakam', 'ngor', 'parcelles', 'grand-yoff', 'pikine', 'guediawaye', 'rufisque', 'medina', 'fann-point-e', 'mermoz-sacre-coeur', 'liberte-hlm', 'keur-massar', 'other'] as const
export type Zone = (typeof ZONES)[number]

export interface Prefs {
  onboarded: boolean
  profile: ProfileKind | null
  country: string | null // code ISO 3166-1 alpha-2
  goals: Goal[]
  zones: Zone[]
  quarter: string | null // quartier de résidence (texte libre, proposé depuis la liste des quartiers)
  visits: number
}

const KEY = 'sd:prefs'
const EMPTY: Prefs = { onboarded: false, profile: null, country: null, goals: [], zones: [], quarter: null, visits: 0 }
const listeners = new Set<() => void>()
let cache: Prefs | null = null

function read(): Prefs {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const p = JSON.parse(raw) as Partial<Prefs>
      cache = {
        onboarded: p.onboarded === true,
        profile: PROFILES.includes(p.profile as ProfileKind) ? (p.profile as ProfileKind) : null,
        country: typeof p.country === 'string' && /^[A-Z]{2}$/.test(p.country) ? p.country : null,
        goals: (p.goals ?? []).filter((g): g is Goal => (GOALS as readonly string[]).includes(g)),
        zones: (p.zones ?? []).filter((z): z is Zone => (ZONES as readonly string[]).includes(z)),
        quarter: typeof p.quarter === 'string' && p.quarter.trim() ? p.quarter.trim().slice(0, 80) : null,
        visits: Number.isFinite(p.visits) ? Number(p.visits) : 0,
      }
      return cache
    }
  } catch { /* stockage indisponible : valeurs par défaut */ }
  cache = { ...EMPTY }
  return cache
}

export function getPrefs(): Prefs { return read() }

export function savePrefs(patch: Partial<Prefs>): void {
  cache = { ...read(), ...patch }
  try { localStorage.setItem(KEY, JSON.stringify(cache)) } catch { /* ignoré */ }
  listeners.forEach((l) => l())
}

/** Supprime toutes les préférences (droit à l'effacement). */
export function clearPrefs(): void {
  cache = { ...EMPTY }
  try { localStorage.removeItem(KEY) } catch { /* ignoré */ }
  listeners.forEach((l) => l())
}

export function usePrefs(): Prefs {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb) } }, read, read)
}

/** Compte les ouvertures (une par session) pour varier le message d'accueil. */
export function countVisit(): void {
  try {
    if (sessionStorage.getItem('sd:visit')) return
    sessionStorage.setItem('sd:visit', '1')
  } catch { /* ignoré */ }
  savePrefs({ visits: read().visits + 1 })
}

/** Drapeau emoji à partir d'un code pays (rendu selon la police de l'appareil). */
export function flagEmoji(code: string): string {
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)))
}

export { COUNTRY_CODES } from './countries'

export { countryName } from './countries'

/** Raccourcis de l'accueil selon le profil (liens vers des pages et catégories existantes). */
export const PROFILE_SHORTCUTS: Record<ProfileKind, { to: string; key: string; icon: string }[]> = {
  native: [
    { to: '/categorie/administration', key: 'admin', icon: 'landmark' },
    { to: '/categorie/pharmacies', key: 'pharmacies', icon: 'shield' },
    { to: '/transports', key: 'transport', icon: 'bus' },
    { to: '/categorie/banques', key: 'banks', icon: 'banknote' },
  ],
  student: [
    { to: '/categorie/universites', key: 'universities', icon: 'landmark' },
    { to: '/transports', key: 'transport', icon: 'bus' },
    { to: '/categorie/pharmacies', key: 'pharmacies', icon: 'shield' },
    { to: '/conseils', key: 'tips', icon: 'info' },
  ],
  resident: [
    { to: '/categorie/pharmacies', key: 'pharmacies', icon: 'shield' },
    { to: '/categorie/banques', key: 'banks', icon: 'banknote' },
    { to: '/transports', key: 'transport', icon: 'bus' },
    { to: '/categorie/administration', key: 'admin', icon: 'landmark' },
  ],
  tourist: [
    { to: '/carte', key: 'map', icon: 'map' },
    { to: '/transports', key: 'transport', icon: 'bus' },
    { to: '/conseils', key: 'tips', icon: 'info' },
    { to: '/urgences', key: 'emergency', icon: 'phone' },
  ],
  entrepreneur: [
    { to: '/categorie/administration', key: 'admin', icon: 'landmark' },
    { to: '/categorie/banques', key: 'banks', icon: 'banknote' },
    { to: '/pro', key: 'pro', icon: 'briefcase' },
    { to: '/transports', key: 'transport', icon: 'bus' },
  ],
}
