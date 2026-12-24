import { describe, expect, it } from 'vitest'
import { easter, festiveOf } from './festive'
import fr from '../i18n/lotg.fr.json'
import en from '../i18n/lotg.en.json'

const at = (d: string) => { const f = festiveOf(new Date(`${d}T12:00:00Z`)); return f ? `${f.id}:${f.phase}` : null }

describe('fêtes', () => {
  it.each([
    ['2026-12-20', 'christmas:soon'], ['2026-12-24', 'christmas:day'], ['2026-12-25', 'christmas:day'], ['2026-12-26', 'yearEnd:day'],
    ['2026-12-31', 'yearEnd:day'], ['2027-01-01', 'newYear:day'], ['2027-01-31', 'newYear:day'], ['2027-02-01', null],
    ['2027-04-04', 'independence:day'], ['2027-04-02', 'independence:soon'], ['2027-03-28', 'easter:day'], ['2027-05-01', 'labour:day'],
    // Dates réellement célébrées au Sénégal en 2026
    ['2026-03-21', 'korite:day'], ['2026-05-28', 'tabaski:day'], ['2026-06-25', 'tamkharit:day'], ['2026-08-02', 'magal:day'], ['2026-08-25', 'gamou:day'],
    ['2026-02-19', 'ramadan:day'], ['2026-05-26', 'tabaski:soon'], ['2027-07-23', 'magal:day'], ['2026-10-10', null],
  ])('%s → %s', (d, want) => expect(at(d)).toBe(want))
  it('Pâques', () => { for (const [y, d] of [[2024, '2024-03-31'], [2025, '2025-04-20'], [2026, '2026-04-05'], [2027, '2027-03-28']] as const) expect(new Date(easter(y)).toISOString().slice(0, 10)).toBe(d) })
  it('chaque message existe en français et en anglais', () => {
    for (let d = Date.UTC(2026, 0, 1); d < Date.UTC(2029, 0, 1); d += 86_400_000) {
      const f = festiveOf(new Date(d)); if (!f) continue
      for (const l of [fr, en]) {
        const m = (l as unknown as { festive: Record<string, Record<string, string>> }).festive[f.id]
        expect(m?.[f.phase], `${f.id}.${f.phase}`).toBeTruthy(); if (f.phase === 'day') expect(m.text).toBeTruthy()
      }
    }
  })
})
