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
  it('quartiers officiels ANSD : 1 431, rattachés aux communes officielles, lisibles par tous', async () => {
    const r = await as(db, { role: 'anon' }, () => db.query<{ n: number; c: number }>(
      `select count(*)::int n, count(distinct commune)::int c from quartiers`))
    expect(r.rows[0].n).toBe(1431)
    const bad = await db.query<{ n: number }>(`select count(*)::int n from quartiers where commune is not null and commune not in (select name from communes)`)
    expect(bad.rows[0].n).toBe(0)
    const t = await db.query<{ name: string; commune: string }>(`select name, commune from quartiers where name_ansd = 'LIBERTE VI EXTENSION'`)
    expect(t.rows).toEqual([{ name: 'Liberte VI Extension', commune: 'Sicap-Liberté' }])
  })
  it('fiches : commune lue sur la carte, quartier ramené à l’écriture officielle, le reste retiré mais conservé', async () => {
    // carré fictif autour des fiches de test = commune de Médina
    const resp = { elements: [{ type: 'relation', id: 1, tags: { admin_level: '8', name: 'Commune de Médina' }, members: [
      { type: 'way', role: 'outer', geometry: [{ lat: 14.69, lon: -17.48 }, { lat: 14.69, lon: -17.46 }, { lat: 14.72, lon: -17.46 }] },
      { type: 'way', role: 'outer', geometry: [{ lat: 14.72, lon: -17.46 }, { lat: 14.72, lon: -17.48 }, { lat: 14.69, lon: -17.48 }] }] }] }
    const n = await db.query<{ n: number }>(`select ingest_commune_boundaries($1::jsonb) n`, [JSON.stringify(resp)])
    expect(n.rows[0].n).toBe(1)
    const at = await db.query<{ c: string | null; out: string | null }>(`select commune_at(14.70, -17.47) c, commune_at(14.75, -17.47) out`)
    expect(at.rows[0]).toEqual({ c: 'Médina', out: null })
    await db.query(`update establishments set commune = 'Almadies', neighborhood = 'tillene' where slug = 'pres-rue'`)
    await db.query(`update establishments set commune = 'Médina', neighborhood = 'Commune de Médina' where slug = 'deja'`)
    await db.query(`update establishments set commune = null, neighborhood = 'Liberté 6 extension' where slug = 'loin-rue'`)
    await db.query(`select apply_official_places()`)
    const r = await db.query<{ slug: string; commune: string | null; neighborhood: string | null; commune_raw: string | null; neighborhood_raw: string | null }>(
      `select slug, commune, neighborhood, commune_raw, neighborhood_raw from establishments order by slug`)
    const by = Object.fromEntries(r.rows.map((x) => [x.slug, x]))
    expect(by['pres-rue']).toMatchObject({ commune: 'Médina', neighborhood: 'Tillene', commune_raw: 'Almadies' })
    expect(by['deja']).toMatchObject({ commune: 'Médina', neighborhood: null, neighborhood_raw: 'Commune de Médina' })
    // quartier officiel d'une autre commune (Sicap-Liberté) : refusé, valeur d'origine conservée
    expect(by['loin-rue']).toMatchObject({ commune: 'Médina', neighborhood: null, neighborhood_raw: 'Liberté 6 extension' })
  })
  it('recherche par quartier officiel', async () => {
    const r = await as(db, { role: 'anon' }, () => db.query<{ slug: string }>(
      `select slug from search_establishments(null, null, null, null, null, null, null, 20, 0, 'Tillene', false)`))
    expect(r.rows.map((x) => x.slug)).toEqual(['pres-rue'])
  })
  it('ne remplace pas une rue déjà trouvée', async () => {
    expect((await loc('deja')).loc_street).toBe('Rue connue')
  })
})
