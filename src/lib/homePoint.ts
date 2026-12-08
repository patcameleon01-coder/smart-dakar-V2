import { listQuartiers } from './api'
import { foldText } from './format'
import { useLoaded } from './hooks'
import { usePosition } from './position'
import { usePrefs } from './prefs'

export interface HomePoint { lat: number; lng: number; source: 'gps' | 'quarter'; label: string | null }

/** Point de référence « chez moi » : la position GPS si elle est partagée, sinon le quartier choisi dans les préférences. */
export function useHomePoint(): HomePoint | null {
  const pos = usePosition()
  const prefs = usePrefs()
  const q = useLoaded(listQuartiers, [])
  if (pos.pos) return { lat: pos.pos.lat, lng: pos.pos.lng, source: 'gps', label: null }
  if (!prefs.quarter) return null
  const key = foldText(prefs.quarter)
  const hit = (q.data ?? []).find((x) => x.lat != null && x.lng != null && foldText(x.name) === key)
  return hit ? { lat: hit.lat as number, lng: hit.lng as number, source: 'quarter', label: hit.name } : null
}
