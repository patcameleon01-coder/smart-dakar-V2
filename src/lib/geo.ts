const R = 6371000

/** Distance orthodromique en mètres (haversine). */
export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function formatDistance(m: number | null | undefined): string | null {
  if (m == null || !Number.isFinite(m)) return null
  if (m < 1000) return `${Math.round(m / 10) * 10} m`
  return `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`
}

export type TravelMode = 'driving' | 'walking' | 'transit'

/** Lien d'itinéraire universel : ouvre l'application de navigation du téléphone (Google Maps / Plans). */
/** Recherche du lieu sur Google Maps (nom + quartier) : l'utilisateur y trouve le numéro à jour
 *  quand la fiche n'en a pas encore de confirmé. */
export function mapsSearchUrl(name: string, area?: string | null): string {
  const query = [name, area, 'Dakar'].filter(Boolean).join(', ')
  return `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query }).toString()}`
}

export function directionsUrl(dest: { lat: number; lng: number }, mode: TravelMode = 'driving'): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${dest.lat},${dest.lng}`,
    travelmode: mode,
  })
  return `https://www.google.com/maps/dir/?${params.toString()}`
}

export type GeoResult =
  | { ok: true; lat: number; lng: number; accuracy: number }
  | { ok: false; reason: 'unsupported' | 'denied' | 'unavailable' | 'timeout' }

/** À appeler uniquement après un geste explicite de l'utilisateur (consentement). */
export function requestPosition(): Promise<GeoResult> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve({ ok: false, reason: 'unsupported' })
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ ok: true, lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      (e) =>
        resolve({
          ok: false,
          reason: e.code === e.PERMISSION_DENIED ? 'denied' : e.code === e.TIMEOUT ? 'timeout' : 'unavailable',
        }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    )
  })
}
