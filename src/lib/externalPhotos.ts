import { useEffect, useState } from 'react'
import { config } from './config'

/**
 * Photos externes affichées en direct (jamais recopiées dans notre base), dans le respect des conditions des fournisseurs :
 *  - Google Places Photos : clé VITE_GOOGLE_MAPS_KEY (restreinte au domaine de l'app). Seul l'identifiant du lieu
 *    (place_id) est conservé sur l'appareil, ce que Google autorise ; la photo est demandée à chaque affichage,
 *    avec la mention « Google » et le nom de l'auteur obligatoires.
 * Sans clé, rien n'est appelé.
 */
export interface ExternalPhoto { url: string; credit: string; creditUrl?: string; provider: 'google' }

interface Target { id: string; name: string; lat: number | null; lng: number | null; neighborhood?: string | null; commune?: string | null }

const memo = new Map<string, ExternalPhoto | null>()
const PID_KEY = 'sd:gpid:'

function readPid(id: string): string | null | undefined {
  try { const v = localStorage.getItem(PID_KEY + id); return v === null ? undefined : v || null } catch { return undefined }
}
function writePid(id: string, pid: string | null) {
  try { localStorage.setItem(PID_KEY + id, pid ?? '') } catch { /* stockage indisponible */ }
}

async function googlePhoto(t: Target, signal: AbortSignal): Promise<ExternalPhoto | null> {
  const key = config.googleMapsKey
  if (!key) return null
  let pid = readPid(t.id)
  if (pid === undefined) {
    const body: Record<string, unknown> = {
      textQuery: [t.name, t.neighborhood ?? t.commune, 'Dakar'].filter(Boolean).join(', '),
      languageCode: 'fr', regionCode: 'SN', pageSize: 1,
    }
    if (t.lat != null && t.lng != null) body.locationBias = { circle: { center: { latitude: t.lat, longitude: t.lng }, radius: 300 } }
    const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.id' },
      body: JSON.stringify(body),
    })
    if (!r.ok) return null
    const j = await r.json() as { places?: Array<{ id: string }> }
    pid = j.places?.[0]?.id ?? null
    writePid(t.id, pid)
  }
  if (!pid) return null
  const d = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(pid)}`, {
    signal, headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'photos' },
  })
  if (!d.ok) return null
  const dj = await d.json() as { photos?: Array<{ name: string; authorAttributions?: Array<{ displayName?: string; uri?: string }> }> }
  const p = dj.photos?.[0]
  if (!p) return null
  const a = p.authorAttributions?.[0]
  return {
    provider: 'google',
    url: `https://places.googleapis.com/v1/${p.name}/media?maxWidthPx=960&key=${encodeURIComponent(key)}`,
    credit: `Photo : ${a?.displayName ?? 'contributeur'} · Google`,
    creditUrl: a?.uri,
  }
}

export const externalPhotosEnabled = () => Boolean(config.googleMapsKey)

/** Photo Google du lieu (désactivée sans clé). */
export function useExternalPhoto(t: Target | null, enabled: boolean): ExternalPhoto | null {
  const [p, setP] = useState<ExternalPhoto | null>(() => (t ? memo.get(t.id) ?? null : null))
  useEffect(() => {
    if (!t || !enabled || !externalPhotosEnabled()) return
    if (memo.has(t.id)) { setP(memo.get(t.id) ?? null); return }
    const ac = new AbortController()
    void (async () => {
      let r: ExternalPhoto | null = null
      try { r = await googlePhoto(t, ac.signal) } catch { /* aucune photo */ }
      if (ac.signal.aborted) return
      memo.set(t.id, r)
      setP(r)
    })()
    return () => ac.abort()
  }, [t?.id, enabled]) // eslint-disable-line react-hooks/exhaustive-deps
  return p
}

