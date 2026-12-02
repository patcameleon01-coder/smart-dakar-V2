// Ouvert / fermé à partir des horaires saisis. Dakar vit à l'heure UTC toute l'année (pas d'heure d'été).
export interface Slot { weekday: number; opens: string; closes: string }

/** Minutes écoulées depuis dimanche 00:00, heure de Dakar. weekday : 0 = dimanche … 6 = samedi (comme en base). */
function weekMinute(d: Date): number {
  const day = d.getUTCDay()
  return day * 1440 + d.getUTCHours() * 60 + d.getUTCMinutes()
}
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0) }

/** null quand aucun horaire n'est connu : on n'affiche alors rien plutôt que deviner. */
export function isOpenAt(slots: Slot[], at: Date = new Date()): boolean | null {
  if (!slots.length) return null
  const now = weekMinute(at)
  const WEEK = 7 * 1440
  for (const s of slots) {
    const start = s.weekday * 1440 + toMin(s.opens)
    let end = s.weekday * 1440 + toMin(s.closes)
    if (end <= start) end += 1440 // passe minuit (ex. 20:00 – 08:00) ou 24h/24 (00:00 – 00:00)
    for (const shift of [0, -WEEK]) if (now >= start + shift && now < end + shift) return true
  }
  return false
}
