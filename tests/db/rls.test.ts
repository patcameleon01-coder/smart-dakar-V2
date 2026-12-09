// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { as, createDb, createUser } from './harness'

let db: PGlite
let alice: string // utilisatrice ordinaire / propriétaire
let bob: string // autre utilisateur
let mod: string // modérateur
let adm: string // administrateur
let catId: string
let publishedId: string
let draftId: string

beforeAll(async () => {
  db = await createDb()
  alice = await createUser(db, 'alice@example.test')
  bob = await createUser(db, 'bob@example.test')
  mod = await createUser(db, 'mod@example.test', ['moderator'])
  adm = await createUser(db, 'adm@example.test', ['admin'])
  const c = await db.query<{ id: string }>(
    `insert into categories (slug, name_fr, name_en) values ('sante', 'Santé', 'Health') returning id`,
  )
  catId = c.rows[0].id
  // Données de TEST uniquement (fictives, jamais en production).
  const p = await db.query<{ id: string }>(
    `insert into establishments (slug, name, category_id, commune, neighborhood, lat, lng, status, owner_id)
     values ('test-clinique-a', 'Clinique Test A', $1, 'Plateau', 'Médina', 14.6700, -17.4400, 'published', $2) returning id`,
    [catId, alice],
  )
  publishedId = p.rows[0].id
  const d = await db.query<{ id: string }>(
    `insert into establishments (slug, name, category_id, commune, lat, lng, status, owner_id)
     values ('test-clinique-b', 'Clinique Test B', $1, 'Pikine', 14.7500, -17.3900, 'draft', $2) returning id`,
    [catId, alice],
  )
  draftId = d.rows[0].id
})

describe('lecture publique', () => {
  it('un visiteur anonyme ne voit que les fiches publiées', async () => {
    const rows = await as(db, { role: 'anon' }, async () =>
      (await db.query<{ id: string }>('select id from establishments')).rows)
    expect(rows.map((r) => r.id)).toEqual([publishedId])
  })

  it('le propriétaire voit aussi son brouillon, pas un tiers', async () => {
    const own = await as(db, { role: 'authenticated', uid: alice }, async () =>
      (await db.query('select id from establishments')).rows.length)
    const other = await as(db, { role: 'authenticated', uid: bob }, async () =>
      (await db.query('select id from establishments')).rows.length)
    expect(own).toBe(2)
    expect(other).toBe(1)
  })
})

describe('protection des champs de vérification', () => {
  it("l'insertion par un utilisateur force brouillon / non vérifié / propriétaire", async () => {
    const r = await as(db, { role: 'authenticated', uid: bob }, async () =>
      db.query<{ status: string; verification: string; owner_id: string }>(
        `insert into establishments (slug, name, category_id, status, verification, owner_id)
         values ('test-bob', 'Boutique de Bob', $1, 'published', 'unverified', $2)
         returning status, verification, owner_id`,
        [catId, alice], // tentative d'usurpation du propriétaire et de publication directe
      ))
    expect(r.rows[0]).toEqual({ status: 'draft', verification: 'unverified', owner_id: bob })
  })

  it('un propriétaire ne peut pas se publier ni se vérifier', async () => {
    await expect(as(db, { role: 'authenticated', uid: alice }, () =>
      db.query(`update establishments set status = 'published' where id = $1`, [draftId]))).rejects.toThrow()
    await expect(as(db, { role: 'authenticated', uid: alice }, () =>
      db.query(`update establishments set verification = 'verified' where id = $1`, [publishedId]))).rejects.toThrow()
  })

  it("un propriétaire ne peut pas se mettre en avant ni s'attribuer un badge de confiance", async () => {
    for (const sql of [
      `update establishments set emblematic = true where id = $1`,
      `update establishments set featured_rank = 1 where id = $1`,
      `update establishments set featured_image = 'https://example.test/x.jpg' where id = $1`,
      `update establishments set trust = 'verified' where id = $1`,
      `update establishments set payment_hold = true where id = $1`,
      `update establishments set hours_source = 'reglementaire' where id = $1`,
    ]) {
      await expect(as(db, { role: 'authenticated', uid: alice }, () => db.query(sql, [publishedId]))).rejects.toThrow()
    }
    const r = await as(db, { role: 'authenticated', uid: bob }, () =>
      db.query<{ emblematic: boolean; featured_rank: number | null; trust: string | null }>(
        `insert into establishments (slug, name, category_id, emblematic, featured_rank, trust)
         values ('bob-emb', 'Bob emblématique', $1, true, 1, 'verified') returning emblematic, featured_rank, trust`, [catId]))
    expect(r.rows[0]).toEqual({ emblematic: false, featured_rank: null, trust: 'community' })
  })

  it('une modification de contenu par le propriétaire annule une vérification existante', async () => {
    const src = await db.query<{ id: string }>(`insert into sources (name, trust_level) values ('Source test', 4) returning id`)
    await as(db, { role: 'authenticated', uid: mod }, () =>
      db.query('select verify_establishment($1, $2)', [publishedId, src.rows[0].id]))
    const before = await db.query<{ verification: string }>(`select verification from establishments where id = $1`, [publishedId])
    expect(before.rows[0].verification).toBe('verified')
    await as(db, { role: 'authenticated', uid: alice }, () =>
      db.query(`update establishments set phone = '+221 77 000 00 00' where id = $1`, [publishedId]))
    const after = await db.query<{ verification: string }>(`select verification from establishments where id = $1`, [publishedId])
    expect(after.rows[0].verification).toBe('unverified')
  })

  it("un simple utilisateur ne peut pas appeler verify_establishment", async () => {
    await expect(as(db, { role: 'authenticated', uid: bob }, () =>
      db.query('select verify_establishment($1, null)', [publishedId]))).rejects.toThrow()
  })

  it('le statut Pro ne change pas les droits : un « pro » ne peut pas vérifier sa fiche', async () => {
    const pro = await createUser(db, 'pro@example.test', ['pro'])
    await db.query(`update establishments set owner_id = $1 where id = $2`, [pro, publishedId])
    await expect(as(db, { role: 'authenticated', uid: pro }, () =>
      db.query(`update establishments set verification = 'verified' where id = $1`, [publishedId]))).rejects.toThrow()
    await db.query(`update establishments set owner_id = $1 where id = $2`, [alice, publishedId])
  })
})

describe('rôles, paiements et audit', () => {
  it("un utilisateur ne peut pas s'attribuer un rôle", async () => {
    await expect(as(db, { role: 'authenticated', uid: bob }, () =>
      db.query(`insert into user_roles (user_id, role) values ($1, 'admin')`, [bob]))).rejects.toThrow()
  })

  it("un administrateur peut attribuer un rôle", async () => {
    await as(db, { role: 'authenticated', uid: adm }, () =>
      db.query(`insert into user_roles (user_id, role) values ($1, 'moderator')`, [bob]))
    const r = await db.query(`select 1 from user_roles where user_id = $1 and role = 'moderator'`, [bob])
    expect(r.rows.length).toBe(1)
    await db.query(`delete from user_roles where user_id = $1 and role = 'moderator'`, [bob])
  })

  it('un client ne peut ni créer ni modifier un paiement', async () => {
    await expect(as(db, { role: 'authenticated', uid: alice }, () =>
      db.query(`insert into payments (pro_account_id, user_id, provider, amount_xof, idempotency_key)
                values (gen_random_uuid(), $1, 'x', 1, 'k')`, [alice]))).rejects.toThrow()
  })

  it("un client ne peut pas créer un compte pro déjà « actif »", async () => {
    await expect(as(db, { role: 'authenticated', uid: alice }, () =>
      db.query(`insert into pro_accounts (owner_id, establishment_id, tier, status, activated_at)
                values ($1, $2, 'large', 'active', now())`, [alice, publishedId]))).rejects.toThrow()
  })

  it("le journal d'audit n'est lisible que par un administrateur", async () => {
    const asUser = await as(db, { role: 'authenticated', uid: alice }, async () =>
      (await db.query('select * from audit_log')).rows.length)
    const asAdmin = await as(db, { role: 'authenticated', uid: adm }, async () =>
      (await db.query('select * from audit_log')).rows.length)
    expect(asUser).toBe(0)
    expect(asAdmin).toBeGreaterThan(0)
  })

  it('les favoris sont strictement privés', async () => {
    await as(db, { role: 'authenticated', uid: alice }, () =>
      db.query(`insert into favorites (user_id, establishment_id) values ($1, $2)`, [alice, publishedId]))
    const bobSees = await as(db, { role: 'authenticated', uid: bob }, async () =>
      (await db.query('select * from favorites')).rows.length)
    expect(bobSees).toBe(0)
    await expect(as(db, { role: 'authenticated', uid: bob }, () =>
      db.query(`insert into favorites (user_id, establishment_id) values ($1, $2)`, [alice, publishedId]))).rejects.toThrow()
  })

  it('un signalement est visible de son auteur et du personnel, pas des autres', async () => {
    await as(db, { role: 'authenticated', uid: alice }, () =>
      db.query(`insert into reports (establishment_id, reporter_id, type, message) values ($1, $2, 'closed', 'Fermé depuis un mois')`,
        [publishedId, alice]))
    const n = async (uid: string) => as(db, { role: 'authenticated', uid }, async () =>
      (await db.query('select * from reports')).rows.length)
    expect(await n(alice)).toBe(1)
    expect(await n(mod)).toBe(1)
    expect(await n(bob)).toBe(0)
  })
})

describe('paiements : webhooks sécurisés', () => {
  let payId: string
  let okAcct: { acct: string; owner: string } | undefined

  async function newPayment(mode: 'test' | 'live', key: string, ref: string) {
    const owner = await createUser(db, `owner-${key}@example.test`)
    const est = await db.query<{ id: string }>(
      `insert into establishments (slug, name, category_id, status, owner_id)
       values ($1, $2, $3, 'draft', $4) returning id`, [`pay-${key}`, `Resto ${key}`, catId, owner])
    const acct = await db.query<{ id: string }>(
      `insert into pro_accounts (owner_id, establishment_id, tier) values ($1, $2, 'medium') returning id`,
      [owner, est.rows[0].id])
    const pay = await as(db, { role: 'service_role' }, () =>
      db.query<{ id: string; amount_xof: number }>(
        `select * from create_payment_intent($1, $2, 'testpay', $3, $4)`, [owner, acct.rows[0].id, key, mode]))
    await db.query(`update payments set provider_ref = $1 where id = $2`, [ref, pay.rows[0].id])
    return { owner, acct: acct.rows[0].id, pay: pay.rows[0] }
  }

  const hook = (event: string, ref: string, status: string, amount: number, sigOk = true) =>
    as(db, { role: 'service_role' }, async () =>
      (await db.query<{ r: string }>(
        `select process_payment_webhook('testpay', $1, $2, $3::payment_status, $4, $5, '{}'::jsonb) as r`,
        [event, ref, status, amount, sigOk])).rows[0].r)

  it('le montant est fixé par le serveur selon le palier (10 000 FCFA)', async () => {
    const { pay } = await newPayment('live', 'amt', 'REF-AMT')
    payId = pay.id
    expect(pay.amount_xof).toBe(10000)
  })

  it("l'idempotence : même clé => même paiement", async () => {
    const owner = (await db.query<{ owner_id: string }>(`select owner_id from pro_accounts limit 1`)).rows[0].owner_id
    const acct = (await db.query<{ id: string }>(`select id from pro_accounts where owner_id = $1`, [owner])).rows[0].id
    const again = await as(db, { role: 'service_role' }, () =>
      db.query<{ id: string }>(`select * from create_payment_intent($1, $2, 'testpay', 'amt', 'live')`, [owner, acct]))
    expect(again.rows[0].id).toBe(payId)
  })

  it('signature invalide => aucun effet', async () => {
    const { acct } = await newPayment('live', 'sig', 'REF-SIG')
    expect(await hook('evt-sig', 'REF-SIG', 'succeeded', 10000, false)).toBe('rejected_signature')
    const s = await db.query<{ status: string }>(`select status from pro_accounts where id = $1`, [acct])
    expect(s.rows[0].status).toBe('pending_payment')
  })

  it('montant différent => paiement en échec, statut non activé', async () => {
    const { acct } = await newPayment('live', 'mm', 'REF-MM')
    expect(await hook('evt-mm', 'REF-MM', 'succeeded', 100)).toBe('amount_mismatch')
    const s = await db.query<{ status: string }>(`select status from pro_accounts where id = $1`, [acct])
    expect(s.rows[0].status).toBe('pending_payment')
  })

  it("paiement réel confirmé => « en attente de validation » : ni actif, ni rôle pro, ni fiche publiée", async () => {
    const { acct, owner } = await newPayment('live', 'ok', 'REF-OK')
    expect(await hook('evt-ok', 'REF-OK', 'succeeded', 10000)).toBe('paid_pending_review')
    const s = await db.query<{ status: string; activated_at: string | null }>(
      `select status, activated_at from pro_accounts where id = $1`, [acct])
    expect(s.rows[0].status).toBe('pending_review')
    expect(s.rows[0].activated_at).toBeNull()
    expect((await db.query(`select 1 from user_roles where user_id = $1 and role = 'pro'`, [owner])).rows.length).toBe(0)
    const est = await db.query<{ status: string; verification: string }>(
      `select e.status, e.verification from establishments e join pro_accounts a on a.establishment_id = e.id where a.id = $1`, [acct])
    expect(est.rows[0]).toEqual({ status: 'draft', verification: 'unverified' })
    okAcct = { acct, owner }
  })

  it("la validation d'un compte payé est réservée aux administrateurs, journalisée, puis active le rôle pro", async () => {
    const { acct, owner } = okAcct!
    await expect(as(db, { role: 'authenticated', uid: owner }, () =>
      db.query(`select approve_pro_account($1, 'x')`, [acct]))).rejects.toThrow()
    const admin = adm
    await as(db, { role: 'authenticated', uid: admin }, () => db.query(`select approve_pro_account($1, 'ok')`, [acct]))
    const s = await db.query<{ status: string; activated_at: string }>(`select status, activated_at from pro_accounts where id = $1`, [acct])
    expect(s.rows[0].status).toBe('active')
    expect(s.rows[0].activated_at).toBeTruthy()
    expect((await db.query(`select 1 from user_roles where user_id = $1 and role = 'pro'`, [owner])).rows.length).toBe(1)
    expect((await db.query(`select 1 from audit_log where action = 'pro_account_validated' and entity_id = $1`, [acct])).rows.length).toBe(1)
  })

  it("un compte au paiement de test ne peut pas être validé (aucun paiement réel)", async () => {
    const { acct } = await newPayment('test', 'nv', 'REF-NV')
    await hook('evt-nv', 'REF-NV', 'succeeded', 10000)
    const admin = adm
    await expect(as(db, { role: 'authenticated', uid: admin }, () =>
      db.query(`select approve_pro_account($1, 'x')`, [acct]))).rejects.toThrow()
  })

  it('rejeu du même événement => ignoré', async () => {
    expect(await hook('evt-ok', 'REF-OK', 'succeeded', 10000)).toBe('replay')
  })

  it("mode test : le paiement réussit mais n'active aucun statut réel", async () => {
    const { acct } = await newPayment('test', 'tm', 'REF-TM')
    expect(await hook('evt-tm', 'REF-TM', 'succeeded', 10000)).toBe('succeeded_test_mode')
    const s = await db.query<{ status: string }>(`select status from pro_accounts where id = $1`, [acct])
    expect(s.rows[0].status).toBe('pending_payment')
  })

  it("un utilisateur connecté ne peut pas appeler les fonctions de paiement", async () => {
    await expect(as(db, { role: 'authenticated', uid: alice }, () =>
      db.query(`select process_payment_webhook('testpay','e','r','succeeded',1,true,'{}')`))).rejects.toThrow()
  })
})

describe('recherche', () => {
  it('trouve sans tenir compte des accents ni de la casse', async () => {
    const rows = await as(db, { role: 'anon' }, async () =>
      (await db.query<{ name: string }>(`select name from search_establishments(q => 'medina')`)).rows)
    expect(rows.map((r) => r.name)).toContain('Clinique Test A')
  })

  it('classe par distance quand la position est fournie', async () => {
    await db.query(`update establishments set status = 'published' where id = $1`, [draftId])
    const rows = await as(db, { role: 'anon' }, async () =>
      (await db.query<{ name: string; distance_m: number }>(
        `select name, distance_m from search_establishments(user_lat => 14.7490, user_lng => -17.3910)`)).rows)
    expect(rows[0].name).toBe('Clinique Test B')
    expect(rows[0].distance_m).toBeLessThan(rows[1].distance_m)
  })

  it('respecte le rayon', async () => {
    const rows = await as(db, { role: 'anon' }, async () =>
      (await db.query(`select * from search_establishments(user_lat => 14.7490, user_lng => -17.3910, radius_m => 1000)`)).rows)
    expect(rows.length).toBe(1)
  })
})

describe('suppression de compte', () => {
  it('supprime les données personnelles mais conserve le paiement, anonymisé', async () => {
    const u = await createUser(db, 'leaver@example.test')
    const est = await db.query<{ id: string }>(
      `insert into establishments (slug, name, category_id, status, owner_id) values ('leaver-shop', 'Boutique Leaver', $1, 'draft', $2) returning id`, [catId, u])
    const acct = await db.query<{ id: string }>(`insert into pro_accounts (owner_id, establishment_id, tier) values ($1, $2, 'individual') returning id`, [u, est.rows[0].id])
    await db.query(`insert into payments (pro_account_id, user_id, provider, amount_xof, idempotency_key) values ($1, $2, 'testpay', 5000, 'leaver-key-0001')`, [acct.rows[0].id, u])
    await db.query(`insert into favorites (user_id, establishment_id) values ($1, $2)`, [u, publishedId])
    await db.query(`delete from auth.users where id = $1`, [u])
    expect((await db.query(`select 1 from favorites where user_id = $1`, [u])).rows.length).toBe(0)
    expect((await db.query(`select 1 from profiles where id = $1`, [u])).rows.length).toBe(0)
    const pay = await db.query<{ user_id: string | null }>(`select user_id from payments where idempotency_key = 'leaver-key-0001'`)
    expect(pay.rows.length).toBe(1)
    expect(pay.rows[0].user_id).toBeNull()
  })
})
