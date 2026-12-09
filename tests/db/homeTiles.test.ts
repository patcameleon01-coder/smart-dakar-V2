// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { as, createDb, createUser } from './harness'

let db: PGlite
let admin: string
let user: string
const img = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/x/xx/Test.jpg/330px-Test.jpg'

beforeAll(async () => {
  db = await createDb()
  admin = await createUser(db, 'admin@example.test', ['admin'])
  user = await createUser(db, 'user@example.test')
})

const insert = (uid: string, href = '/categorie/taxis', url = img) => as(db, { role: 'authenticated', uid }, () =>
  db.query(`insert into home_tiles (label_fr, href, image_url, position) values ('Taxis', $1, $2, 9)`, [href, url]))

describe('vignettes Mobilité de l’accueil', () => {
  it('fournit les 4 vignettes de départ, lisibles par tous', async () => {
    const r = await as(db, { role: 'anon' }, () => db.query<{ label_fr: string }>(`select label_fr from home_tiles where section = 'mobility' order by position`))
    expect(r.rows.map((x) => x.label_fr)).toEqual(['TER', 'BRT', 'Dakar Dem Dikk', 'Minibus AFTU'])
  })

  it("seul l'administrateur peut ajouter une vignette", async () => {
    await expect(insert(user)).rejects.toThrow()
    await insert(admin)
    const n = await db.query<{ n: number }>(`select count(*)::int n from home_tiles`)
    expect(n.rows[0].n).toBe(5)
  })

  it('refuse un lien externe et une image hors des sources autorisées', async () => {
    await expect(insert(admin, 'https://exemple.com')).rejects.toThrow()
    await expect(insert(admin, '/categorie/taxis', 'https://exemple.com/a.jpg')).rejects.toThrow()
  })

  it('cache aux visiteurs une vignette masquée', async () => {
    await as(db, { role: 'authenticated', uid: admin }, () => db.query(`update home_tiles set active = false where label_fr = 'BRT'`))
    const anon = await as(db, { role: 'anon' }, () => db.query(`select 1 from home_tiles where label_fr = 'BRT'`))
    expect(anon.rows).toHaveLength(0)
    const adm = await as(db, { role: 'authenticated', uid: admin }, () => db.query(`select 1 from home_tiles where label_fr = 'BRT'`))
    expect(adm.rows).toHaveLength(1)
  })
})
