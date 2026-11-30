// Edge Function : démarre un paiement pour le statut professionnel.
// Sécurité : l'utilisateur est identifié par son JWT ; le MONTANT vient de la table pro_tiers (jamais du client) ;
// la création est idempotente (clé d'idempotence unique).
//
// ÉTAT : squelette prêt, NON connecté à un prestataire réel. L'appel au prestataire
// (étape « createCheckout ») doit être implémenté avec les identifiants du compte marchand choisi.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders, json } from '../_shared/cors.ts'

const SUPPORTED = (Deno.env.get('PAYMENT_PROVIDERS') ?? '').split(',').map((s) => s.trim()).filter(Boolean)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) })
  if (req.method !== 'POST') return json(req, { error: 'method_not_allowed' }, 405)

  const url = Deno.env.get('SUPABASE_URL')!
  const authed = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
  const { data: u } = await authed.auth.getUser()
  if (!u.user) return json(req, { error: 'unauthenticated' }, 401)

  let body: { proAccountId?: string; provider?: string; idempotencyKey?: string }
  try { body = await req.json() } catch { return json(req, { error: 'bad_json' }, 400) }
  const { proAccountId, provider, idempotencyKey } = body
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (typeof proAccountId !== 'string' || !UUID.test(proAccountId) || typeof provider !== 'string' || !/^[a-z_]{2,20}$/.test(provider)
    || typeof idempotencyKey !== 'string' || !/^[A-Za-z0-9_-]{16,200}$/.test(idempotencyKey)) {
    return json(req, { error: 'invalid_input' }, 400)
  }
  if (!SUPPORTED.includes(provider)) return json(req, { error: 'provider_not_configured' }, 400)

  const mode = Deno.env.get('PAYMENT_MODE') === 'live' ? 'live' : 'test'
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

  const { data: pay, error } = await admin.rpc('create_payment_intent', {
    p_user: u.user.id, p_pro_account: proAccountId, p_provider: provider, p_idempotency_key: idempotencyKey, p_mode: mode,
  })
  if (error) return json(req, { error: 'cannot_create_payment' }, 400)

  // --- À IMPLÉMENTER avec le prestataire retenu (Wave / Orange Money / carte) -------------------------
  // 1. Appeler l'API du prestataire avec pay.amount_xof (déjà validé côté serveur) et un identifiant de retour.
  // 2. Enregistrer provider_ref : update payments set provider_ref = <ref> where id = pay.id.
  // 3. Retourner l'URL de paiement hébergée par le prestataire.
  // Tant que ce n'est pas fait, aucune URL n'est retournée et l'interface affiche « paiement en cours ».
  const checkoutUrl: string | null = null

  return json(req, { paymentId: pay.id, mode, checkoutUrl })
})
