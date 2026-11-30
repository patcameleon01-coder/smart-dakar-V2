// Edge Function : suppression du compte par son propriétaire.
// Favoris, profil, signalements et propositions sont supprimés en cascade ; les fiches dont l'utilisateur est
// propriétaire sont conservées sans propriétaire (set null). Refusé s'il existe un paiement : obligation comptable.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders, json } from '../_shared/cors.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) })
  if (req.method !== 'POST') return json(req, { error: 'method_not_allowed' }, 405)

  const url = Deno.env.get('SUPABASE_URL')!
  const authed = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
  const { data: u } = await authed.auth.getUser()
  if (!u.user) return json(req, { error: 'unauthenticated' }, 401)

  const body = await req.json().catch(() => ({}))
  if (body?.confirm !== true) return json(req, { error: 'confirmation_required' }, 400)

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { count } = await admin.from('payments').select('*', { count: 'exact', head: true }).eq('user_id', u.user.id)
  if ((count ?? 0) > 0) return json(req, { error: 'has_payments_contact_support' }, 409)

  const { error } = await admin.auth.admin.deleteUser(u.user.id)
  if (error) return json(req, { error: 'delete_failed' }, 500)
  return json(req, { ok: true })
})
