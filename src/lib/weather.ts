import { config } from './config'

export interface Weather {
  tempC: number
  code: number
  observedAt: string
}

/** Météo réelle via Open-Meteo (sans clé). Retourne null si non configurée ; lève en cas d'échec réseau. */
export async function fetchWeather(signal?: AbortSignal): Promise<Weather | null> {
  if (!config.weatherBase) return null
  const u = new URL(config.weatherBase)
  u.searchParams.set('latitude', String(config.dakarCenter.lat))
  u.searchParams.set('longitude', String(config.dakarCenter.lng))
  u.searchParams.set('current', 'temperature_2m,weather_code')
  u.searchParams.set('timezone', config.timeZone)
  const res = await fetch(u, { signal })
  if (!res.ok) throw new Error(`weather ${res.status}`)
  const j = (await res.json()) as { current?: { temperature_2m?: number; weather_code?: number; time?: string } }
  const c = j.current
  if (!c || typeof c.temperature_2m !== 'number') throw new Error('weather payload')
  return { tempC: c.temperature_2m, code: c.weather_code ?? -1, observedAt: c.time ?? '' }
}

/** Codes WMO regroupés en familles (clés i18n weather.*). */
export function weatherKey(code: number): string {
  if (code === 0) return 'clear'
  if (code <= 3) return 'cloudy'
  if (code === 45 || code === 48) return 'fog'
  if (code >= 51 && code <= 67) return 'rain'
  if (code >= 80 && code <= 82) return 'rain'
  if (code >= 95) return 'storm'
  return 'other'
}
