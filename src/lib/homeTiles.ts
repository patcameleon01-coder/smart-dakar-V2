import { requireSupabase, supabase } from './supabase'
import { prepareImage } from './image'
import { withCache } from './cache'
import type { Loaded } from './types'

export interface HomeTile {
  id: string; label_fr: string; label_en: string | null; href: string
  image_url: string; image_credit: string | null; position: number; active: boolean
}

/** Vignettes par défaut (mêmes que la base) : servies hors connexion ou si la base ne répond pas. */
export const DEFAULT_MOBILITY_TILES: HomeTile[] = [
  { id: 'ter', label_fr: 'TER', label_en: 'TER', href: '/categorie/ter', position: 1, active: true,
    image_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Train_Express_R%C3%A9gional_de_Dakar.jpg/330px-Train_Express_R%C3%A9gional_de_Dakar.jpg',
    image_credit: 'Pamgueye — CC BY-SA 4.0 · Wikimedia Commons' },
  { id: 'brt', label_fr: 'BRT', label_en: 'BRT', href: '/categorie/brt', position: 2, active: true,
    image_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/Bus_Rapid_Transit.jpg/330px-Bus_Rapid_Transit.jpg',
    image_credit: 'Serigne20 — CC0 · Wikimedia Commons' },
  { id: 'ddd', label_fr: 'Dakar Dem Dikk', label_en: 'Dakar Dem Dikk', href: '/categorie/dakar-dem-dikk', position: 3, active: true,
    image_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4b/Bus_Dakar_Dem_Dikk_dans_les_rues_de_Dakar_au_S%C3%A9n%C3%A9gal_le_21_juillet_2021.jpg/330px-Bus_Dakar_Dem_Dikk_dans_les_rues_de_Dakar_au_S%C3%A9n%C3%A9gal_le_21_juillet_2021.jpg',
    image_credit: 'Martin a1999a — CC BY-SA 4.0 · Wikimedia Commons' },
  { id: 'aftu', label_fr: 'Minibus AFTU', label_en: 'AFTU minibuses', href: '/lignes', position: 4, active: true,
    image_url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Bus_AFTU_du_Senegal.jpg/330px-Bus_AFTU_du_Senegal.jpg',
    image_credit: 'MZ — CC BY-SA 4.0 · Wikimedia Commons' },
]

const COLS = 'id,label_fr,label_en,href,image_url,image_credit,position,active'

/** Vignettes actives de la rubrique Mobilité (accueil), avec cache hors connexion. */
export async function listMobilityTiles(): Promise<Loaded<HomeTile[]>> {
  if (!supabase) return { data: DEFAULT_MOBILITY_TILES, stale: false }
  return withCache('home-tiles-mobility', async () => {
    const { data, error } = await requireSupabase().from('home_tiles').select(COLS)
      .eq('section', 'mobility').eq('active', true).order('position').order('created_at')
    if (error) throw error
    return data as HomeTile[]
  })
}

/** Administration : toutes les vignettes, actives ou masquées. */
export async function listAllMobilityTiles(): Promise<HomeTile[]> {
  const { data, error } = await requireSupabase().from('home_tiles').select(COLS)
    .eq('section', 'mobility').order('position').order('created_at')
  if (error) throw error
  return data as HomeTile[]
}

/** Envoie une image (contrôlée, redimensionnée, sans EXIF) et renvoie son adresse publique. */
export async function uploadTileImage(file: File): Promise<string> {
  const sb = requireSupabase()
  const img = await prepareImage(file)
  const path = `${crypto.randomUUID()}.${img.ext}`
  const up = await sb.storage.from('home-tiles').upload(path, img.blob, { contentType: img.type, upsert: false })
  if (up.error) throw up.error
  return sb.storage.from('home-tiles').getPublicUrl(path).data.publicUrl
}

async function removeStoredImage(url: string): Promise<void> {
  const m = url.match(/\/storage\/v1\/object\/public\/home-tiles\/(.+)$/)
  if (m) await requireSupabase().storage.from('home-tiles').remove([decodeURIComponent(m[1])])
}

export async function saveTile(t: Omit<HomeTile, 'id'> & { id?: string }, previousImage?: string): Promise<void> {
  const sb = requireSupabase()
  const row = { section: 'mobility', label_fr: t.label_fr.trim(), label_en: t.label_en?.trim() || null, href: t.href.trim(),
    image_url: t.image_url, image_credit: t.image_credit?.trim() || null, position: t.position, active: t.active, updated_at: new Date().toISOString() }
  const { error } = t.id ? await sb.from('home_tiles').update(row).eq('id', t.id) : await sb.from('home_tiles').insert(row)
  if (error) throw error
  if (previousImage && previousImage !== t.image_url) await removeStoredImage(previousImage).catch(() => undefined)
}

export async function deleteTile(t: HomeTile): Promise<void> {
  const { error } = await requireSupabase().from('home_tiles').delete().eq('id', t.id)
  if (error) throw error
  await removeStoredImage(t.image_url).catch(() => undefined)
}
