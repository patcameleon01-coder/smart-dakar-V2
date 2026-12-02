// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { as, createDb, createUser } from './harness'

let db: PGlite
let alice: string
let mod: string
let adm: string

beforeAll(async () => {
  db = await createDb()
  alice = await createUser(db, 'alice@example.test')
  mod = await createUser(db, 'mod@example.test', ['moderator'])
  adm = await createUser(db, 'adm@example.test', ['admin'])
})

describe('communes (référentiel)', () => {
  it('contient les 57 collectivités des 5 départements, avec identifiants uniques et source', async () => {
    const r = await as(db, { role: 'anon' }, async () => ({
      total: (await db.query<{ n: number }>('select count(*)::int as n from communes')).rows[0].n,
      slugs: (await db.query<{ n: number }>('select count(distinct slug)::int as n from communes')).rows[0].n,
      deps: (await db.query<{ department: string; n: number }>(
        'select department, count(*)::int as n from communes group by department order by department')).rows,
      nosource: (await db.query<{ n: number }>(
        `select count(*)::int as n from communes where source_url !~ '^https://' or consulted_on is null`)).rows[0].n,
    }))
    expect(r.total).toBe(57)
    expect(r.slugs).toBe(57)
    expect(r.nosource).toBe(0)
    expect(r.deps).toEqual([
      { department: 'Dakar', n: 20 }, { department: 'Guédiawaye', n: 6 }, { department: 'Keur Massar', n: 6 },
      { department: 'Pikine', n: 13 }, { department: 'Rufisque', n: 12 },
    ])
  })

  it("le filtre de recherche par commune ignore la casse et les accents", async () => {
    await db.query(`insert into categories (slug, name_fr, name_en) values ('transport', 'Transport', 'Transport')`)
    await db.query(
      `insert into establishments (slug, name, category_id, commune, status)
       select 'test-gare', 'Gare de test', id, 'Médina', 'published' from categories where slug = 'transport'`)
    const rows = await as(db, { role: 'anon' }, async () =>
      (await db.query<{ name: string }>(`select name from search_establishments(in_commune => 'medina')`)).rows)
    expect(rows.map((r) => r.name)).toEqual(['Gare de test'])
  })

  it("personne d'autre que l'administration ne peut modifier le référentiel", async () => {
    await expect(as(db, { role: 'anon' }, () => db.query(`delete from communes`))).rejects.toThrow()
    for (const uid of [alice, mod]) {
      const n = await as(db, { role: 'authenticated', uid }, async () =>
        (await db.query(`update communes set name = 'X' where slug = 'ngor'`)).affectedRows)
      expect(n).toBe(0)
    }
    await expect(as(db, { role: 'authenticated', uid: alice }, () =>
      db.query(`insert into communes (slug, name, department, source_url, consulted_on)
                values ('x', 'X', 'Dakar', 'https://example.test', now())`))).rejects.toThrow()
    const ok = await as(db, { role: 'authenticated', uid: adm }, async () =>
      (await db.query(`update communes set department = 'Dakar' where slug = 'ngor'`)).affectedRows)
    expect(ok).toBe(1)
  })
})

describe("numéros d'urgence", () => {
  it('seuls les numéros publiés, avec source et date, sont visibles par un visiteur', async () => {
    const rows = await as(db, { role: 'anon' }, async () =>
      (await db.query<{ number: string; source_url: string; consulted_on: string }>(
        'select number, source_url, consulted_on from emergency_numbers order by sort_order')).rows)
    expect(rows.map((r) => r.number)).toEqual(['17', '18', '1515', '800 00 50 50', '800 00 17 00'])
    expect(rows.every((r) => r.source_url.startsWith('https://') && r.consulted_on)).toBe(true)
  })

  it("un numéro non publié est invisible du public mais visible du personnel", async () => {
    await as(db, { role: 'authenticated', uid: adm }, () =>
      db.query(`insert into emergency_numbers (slug, number, label_fr, label_en, source_name, source_url, consulted_on)
                values ('brouillon', '123', 'Brouillon', 'Draft', 'Test', 'https://example.test', now())`))
    const anon = await as(db, { role: 'anon' }, async () =>
      (await db.query(`select 1 from emergency_numbers where slug = 'brouillon'`)).rows.length)
    const staff = await as(db, { role: 'authenticated', uid: mod }, async () =>
      (await db.query(`select 1 from emergency_numbers where slug = 'brouillon'`)).rows.length)
    expect(anon).toBe(0)
    expect(staff).toBe(1)
  })

  it("l'écriture est réservée à l'administration et chaque changement est journalisé", async () => {
    await expect(as(db, { role: 'anon' }, () => db.query(`update emergency_numbers set number = '000'`))).rejects.toThrow()
    for (const uid of [alice, mod]) {
      const n = await as(db, { role: 'authenticated', uid }, async () =>
        (await db.query(`update emergency_numbers set number = '000' where slug = 'samu'`)).affectedRows)
      expect(n).toBe(0)
    }
    await expect(as(db, { role: 'authenticated', uid: alice }, () =>
      db.query(`insert into emergency_numbers (slug, number, label_fr, label_en, source_name, source_url, consulted_on, published)
                values ('faux', '999', 'Faux', 'Fake', 'Test', 'https://example.test', now(), true)`))).rejects.toThrow()
    const n = (await db.query<{ number: string }>(`select number from emergency_numbers where slug = 'samu'`)).rows[0].number
    expect(n).toBe('1515')

    const count = () => as(db, { role: 'authenticated', uid: adm }, async () =>
      (await db.query<{ n: number }>(`select count(*)::int as n from audit_log where entity = 'emergency_numbers' and action = 'UPDATE'`)).rows[0].n)
    const before = await count()
    await as(db, { role: 'authenticated', uid: adm }, () =>
      db.query(`update emergency_numbers set sort_order = 31 where slug = 'samu'`))
    expect(await count()).toBe(before + 1)
  })

  it('refuse un numéro au format invalide', async () => {
    await expect(db.query(
      `insert into emergency_numbers (slug, number, label_fr, label_en, source_name, source_url, consulted_on)
       values ('mauvais', 'abc', 'x', 'x', 'Test', 'https://example.test', now())`)).rejects.toThrow()
  })
})
