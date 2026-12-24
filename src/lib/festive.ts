/**
 * Fêtes célébrées au Sénégal → message d'accueil du moment.
 * Fêtes musulmanes : calendrier Umm al-Qura du téléphone. Au Sénégal, la date officielle dépend de l'observation de la lune
 * et tombe le jour calculé ou le lendemain (vérifié sur 2026) : le vœu couvre donc trois jours et aucune date n'est affichée.
 */
export type FestiveId = 'newYear' | 'yearEnd' | 'christmas' | 'independence' | 'women' | 'labour' | 'easter' | 'ascension' | 'pentecost'
  | 'assumption' | 'allSaints' | 'ramadan' | 'korite' | 'tabaski' | 'tamkharit' | 'magal' | 'gamou'
export type FestiveArt = 'star' | 'crescent' | 'flag' | 'sun'
export interface Festive { id: FestiveId; phase: 'soon' | 'day'; art: FestiveArt; year: number; key: string }

const DAY = 86_400_000
const ART: Partial<Record<FestiveId, FestiveArt>> = {
  newYear: 'star', yearEnd: 'star', christmas: 'star', independence: 'flag',
  ramadan: 'crescent', korite: 'crescent', tabaski: 'crescent', tamkharit: 'crescent', magal: 'crescent', gamou: 'crescent',
}
/** « mois-jour » du calendrier hégirien. */
const HIJRI: Record<string, FestiveId> = { '9-1': 'ramadan', '10-1': 'korite', '12-10': 'tabaski', '1-10': 'tamkharit', '2-18': 'magal', '3-12': 'gamou' }

/** Dimanche de Pâques (calendrier grégorien), en millisecondes UTC. */
export function easter(y: number): number {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1)
}

let hijriFmt: Intl.DateTimeFormat | null | undefined
function hijri(ms: number): FestiveId | undefined {
  if (hijriFmt === undefined) {
    try {
      const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', timeZone: 'UTC' })
      hijriFmt = f.resolvedOptions().calendar === 'islamic-umalqura' ? f : null // vieux navigateur : pas de vœu plutôt qu'un vœu faux
    } catch { hijriFmt = null }
  }
  if (!hijriFmt) return undefined
  const p = hijriFmt.formatToParts(ms)
  const v = (t: string) => Number(p.find((x) => x.type === t)?.value)
  return HIJRI[`${v('month')}-${v('day')}`]
}

/** [fête, premier jour, durée en jours, jours d'annonce avant] */
function fixed(y: number): [FestiveId, number, number, number][] {
  const e = easter(y)
  return [
    ['newYear', Date.UTC(y, 0, 1), 31, 0] /* vœux et décor jusqu'au 31 janvier */,
    ['women', Date.UTC(y, 2, 8), 1, 0],
    ['easter', e, 2, 2],
    ['independence', Date.UTC(y, 3, 4), 1, 3],
    ['labour', Date.UTC(y, 4, 1), 1, 0],
    ['ascension', e + 39 * DAY, 1, 0],
    ['pentecost', e + 49 * DAY, 2, 0],
    ['assumption', Date.UTC(y, 7, 15), 1, 0],
    ['allSaints', Date.UTC(y, 10, 1), 1, 0],
    ['christmas', Date.UTC(y, 11, 24), 2, 4],
    ['yearEnd', Date.UTC(y, 11, 26), 6, 0],
  ]
}

/** Message du jour, ou null. Le jour de la fête passe avant l'annonce d'une autre ; l'heure de Dakar est l'heure UTC. */
export function festiveOf(now: Date = new Date()): Festive | null {
  const y = now.getUTCFullYear()
  const today = Date.UTC(y, now.getUTCMonth(), now.getUTCDate())
  const make = (id: FestiveId, phase: Festive['phase']): Festive => ({ id, phase, art: ART[id] ?? 'sun', year: y, key: `${id}-${phase}-${y}` })
  for (const back of [0, 1, 2]) { const id = hijri(today - back * DAY); if (id) return make(id, 'day') }
  const list = fixed(y)
  for (const [id, start, days] of list) if (today >= start && today < start + days * DAY) return make(id, 'day')
  for (const ahead of [1, 2, 3]) {
    const id = hijri(today + ahead * DAY); if (id) return make(id, 'soon')
    for (const [f, start, , before] of list) if (ahead <= before && today + ahead * DAY === start) return make(f, 'soon')
  }
  for (const [f, start, , before] of list) if (today < start && today >= start - before * DAY) return make(f, 'soon')
  return null
}
