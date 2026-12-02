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
  it('aucune ligne à proximité : liste vide', async () => {
    expect(await plan([14.80, -17.30], [14.85, -17.25])).toEqual([])
  })
})
