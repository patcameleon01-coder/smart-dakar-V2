// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { as, createDb } from './harness'

let db: PGlite

beforeAll(async () => {
  db = await createDb()
  const cat = (await db.query<{ id: string }>(`insert into categories (slug, name_fr, name_en) values ('pharmacies','Pharmacies','Pharmacies') returning id`)).rows[0].id
  // Données de TEST uniquement (fictives) : une pharmacie proche toujours fermée, une lointaine toujours ouverte.
  const near = (await db.query<{ id: string }>(`insert into establishments (slug, name, category_id, commune, status, lat, lng) values ('proche', 'Pharmacie Proche', $1, 'Plateau', 'published', 14.7001, -17.4501) returning id`, [cat])).rows[0].id
  const far = (await db.query<{ id: string }>(`insert into establishments (slug, name, category_id, commune, status, lat, lng) values ('loin', 'Pharmacie Loin', $1, 'Plateau', 'published', 14.7400, -17.4900) returning id`, [cat])).rows[0].id
  for (let d = 0; d < 7; d++) {
    await db.query(`insert into opening_hours (establishment_id, weekday, opens, closes) values ($1, $2, '00:00', '00:01')`, [near, d])
    await db.query(`insert into opening_hours (establishment_id, weekday, opens, closes) values ($1, $2, '00:00', '00:00')`, [far, d])
  }
})

const names = async (onlyOpen: boolean) =>
  (await as(db, { role: 'anon' }, () => db.query<{ name: string }>(
    `select name from search_establishments('pharmacie', null, null, 14.7, -17.45, null, null, 10, 0, null, $1)`, [onlyOpen]))).rows.map((r) => r.name)

describe('tri par proximité', () => {
  it('la plus proche passe en premier, même fermée', async () => {
    expect(await names(false)).toEqual(['Pharmacie Proche', 'Pharmacie Loin'])
  })
  it('« ouvert maintenant » reste un filtre facultatif', async () => {
    expect(await names(true)).toEqual(['Pharmacie Loin'])
  })
})
