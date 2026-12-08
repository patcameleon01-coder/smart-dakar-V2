import { useEffect, useState } from 'react'
import { COUNTRY_INFO } from './countryInfo'

/**
 * Conversion du franc CFA (XOF) vers la monnaie du pays d'origine de l'utilisateur.
 * - Euro : parité fixe officielle 1 EUR = 655,957 XOF (BCEAO) ; zone XOF/XAF : 1 pour 1.
 * - Autres monnaies : taux du jour d'ExchangeRate-API (accès ouvert, sans clé, mis à jour une fois par jour),
 *   gardés 12 h sur l'appareil. Sans réseau ni cache : pas de conversion (jamais de taux inventé).
 */
export const EUR_PER_XOF = 1 / 655.957
const SOURCE = 'https://open.er-api.com/v6/latest/XOF'
const KEY = 'sd:fx'
const TTL = 12 * 3600 * 1000

export interface Fx { currency: string; perXof: number; asOf: string | null; fixed: boolean }

type Stored = { at: number; asOf: string | null; rates: Record<string, number> }

function readStored(): Stored | null {
  try { const raw = localStorage.getItem(KEY); return raw ? (JSON.parse(raw) as Stored) : null } catch { return null }
}

export function currencyOf(country: string | null | undefined): string | null {
  return country ? COUNTRY_INFO[country]?.[0] ?? null : null
}
export function timeZoneOf(country: string | null | undefined): string | null {
  return country ? COUNTRY_INFO[country]?.[1] ?? null : null
}

/** Taux fixe connu (euro, francs CFA) sans réseau ; null sinon. */
export function fixedRate(currency: string): Fx | null {
  if (currency === 'EUR') return { currency, perXof: EUR_PER_XOF, asOf: null, fixed: true }
  if (currency === 'XOF' || currency === 'XAF') return { currency, perXof: 1, asOf: null, fixed: true }
  return null
}

let inflight: Promise<Stored | null> | null = null
async function loadRates(): Promise<Stored | null> {
  const s = readStored()
  if (s && Date.now() - s.at < TTL) return s
  inflight ??= fetch(SOURCE)
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { result?: string; rates?: Record<string, number>; time_last_update_utc?: string } | null) => {
      if (!j || j.result !== 'success' || !j.rates) return s
      const v: Stored = { at: Date.now(), asOf: j.time_last_update_utc ?? null, rates: j.rates }
      try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* ignoré */ }
      return v
    })
    .catch(() => s)
    .finally(() => { inflight = null })
  return inflight
}

/** Taux XOF → monnaie du pays, ou null (pays inconnu, Sénégal, ou taux indisponible). */
export function useFx(country: string | null | undefined): Fx | null {
  const cur = currencyOf(country)
  const [fx, setFx] = useState<Fx | null>(() => (cur && cur !== 'XOF' ? fixedRate(cur) : null))
  useEffect(() => {
    if (!cur || cur === 'XOF') { setFx(null); return }
    const f = fixedRate(cur)
    if (f) { setFx(f); return }
    let live = true
    void loadRates().then((s) => {
      const r = s?.rates?.[cur]
      if (live) setFx(r ? { currency: cur, perXof: r, asOf: s?.asOf ?? null, fixed: false } : null)
    })
    return () => { live = false }
  }, [cur])
  return fx
}

/** « ≈ 15,24 € » pour un montant en FCFA. */
export function formatConverted(xof: number, fx: Fx, locale: string): string {
  const v = xof * fx.perXof
  const digits = v >= 100 ? 0 : 2
  return `≈ ${new Intl.NumberFormat(locale, { style: 'currency', currency: fx.currency, maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(v)}`
}

/** Heure locale d'un pays (fuseau de sa capitale). */
export function timeIn(country: string, locale: string, at: Date = new Date()): string | null {
  const tz = timeZoneOf(country)
  if (!tz) return null
  try { return new Intl.DateTimeFormat(locale, { timeZone: tz, hour: '2-digit', minute: '2-digit', weekday: 'short' }).format(at) } catch { return null }
}
