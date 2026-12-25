import { describe, expect, it } from 'vitest'
import { PRIVACY } from './privacyContent'

const shape = (t: typeof PRIVACY.fr) => t.sections.map((s) => [s.id, s.blocks.map((b) => (typeof b === 'string' ? 'p' : 'list' in b ? `l${b.list.length}` : `r${b.rows.map((r) => r.length).join('')}`))])

describe('politique de confidentialité', () => {
  it('a la même structure en français et en anglais', () => {
    expect(shape(PRIVACY.en)).toEqual(shape(PRIVACY.fr))
  })
  it('ne publie aucun champ à compléter', () => {
    expect(JSON.stringify(PRIVACY)).not.toMatch(/à compléter|TODO|to be completed/i)
  })
})
