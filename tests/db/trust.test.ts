// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { as, createDb, createUser } from './harness'

let db: PGlite
let cat: string
let low: string
let high: string
let staff: string
let admin: string
const dev = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`

async function place(slug: string, source: string, verified = false): Promise<string> {
  const r = await db.query<{ id: string }>(
    `insert into establishments (slug, name, category_id, commune, status, source_id, verification, verified_at, verified_by)
     values ($1, $1, $2, 'Plateau', 'published', $3, $4::verification_status, case when $4::text = 'verified' then now() end, $5) returning id`,
    [slug, cat, source, verified ? 'verified' : 'unverified', verified ? staff : null])
  return r.rows[0].id
}
const trust = async (id: string) =>
  (await db.query<{ trust: string; trust_reason: string }>(`select trust, trust_reason from establishments where id = $1`, [id])).rows[0]

beforeAll(async () => {
  db = await createDb()
  staff = await createUser(db, 'staff@example.test', ['moderator'])
  admin = await createUser(db, 'admin@example.test', ['admin'])
  cat = (await db.query<{ id: string }>(`insert into categories (slug, name_fr, name_en) values ('pharmacies','Pharmacies','Pharmacies') returning id`)).rows[0].id
  // Données de TEST uniquement (fictives).
  low = (await db.query<{ id: string }>(`insert into sources (name, trust_level) values ('Carte collaborative test', 2) returning id`)).rows[0].id
  high = (await db.query<{ id: string }>(`insert into sources (name, trust_level) values ('Site officiel test', 5) returning id`)).rows[0].id
})

describe('vérification automatique', () => {
  it('source officielle → vérifiée ; source collaborative → à confirmer', async () => {
    const a = await place('test-officiel', high)
    const b = await place('test-osm', low, true)
    await db.query(`update trust_settings set value = null where key = 'legacy_grace_until'`)
    await db.query('select refresh_trust(null)')
    expect((await trust(a)).trust).toBe('verified')
    expect(await trust(b)).toEqual({ trust: 'community', trust_reason: 'Source collaborative, à confirmer' })
  })

  it('période de transition : une fiche validée par l’équipe reste vérifiée jusqu’à la date fixée', async () => {
    const b = await place('test-transition', low, true)
    await db.query(`update trust_settings set value = '2099-12-31' where key = 'legacy_grace_until'`)
    await db.query('select refresh_trust(null)')
    expect((await trust(b)).trust).toBe('verified')
    await db.query(`update trust_settings set value = null where key = 'legacy_grace_until'`)
    await db.query('select refresh_trust(null)')
    expect((await trust(b)).trust).toBe('community')
  })

  it('3 visiteurs qui confirment → vérifiée, sans action de l’administrateur', async () => {
    const p = await place('test-confirme', low)
    for (const i of [1, 2, 3]) await as(db, { role: 'anon' }, () => db.query('select confirm_place($1, true, $2)', [p, dev(i)]))
    expect(await trust(p)).toEqual({ trust: 'verified', trust_reason: 'Confirmée par 3 visiteurs' })
  })

  it('un même appareil ne compte qu’une fois', async () => {
    const p = await place('test-un-appareil', low)
    for (let i = 0; i < 4; i++) await as(db, { role: 'anon' }, () => db.query('select confirm_place($1, true, $2)', [p, dev(9)]))
    expect((await trust(p)).trust).toBe('community')
  })

  it('limite de 20 avis par jour pour tout le monde, sauf l’administrateur', async () => {
    const ids: string[] = []
    for (let i = 0; i < 22; i++) ids.push(await place(`test-limite-${i}`, low))
    for (let i = 0; i < 20; i++) await as(db, { role: 'anon' }, () => db.query('select confirm_place($1, true, $2)', [ids[i], dev(50)]))
    await expect(as(db, { role: 'anon' }, () => db.query('select confirm_place($1, true, $2)', [ids[20], dev(50)]))).rejects.toThrow(/Trop d'avis/)
    await expect(as(db, { role: 'authenticated', uid: staff }, () => db.query('select confirm_place($1, true, $2)', [ids[20], dev(50)]))).rejects.toThrow(/Trop d'avis/)
    await as(db, { role: 'authenticated', uid: admin }, () => db.query('select confirm_place($1, true, $2)', [ids[20], dev(50)]))
    await as(db, { role: 'authenticated', uid: admin }, () => db.query('select confirm_place($1, true, $2)', [ids[21], dev(50)]))
  })

  it('visiteurs en désaccord ou signalement « fermé » → à vérifier', async () => {
    const p = await place('test-desaccord', high)
    for (const i of [11, 12]) await as(db, { role: 'anon' }, () => db.query('select confirm_place($1, false, $2)', [p, dev(i)]))
    expect((await trust(p)).trust).toBe('to_check')
    const q = await place('test-ferme', high)
    await as(db, { role: 'anon' }, () => db.query(`select report_anonymous($1, 'closed', 'Fermé depuis un mois', $2)`, [q, dev(20)]))
    expect(await trust(q)).toEqual({ trust: 'to_check', trust_reason: 'Signalé comme fermé' })
  })

  it('les avis individuels ne sont pas lisibles, seuls les totaux le sont', async () => {
    const direct = await as(db, { role: 'anon' }, async () => (await db.query('select * from place_confirmations')).rows.length)
    expect(direct).toBe(0)
    const p = await place('test-totaux', low)
    await as(db, { role: 'anon' }, () => db.query('select confirm_place($1, true, $2)', [p, dev(30)]))
    const r = await as(db, { role: 'anon' }, async () => (await db.query<{ yes: number; no: number }>('select yes::int, no::int from confirmation_counts($1)', [p])).rows[0])
    expect(r).toEqual({ yes: 1, no: 0 })
  })

  it('un visiteur ne peut pas forcer le recalcul global', async () => {
    await expect(as(db, { role: 'anon' }, () => db.query('select refresh_trust(null)'))).rejects.toThrow()
  })
  it('contrôle automatique : réservé au service interne ; lieu trouvé → vérifié ; fermé → à vérifier', async () => {
    await db.query(`update trust_settings set value = null where key = 'legacy_grace_until'`)
    const a = await place('test-google-ok', low)
    const b = await place('test-google-ferme', low)
    await db.query(`update establishments set lat = 14.67, lng = -17.44 where id in ($1, $2)`, [a, b])
    const rows = JSON.stringify([{ id: a, status: 'found', place_id: 'ChIJtest' }, { id: b, status: 'closed', place_id: 'ChIJtest2' }])
    await expect(as(db, { role: 'anon' }, () => db.query(`select * from places_to_check(10)`))).rejects.toThrow()
    await expect(as(db, { role: 'anon' }, () => db.query(`select ingest_place_checks($1::jsonb)`, [rows]))).rejects.toThrow()
    const todo = await as(db, { role: 'service_role' }, async () => (await db.query<{ id: string }>(`select id from places_to_check(200)`)).rows)
    expect(todo.some((r) => r.id === a)).toBe(true)
    await as(db, { role: 'service_role' }, () => db.query(`select ingest_place_checks($1::jsonb)`, [rows]))
    expect(await trust(a)).toEqual({ trust: 'verified', trust_reason: 'Existence confirmée par contrôle automatique' })
    expect((await trust(b)).trust).toBe('to_check')
    const direct = await as(db, { role: 'anon' }, async () => (await db.query('select * from place_checks')).rows.length)
    expect(direct).toBe(0)
  })
})
