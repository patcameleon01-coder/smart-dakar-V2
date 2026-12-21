import { supabase } from './supabase'
import { distanceMeters } from './geo'

export type Network = 'aftu' | 'dem-dikk' | 'ter' | 'brt'
export const NETWORKS: Network[] = ['aftu', 'dem-dikk', 'ter', 'brt']

export interface Point { lat: number; lng: number }

export interface TripOption {
  line_id: string
  network: Network
  mode: string
  code: string
  name: string
  fare_fcfa: number | null
  board_name: string | null
  board_lat: number
  board_lng: number
  walk_start_m: number
  alight_name: string | null
  alight_lat: number
  alight_lng: number
  walk_end_m: number
  stops_count: number
  verification: 'unverified' | 'verified'
}

export interface PlaceLine {
  line_id: string
  network: Network
  code: string
  name: string
  terminus_a: string | null
  terminus_b: string | null
  matched: string
  has_geometry: boolean
  verification: 'unverified' | 'verified'
  source_url: string | null
}

export interface Station { network: 'ter' | 'brt'; code: string; station: string; lat: number; lng: number; dist_m: number }

export interface LineRow {
  id: string
  network: Network
  code: string
  name: string
  terminus_a: string | null
  terminus_b: string | null
  via: string[]
  fare_fcfa: number | null
  source: string
  source_url: string | null
  status: 'draft' | 'published' | 'rejected'
  verification: 'unverified' | 'verified'
}

/** Facteur d'allongement entre la distance à vol d'oiseau et un trajet réel en ville (estimation, pas une mesure). */
export const DETOUR = 1.3
export const WALK_M_PER_MIN = 80

export function walkMinutes(straightMeters: number): number {
  return Math.max(1, Math.round((straightMeters * DETOUR) / WALK_M_PER_MIN))
}

export type Advice = 'walk' | 'transit' | 'taxi'

/** Mode principal conseillé selon la distance à vol d'oiseau (seuils indicatifs). */
export function adviceForDistance(m: number): Advice {
  if (m <= 1200) return 'walk'
  if (m <= 3500) return 'taxi'
  return 'transit'
}

export function straight(a: Point, b: Point): number { return distanceMeters(a, b) }

/** Libellés possibles du lieu, pour rapprocher une destination des arrêts nommés des lignes. */
export function placeTerms(p: { neighborhood?: string | null; commune?: string | null; name?: string | null }): string[] {
  const out = new Set<string>()
  // « Dakar » seul désigne toute la ville : il rapprocherait n'importe quelle ligne (ex. « Grand Dakar »). On l'écarte.
  const generic = (v: string) => v.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === 'dakar'
  for (const v of [p.neighborhood, p.commune]) if (v && v.trim().length >= 4 && !generic(v)) out.add(v.trim())
  return [...out]
}

export async function planTrip(from: Point, to: Point): Promise<TripOption[]> {
  if (!supabase) return []
  const { data, error } = await supabase.rpc('plan_trip', { o_lat: from.lat, o_lng: from.lng, d_lat: to.lat, d_lng: to.lng })
  if (error) throw error
  return (data ?? []) as TripOption[]
}

export async function linesForPlace(places: string[]): Promise<PlaceLine[]> {
  if (!supabase || places.length === 0) return []
  const { data, error } = await supabase.rpc('lines_for_place', { places })
  if (error) throw error
  return (data ?? []) as PlaceLine[]
}

export interface NearLine { line_id: string; network: Network; code: string; name: string; terminus_a: string | null; terminus_b: string | null; stop_name: string | null; walk_m: number; approx: boolean }

/** Lignes publiées les plus proches d'une fiche (table précalculée, distance à vol d'oiseau jusqu'au tracé). */
export async function linesNearEstablishment(id: string): Promise<NearLine[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('establishment_transit')
    .select('stop_name,walk_m,approx,rank,transit_lines(id,network,code,name,terminus_a,terminus_b)')
    .eq('establishment_id', id)
    .order('rank')
    .limit(6)
  if (error) throw error
  type Row = { stop_name: string | null; walk_m: number; approx: boolean; transit_lines: { id: string; network: Network; code: string; name: string; terminus_a: string | null; terminus_b: string | null } | { id: string; network: Network; code: string; name: string; terminus_a: string | null; terminus_b: string | null }[] | null }
  return ((data ?? []) as unknown as Row[]).flatMap((r) => {
    const l = Array.isArray(r.transit_lines) ? r.transit_lines[0] : r.transit_lines
    return l ? [{ line_id: l.id, network: l.network, code: l.code, name: l.name, terminus_a: l.terminus_a, terminus_b: l.terminus_b, stop_name: r.stop_name, walk_m: r.walk_m, approx: r.approx }] : []
  })
}

export async function nearestStations(to: Point): Promise<Station[]> {
  if (!supabase) return []
  const { data, error } = await supabase.rpc('nearest_stations', { d_lat: to.lat, d_lng: to.lng })
  if (error) throw error
  return (data ?? []) as Station[]
}

export async function listLines(): Promise<LineRow[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('transit_lines')
    .select('id,network,code,name,terminus_a,terminus_b,via,fare_fcfa,source,source_url,status,verification')
    .order('network').order('code')
  if (error) throw error
  const rows = (data ?? []) as LineRow[]
  const num = (c: string) => { const n = parseInt(c.replace(/\D/g, ''), 10); return Number.isNaN(n) ? 1e6 : n }
  return rows.sort((a, b) => a.network.localeCompare(b.network) || num(a.code) - num(b.code) || a.code.localeCompare(b.code))
}

export interface HubLine { network: Network; code: string; matched: string | null }
export interface Hub { name: string; lat: number; lng: number; dist_m: number; lines: HubLine[] }

/** Pôles de transport proches (gares routières/terminus de l'annuaire) + lignes dont le terminus porte leur nom. */
export async function nearestHubs(to: Point): Promise<Hub[]> {
  if (!supabase) return []
  const { data, error } = await supabase.rpc('nearest_hubs', { d_lat: to.lat, d_lng: to.lng })
  if (error) throw error
  const hubs = new Map<string, Hub>()
  for (const r of (data ?? []) as Array<{ hub_name: string; hub_lat: number; hub_lng: number; dist_m: number; network: Network | null; code: string | null; matched: string | null }>) {
    const h = hubs.get(r.hub_name) ?? { name: r.hub_name, lat: r.hub_lat, lng: r.hub_lng, dist_m: r.dist_m, lines: [] }
    if (r.network && r.code && !h.lines.some((l) => l.network === r.network && l.code === r.code)) h.lines.push({ network: r.network, code: r.code, matched: r.matched })
    hubs.set(r.hub_name, h)
  }
  return [...hubs.values()]
}

export interface TripLeg {
  type: 'walk' | 'ride'
  m: number
  to?: string | null
  from?: string | null
  lat?: number
  lng?: number
  transfer?: boolean
  network?: Network
  code?: string
  line?: string
  toward?: string | null
  verification?: 'unverified' | 'verified'
}
export interface TripPlan { kind: 'direct' | 'transfer'; minutes: number; walk_m: number; fare: number | null; approx: boolean; legs: TripLeg[] }

/** Marche maximale proposée pour rejoindre ou quitter une ligne (demande des usagers : 500 m). */
export const MAX_WALK_M = 500
/** Si rien n'est trouvé à 500 m : options avec plus de marche, présentées comme telles. */
export const WIDE_WALK_M = 900

/** Itinéraires calculés sur le tracé des lignes : directs et avec une correspondance, classés par durée estimée. */
export async function planTripV2(from: Point, to: Point, maxWalk: number = MAX_WALK_M): Promise<TripPlan[]> {
  if (!supabase) return []
  const { data, error } = await supabase.rpc('plan_trip_v2', { o_lat: from.lat, o_lng: from.lng, d_lat: to.lat, d_lng: to.lng, max_walk: maxWalk })
  if (error) throw error
  return (data ?? []) as TripPlan[]
}
