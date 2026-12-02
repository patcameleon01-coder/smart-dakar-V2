// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { as, createDb, createUser } from './harness'

let db: PGlite
let estId: string
let owner: string
const anonId = '11111111-1111-4111-8111-111111111111'

beforeAll(async () => {
  db = await createDb()
  owner = await createUser(db, 'owner@example.test')
  const c = await db.query<{ id: string }>(`insert into categories (slug, name_fr, name_en) values ('pharmacies', 'Pharmacies', 'Pharmacies') returning id`)
  // Données de TEST uniquement (fictives).
  const e = await db.query<{ id: string }>(
    `insert into establishments (slug, name, category_id, commune, status, owner_id, hours_source, phone_source, phone)
     values ('test-pharma', 'Pharmacie Test', $1, 'Plateau', 'published', $2, 'osm', 'osm', '+221 33 000 00 00') returning id`,
    [c.rows[0].id, owner],
  )
  estId = e.rows[0].id
  // 24h/24 tous les jours : toujours ouvert, quelle que soit l'heure du test.
  for (let d = 0; d < 7; d++) await db.query(`insert into opening_hours (establishment_id, weekday, opens, closes) values ($1, $2, '00:00', '00:00')`, [estId, d])
})

describe('ouvert maintenant', () => {
  it('une saisie d’horaires par le propriétaire efface la mention « à confirmer »', async () => {
    await as(db, { role: 'authenticated', uid: owner }, () =>
      db.query(`insert into opening_hours (establishment_id, weekday, opens, closes) values ($1, 0, '08:00', '20:00')`, [estId]))
    const r = await db.query<{ hours_source: string | null }>(`select hours_source from establishments where id = $1`, [estId])
    expect(r.rows[0].hours_source).toBeNull()
  })
})

describe('signalement sans compte', () => {
  it('accepte un signalement puis bloque au-delà de 5 par jour', async () => {
    for (let i = 0; i < 5; i++) {
      await as(db, { role: 'anon' }, () => db.query(`select report_anonymous($1, 'error', 'Téléphone faux ' || $2, $3)`, [estId, String(i), anonId]))
    }
    await expect(as(db, { role: 'anon' }, () => db.query(`select report_anonymous($1, 'error', 'Encore un', $2)`, [estId, anonId]))).rejects.toThrow(/Trop de signalements/)
    const n = await db.query<{ n: number }>(`select count(*)::int n from reports where anon_id = $1`, [anonId])
    expect(n.rows[0].n).toBe(5)
  })
  it('refuse un message trop court', async () => {
    await expect(as(db, { role: 'anon' }, () => db.query(`select report_anonymous($1, 'error', 'ok', gen_random_uuid())`, [estId]))).rejects.toThrow()
  })
  it('un visiteur ne peut pas lire les signalements', async () => {
    await expect(as(db, { role: 'anon' }, () => db.query(`select * from reports`))).rejects.toThrow()
  })
})
