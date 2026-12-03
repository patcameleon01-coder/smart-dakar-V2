// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { createDb } from './harness'

let db: PGlite

// Données de TEST uniquement (fiches fictives) ; maires et populations : table officielle importée par la migration.
beforeAll(async () => {
  db = await createDb()
  const c = await db.query<{ id: string }>(`insert into categories (slug, name_fr, name_en) values ('mairies', 'Mairies', 'Town halls') returning id`)
  await db.query(`insert into establishments (slug, name, category_id, commune, status) values
    ('m1', 'Mairie Médina', $1, 'Médina', 'published'),
    ('m2', 'Etat Civil — Point E', $1, 'Fann-Point E-Amitié', 'published'),
    ('m3', 'Mairie de Ngor', $1, 'Yoff', 'published')`, [c.rows[0].id])
  await db.query(`select enrich_mairies()`)
})

async function get(slug: string) {
  const r = await db.query<{ highlights: string[] | null; highlights_source: string | null }>(`select highlights, highlights_source from establishments where slug = $1`, [slug])
  return r.rows[0]
}

describe('mairies : particularités officielles', () => {
  it('mairie principale : commune, maire et population, avec la source', async () => {
    const m = await get('m1')
    expect(m.highlights?.[0]).toBe('Mairie de la commune de Médina (département de Dakar)')
    expect(m.highlights?.some((h) => h.startsWith('Maire : '))).toBe(true)
    expect(m.highlights?.some((h) => /habitants \(recensement 2023\)$/.test(h))).toBe(true)
    expect(m.highlights_source).toContain('vie-publique.sn')
  })
  it('centre d’état civil : rattachement seulement, sans maire', async () => {
    const m = await get('m2')
    expect(m.highlights).toEqual(['Service de la commune de Fann-Point E-Amitié (département de Dakar)'])
  })
  it('nom et position contradictoires : rien n’est ajouté', async () => {
    expect((await get('m3')).highlights).toBeNull()
  })
})
