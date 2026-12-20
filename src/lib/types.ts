export type Lang = 'fr' | 'en'
export type Verification = 'unverified' | 'pending' | 'verified' | 'rejected'
export type ProTier = 'individual' | 'medium' | 'large'
export type Role = 'user' | 'pro' | 'moderator' | 'admin'

export interface Category {
  id: string
  slug: string
  parent_id: string | null
  icon: string
  sort_order: number
  name_fr: string
  name_en: string
}

export interface Quartier { name: string; commune: string | null; lat?: number | null; lng?: number | null }

export interface Commune {
  id: string
  slug: string
  name: string
  department: string
}

export interface EmergencyNumber {
  id: string
  slug: string
  number: string
  label_fr: string
  label_en: string
  note_fr: string | null
  note_en: string | null
  source_name: string
  source_url: string
  consulted_on: string
  sort_order: number
}

/** Ligne renvoyée par la fonction SQL search_establishments. */
export type Trust = 'verified' | 'community' | 'to_check'

export interface SearchResult {
  id: string
  slug: string
  name: string
  category_slug: string
  commune: string | null
  neighborhood: string | null
  address: string | null
  lat: number | null
  lng: number | null
  phone: string | null
  verification: Verification
  price_min: number | null
  price_max: number | null
  price_as_of: string | null
  updated_at: string
  distance_m: number | null
  total_count?: number
  /** Niveau de confiance calculé automatiquement (voir refresh_trust). */
  trust?: Trust
}

export interface Source {
  id: string
  name: string
  url: string | null
  trust_level: number
  consulted_on: string | null
}

export interface OpeningHour {
  id: string
  weekday: number
  opens: string
  closes: string
}

export interface PricePoint {
  id: string
  label: string
  amount: number
  currency: string
  observed_on: string
}

export interface Photo {
  id: string
  storage_path: string
  alt_text: string | null
  caption?: string | null
  is_primary?: boolean
  position?: number
  moderation?: 'open' | 'in_review' | 'accepted' | 'rejected'
}

/** Faits vérifiés (au moins deux sources concordantes) qui donnent du relief à une fiche. */
export interface PlaceFact { label: string; year?: number | null; value?: string | null }
export interface PlaceFacts {
  specialty_fr?: string | null
  specialty_en?: string | null
  story_fr?: string | null
  story_en?: string | null
  founded?: number | null
  standing_fr?: string | null   // place / classement au Sénégal
  standing_en?: string | null
  influence_fr?: string | null  // rayonnement, influence
  influence_en?: string | null
  awards?: PlaceFact[]
  results?: PlaceFact[]       // écoles : taux de réussite (BFEM, Bac, CFEE…) par année
  programs?: string[]         // universités : filières
  accreditations?: PlaceFact[] // agréments (ANAQ-Sup, ministère…)
  partners?: string[]          // établissements partenaires à l'étranger
  sources?: Array<{ label: string; url: string }>
  checked_on?: string | null
}

export interface EstablishmentDetail {
  facts?: PlaceFacts | null
  id: string
  slug: string
  name: string
  category_id: string
  subcategory: string | null
  description_fr: string | null
  featured_image?: string | null
  featured_credit?: string | null
  description_en: string | null
  address: string | null
  neighborhood: string | null
  commune: string | null
  lat: number | null
  lng: number | null
  phone: string | null
  phone_source?: string | null
  hours_source?: string | null
  whatsapp: string | null
  website: string | null
  email?: string | null
  payment_methods: string[]
  services: string[]
  /** Particularités sourcées (« à savoir avant d'y aller »). */
  highlights?: string[] | null
  /** Rue / quartier au point exact (géocodage inverse OSM) et repère connu le plus proche. */
  loc_street?: string | null
  loc_quarter?: string | null
  loc_district?: string | null
  loc_landmark?: string | null
  loc_landmark_m?: number | null
  highlights_source?: string | null
  price_min: number | null
  price_max: number | null
  price_currency: string
  price_as_of: string | null
  status: 'draft' | 'published' | 'archived' | 'closed'
  featured: boolean
  verification: Verification
  trust?: Trust
  trust_reason?: string | null
  geo_precision?: 'exact' | 'street'
  verified_at: string | null
  source_checked_on: string | null
  updated_at: string
  owner_id: string | null
  categories: Pick<Category, 'slug' | 'name_fr' | 'name_en' | 'icon'> | null
  sources: Source | null
  opening_hours: OpeningHour[]
  price_history: PricePoint[]
  photos: Photo[]
  /** Version réduite construite hors ligne (copie « autour de chez moi ») : horaires, photos et description absents. */
  offline_lite?: boolean
}

export interface Tip {
  id: string
  slug: string
  topic: string
  title_fr: string
  title_en: string
  body_fr: string
  body_en: string
  source_url: string | null
  as_of: string
}

export interface ReportRow {
  id: string
  establishment_id: string | null
  type: 'error' | 'closed' | 'duplicate' | 'fraud' | 'other'
  message: string
  status: 'open' | 'in_review' | 'accepted' | 'rejected'
  resolution_note: string | null
  created_at: string
}

export interface ProAccountRow {
  id: string
  establishment_id: string
  tier: ProTier
  status: 'pending_payment' | 'pending_review' | 'active' | 'suspended'
  activated_at: string | null
}

export interface ProTierRow {
  tier: ProTier
  price_xof: number
  label_fr: string
  label_en: string
}

export interface Loaded<T> {
  data: T
  /** true si les données viennent du cache local (hors ligne ou réseau en échec). */
  stale: boolean
  /** Horodatage (ms) de l'enregistrement dans le cache, si stale. */
  savedAt?: number
}
