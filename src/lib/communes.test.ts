// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { COMMUNES, isKnownCommune, normCommune } from './communes'

describe('communes embarquées', () => {
  it('comptent 57 collectivités réparties en 5 départements', () => {
    expect(COMMUNES).toHaveLength(57)
    expect(new Set(COMMUNES.map((c) => c.department)).size).toBe(5)
    expect(new Set(COMMUNES.map((c) => normCommune(c.name))).size).toBe(57)
  })

  it('sont identiques à la liste insérée par la migration SQL', () => {
    const sql = readFileSync(join(__dirname, '../../supabase/migrations/20261107000001_reference_data.sql'), 'utf8')
    const block = sql.slice(sql.indexOf('from (values'), sql.indexOf(') as v(name, department)'))
    const fromSql = [...block.matchAll(/\('((?:[^']|'')*)', '((?:[^']|'')*)'\)/g)]
      .map((m) => ({ name: m[1].replace(/''/g, "'"), department: m[2].replace(/''/g, "'") }))
    expect(fromSql).toEqual(COMMUNES)
  })

  it('reconnaissent un nom sans tenir compte de la casse, des accents ni de la ponctuation', () => {
    expect(isKnownCommune('medina')).toBe(true)
    expect(isKnownCommune('MERMOZ-SACRÉ CŒUR')).toBe(true)
    expect(isKnownCommune('hlm')).toBe(false) // « H.L.M » : la ponctuation sépare, on ne devine pas
    expect(isKnownCommune('Atlantide')).toBe(false)
    expect(isKnownCommune('')).toBe(false)
  })
})
