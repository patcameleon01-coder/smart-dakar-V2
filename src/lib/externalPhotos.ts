import { useEffect, useState } from 'react'
import { config } from './config'

/**
 * Photos externes affichées en direct (jamais recopiées dans notre base), dans le respect des conditions des fournisseurs :
 *  - Google Places Photos : clé VITE_GOOGLE_MAPS_KEY (restreinte au domaine de l'app). Seul l'identifiant du lieu
 *    (place_id) est conservé sur l'appareil, ce que Google autorise ; la photo est demandée à chaque affichage,
 *    avec la mention « Google » et le nom de l'auteur obligatoires.
 *  - Mapillary : jeton client VITE_MAPILLARY_TOKEN. Photos de rue sous licence CC BY-SA, auteur affiché.
 * Sans clé, rien n'est appelé.
 */
export interface ExternalPhoto { url: string; credit: string; creditUrl?: string; provider: 'google' | 'mapillary' }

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

async function mapillaryPhoto(t: Target, signal: AbortSignal): Promise<ExternalPhoto | null> {
  const token = config.mapillaryToken
  if (!token || t.lat == null || t.lng == null) return null
  type Img = { id: string; thumb_1024_url?: string; creator?: { username?: string }; captured_at?: number }
  let best: Img | undefined
  // ≈ 65 m autour du point, puis ≈ 140 m si rien n'a été photographié tout près.
  for (const d of [0.0006, 0.0013]) {
    const bbox = [t.lng - d, t.lat - d, t.lng + d, t.lat + d].join(',')
    const r = await fetch(`https://graph.mapillary.com/images?access_token=${encodeURIComponent(token)}&fields=id,thumb_1024_url,creator,captured_at&bbox=${bbox}&limit=10`, { signal })
    if (!r.ok) return null
    const j = await r.json() as { data?: Img[] }
    best = (j.data ?? []).filter((x) => x.thumb_1024_url).sort((a, b) => (b.captured_at ?? 0) - (a.captured_at ?? 0))[0]
    if (best) break
  }
  if (!best?.thumb_1024_url) return null
  return {
    provider: 'mapillary',
    url: best.thumb_1024_url,
    credit: `Vue de la rue : ${best.creator?.username ?? 'contributeur'} · Mapillary, CC BY-SA`,
    creditUrl: `https://www.mapillary.com/app/?pKey=${best.id}`,
  }
}

export const externalPhotosEnabled = () => Boolean(config.googleMapsKey || config.mapillaryToken)

/** Google d'abord (photo du lieu), sinon Mapillary (vue de la rue). */
export function useExternalPhoto(t: Target | null, enabled: boolean): ExternalPhoto | null {
  const [p, setP] = useState<ExternalPhoto | null>(() => (t ? memo.get(t.id) ?? null : null))
  useEffect(() => {
    if (!t || !enabled || !externalPhotosEnabled()) return
    if (memo.has(t.id)) { setP(memo.get(t.id) ?? null); return }
    const ac = new AbortController()
    void (async () => {
      let r: ExternalPhoto | null = null
      try { r = await googlePhoto(t, ac.signal) } catch { /* on passe à Mapillary */ }
      if (!r) { try { r = await mapillaryPhoto(t, ac.signal) } catch { /* aucune photo */ } }
      if (ac.signal.aborted) return
      memo.set(t.id, r)
      setP(r)
    })()
    return () => ac.abort()
  }, [t?.id, enabled]) // eslint-disable-line react-hooks/exhaustive-deps
  return p
}

const streetMemo = new Map<string, ExternalPhoto | null>()

/** Vue de rue Mapillary pour les cartes de résultats (gratuit, sans Google pour ne rien facturer). */
export function useStreetPhoto(t: Target | null, enabled: boolean): ExternalPhoto | null {
  const [p, setP] = useState<ExternalPhoto | null>(() => (t ? streetMemo.get(t.id) ?? memo.get(t.id) ?? null : null))
  useEffect(() => {
    if (!t || !enabled || !config.mapillaryToken || t.lat == null) return
    const known = streetMemo.has(t.id) ? streetMemo.get(t.id) : memo.get(t.id)
    if (known !== undefined) { setP(known ?? null); return }
    const ac = new AbortController()
    void mapillaryPhoto(t, ac.signal).then((r) => { streetMemo.set(t.id, r); if (!ac.signal.aborted) setP(r) }, () => { /* rien */ })
    return () => ac.abort()
  }, [t?.id, enabled]) // eslint-disable-line react-hooks/exhaustive-deps
  return p
}
