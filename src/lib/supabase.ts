import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { backendConfigured, config } from './config'

/** null si le backend n'est pas configuré : l'interface affiche alors un état explicite. */
export const supabase: SupabaseClient | null = backendConfigured
  ? createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null

export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new Error('BACKEND_NOT_CONFIGURED')
  return supabase
}
