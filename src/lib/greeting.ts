import type { User } from '@supabase/supabase-js'

export type DayPart = 'morning' | 'afternoon' | 'evening'

/** Heure de Dakar (UTC+0 toute l'année) → moment de la journée. 5 h–11 h 59 matin, 12 h–17 h 59 après-midi, sinon soir. */
export function dayPart(now: Date = new Date()): DayPart {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Africa/Dakar' }).format(now))
  if (h >= 5 && h < 12) return 'morning'
  if (h >= 12 && h < 18) return 'afternoon'
  return 'evening'
}

/** Pseudo choisi par l'utilisateur (métadonnées du compte), à défaut son nom affiché. Nettoyé et limité à 30 caractères. */
export function pseudoOf(user: User | null | undefined): string | null {
  const m = (user?.user_metadata ?? {}) as Record<string, unknown>
  const raw = typeof m.pseudo === 'string' && m.pseudo.trim() ? m.pseudo : typeof m.display_name === 'string' ? m.display_name : ''
  const v = raw.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 30)
  return v || null
}

export function cleanPseudo(v: string): string {
  return v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 30)
}
