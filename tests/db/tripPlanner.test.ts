// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { as, createDb } from './harness'

let db: PGlite

// Données de TEST uniquement (fictives) : une ligne est-ouest (A) et une ligne nord-sud (B) qui se croisent en (14.70, -17.44).
async function line(code: string, network: string, pts: Array<[number, number]>) {
  const l = await db.query<{ id: string }>(
    `insert into transit_lines (network, code, name, source, status) values ($1, $2, 'Ligne ' || $2, 'test', 'published') returning id`, [network, code])
  for (let i = 0; i < pts.length; i++) {
    const s = await db.query<{ id: string }>(`insert into transit_stops (name, lat, lng, source) values ($1, $2, $3, 'test') returning id`,
      [`${code}-${i}`, pts[i][0], pts[i][1]])
    await db.query(`insert into transit_line_stops (line_id, seq, stop_id) values ($1, $2, $3)`, [l.rows[0].id, i, s.rows[0].id])
  }
}

beforeAll(async () => {
  db = await createDb()
  const ew: Array<[number, number]> = []; for (let i = 0; i <= 10; i++) ew.push([14.70, -17.49 + i * 0.01])
  const ns: Array<[number, number]> = []; for (let i = 0; i <= 10; i++) ns.push([14.65 + i * 0.01, -17.44])
  await line('A', 'aftu', ew)
  await line('B', 'dem-dikk', ns)
  await db.query(`select rebuild_transit_segments()`)
})

type Opt = { kind: string; minutes: number; legs: Array<{ type: string; code?: string }> }
async function plan(o: [number, number], d: [number, number]): Promise<Opt[]> {
  const r = await as(db, { role: 'anon' }, () => db.query<{ p: Opt[] }>(`select plan_trip_v2($1, $2, $3, $4) p`, [o[0], o[1], d[0], d[1]]))
  return r.rows[0].p
}

describe('itinéraire v2', () => {
  it('trajet direct sur une seule ligne', async () => {
    const r = await plan([14.7015, -17.485], [14.7015, -17.405])
    expect(r[0].kind).toBe('direct')
    expect(r[0].legs.find((l) => l.type === 'ride')?.code).toBe('A')
  })
  it('trajet avec une correspondance au croisement', async () => {
    const r = await plan([14.7015, -17.485], [14.745, -17.4405])
    const t = r.find((x) => x.kind === 'transfer')
    expect(t).toBeTruthy()
    expect(t!.legs.filter((l) => l.type === 'ride').map((l) => l.code)).toEqual(['A', 'B'])
    expect(t!.minutes).toBeGreaterThan(10)
  })
  it('place les repères d’une ligne à partir du géocodage, en écartant le candidat incohérent', async () => {
    const l = await db.query<{ id: string }>(`insert into transit_lines (network, code, name, source, status, via)
      values ('aftu', 'T', 'Ligne T', 'test', 'published', array['Alpha','Avenue Inutile','Bravo','Charlie','Delta','Echo']) returning id`)
    const g = (name: string, pts: Array<[number, number, string]>) => db.query(`insert into transit_geocode (name, query, results) values ($1, $1, $2::jsonb)`,
      [name, JSON.stringify(pts.map(([lat, lng, nm]) => ({ lat, lng, k: 'place', name: nm, dist: '' })))])
    await g('Alpha', [[14.70, -17.48, 'Alpha']])
    // « Bravo » : le 1er candidat est à 20 km (homonyme), le 2e est sur le trajet
    await g('Bravo', [[14.88, -17.10, 'Bravo'], [14.705, -17.47, 'Bravo']])
    await g('Charlie', [[14.71, -17.46, 'Charlie']])
    await g('Delta', [[14.715, -17.45, 'Delta']])
    await g('Echo', [[14.72, -17.44, 'Echo sans rapport']])
    const n = await db.query<{ n: number }>(`select transit_place_line($1) n`, [l.rows[0].id])
    expect(n.rows[0].n).toBe(5)
    const b = await db.query<{ lat: number }>(`select s.lat from transit_line_stops ls join transit_stops s on s.id = ls.stop_id where ls.line_id = $1 and s.name = 'Bravo'`, [l.rows[0].id])
    expect(b.rows[0].lat).toBeCloseTo(14.705)
  })
  it('points de passage : repères ET rues dans l’ordre, rue incohérente ignorée', async () => {
    const l = await db.query<{ id: string }>(`insert into transit_lines (network, code, name, source, status, via)
      values ('aftu', 'R', 'Ligne R', 'test', 'published', array['Gare Un','Avenue Droite','Marché Deux','Rue Lointaine','Terminus Trois']) returning id`)
    const g = (name: string, lat: number, lng: number) => db.query(`insert into transit_geocode (name, query, results) values ($1, $1, $2::jsonb)`,
      [name, JSON.stringify([{ lat, lng, k: 'place', name, dist: '' }])])
    await g('Gare Un', 14.70, -17.48)
    await db.query(`insert into osm_roads (osm_id, name, norm, highway, pts) values (1, 'Avenue Droite', 'avenue droite', 'primary', '[[14.701,-17.475],[14.701,-17.468]]')`)
    await g('Marché Deux', 14.70, -17.46)
    await g('Rue Lointaine', 14.85, -17.10) // à 40 km : incohérente
    await g('Terminus Trois', 14.70, -17.44)
    const r = await db.query<{ w: Array<{ name: string; road: boolean }> }>(`select transit_line_waypoints($1) w`, [l.rows[0].id])
    // la rue entre deux repères reçoit deux points (tiers et deux tiers du trajet) pour que le tracé la suive
    expect(r.rows[0].w.map((x) => x.name)).toEqual(['Gare Un', 'Avenue Droite', 'Avenue Droite', 'Marché Deux', 'Terminus Trois'])
    expect(r.rows[0].w[1].road).toBe(true)
  })
  it('aucune ligne à proximité : liste vide', async () => {
    expect(await plan([14.80, -17.30], [14.85, -17.25])).toEqual([])
  })
})
