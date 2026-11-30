/**
 * DONNÉES DE DÉMONSTRATION — activées uniquement par VITE_DEMO_DATA=true hors production.
 * Fiches fictives, clairement préfixées « [DÉMO] », sans coordonnées de contact réelles.
 * Elles ne doivent jamais être importées dans la base de production.
 */
import type { EstablishmentDetail, SearchResult, Tip } from './types'

interface DemoRow {
  slug: string; name: string; cat: string; commune: string; neighborhood: string
  lat: number; lng: number; phone?: string; featured?: boolean
}

const ROWS: DemoRow[] = [
  { slug: 'demo-pharmacie', name: '[DÉMO] Pharmacie exemple', cat: 'pharmacies', commune: 'Dakar-Plateau', neighborhood: 'Plateau', lat: 14.6697, lng: -17.4380, phone: '+221 77 000 00 00' },
  { slug: 'demo-banque', name: '[DÉMO] Agence bancaire exemple', cat: 'banques', commune: 'Dakar-Plateau', neighborhood: 'Plateau', lat: 14.6685, lng: -17.4310 },
  { slug: 'demo-restaurant', name: '[DÉMO] Restaurant exemple', cat: 'restaurants', commune: 'Ngor', neighborhood: 'Ngor', lat: 14.7500, lng: -17.5130, featured: true },
  { slug: 'demo-ecole', name: '[DÉMO] École exemple', cat: 'ecoles', commune: 'Pikine', neighborhood: 'Pikine', lat: 14.7550, lng: -17.3990 },
  { slug: 'demo-plage', name: '[DÉMO] Plage exemple', cat: 'plages', commune: 'Yoff', neighborhood: 'Yoff', lat: 14.7500, lng: -17.4950, featured: true },
]

const parentOf: Record<string, string> = {
  pharmacies: 'sante', banques: 'banque', restaurants: 'commerce', ecoles: 'education', plages: 'tourisme',
}

const NOW = new Date().toISOString()

export const DEMO_SEARCH: SearchResult[] = ROWS.map((r, i) => ({
  id: `demo-${i}`, slug: r.slug, name: r.name, category_slug: r.cat, commune: r.commune,
  neighborhood: r.neighborhood, address: null, lat: r.lat, lng: r.lng, phone: r.phone ?? null,
  verification: 'unverified', price_min: null, price_max: null, price_as_of: null,
  updated_at: NOW, distance_m: null,
}))

export function demoDetail(slug: string): EstablishmentDetail | null {
  const r = ROWS.find((x) => x.slug === slug)
  if (!r) return null
  const s = DEMO_SEARCH.find((x) => x.slug === slug)!
  return {
    id: s.id, slug: r.slug, name: r.name, category_id: parentOf[r.cat] ?? r.cat, subcategory: null,
    description_fr: 'Fiche fictive de démonstration. Aucune information réelle.',
    description_en: 'Fictional demo listing. No real information.',
    address: null, neighborhood: r.neighborhood, commune: r.commune, lat: r.lat, lng: r.lng,
    phone: r.phone ?? null, whatsapp: null, website: null, payment_methods: [], services: [],
    price_min: null, price_max: null, price_currency: 'XOF', price_as_of: null, status: 'published',
    featured: Boolean(r.featured), verification: 'unverified', verified_at: null, source_checked_on: null,
    updated_at: NOW, owner_id: null,
    categories: { slug: r.cat, name_fr: r.cat, name_en: r.cat, icon: 'map-pin' },
    sources: null, opening_hours: [], price_history: [], photos: [],
  }
}

export const DEMO_TIPS: Tip[] = [
  {
    id: 'demo-tip', slug: 'demo-conseil', topic: 'demo',
    title_fr: '[DÉMO] Conseil exemple', title_en: '[DEMO] Example tip',
    body_fr: 'Contenu fictif de démonstration.', body_en: 'Fictional demo content.',
    source_url: null, as_of: NOW.slice(0, 10),
  },
]
