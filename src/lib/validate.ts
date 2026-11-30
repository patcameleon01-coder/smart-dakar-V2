import { z } from 'zod'
import { isValidSnPhone } from './format'

const optionalText = (max: number) =>
  z.string().trim().max(max).transform((v) => (v === '' ? undefined : v)).optional()

const optionalPhone = z
  .string().trim()
  .transform((v) => (v === '' ? undefined : v))
  .refine((v) => v === undefined || isValidSnPhone(v), { message: 'phone' })
  .optional()

const optionalUrl = z
  .string().trim()
  .transform((v) => (v === '' ? undefined : v))
  .refine((v) => v === undefined || /^https?:\/\/[^\s]+\.[^\s]+$/i.test(v), { message: 'url' })
  .optional()

const optionalNumber = (min: number, max: number) =>
  z.union([z.string(), z.number()]).optional().transform((v, ctx) => {
    if (v === undefined || v === '') return undefined
    const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'))
    if (!Number.isFinite(n) || n < min || n > max) {
      ctx.addIssue({ code: 'custom', message: 'range' })
      return z.NEVER
    }
    return n
  })

/** Emprise approximative du Sénégal — identique aux contraintes CHECK de la base. */
export const SN_BOUNDS = { latMin: 12.3, latMax: 16.8, lngMin: -17.7, lngMax: -11.3 }

export const establishmentInput = z
  .object({
    name: z.string().trim().min(2).max(160),
    category_id: z.string().min(1),
    address: optionalText(240),
    neighborhood: optionalText(120),
    commune: optionalText(120),
    phone: optionalPhone,
    whatsapp: optionalPhone,
    website: optionalUrl,
    description_fr: optionalText(1000),
    description_en: optionalText(1000),
    lat: optionalNumber(SN_BOUNDS.latMin, SN_BOUNDS.latMax),
    lng: optionalNumber(SN_BOUNDS.lngMin, SN_BOUNDS.lngMax),
  })
  .refine((v) => (v.lat === undefined) === (v.lng === undefined), { message: 'coords', path: ['lat'] })

export type EstablishmentInput = z.infer<typeof establishmentInput>

/** Retourne { value } ou { errors: { champ: code } }. */
export function parseEstablishment(raw: Record<string, unknown>):
  { ok: true; value: EstablishmentInput } | { ok: false; errors: Record<string, string> } {
  const r = establishmentInput.safeParse(raw)
  if (r.success) return { ok: true, value: r.data }
  const errors: Record<string, string> = {}
  for (const i of r.error.issues) errors[String(i.path[0] ?? 'form')] ??= i.message === 'Invalid input' ? 'invalid' : i.message
  return { ok: false, errors }
}

/** Retire les champs indéfinis avant envoi (le serveur ne reçoit que ce que la personne a renseigné). */
export function compact<T extends Record<string, unknown>>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>
}
