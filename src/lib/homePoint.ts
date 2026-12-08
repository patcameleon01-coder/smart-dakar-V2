import { listCommunePoints, listQuartiers } from './api'
import { foldText } from './format'
import { useLoaded } from './hooks'
import { usePosition } from './position'
import { usePrefs } from './prefs'

export interface HomePoint { lat: number; lng: number; source: 'gps' | 'quarter' | 'commune'; label: string | null }

/** Point de référence « chez moi » : la position GPS si elle est partagée, sinon le quartier choisi,
 *  sinon le centre d'activité de la commune de ce quartier. */
export function useHomePoint(): HomePoint | null {
  const pos = usePosition()
  const prefs = usePrefs()
  const q = useLoaded(listQuartiers, [])
  const cp = useLoaded(listCommunePoints, [])
  if (pos.pos) return { lat: pos.pos.lat, lng: pos.pos.lng, source: 'gps', label: null }
  if (!prefs.quarter) return null
  const key = foldText(prefs.quarter)
  const same = (q.data ?? []).filter((x) => foldText(x.name) === key)
  const geo = same.find((x) => x.lat != null && x.lng != null)
  if (geo) return { lat: geo.lat as number, lng: geo.lng as number, source: 'quarter', label: geo.name }
  const communes = [...new Set(same.map((x) => x.commune).filter(Boolean))] as string[]
  if (communes.length === 1) {
    const c = (cp.data ?? []).find((x) => foldText(x.commune) === foldText(communes[0]))
    if (c) return { lat: c.lat, lng: c.lng, source: 'commune', label: `${same[0].name} (${communes[0]})` }
  }
  return null
}
