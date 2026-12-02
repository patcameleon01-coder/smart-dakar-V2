// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { as, createDb } from './harness'

let db: PGlite

beforeAll(async () => {
  db = await createDb()
  // Données de TEST uniquement (fictives).
  const c = await db.query<{ id: string }>(`insert into categories (slug, name_fr, name_en) values ('cliniques', 'Cliniques et cabinets', 'Clinics') returning id`)
  await db.query(
    `insert into establishments (slug, name, category_id, commune, status, subcategory, services, highlights)
     values ('test-cardio', 'Centre Test', $1, 'Plateau', 'published', 'Cardiologie (cœur)', array['Cardiologie'], array['Urgences du cœur la nuit']),
            ('test-yeux', 'Cabinet Test', $1, 'Plateau', 'published', 'Ophtalmologie (yeux)', array['Ophtalmologie'], null)`,
    [c.rows[0].id],
  )
})

async function search(q: string): Promise<string[]> {
  const r = await as(db, { role: 'anon' }, () => db.query<{ slug: string }>(`select slug from search_establishments(q => $1)`, [q]))
  return r.rows.map((x) => x.slug)
}

describe('recherche par spécialité', () => {
  it('« cardiologue » trouve la spécialité cardiologie', async () => {
    expect(await search('cardiologue')).toEqual(['test-cardio'])
  })
  it('« ophtalmo » et « yeux » trouvent l’ophtalmologie', async () => {
    expect(await search('ophtalmo')).toEqual(['test-yeux'])
    expect(await search('yeux')).toEqual(['test-yeux'])
  })
  it('les particularités sont cherchables', async () => {
    expect(await search('nuit coeur')).toContain('test-cardio')
  })
})
