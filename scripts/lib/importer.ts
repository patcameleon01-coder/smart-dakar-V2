// Logique pure d'import : parsing CSV/JSON, validation ligne par ligne, détection de doublons, rapport.
// Règle : aucune donnée n'est inventée. Une valeur invalide REJETTE la ligne ; elle n'est jamais « corrigée » au hasard.
// Les lignes importées sont toujours créées en brouillon et non vérifiées (la publication reste une décision humaine).
import { isKnownCommune } from '../../src/lib/communes'
import { isValidSnPhone } from '../../src/lib/format'
import { SN_BOUNDS } from '../../src/lib/validate'

export interface RawRow { [column: string]: string | undefined }

export interface RowResult {
  /** Numéro de ligne dans le fichier (1 = en-têtes, 2 = première donnée). */
  line: number
  row: RawRow
  errors: string[]
  warnings: string[]
}

export interface Summary {
  total: number
  valid: number
  rejected: number
  duplicates: number
  withWarnings: number
}

export const norm = (s: string | null | undefined): string =>
  (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/** Valeurs vides ou marqueurs « à vérifier » => null (jamais une donnée inventée). */
export const blank = (v: string | undefined | null): string | null => {
  const t = (v ?? '').trim()
  return t === '' || /^(null|n\/a|à_vérifier|a_verifier|non renseigné)$/i.test(t) ? null : t
}

/** CSV simple : guillemets, virgules et sauts de ligne dans les champs, lignes vides ignorées. */
export function parseCsv(text: string): RawRow[] {
  const rows: string[][] = []
  let cur: string[] = [], field = '', q = false
  const src = text.replace(/^﻿/, '')
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (q) {
      if (c === '"') { if (src[i + 1] === '"') { field += '"'; i++ } else q = false } else field += c
    } else if (c === '"') q = true
    else if (c === ',') { cur.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      cur.push(field); field = ''
      if (cur.some((x) => x.trim() !== '')) rows.push(cur)
      cur = []
    } else field += c
  }
  if (field !== '' || cur.length) { cur.push(field); if (cur.some((x) => x.trim() !== '')) rows.push(cur) }
  const [head, ...body] = rows
  if (!head) return []
  const cols = head.map((h) => h.trim())
  return body.map((r) => Object.fromEntries(cols.map((c, i) => [c, r[i]])))
}

/** Accepte .json (tableau d'objets) ou CSV. Les valeurs JSON sont converties en texte. */
export function parseInput(filename: string, text: string): RawRow[] {
  if (!/\.json$/i.test(filename)) return parseCsv(text)
  const data: unknown = JSON.parse(text)
  if (!Array.isArray(data)) throw new Error('Le JSON doit être un tableau d’objets')
  return data.map((o) => {
    if (o === null || typeof o !== 'object' || Array.isArray(o)) throw new Error('Chaque élément du JSON doit être un objet')
    return Object.fromEntries(Object.entries(o as Record<string, unknown>).map(([k, v]) => [k, v == null ? undefined : String(v)]))
  })
}

/** Même clé que l'index unique en base : nom + commune + adresse normalisés. */
export function dedupeKey(row: RawRow): string {
  return [norm(row.name), norm(row.commune), norm(row.address)].join('|')
}

const num = (v: string | null): number => Number((v ?? '').replace(',', '.'))

export function validateRows(rows: RawRow[], validCategories?: Set<string>, now = new Date()): RowResult[] {
  const seen = new Map<string, number>()
  return rows.map((row, idx) => {
    const line = idx + 2
    const errors: string[] = []
    const warnings: string[] = []

    const name = blank(row.name)
    if (!name) errors.push('nom manquant')
    else if (name.length < 2 || name.length > 160) errors.push('nom invalide (2 à 160 caractères)')

    const cat = blank(row.category_slug)
    if (!cat) errors.push('category_slug obligatoire')
    else if (validCategories && !validCategories.has(cat)) errors.push(`catégorie inconnue : ${cat}`)

    if (!blank(row.source_name)) errors.push('source_name obligatoire : aucune fiche sans provenance')

    const latRaw = blank(row.lat), lngRaw = blank(row.lng)
    if ((latRaw === null) !== (lngRaw === null)) errors.push('lat et lng doivent être fournis ensemble')
    else if (latRaw !== null) {
      const lat = num(latRaw), lng = num(lngRaw)
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) errors.push(`coordonnées non numériques : ${latRaw}, ${lngRaw}`)
      else if (lat < SN_BOUNDS.latMin || lat > SN_BOUNDS.latMax || lng < SN_BOUNDS.lngMin || lng > SN_BOUNDS.lngMax) {
        errors.push(`coordonnées hors du Sénégal : ${latRaw}, ${lngRaw}`)
      }
    }

    for (const f of ['phone', 'whatsapp'] as const) {
      const v = blank(row[f])
      if (v && !isValidSnPhone(v)) errors.push(`${f} invalide : ${v}`)
    }
    const web = blank(row.website)
    if (web && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(web)) errors.push(`website invalide : ${web}`)

    const pMin = blank(row.price_min), pMax = blank(row.price_max), pDate = blank(row.price_as_of)
    if (pMin !== null || pMax !== null) {
      const a = pMin === null ? null : num(pMin), b = pMax === null ? null : num(pMax)
      if ((a !== null && (!Number.isFinite(a) || a < 0)) || (b !== null && (!Number.isFinite(b) || b < 0))) errors.push('prix invalide')
      else if (a !== null && b !== null && b < a) errors.push('price_max inférieur à price_min')
      if (pDate === null) errors.push('un prix exige une date (price_as_of) : aucun tarif sans date')
    }
    for (const [f, v] of [['price_as_of', pDate], ['source_consulted_on', blank(row.source_consulted_on)]] as const) {
      if (v === null) continue
      const d = new Date(v)
      if (Number.isNaN(d.getTime())) errors.push(`${f} : date invalide (${v})`)
      else if (d.getTime() > now.getTime() + 86_400_000) errors.push(`${f} : date dans le futur (${v})`)
    }
    if (!blank(row.source_consulted_on)) warnings.push('source_consulted_on non renseigné')

    for (const [f, label] of [['address', 'adresse'], ['phone', 'téléphone'], ['commune', 'commune']] as const) {
      if (!blank(row[f])) warnings.push(`${label} non renseigné`)
    }
    if (latRaw === null) warnings.push('coordonnées non renseignées')
    const communeRaw = blank(row.commune)
    if (communeRaw && !isKnownCommune(communeRaw)) warnings.push(`commune « ${communeRaw} » absente du référentiel officiel`)

    if (name) {
      const key = dedupeKey(row)
      const first = seen.get(key)
      if (first !== undefined) errors.push(`doublon de la ligne ${first}`)
      else seen.set(key, line)
    }
    return { line, row, errors, warnings }
  })
}

export function summarize(results: RowResult[]): Summary {
  const rejected = results.filter((r) => r.errors.length > 0)
  return {
    total: results.length,
    valid: results.length - rejected.length,
    rejected: rejected.length,
    duplicates: rejected.filter((r) => r.errors.some((e) => e.startsWith('doublon'))).length,
    withWarnings: results.filter((r) => r.errors.length === 0 && r.warnings.length > 0).length,
  }
}

export function slugFrom(name: string): string {
  return norm(name).replace(/ /g, '-')
}

/** Ligne prête pour la table establishments : toujours brouillon et NON vérifiée. */
export function toDbRow(row: RawRow, categoryId: string, sourceId: string, publish = false) {
  const lat = blank(row.lat), lng = blank(row.lng)
  const pMin = blank(row.price_min), pMax = blank(row.price_max)
  return {
    slug: `${slugFrom(blank(row.name) ?? 'fiche')}-${Math.random().toString(36).slice(2, 6)}`,
    name: blank(row.name) as string,
    category_id: categoryId,
    subcategory: blank(row.subcategory),
    description_fr: blank(row.description_fr),
    description_en: blank(row.description_en),
    address: blank(row.address),
    neighborhood: blank(row.neighborhood),
    commune: blank(row.commune),
    lat: lat === null ? null : num(lat),
    lng: lng === null ? null : num(lng),
    phone: blank(row.phone),
    whatsapp: blank(row.whatsapp),
    website: blank(row.website),
    price_min: pMin === null ? null : Math.round(num(pMin)),
    price_max: pMax === null ? (pMin === null ? null : Math.round(num(pMin))) : Math.round(num(pMax)),
    price_as_of: pMin === null ? null : blank(row.price_as_of),
    source_id: sourceId,
    source_checked_on: blank(row.source_consulted_on),
    status: publish ? ('published' as const) : ('draft' as const),
    verification: 'unverified' as const,
  }
}

export function formatReport(results: RowResult[]): string {
  const s = summarize(results)
  const lines = [
    `Lignes lues : ${s.total}`,
    `Valides : ${s.valid}`,
    `Rejetées : ${s.rejected} (dont doublons : ${s.duplicates})`,
    `Valides avec avertissements (fiches incomplètes) : ${s.withWarnings}`,
  ]
  for (const r of results) {
    for (const e of r.errors) lines.push(`  [erreur] ligne ${r.line} : ${e}`)
    if (r.errors.length === 0) for (const w of r.warnings) lines.push(`  [avertissement] ligne ${r.line} : ${w}`)
  }
  return lines.join('\n')
}
