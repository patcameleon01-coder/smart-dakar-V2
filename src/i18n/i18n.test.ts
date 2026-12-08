// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import frBase from './fr.json'
import enBase from './en.json'
import transitFr from './transit.fr.json'
import transitEn from './transit.en.json'
import lotaFr from './lota.fr.json'
import lotaEn from './lota.en.json'
import lotdFr from './lotd.fr.json'
import lotdEn from './lotd.en.json'
import lotbFr from './lotb.fr.json'
import lotbEn from './lotb.en.json'
import loteFr from './lote.fr.json'
import loteEn from './lote.en.json'
import lotfFr from './lotf.fr.json'
import lotfEn from './lotf.en.json'
import lotgFr from './lotg.fr.json'
import lotgEn from './lotg.en.json'

const fr = { ...frBase, ...transitFr, ...lotaFr, ...lotdFr, ...lotbFr, ...loteFr, ...lotfFr, ...lotgFr }
const en = { ...enBase, ...transitEn, ...lotaEn, ...lotdEn, ...lotbEn, ...loteEn, ...lotfEn, ...lotgEn }

function flatten(o: unknown, prefix = ''): string[] {
  if (Array.isArray(o)) return [prefix]
  if (o && typeof o === 'object') return Object.entries(o).flatMap(([k, v]) => flatten(v, prefix ? `${prefix}.${k}` : k))
  return [prefix]
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) && !/\.test\./.test(p) ? [p] : []
  })
}

describe('traductions FR/EN', () => {
  const frKeys = new Set(flatten(fr))
  const enKeys = new Set(flatten(en))

  it('FR et EN ont exactement les mêmes clés', () => {
    expect([...frKeys].filter((k) => !enKeys.has(k))).toEqual([])
    expect([...enKeys].filter((k) => !frKeys.has(k))).toEqual([])
  })

  it('toute clé statique utilisée dans le code existe', () => {
    const used = new Set<string>()
    for (const f of walk(join(__dirname, '..'))) {
      const src = readFileSync(f, 'utf8')
      for (const m of src.matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) used.add(m[1])
    }
    const missing = [...used].filter((k) => !frKeys.has(k) && ![...frKeys].some((x) => x.startsWith(`${k}.`)))
    expect(missing).toEqual([])
  })

  it('les clés dynamiques couvrent toutes leurs valeurs', () => {
    const need = [
      ...['draft', 'published', 'archived', 'closed'].map((v) => `status.${v}`),
      ...['open', 'in_review', 'accepted', 'rejected'].map((v) => `workflow.${v}`),
      ...['pending', 'succeeded', 'failed', 'cancelled'].map((v) => `payment.${v}`),
      ...['unverified', 'pending', 'verified', 'rejected'].map((v) => `verification.${v}`),
      ...['error', 'closed', 'duplicate', 'fraud', 'other'].map((v) => `report.types.${v}`),
      ...['none', 'pending_payment', 'active', 'suspended'].map((v) => `pro.accountStatus.${v}`),
      ...['denied', 'unavailable', 'timeout', 'unsupported'].map((v) => `geo.${v}`),
      ...['driving', 'walking', 'transit'].map((v) => `transport.modes.${v}`),
      ...['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].map((v) => `days.${v}`),
      ...['stats', 'reports', 'proposals', 'listings', 'quality', 'payments', 'audit', 'roles', 'export'].map((v) => `admin.tabs.${v}`),
      ...['published', 'drafts', 'verified', 'openReports', 'openProposals'].map((v) => `admin.stats.${v}`),
      ...['draft', 'unverified', 'all'].map((v) => `admin.filters.${v}`),
      ...['address', 'phone', 'coordinates', 'commune', 'source'].map((v) => `admin.fields.${v}`),
      ...['clear', 'cloudy', 'fog', 'rain', 'storm', 'other'].map((v) => `weather.${v}`),
      ...['invalid', 'phone', 'url', 'range', 'coords'].map((v) => `form.errors.${v}`),
    ]
    expect(need.filter((k) => !frKeys.has(k))).toEqual([])
  })
})
