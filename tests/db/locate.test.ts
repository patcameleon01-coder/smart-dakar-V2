// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { as, createDb } from './harness'

let db: PGlite

// Données de TEST uniquement (fictives).
beforeAll(async () => {
  db = await createDb()
  const c = await db.query<{ id: string }>(`insert into categories (slug, name_fr, name_en) values ('test-cat', 'Test', 'Test') returning id`)
  await db.query(
    `insert into establishments (slug, name, category_id, commune, status, lat, lng)
     values ('pres-rue', 'Près de la rue', $1, 'Test', 'published', 14.7003, -17.4700),
            ('loin-rue', 'Loin de toute rue', $1, 'Test', 'published', 14.7100, -17.4700),
            ('deja', 'Déjà situé', $1, 'Test', 'published', 14.7002, -17.4710)`, [c.rows[0].id])
  await db.query(`update establishments set geo_precision = 'exact'`)
  await db.query(`update establishments set loc_street = 'Rue connue' where slug = 'deja'`)
  await db.query(`insert into osm_roads (osm_id, name, norm, highway, pts) values
    (1, 'Avenue Test', 'avenue test', 'primary', '[[14.700,-17.480],[14.700,-17.460]]'),
    (2, 'Rue Lointaine', 'rue lointaine', 'residential', '[[14.705,-17.480],[14.705,-17.460]]')`)
  await db.query(`insert into osm_gazetteer (osm_type, osm_id, name, norm, kind, lat, lng) values
    ('node', 10, 'Quartier Test', 'quartier test', 'neighbourhood', 14.7010, -17.4705),
    ('node', 11, 'Secteur Test', 'secteur test', 'suburb', 14.7050, -17.4650)`)
  await db.query(`select locate_from_osm()`)
})

async function loc(slug: string) {
  const r = await db.query<{ loc_street: string | null; loc_quarter: string | null; loc_district: string | null }>(
    `select loc_street, loc_quarter, loc_district from establishments where slug = $1`, [slug])
  return r.rows[0]
}

describe('adresse fine depuis OpenStreetMap', () => {
  it('rue la plus proche (projection sur le tronçon), quartier et secteur', async () => {
    expect(await loc('pres-rue')).toEqual({ loc_street: 'Avenue Test', loc_quarter: 'Quartier Test', loc_district: 'Secteur Test' })
  })
  it('aucune rue à moins de 60 m : rue laissée vide, quartier trop loin non attribué', async () => {
    const r = await loc('loin-rue')
    expect(r.loc_street).toBeNull()
    expect(r.loc_quarter).toBeNull()
  })
  it('nomme les arrêts sans nom : arrêt OSM, sinon rue, sinon secteur', async () => {
    await db.query(`insert into osm_gazetteer (osm_type, osm_id, name, norm, kind, lat, lng) values
      ('node', 12, 'Arrêt Test', 'arret test', 'bus_stop', 14.7001, -17.4650)`)
    await db.query(`insert into transit_stops (name, lat, lng, source) values
      (null, 14.7000, -17.4650, 'test'), (null, 14.7002, -17.4750, 'test'), (null, 14.7030, -17.4705, 'test')`)
    await db.query(`select name_transit_stops()`)
    const r = await db.query<{ name: string }>(`select name from transit_stops where source = 'test' order by lng`)
    expect(r.rows.map((x) => x.name)).toEqual(['Avenue Test', 'secteur Quartier Test', 'Arrêt Test'])
  })
  it('liste des quartiers : lieux OSM + quartiers des fiches, doublons fusionnés, communes exclues', async () => {
    await db.query(`update establishments set neighborhood = 'Commune de Quartier Test' where slug = 'deja'`)
    await db.query(`update establishments set neighborhood = 'Cité Fiche' where slug = 'loin-rue'`)
    await db.query(`select rebuild_quartiers()`)
    const r = await db.query<{ name: string; source: string }>(`select name, source from quartiers order by name`)
    expect(r.rows.map((x) => x.name)).toEqual(['Cité Fiche', 'Quartier Test', 'Secteur Test'])
    expect(r.rows[1].source).toContain('OpenStreetMap')
    const anon = await as(db, { role: 'anon' }, () => db.query<{ n: number }>(`select count(*)::int n from quartiers`))
    expect(anon.rows[0].n).toBe(3)
  })
  it('recherche par quartier : trouve aussi le quartier calculé au point de la fiche', async () => {
    const r = await as(db, { role: 'anon' }, () => db.query<{ slug: string }>(
      `select slug from search_establishments(null, null, null, null, null, null, null, 20, 0, 'quartier test', false)`))
    expect(r.rows.map((x) => x.slug)).toContain('pres-rue')
  })
  it('ne remplace pas une rue déjà trouvée', async () => {
    expect((await loc('deja')).loc_street).toBe('Rue connue')
  })
})
