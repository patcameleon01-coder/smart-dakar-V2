// Edge Function : réception des webhooks de paiement.
// Protections : signature HMAC-SHA256 vérifiée en temps constant ; rejeu bloqué par unicité (provider, event_id)
// dans process_payment_webhook ; montant comparé au montant attendu côté serveur ; statut activé UNIQUEMENT ici.
//
// ÉTAT : vérification de signature et traitement prêts ; le format exact du payload dépend du prestataire
// (fonction parsePayload à adapter à sa documentation).
import { createClient } from 'npm:@supabase/supabase-js@2'

const SECRET = Deno.env.get('PAYMENT_WEBHOOK_SECRET') ?? ''

function hex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function hmac(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)))
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

interface Parsed { eventId: string; providerRef: string; status: 'pending' | 'succeeded' | 'failed' | 'cancelled'; amountXof: number }

// À ADAPTER au format du prestataire retenu.
function parsePayload(p: Record<string, unknown>): Parsed | null {
  const status = String(p.status ?? '')
  const map: Record<string, Parsed['status']> = { succeeded: 'succeeded', success: 'succeeded', failed: 'failed', cancelled: 'cancelled', pending: 'pending' }
  const eventId = String(p.event_id ?? '')
  const providerRef = String(p.reference ?? '')
  const amountXof = Number(p.amount)
  if (!eventId || !providerRef || !map[status] || !Number.isInteger(amountXof)) return null
  return { eventId, providerRef, status: map[status], amountXof }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 })
  if (!SECRET) return new Response('webhook not configured', { status: 503 })

  const raw = await req.text()
  if (raw.length > 100_000) return new Response('too large', { status: 413 })
  const provider = new URL(req.url).searchParams.get('provider') ?? ''
  if (!/^[a-z_]{2,20}$/.test(provider)) return new Response('bad provider', { status: 400 })
  const given = (req.headers.get('x-signature') ?? '').replace(/^sha256=/, '')
  const signatureValid = safeEqual(await hmac(SECRET, raw), given)

  let payload: Record<string, unknown>
  try { payload = JSON.parse(raw) } catch { return new Response('bad json', { status: 400 }) }
  const parsed = parsePayload(payload)
  if (!parsed) return new Response('unprocessable', { status: 422 })

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data, error } = await admin.rpc('process_payment_webhook', {
    p_provider: provider, p_event_id: parsed.eventId, p_provider_ref: parsed.providerRef,
    p_status: parsed.status, p_amount_xof: parsed.amountXof, p_signature_valid: signatureValid, p_payload: payload,
  })
  if (error) return new Response('error', { status: 500 })      // le prestataire réessaiera
  if (!signatureValid) return new Response('invalid signature', { status: 401 })
  return new Response(JSON.stringify({ result: data }), { status: 200, headers: { 'Content-Type': 'application/json' } })
})
