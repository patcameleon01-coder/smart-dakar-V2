// Hors Vite (scripts d'import lancés avec tsx), `import.meta.env` n'existe pas : on retombe sur un objet vide.
const env = ((import.meta as { env?: ImportMetaEnv }).env ?? {}) as ImportMetaEnv

export const config = {
  supabaseUrl: (env.VITE_SUPABASE_URL as string | undefined) ?? '',
  supabaseAnonKey: (env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '',
  weatherBase: (env.VITE_WEATHER_API_BASE as string | undefined) ?? '',
  tileUrl:
    (env.VITE_TILE_URL as string | undefined) ?? 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  /** Données de démonstration : uniquement en environnement de test, jamais en production. */
  /** Photos Google Places (clé restreinte au domaine de l'app). Vide = désactivé. */
  googleMapsKey: (env.VITE_GOOGLE_MAPS_KEY as string | undefined) ?? '',
  /** Photos de rue Mapillary (jeton client gratuit). Vide = désactivé. */
  mapillaryToken: (env.VITE_MAPILLARY_TOKEN as string | undefined) ?? '',
  demoData: env.VITE_DEMO_DATA === 'true' && !env.PROD,
  /** Dakar : fuseau Africa/Dakar (UTC+0, pas d'heure d'été). */
  timeZone: 'Africa/Dakar',
  dakarCenter: { lat: 14.7167, lng: -17.4677 },
}

export const backendConfigured = Boolean(config.supabaseUrl && config.supabaseAnonKey)
