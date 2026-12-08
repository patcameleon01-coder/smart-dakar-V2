// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { as, createDb, createUser } from './harness'

let db: PGlite
let owner: string
let other: string
let admin: string
let place: string
const dev = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`

beforeAll(async () => {
  db = await createDb()
  owner = await createUser(db, 'pro@example.test')
  other = await createUser(db, 'autre@example.test')
  admin = await createUser(db, 'admin@example.test', ['admin'])
  const cat = (await db.query<{ id: string }>(`insert into categories (slug, name_fr, name_en) values ('pharmacies','Pharmacies','Pharmacies') returning id`)).rows[0].id
  // Données de TEST uniquement (fictives).
  place = (await db.query<{ id: string }>(`insert into establishments (slug, name, category_id, commune, status, owner_id) values ('test-pharma', 'Pharmacie test', $1, 'Plateau', 'published', $2) returning id`, [cat, owner])).rows[0].id
})

const track = (anon: string, kind: string) => as(db, { role: 'anon' }, () => db.query('select track_establishment_event($1, $2, $3)', [place, anon, kind]))

describe('statistiques de fiche', () => {
  it('compte une visite par appareil et par jour, et les prises de contact', async () => {
    await track(dev(1), 'view'); await track(dev(1), 'view'); await track(dev(2), 'view')
    await track(dev(1), 'call'); await track(dev(2), 'directions'); await track(dev(2), 'bogus')
    const s = await as(db, { role: 'authenticated', uid: owner }, () => db.query<{ s: { totals: Record<string, number> } }>('select establishment_stats($1) s', [place]))
    expect(s.rows[0].s.totals).toEqual({ view: 2, call: 1, directions: 1 })
  })
  it('réserve les statistiques au propriétaire et à l’administrateur', async () => {
    await expect(as(db, { role: 'authenticated', uid: other }, () => db.query('select establishment_stats($1)', [place]))).rejects.toThrow(/propriétaire/)
    await expect(as(db, { role: 'anon' }, () => db.query('select establishment_stats($1)', [place]))).rejects.toThrow()
    const top = await as(db, { role: 'authenticated', uid: admin }, () => db.query<{ name: string; views: number }>('select name, views from admin_top_establishments(null, 10)'))
    expect(top.rows[0]).toMatchObject({ name: 'Pharmacie test' })
    expect(Number(top.rows[0].views)).toBe(2)
    await expect(as(db, { role: 'authenticated', uid: owner }, () => db.query('select * from admin_top_establishments(null, 10)'))).rejects.toThrow(/administrateurs/)
  })
  it('la table brute reste inaccessible aux clients', async () => {
    await expect(as(db, { role: 'anon' }, () => db.query('select * from establishment_events'))).rejects.toThrow()
  })
})
