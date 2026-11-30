// Fonctions pures (API Web standard uniquement) : testables sous Node et exécutables sous Deno.
// Spécification : https://docs.wave.com/webhook (en-tête Wave-Signature : t=<ts>,v1=<hmac>[,v1=<hmac>…]).

const enc = new TextEncoder()

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Comparaison en temps constant de deux chaînes hexadécimales. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return toHex(await crypto.subtle.sign('HMAC', key, enc.encode(message)))
}

export interface SignatureCheck { ok: boolean; reason?: 'missing' | 'malformed' | 'too_old' | 'mismatch' }

/**
 * Vérifie Wave-Signature sur le corps BRUT reçu (jamais re-sérialisé).
 * Rejette les horodatages de plus de `toleranceSec` (défaut 300 s) : protection contre le rejeu.
 */
export async function verifyWaveSignature(
  header: string | null, rawBody: string, secret: string, nowSec = Math.floor(Date.now() / 1000), toleranceSec = 300,
): Promise<SignatureCheck> {
  if (!header || !secret) return { ok: false, reason: 'missing' }
  const parts = header.split(',').map((p) => p.trim())
  const t = parts.find((p) => p.startsWith('t='))?.slice(2)
  const sigs = parts.filter((p) => p.startsWith('v1=')).map((p) => p.slice(3))
  if (!t || !/^\d+$/.test(t) || sigs.length === 0) return { ok: false, reason: 'malformed' }
  if (Math.abs(nowSec - Number(t)) > toleranceSec) return { ok: false, reason: 'too_old' }
  const expected = await hmacSha256Hex(secret, t + rawBody)
  return sigs.some((s) => safeEqual(s, expected)) ? { ok: true } : { ok: false, reason: 'mismatch' }
}

export interface ParsedWaveEvent {
  eventId: string
  type: string
  providerRef: string
  status: 'succeeded' | 'failed' | null
  amountXof: number | null
  currency: string | null
  clientReference: string | null
}

/** Extrait les champs utiles d'un événement checkout.session.*. Retourne null pour les autres types d'événements. */
export function parseWaveEvent(raw: unknown): ParsedWaveEvent | null {
  const e = raw as { id?: unknown; type?: unknown; data?: Record<string, unknown> }
  if (typeof e?.id !== 'string' || typeof e.type !== 'string' || !e.data) return null
  if (!e.type.startsWith('checkout.session.')) return null
  const d = e.data
  const amount = typeof d.amount === 'string' || typeof d.amount === 'number' ? Number(d.amount) : NaN
  let status: ParsedWaveEvent['status'] = null
  if (e.type === 'checkout.session.completed' && d.payment_status === 'succeeded') status = 'succeeded'
  if (e.type === 'checkout.session.payment_failed') status = 'failed'
  return {
    eventId: e.id,
    type: e.type,
    providerRef: String(d.id ?? ''),
    status,
    amountXof: Number.isFinite(amount) ? amount : null,
    currency: typeof d.currency === 'string' ? d.currency : null,
    clientReference: typeof d.client_reference === 'string' ? d.client_reference : null,
  }
}
