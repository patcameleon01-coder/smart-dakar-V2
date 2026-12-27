import { requireSupabase, supabase } from './supabase'
import { prepareImage } from './image'
import { readCache, withCache } from './cache'
import { readNearPack, searchNearPack } from './nearPack'
import { config } from './config'
import { CATEGORY_SEED } from './categories'
import { COMMUNES } from './communes'
import { DEMO_SEARCH, DEMO_TIPS, demoDetail } from './demo'
import { distanceMeters } from './geo'
import type {
  Category, Commune, EmergencyNumber, Quartier, EstablishmentDetail, Loaded, ProAccountRow, ProTierRow, ReportRow, SearchResult, Tip,
} from './types'

const useDemo = () => !supabase && config.demoData

export function fallbackCategories(): Category[] {
  let n = 0
  return CATEGORY_SEED.flatMap((c, i) => {
    const top: Category = {
      id: c.slug, slug: c.slug, parent_id: null, icon: c.icon, sort_order: (i + 1) * 10, name_fr: c.fr, name_en: c.en,
    }
    const kids = (c.children ?? []).map((k): Category => ({
      id: k.slug, slug: k.slug, parent_id: c.slug, icon: c.icon, sort_order: ++n, name_fr: k.fr, name_en: k.en,
    }))
    return [top, ...kids]
  })
}

export async function listCategories(): Promise<Loaded<Category[]>> {
  const sb = supabase
  if (!sb) return { data: fallbackCategories(), stale: false }
  return withCache('categories', async () => {
    const { data, error } = await sb.from('categories').select('*').order('sort_order')
    if (error) throw error
    return data as Category[]
  }, { shareMs: 300_000 })
}

export interface SearchParams {
  q?: string
  category?: string
  commune?: string
  lat?: number
  lng?: number
  radiusM?: number
  maxPrice?: number
  neighborhood?: string
  page?: number
  pageSize?: number
}

export async function searchEstablishments(p: SearchParams): Promise<Loaded<SearchResult[]>> {
  const pageSize = p.pageSize ?? 20
  const page = p.page ?? 0
  if (useDemo()) {
    const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    let rows = DEMO_SEARCH.filter(
      (r) => (!p.q || norm(r.name + ' ' + (r.commune ?? '')).includes(norm(p.q))) && (!p.category || r.category_slug === p.category),
    ).map((r) => ({
      ...r,
      distance_m: p.lat != null && p.lng != null && r.lat != null && r.lng != null
        ? distanceMeters({ lat: p.lat, lng: p.lng }, { lat: r.lat, lng: r.lng }) : null,
    }))
    if (p.radiusM) rows = rows.filter((r) => r.distance_m == null || r.distance_m <= p.radiusM!)
    rows.sort((a, b) => (a.distance_m ?? Infinity) - (b.distance_m ?? Infinity))
    return { data: rows.slice(page * pageSize, (page + 1) * pageSize), stale: false }
  }
  const sb = requireSupabase()
  const key = `search:${JSON.stringify({ ...p, lat: p.lat?.toFixed(3), lng: p.lng?.toFixed(3) })}`
  try {
    return await searchOnline(sb, key, p, pageSize, page)
  } catch (err) {
    // Hors ligne et recherche jamais faite : on cherche dans la copie des lieux autour de chez moi (signalée comme ancienne).
    const near = readNearPack()
    if (!near) throw err
    const cats = readCache<Category[]>('categories')?.data ?? fallbackCategories()
    return { data: searchNearPack(near.pack.rows, { ...p, lat: p.lat ?? near.pack.center.lat, lng: p.lng ?? near.pack.center.lng }, cats), stale: true, savedAt: near.savedAt }
  }
}

async function searchOnline(sb: ReturnType<typeof requireSupabase>, key: string, p: SearchParams, pageSize: number, page: number): Promise<Loaded<SearchResult[]>> {
  return withCache(key, async () => {
    const { data, error } = await sb.rpc('search_establishments', {
      q: p.q || null,
      cat_slug: p.category || null,
      in_commune: p.commune || null,
      user_lat: p.lat ?? null,
      user_lng: p.lng ?? null,
      radius_m: p.radiusM ?? null,
      max_price: p.maxPrice ?? null,
      in_neighborhood: p.neighborhood || null,
      page_size: pageSize,
      page_offset: page * pageSize,
    })
    if (error) throw error
    return data as SearchResult[]
  })
}

const DETAIL_SELECT = `*, categories(slug,name_fr,name_en,icon), sources(id,name,url,trust_level,consulted_on),
  opening_hours(id,weekday,opens,closes), price_history(id,label,amount,currency,observed_on),
  photos(id,storage_path,alt_text,caption,is_primary,position,moderation)`

export async function getEstablishment(slug: string): Promise<Loaded<EstablishmentDetail | null>> {
  if (useDemo()) return { data: demoDetail(slug), stale: false }
  const sb = requireSupabase()
  try {
    return await withCache(`est:${slug}`, async () => {
      const { data, error } = await sb.from('establishments').select(DETAIL_SELECT).eq('slug', slug).maybeSingle()
      if (error) throw error
      return data as unknown as EstablishmentDetail | null
    })
  } catch (err) {
    // Hors ligne, fiche jamais ouverte : version réduite tirée de la copie des lieux autour de chez moi.
    const near = readNearPack()
    const row = near?.pack.rows.find((r) => r.slug === slug)
    if (!near || !row) throw err
    const cat = (readCache<Category[]>('categories')?.data ?? []).find((c) => c.slug === row.category_slug)
    return { data: detailFromRow(row, cat), stale: true, savedAt: near.savedAt }
  }
}

function detailFromRow(r: SearchResult, cat: Category | undefined): EstablishmentDetail {
  return {
    id: r.id, slug: r.slug, name: r.name, category_id: cat?.id ?? '', subcategory: null,
    description_fr: null, description_en: null, address: r.address, neighborhood: r.neighborhood, commune: r.commune,
    lat: r.lat, lng: r.lng, phone: r.phone, whatsapp: null, website: null, payment_methods: [], services: [],
    price_min: r.price_min, price_max: r.price_max, price_currency: 'XOF', price_as_of: r.price_as_of,
    status: 'published', featured: false, verification: r.verification, trust: r.trust,
    verified_at: null, source_checked_on: null, updated_at: r.updated_at, owner_id: null,
    categories: cat ? { slug: cat.slug, name_fr: cat.name_fr, name_en: cat.name_en, icon: cat.icon } : null,
    sources: null, opening_hours: [], price_history: [], photos: [], offline_lite: true,
  }
}

export async function listFeatured(): Promise<Loaded<SearchResult[]>> {
  if (useDemo()) return { data: DEMO_SEARCH.filter((r) => demoDetail(r.slug)?.featured), stale: false }
  const sb = requireSupabase()
  return withCache('featured', async () => {
    const { data, error } = await sb
      .from('establishments')
      .select('id,slug,name,commune,neighborhood,address,lat,lng,phone,verification,trust,price_min,price_max,price_as_of,updated_at,categories(slug)')
      .eq('featured', true).eq('status', 'published').limit(8)
    if (error) throw error
    return (data as unknown as (Omit<SearchResult, 'category_slug' | 'distance_m'> & { categories: { slug: string } | null })[]).map((r) => ({
      ...r, category_slug: r.categories?.slug ?? '', distance_m: null,
    }))
  })
}

/** Lieux emblématiques (très fréquentés, touristiques) : seule source de « La découverte du jour » et des idées du week-end. */
export async function listEmblematic(): Promise<Loaded<SearchResult[]>> {
  if (useDemo()) return { data: DEMO_SEARCH.filter((r) => demoDetail(r.slug)?.featured), stale: false }
  const sb = requireSupabase()
  return withCache('emblematic', async () => {
    const { data, error } = await sb
      .from('establishments')
      .select('id,slug,name,commune,neighborhood,address,lat,lng,phone,verification,trust,price_min,price_max,price_as_of,updated_at,categories(slug)')
      .eq('emblematic', true).eq('status', 'published').order('id').limit(100)
    if (error) throw error
    return (data as unknown as (Omit<SearchResult, 'category_slug' | 'distance_m'> & { categories: { slug: string } | null })[]).map((r) => ({
      ...r, category_slug: r.categories?.slug ?? '', distance_m: null,
    }))
  })
}

/** Lieu qui a une photo approuvée et une vraie histoire (description rédigée, pas une fiche brute importée). */
export type StoryPlace = SearchResult & { story_fr: string; story_en: string | null }

const STORY_MIN = 150
/** Notes internes de vérification (« Niveau B », « page modifiée le… », « source : … ») : utiles à l'équipe, pas une histoire. */
const NOTE_RX = /(^Donnée OpenStreetMap|niveau [abc]\b|page modifi|confirm[ée]e?s? par|openstreetmap indique|selon (osm|openstreetmap)|source signale|\bsources? ?:|à confirmer|non v[ée]rifi|repris de|position donnée par)/i
export function hasStory(desc: string | null | undefined): desc is string {
  return !!desc && desc.length >= STORY_MIN && !NOTE_RX.test(desc)
}

/** Première phrase d'une description, pour une accroche courte sous la photo. */
export function teaserOf(desc: string, max = 140): string {
  const first = desc.split(/(?<=[.!?])\s+/)[0] ?? desc
  return first.length <= max ? first : first.slice(0, max).replace(/\s+\S*$/, '') + '…'
}

export async function listStoryPlaces(): Promise<Loaded<StoryPlace[]>> {
  if (useDemo()) return { data: [], stale: false }
  const sb = requireSupabase()
  return withCache('story-places', async () => {
    const { data, error } = await sb
      .from('establishments')
      .select('id,slug,name,commune,neighborhood,address,lat,lng,phone,verification,trust,price_min,price_max,price_as_of,updated_at,description_fr,description_en,facts,categories(slug),photos!inner(id)')
      .eq('status', 'published').eq('photos.moderation', 'accepted')
      .limit(300)
    if (error) throw error
    type Row = Omit<SearchResult, 'category_slug' | 'distance_m'> & { description_fr: string | null; description_en: string | null; facts: { story_fr?: string | null; story_en?: string | null } | null; categories: { slug: string } | null }
    return (data as unknown as Row[])
      .map(({ description_fr, description_en, facts, categories, ...r }): StoryPlace | null => {
        // Le récit vérifié (faits à deux sources) passe avant la description de la fiche.
        const fr = facts?.story_fr ?? (hasStory(description_fr) ? description_fr : null)
        const en = facts?.story_en ?? (hasStory(description_en) ? description_en : null)
        return fr ? { ...(r as Omit<SearchResult, 'category_slug' | 'distance_m'>), category_slug: categories?.slug ?? '', distance_m: null, story_fr: fr, story_en: en } : null
      })
      .filter((x): x is StoryPlace => x !== null)
  })
}

export interface ShowcasePlace {
  id: string; slug: string; name: string; commune: string | null; category_slug: string
  tagline_fr: string | null; tagline_en: string | null; kicker_fr: string | null; kicker_en: string | null; image: string | null; image_pos: string | null; credit: string | null
}

/** Vitrine de l'accueil : lieux emblématiques choisis et ordonnés par l'équipe (featured_rank), avec accroche et visuel (Wikimedia libre de droits ou photo approuvée de l'appli). */
export async function listShowcase(): Promise<Loaded<ShowcasePlace[]>> {
  if (useDemo()) return { data: [], stale: false }
  const sb = requireSupabase()
  return withCache('showcase', async () => {
    const { data, error } = await sb
      .from('establishments')
      .select('id,slug,name,commune,featured_rank,featured_tagline_fr,featured_tagline_en,featured_image,featured_credit,featured_kicker_fr,featured_kicker_en,featured_image_pos,categories(slug)')
      .not('featured_rank', 'is', null).eq('status', 'published').order('featured_rank').limit(12)
    if (error) throw error
    type Row = { id: string; slug: string; name: string; commune: string | null; featured_tagline_fr: string | null; featured_tagline_en: string | null; featured_image: string | null; featured_credit: string | null; featured_kicker_fr: string | null; featured_kicker_en: string | null; featured_image_pos: string | null; categories: { slug: string } | null }
    return (data as unknown as Row[]).map((r) => ({
      id: r.id, slug: r.slug, name: r.name, commune: r.commune, category_slug: r.categories?.slug ?? '',
      tagline_fr: r.featured_tagline_fr, tagline_en: r.featured_tagline_en, kicker_fr: r.featured_kicker_fr, kicker_en: r.featured_kicker_en,
      image: r.featured_image, image_pos: r.featured_image_pos, credit: r.featured_credit,
    }))
  })
}

/** Communes : référentiel en base ; sans serveur, la liste officielle embarquée sert de repli. */
export async function listCommunes(): Promise<Loaded<Commune[]>> {
  const sb = supabase
  if (!sb) {
    return { data: COMMUNES.map((c) => ({ id: c.name, slug: c.name, name: c.name, department: c.department })), stale: false }
  }
  return withCache('communes', async () => {
    const { data, error } = await sb.from('communes').select('id,slug,name,department').order('department').order('name')
    if (error) throw error
    return data as Commune[]
  })
}

/** Quartiers (lieux-dits OSM + quartiers cités dans les fiches), avec leur commune quand elle est établie. */
export async function listQuartiers(): Promise<Loaded<Quartier[]>> {
  const sb = supabase
  if (!sb) return { data: [], stale: false }
  return withCache('quartiers-all', async () => {
    // Le serveur renvoie au plus 1 000 lignes par requête : on lit le référentiel (≈1 500 quartiers) par pages.
    const all: Quartier[] = []
    for (let from = 0; from < 5000; from += 1000) {
      const { data, error } = await sb.from('quartiers').select('name,commune,lat,lng').order('name').range(from, from + 999)
      if (error) throw error
      all.push(...(data as Quartier[]))
      if (!data || data.length < 1000) break
    }
    return all
  }, { shareMs: 300_000, diskMs: 24 * 3600_000 })
}

export interface Reflexes { fr: [string, string][]; en: [string, string][] }

/** « Bons réflexes avant de partir » : 2 conseils calculés côté base à partir des seules données de la fiche. */
export async function getReflexes(id: string): Promise<Reflexes | null> {
  if (useDemo() || !supabase) return null
  const { data, error } = await supabase.rpc('establishment_reflexes', { p_id: id })
  if (error) return null
  return (data as Reflexes | null) ?? null
}

/** Centre d'activité de chaque commune : repli quand le quartier choisi n'a pas encore de coordonnées. */
export async function listCommunePoints(): Promise<Loaded<{ commune: string; lat: number; lng: number }[]>> {
  const sb = supabase
  if (!sb) return { data: [], stale: false }
  return withCache('commune-points', async () => {
    const { data, error } = await sb.from('commune_points').select('commune,lat,lng')
    if (error) throw error
    return data as { commune: string; lat: number; lng: number }[]
  }, { shareMs: 300_000, diskMs: 24 * 3600_000 })
}

/** Numéros d'urgence publiés : toujours accompagnés de leur source et de leur date de consultation. */
export async function listEmergencyNumbers(): Promise<Loaded<EmergencyNumber[]>> {
  if (useDemo()) return { data: [], stale: false }
  const sb = requireSupabase()
  return withCache('emergency', async () => {
    const { data, error } = await sb
      .from('emergency_numbers')
      .select('id,slug,number,label_fr,label_en,note_fr,note_en,source_name,source_url,consulted_on,sort_order')
      .eq('published', true).order('sort_order')
    if (error) throw error
    return data as EmergencyNumber[]
  })
}

export async function listTips(): Promise<Loaded<Tip[]>> {
  if (useDemo()) return { data: DEMO_TIPS, stale: false }
  const sb = requireSupabase()
  return withCache('tips', async () => {
    const { data, error } = await sb.from('tips').select('*').eq('published', true).order('topic')
    if (error) throw error
    return data as Tip[]
  })
}

/** Le bucket est privé : on obtient des liens signés à durée limitée (valables selon les règles d'accès côté serveur). */
/** Photos libres de droits hébergées par Wikimedia Commons : affichées directement (aucune autre origine externe n'est acceptée). */
export function isFreeLicensePhoto(path: string): boolean {
  return /^https:\/\/((upload|thumb|commons)\.wikimedia\.org|live\.staticflickr\.com)\//.test(path) || isBrandAsset(path)
}

/** Logos de marque servis par l'appli elle-même (dossier public/brand), affichés directement. */
export function isBrandAsset(path: string): boolean {
  return /^\/brand\/[a-z0-9-]+\.(webp|png|jpe?g|svg)(#.*)?$/.test(path)
}

/**
 * Une même image peut servir de visuel à plusieurs fiches (ex. visuel de marque d'une banque) :
 * le chemin enregistré porte alors un suffixe « #… » qui le rend unique ; le fichier réel est la partie avant « # ».
 */
export function storageKey(path: string): string {
  return path.split('#')[0]
}

export async function signPhotoUrls(paths: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  const own = paths.filter((p) => { if (isFreeLicensePhoto(p)) { out[p] = p; return false } return true })
  if (!supabase || own.length === 0) return out
  const keys = [...new Set(own.map(storageKey))]
  const { data, error } = await supabase.storage.from('establishment-photos').createSignedUrls(keys, 3600)
  if (error || !data) return out
  const signed: Record<string, string> = {}
  for (const d of data) if (d.path && d.signedUrl) signed[d.path] = d.signedUrl
  for (const p of own) { const u = signed[storageKey(p)]; if (u) out[p] = u }
  return out
}

// --- Favoris ---------------------------------------------------------------
export async function listFavoriteIds(): Promise<string[]> {
  const sb = requireSupabase()
  const { data, error } = await sb.from('favorites').select('establishment_id')
  if (error) throw error
  return (data ?? []).map((r: { establishment_id: string }) => r.establishment_id)
}

export async function listFavorites(): Promise<Loaded<SearchResult[]>> {
  const sb = requireSupabase()
  return withCache('favorites', async () => {
    const { data, error } = await sb
      .from('favorites')
      .select('establishments(id,slug,name,commune,neighborhood,address,lat,lng,phone,verification,trust,price_min,price_max,price_as_of,updated_at,categories(slug))')
      .order('created_at', { ascending: false })
    if (error) throw error
    type Row = { establishments: (Omit<SearchResult, 'category_slug' | 'distance_m'> & { categories: { slug: string } | null }) | null }
    return (data as unknown as Row[])
      .map((r) => r.establishments).filter((e): e is NonNullable<Row['establishments']> => e != null)
      .map((e) => ({ ...e, category_slug: e.categories?.slug ?? '', distance_m: null }))
  })
}

/** Fiches publiées par identifiants (favoris d'un visiteur sans compte). */
export async function listByIds(ids: string[]): Promise<SearchResult[]> {
  if (!ids.length) return []
  const sb = requireSupabase()
  const { data, error } = await sb.from('establishments')
    .select('id,slug,name,commune,neighborhood,address,lat,lng,phone,verification,trust,price_min,price_max,price_as_of,updated_at,categories(slug)')
    .in('id', ids.slice(0, 200)).eq('status', 'published')
  if (error) throw error
  type Row = Omit<SearchResult, 'category_slug' | 'distance_m'> & { categories: { slug: string } | null }
  const order = new Map(ids.map((id, i) => [id, i]))
  return (data as unknown as Row[]).map((e) => ({ ...e, category_slug: e.categories?.slug ?? '', distance_m: null }))
    .sort((a, b) => (order.get(b.id) ?? 0) - (order.get(a.id) ?? 0))
}

export async function setFavorite(establishmentId: string, userId: string, on: boolean): Promise<void> {
  const sb = requireSupabase()
  const q = on
    ? sb.from('favorites').upsert({ user_id: userId, establishment_id: establishmentId })
    : sb.from('favorites').delete().eq('user_id', userId).eq('establishment_id', establishmentId)
  const { error } = await q
  if (error) throw error
}

// --- Signalements et contributions ---------------------------------------------
export async function createReport(input: { establishmentId: string | null; userId: string; type: ReportRow['type']; message: string }): Promise<void> {
  const { error } = await requireSupabase().from('reports').insert({
    establishment_id: input.establishmentId, reporter_id: input.userId, type: input.type, message: input.message,
  })
  if (error) throw error
}

export async function listMyReports(): Promise<ReportRow[]> {
  const { data, error } = await requireSupabase().from('reports').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data as ReportRow[]
}

export async function createProposal(input: { establishmentId: string | null; userId: string; payload: Record<string, unknown> }): Promise<void> {
  const { error } = await requireSupabase().from('edit_proposals').insert({
    establishment_id: input.establishmentId, proposer_id: input.userId, payload: input.payload,
  })
  if (error) throw error
}

/** Signalement sans compte : limité côté base (5 par appareil et par jour). */
export async function reportAnonymous(input: { establishmentId: string; type: ReportRow['type']; message: string; anonId: string }): Promise<void> {
  const { error } = await requireSupabase().rpc('report_anonymous', { p_est: input.establishmentId, p_type: input.type, p_message: input.message, p_anon: input.anonId })
  if (error) throw new Error(error.message)
}

export interface ProposalRow {
  id: string
  establishment_id: string | null
  payload: Record<string, unknown>
  status: 'open' | 'in_review' | 'accepted' | 'rejected'
  review_note: string | null
  created_at: string
}

export async function listMyProposals(): Promise<ProposalRow[]> {
  const { data, error } = await requireSupabase().from('edit_proposals').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data as ProposalRow[]
}

// --- Espace professionnel -----------------------------------------------------------
export async function listTiers(): Promise<ProTierRow[]> {
  const { data, error } = await requireSupabase().from('pro_tiers').select('*').order('price_xof')
  if (error) throw error
  return data as ProTierRow[]
}

export async function listMyEstablishments(userId: string): Promise<{ id: string; slug: string; name: string; status: string; verification: string }[]> {
  const { data, error } = await requireSupabase()
    .from('establishments').select('id,slug,name,status,verification').eq('owner_id', userId).order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function listMyProAccounts(): Promise<ProAccountRow[]> {
  const { data, error } = await requireSupabase().from('pro_accounts').select('*')
  if (error) throw error
  return data as ProAccountRow[]
}

export async function createProAccount(userId: string, establishmentId: string, tier: ProAccountRow['tier']): Promise<void> {
  const { error } = await requireSupabase().from('pro_accounts').insert({ owner_id: userId, establishment_id: establishmentId, tier })
  if (error) throw error
}

/**
 * Démarre un paiement via l'Edge Function `create-payment` : le MONTANT est calculé côté serveur.
 * Le client n'envoie que le compte pro, le prestataire souhaité et une clé d'idempotence.
 */
export async function startPayment(proAccountId: string, provider: string, idempotencyKey: string): Promise<{ checkoutUrl: string | null; paymentId: string; mode: 'test' | 'live' }> {
  const { data, error } = await requireSupabase().functions.invoke('create-payment', {
    body: { proAccountId, provider, idempotencyKey },
  })
  if (error) throw error
  return data as { checkoutUrl: string | null; paymentId: string; mode: 'test' | 'live' }
}

export interface PaymentRow {
  id: string
  provider: string
  amount_xof: number
  status: 'pending' | 'succeeded' | 'failed' | 'cancelled'
  mode: 'test' | 'live'
  created_at: string
}

export async function listMyPayments(): Promise<PaymentRow[]> {
  const { data, error } = await requireSupabase()
    .from('payments').select('id,provider,amount_xof,status,mode,created_at').order('created_at', { ascending: false })
  if (error) throw error
  return data as PaymentRow[]
}

export async function uploadPhoto(userId: string, establishmentId: string, file: File, alt: string, opts: { caption?: string; source?: string } = {}): Promise<void> {
  const sb = requireSupabase()
  const img = await prepareImage(file) // contrôle du type réel, redimensionnement, suppression de l'EXIF
  const path = `${userId}/${crypto.randomUUID()}.${img.ext}`
  const up = await sb.storage.from('establishment-photos').upload(path, img.blob, { contentType: img.type, upsert: false })
  if (up.error) throw up.error
  const { error } = await sb.from('photos').insert({
    establishment_id: establishmentId, storage_path: path, alt_text: alt || null, uploaded_by: userId,
    caption: opts.caption?.trim() || null, source: opts.source?.trim() || null,
  })
  if (error) { await sb.storage.from('establishment-photos').remove([path]); throw error }
}

export interface ModPhoto {
  id: string; establishment_id: string; storage_path: string; alt_text: string | null; caption: string | null
  uploaded_by: string | null; moderation: 'open' | 'in_review' | 'accepted' | 'rejected'; created_at: string
  is_primary: boolean; position: number; source: string | null; moderation_note: string | null; moderated_at: string | null
  establishments: { name: string; slug: string } | null
}

export async function listPhotosForModeration(status: ModPhoto['moderation']): Promise<ModPhoto[]> {
  const { data, error } = await requireSupabase().from('photos')
    .select('id,establishment_id,storage_path,alt_text,caption,uploaded_by,moderation,created_at,is_primary,position,source,moderation_note,moderated_at,establishments(name,slug)')
    .eq('moderation', status).order('created_at', { ascending: status === 'open' }).limit(50)
  if (error) throw error
  return data as unknown as ModPhoto[]
}

export async function moderatePhoto(id: string, patch: Partial<Pick<ModPhoto, 'moderation' | 'caption' | 'position' | 'is_primary' | 'moderation_note'>>): Promise<void> {
  const { error } = await requireSupabase().from('photos').update(patch).eq('id', id)
  if (error) throw error
}

export async function deletePhoto(p: Pick<ModPhoto, 'id' | 'storage_path'>): Promise<void> {
  const sb = requireSupabase()
  const { error } = await sb.from('photos').delete().eq('id', p.id)
  if (error) throw error
  if (isFreeLicensePhoto(p.storage_path)) return
  // Fichier partagé entre plusieurs fiches : on ne le supprime que si plus aucune fiche ne l'utilise.
  const key = storageKey(p.storage_path)
  const { count } = await sb.from('photos').select('id', { count: 'exact', head: true }).or(`storage_path.eq.${key},storage_path.like.${key}#*`)
  if (!count) await sb.storage.from('establishment-photos').remove([key])
}

// --- Administration (toutes ces lectures/écritures sont protégées par RLS côté serveur) ---------------
export interface AdminReport extends ReportRow { reporter_id: string | null; anon_id?: string | null }
export async function adminListReports(): Promise<AdminReport[]> {
  const { data, error } = await requireSupabase().from('reports').select('*').in('status', ['open', 'in_review']).order('created_at')
  if (error) throw error
  return data as AdminReport[]
}
export async function adminResolveReport(id: string, status: 'accepted' | 'rejected' | 'in_review', note: string, staffId: string): Promise<void> {
  const { error } = await requireSupabase().from('reports').update({ status, resolution_note: note || null, resolved_by: staffId }).eq('id', id)
  if (error) throw error
}
export async function adminListProposals(): Promise<(ProposalRow & { proposer_id: string })[]> {
  const { data, error } = await requireSupabase().from('edit_proposals').select('*').in('status', ['open', 'in_review']).order('created_at')
  if (error) throw error
  return data as (ProposalRow & { proposer_id: string })[]
}
export async function adminApproveProposal(id: string, note: string): Promise<void> {
  const { error } = await requireSupabase().rpc('approve_edit_proposal', { proposal_id: id, note: note || null })
  if (error) throw error
}
export async function adminRejectProposal(id: string, note: string, staffId: string): Promise<void> {
  const { error } = await requireSupabase().from('edit_proposals')
    .update({ status: 'rejected', review_note: note || null, reviewed_by: staffId, reviewed_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}
export async function adminListEstablishments(filter: 'draft' | 'unverified' | 'all'): Promise<{ id: string; slug: string; name: string; status: string; verification: string; commune: string | null; updated_at: string; source_id: string | null }[]> {
  let q = requireSupabase().from('establishments').select('id,slug,name,status,verification,commune,updated_at,source_id').order('updated_at', { ascending: false }).limit(100)
  if (filter === 'draft') q = q.eq('status', 'draft')
  if (filter === 'unverified') q = q.eq('verification', 'unverified').eq('status', 'published')
  const { data, error } = await q
  if (error) throw error
  return data ?? []
}
export type ValidationRow = { id: string; slug: string; name: string; category_slug: string; category_name: string; commune: string | null; neighborhood: string | null; address: string | null; phone: string | null; website: string | null; lat: number | null; lng: number | null; source_id: string | null; updated_at: string; score: number; total: number }
export async function adminValidationQueue(p: { cat?: string; commune?: string; q?: string; page?: number; pageSize?: number }): Promise<ValidationRow[]> {
  const size = p.pageSize ?? 25
  const { data, error } = await requireSupabase().rpc('admin_validation_queue', { p_cat: p.cat || null, p_commune: p.commune || null, p_q: p.q || null, p_limit: size, p_offset: (p.page ?? 0) * size })
  if (error) throw error
  return (data ?? []) as ValidationRow[]
}
export async function adminVerifyMany(ids: string[], sourceId: string): Promise<number> {
  const { data, error } = await requireSupabase().rpc('admin_verify_many', { est_ids: ids, src_id: sourceId })
  if (error) throw error
  return Number(data ?? 0)
}
export async function adminSetStatus(id: string, status: 'draft' | 'published' | 'archived' | 'closed'): Promise<void> {
  const { error } = await requireSupabase().from('establishments').update({ status }).eq('id', id)
  if (error) throw error
}
export async function adminSetFeatured(id: string, featured: boolean): Promise<void> {
  const { error } = await requireSupabase().from('establishments').update({ featured }).eq('id', id)
  if (error) throw error
}
export async function adminVerify(id: string, sourceId: string): Promise<void> {
  const { error } = await requireSupabase().rpc('verify_establishment', { est_id: id, src_id: sourceId })
  if (error) throw error
}
export async function adminListSources(): Promise<{ id: string; name: string; trust_level: number }[]> {
  const { data, error } = await requireSupabase().from('sources').select('id,name,trust_level').order('name')
  if (error) throw error
  return data ?? []
}
export async function adminListPayments(): Promise<(PaymentRow & { user_id: string })[]> {
  const { data, error } = await requireSupabase().from('payments').select('id,provider,amount_xof,status,mode,created_at,user_id').order('created_at', { ascending: false }).limit(100)
  if (error) throw error
  return data as (PaymentRow & { user_id: string })[]
}
export async function adminListAudit(): Promise<{ id: number; actor_id: string | null; action: string; entity: string; entity_id: string | null; at: string }[]> {
  const { data, error } = await requireSupabase().from('audit_log').select('id,actor_id,action,entity,entity_id,at').order('at', { ascending: false }).limit(100)
  if (error) throw error
  return data ?? []
}
export async function adminListProAccounts(): Promise<{ id: string; establishment_id: string; owner_id: string | null; tier: string; status: string; created_at: string; establishments: { name: string } | null }[]> {
  const { data, error } = await requireSupabase().from('pro_accounts')
    .select('id,establishment_id,owner_id,tier,status,created_at,establishments(name)').in('status', ['pending_review', 'pending_payment']).order('created_at')
  if (error) throw error
  return (data ?? []) as unknown as { id: string; establishment_id: string; owner_id: string | null; tier: string; status: string; created_at: string; establishments: { name: string } | null }[]
}
export async function adminApproveProAccount(id: string, note: string): Promise<void> {
  const { error } = await requireSupabase().rpc('approve_pro_account', { p_account: id, p_note: note || null })
  if (error) throw error
}
export async function adminRejectProAccount(id: string, note: string): Promise<void> {
  const { error } = await requireSupabase().rpc('reject_pro_account', { p_account: id, p_note: note || null })
  if (error) throw error
}
export async function adminListRoles(): Promise<{ user_id: string; role: string }[]> {
  const { data, error } = await requireSupabase().from('user_roles').select('user_id,role').neq('role', 'user').order('role')
  if (error) throw error
  return data ?? []
}
export async function adminGrantRole(userId: string, role: 'moderator' | 'admin' | 'pro'): Promise<void> {
  const { error } = await requireSupabase().from('user_roles').insert({ user_id: userId, role })
  if (error) throw error
}
export async function adminRevokeRole(userId: string, role: string): Promise<void> {
  const { error } = await requireSupabase().from('user_roles').delete().eq('user_id', userId).eq('role', role)
  if (error) throw error
}
export async function adminStats(): Promise<{ published: number; drafts: number; verified: number; openReports: number; openProposals: number }> {
  const sb = requireSupabase()
  const head = (t: string) => sb.from(t).select('*', { count: 'exact', head: true })
  const [pub, dr, ver, rep, pro] = await Promise.all([
    head('establishments').eq('status', 'published'),
    head('establishments').eq('status', 'draft'),
    head('establishments').eq('verification', 'verified'),
    head('reports').in('status', ['open', 'in_review']),
    head('edit_proposals').in('status', ['open', 'in_review']),
  ])
  return {
    published: pub.count ?? 0, drafts: dr.count ?? 0, verified: ver.count ?? 0,
    openReports: rep.count ?? 0, openProposals: pro.count ?? 0,
  }
}
export async function adminQuality(): Promise<{ id: string; name: string; missing: string[] }[]> {
  const { data, error } = await requireSupabase().from('establishments')
    .select('id,name,address,phone,lat,lng,commune,source_id').eq('status', 'published').limit(500)
  if (error) throw error
  type R = { id: string; name: string; address: string | null; phone: string | null; lat: number | null; commune: string | null; source_id: string | null }
  return (data as R[]).map((e) => ({
    id: e.id, name: e.name,
    missing: [!e.address && 'address', !e.phone && 'phone', e.lat == null && 'coordinates', !e.commune && 'commune', !e.source_id && 'source'].filter(Boolean) as string[],
  })).filter((e) => e.missing.length > 0)
}

// --- Fiches du professionnel (écriture directe par le propriétaire, RLS + trigger de protection) ----------
import { slugify } from './format'
import type { EstablishmentInput } from './validate'

export async function createMyEstablishment(value: Partial<EstablishmentInput>): Promise<{ id: string; slug: string }> {
  const slug = `${slugify(String(value.name ?? 'fiche'))}-${Math.random().toString(36).slice(2, 6)}`
  const { data, error } = await requireSupabase().from('establishments').insert({ ...value, slug }).select('id,slug').single()
  if (error) throw error
  return data as { id: string; slug: string }
}

export async function updateMyEstablishment(id: string, value: Partial<EstablishmentInput>): Promise<void> {
  // Les champs absents sont explicitement remis à null : le propriétaire peut retirer une information.
  const keys: (keyof EstablishmentInput)[] = ['name', 'address', 'neighborhood', 'commune', 'phone', 'whatsapp', 'website', 'description_fr', 'description_en', 'lat', 'lng']
  const patch = Object.fromEntries(keys.map((k) => [k, value[k] ?? null]))
  if (patch.name == null) delete patch.name
  const { error } = await requireSupabase().from('establishments').update(patch).eq('id', id)
  if (error) throw error
}

export async function getMyEstablishment(id: string): Promise<EstablishmentDetail | null> {
  const { data, error } = await requireSupabase().from('establishments').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data as EstablishmentDetail | null
}

/** Prestataires de paiement réellement configurés côté déploiement (liste séparée par des virgules). */
export const configuredProviders: string[] = ((import.meta.env.VITE_PAYMENT_PROVIDERS as string | undefined) ?? '')
  .split(',').map((s) => s.trim()).filter(Boolean)

/** Export CSV : uniquement les données publiques (fiches publiées), par pages de 50. */
export async function searchAll(max = 1000): Promise<SearchResult[]> {
  const out: SearchResult[] = []
  for (let page = 0; out.length < max; page++) {
    const r = await searchEstablishments({ page, pageSize: 50 })
    out.push(...r.data)
    if (r.data.length < 50) break
  }
  return out
}

/** Export des fiches publiées : champs publics uniquement (aucune donnée personnelle ni de paiement). */
export async function adminExportPublished(): Promise<Record<string, unknown>[]> {
  const sb = requireSupabase()
  const out: Record<string, unknown>[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('establishments')
      .select('slug,name,subcategory,address,neighborhood,commune,lat,lng,phone,whatsapp,website,price_min,price_max,price_as_of,verification,verified_at,source_checked_on,updated_at,categories(slug)')
      .eq('status', 'published').order('slug').range(from, from + 999)
    if (error) throw error
    out.push(...(data as unknown as Record<string, unknown>[]))
    if (!data || data.length < 1000) break
  }
  return out
}

export interface DeletedRow { id: number; deleted_at: string; name: string | null; slug: string | null; verification: string | null; category: string | null }
export async function adminListDeleted(): Promise<DeletedRow[]> {
  const { data, error } = await requireSupabase().rpc('admin_list_deleted')
  if (error) throw error
  return (data ?? []) as DeletedRow[]
}
export async function adminRestoreDeleted(id: number): Promise<string> {
  const { data, error } = await requireSupabase().rpc('admin_restore_deleted', { p_id: id })
  if (error) throw error
  return String(data)
}
export async function adminExportGeo(cat: string | null): Promise<Record<string, unknown>[]> {
  const { data, error } = await requireSupabase().rpc('admin_export_geo', { p_cat: cat })
  if (error) throw error
  return (data ?? []) as Record<string, unknown>[]
}
