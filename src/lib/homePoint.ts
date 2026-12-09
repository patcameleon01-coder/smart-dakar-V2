import { listCommunePoints, listQuartiers } from './api'
import { foldText } from './format'
import { useLoaded } from './hooks'
import { usePosition } from './position'
import { usePrefs } from './prefs'

export interface HomePoint { lat: number; lng: number; source: 'gps' | 'quarter' | 'commune'; label: string | null }

const STORE = 'sd:homepoint'
type Stored = HomePoint & { quarter: string }
function readStored(quarter: string): HomePoint | null {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Stored | null
    return v && v.quarter === quarter ? { lat: v.lat, lng: v.lng, source: v.source, label: v.label } : null
  } catch { return null }
}
function writeStored(quarter: string, h: HomePoint) {
  try { localStorage.setItem(STORE, JSON.stringify({ ...h, quarter })) } catch { /* stockage indisponible */ }
}

/** Point de référence « chez moi » : la position GPS si elle est partagée, sinon le quartier choisi,
 *  sinon le centre d'activité de la commune de ce quartier.
 *  Le dernier point calculé pour le quartier est gardé sur l'appareil : il sert tout de suite au prochain lancement,
 *  sans attendre le chargement du référentiel des quartiers (sinon la recherche partait sans position). */
export function useHomePointState(): { home: HomePoint | null; pending: boolean } {
  const pos = usePosition()
  const prefs = usePrefs()
  const q = useLoaded(listQuartiers, [])
  const cp = useLoaded(listCommunePoints, [])
  if (pos.pos) return { home: { lat: pos.pos.lat, lng: pos.pos.lng, source: 'gps', label: null }, pending: false }
  if (!prefs.quarter) return { home: null, pending: false }
  const key = foldText(prefs.quarter)
  const same = (q.data ?? []).filter((x) => foldText(x.name) === key)
  const geo = same.find((x) => x.lat != null && x.lng != null)
  let found: HomePoint | null = null
  if (geo) found = { lat: geo.lat as number, lng: geo.lng as number, source: 'quarter', label: geo.name }
  else {
    const communes = [...new Set(same.map((x) => x.commune).filter(Boolean))] as string[]
    if (communes.length === 1) {
      const c = (cp.data ?? []).find((x) => foldText(x.commune) === foldText(communes[0]))
      if (c) found = { lat: c.lat, lng: c.lng, source: 'commune', label: `${same[0].name} (${communes[0]})` }
    }
  }
  if (found) { writeStored(prefs.quarter, found); return { home: found, pending: false } }
  const stored = readStored(prefs.quarter)
  if (stored) return { home: stored, pending: false }
  return { home: null, pending: q.loading || cp.loading }
}

export function useHomePoint(): HomePoint | null {
  return useHomePointState().home
}
