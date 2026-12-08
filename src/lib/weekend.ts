import { weatherKey, type Weather } from './weather'

export type WeekendMood = 'rain' | 'hot' | 'mild'

/** Samedi ou dimanche à Dakar. */
export function isWeekend(now: Date = new Date()): boolean {
  const d = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'Africa/Dakar' }).format(now)
  return d === 'Sat' || d === 'Sun'
}

export function moodOf(w: Weather | null): WeekendMood {
  if (!w) return 'mild'
  const k = weatherKey(w.code)
  if (k === 'rain' || k === 'storm') return 'rain'
  if (w.tempC >= 28) return 'hot'
  return 'mild'
}

const BY_MOOD: Record<WeekendMood, string[][]> = {
  rain: [['musees', 'centres-commerciaux', 'centres-culturels'], ['galeries-artisanat', 'musees', 'loisirs']],
  hot: [['plages', 'parcs', 'loisirs'], ['plages', 'jeux-enfants', 'parcs']],
  mild: [['monuments', 'parcs', 'marches'], ['musees', 'monuments', 'jeux-enfants'], ['galeries-artisanat', 'plages', 'monuments']],
}

/** Rubriques proposées selon la météo, enrichies par les objectifs de l'utilisateur ; `round` fait tourner les idées (« Autres idées »). */
export function weekendCategories(mood: WeekendMood, goals: readonly string[], round = 0): string[] {
  const sets = BY_MOOD[mood]
  const base = [...sets[round % sets.length]]
  if (goals.includes('restaurant')) base.push('restaurants')
  if (goals.includes('discover') && !base.includes('monuments') && mood !== 'rain') base.push('monuments')
  if (goals.includes('leisure') && !base.includes('loisirs')) base.push('loisirs')
  return [...new Set(base)]
}
