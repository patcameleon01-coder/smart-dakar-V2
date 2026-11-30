import { describe, expect, it } from 'vitest'
import { GUIDES, dayIndex } from './guides'
import { CATEGORY_SEED } from './categories'
import fr from '../i18n/lotd.fr.json'
import en from '../i18n/lotd.en.json'

const slugs = new Set(CATEGORY_SEED.flatMap((c) => [c.slug, ...(c.children ?? []).map((k) => k.slug)]))
describe('guides', () => {
  it('ne renvoie que vers des catégories existantes et des textes traduits', () => {
    for (const g of Object.values(GUIDES)) for (const s of g.sections) {
      expect(Object.keys(fr.guides.section)).toContain(s.key)
      expect(Object.keys(en.guides.tip)).toContain(s.key)
      for (const c of s.cats) expect(slugs.has(c), c).toBe(true)
    }
  })
  it('change d\'index chaque jour', () => {
    expect(dayIndex(new Date('2026-11-24T10:00:00Z'))).toBe(dayIndex(new Date('2026-11-24T23:00:00Z')))
    expect(dayIndex(new Date('2026-11-25T00:00:00Z'))).toBe(dayIndex(new Date('2026-11-24T00:00:00Z')) + 1)
  })
})
