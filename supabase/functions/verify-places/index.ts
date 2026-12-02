// Contrôle automatique d'existence des lieux, lancé chaque nuit par la base (pg_cron + pg_net).
// Pour chaque fiche : recherche Google Maps Places (Text Search, API « New ») près de la position connue, puis verdict
// « trouvé / fermé définitivement / introuvable ». Seuls l'identifiant de lieu Google (place_id, conservation autorisée)
// et notre verdict sont enregistrés : aucune donnée Google (nom, position, adresse, avis) n'est conservée ni affichée.
// Volume : 100 fiches par nuit et re-contrôle tous les 30 jours → au plus ~3 000 recherches par mois,
// sous le quota gratuit de 5 000 recherches « Text Search Pro » par mois.
// Seule configuration : le secret GOOGLE_PLACES_SERVER_KEY (Supabase → Edge Functions → Secrets).

const SB_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const GOOGLE_KEY = Deno.env.get('GOOGLE_PLACES_SERVER_KEY') ?? ''
const BATCH = 100

interface Todo { id: string; name: string; lat: number; lng: number; category: string; commune: string | null }
interface GPlace { id: string; displayName?: { text: string }; location?: { latitude: number; longitude: number }; businessStatus?: string }

// Mots trop généraux pour distinguer deux lieux (type de lieu, villes, formes juridiques) : seul le nom propre compte.
const STOP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'et', 'of', 'the', 'au', 'aux', 'dakar', 'senegal', 'agence', 'sa', 'sarl',
  'pharmacie', 'pharmacy', 'clinique', 'clinic', 'hopital', 'hospital', 'centre', 'center', 'sante', 'health', 'poste', 'cabinet', 'medical',
  'mosquee', 'mosque', 'eglise', 'church', 'ecole', 'school', 'college', 'lycee', 'banque', 'bank', 'station', 'service', 'restaurant',
  'hotel', 'boutique', 'supermarche', 'marche', 'market', 'ambassade', 'embassy', 'consulat', 'mairie', 'commune', 'police', 'commissariat',
  'gare', 'universite', 'institut', 'cite', 'quartier'])
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
const tokens = (s: string) => new Set(norm(s).split(' ').filter((t) => t.length > 2 && !STOP.has(t)))

function meters(a: number, b: number, c: number, d: number): number {
  const r = Math.PI / 180
  const x = (d - b) * r * Math.cos(((a + c) / 2) * r)
  const y = (c - a) * r
  return Math.sqrt(x * x + y * y) * 6371000
}

/** Même lieu si le nom propre correspond et si les positions sont à moins de 250 m. */
export function samePlace(ours: { name: string; lat: number; lng: number }, g: GPlace): boolean {
  if (!g.displayName?.text || !g.location) return false
  if (meters(ours.lat, ours.lng, g.location.latitude, g.location.longitude) > 250) return false
  const a = tokens(ours.name), b = tokens(g.displayName.text)
  if (!a.size || !b.size) return norm(ours.name) === norm(g.displayName.text)
  const inter = [...a].filter((t) => b.has(t)).length
  return inter >= 1 && inter / Math.min(a.size, b.size) >= 0.5
}

async function rpc<T>(fn: string, body: unknown): Promise<T> {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!r.ok) throw new Error(`${fn} ${r.status} ${await r.text()}`)
  return r.json() as Promise<T>
}

async function check(p: Todo): Promise<{ id: string; status: 'found' | 'not_found' | 'closed'; place_id: string | null }> {
  const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'X-Goog-Api-Key': GOOGLE_KEY,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.location,places.businessStatus',
    },
    body: JSON.stringify({
      textQuery: `${p.name}, ${p.commune ?? 'Dakar'}, Sénégal`,
      languageCode: 'fr',
      maxResultCount: 5,
      locationBias: { circle: { center: { latitude: p.lat, longitude: p.lng }, radius: 400 } },
    }),
  })
  if (!r.ok) throw new Error(`Google ${r.status}`)
  const data = (await r.json()) as { places?: GPlace[] }
  const hit = (data.places ?? []).find((g) => samePlace(p, g))
  if (!hit) return { id: p.id, status: 'not_found', place_id: null }
  return { id: p.id, status: hit.businessStatus === 'CLOSED_PERMANENTLY' ? 'closed' : 'found', place_id: hit.id }
}

Deno.serve(async () => {
  if (!GOOGLE_KEY) return Response.json({ skipped: 'secret GOOGLE_PLACES_SERVER_KEY absent : contrôle en attente' })
  const todo = await rpc<Todo[]>('places_to_check', { p_limit: BATCH })
  const results: Awaited<ReturnType<typeof check>>[] = []
  let errors = 0
  for (let i = 0; i < todo.length; i += 5) {
    const part = await Promise.allSettled(todo.slice(i, i + 5).map(check))
    for (const s of part) if (s.status === 'fulfilled') results.push(s.value); else errors++
    if (errors > 10) break // clé invalide ou quota atteint : on s'arrête sans rien marquer à tort
  }
  let saved = 0
  for (let i = 0; i < results.length; i += 25) saved += await rpc<number>('ingest_place_checks', { p_rows: results.slice(i, i + 25) })
  const by = results.reduce<Record<string, number>>((m, r) => ({ ...m, [r.status]: (m[r.status] ?? 0) + 1 }), {})
  return Response.json({ checked: results.length, saved, errors, ...by })
})
