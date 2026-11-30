import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { createDb } from './harness'

describe('performance base de données', () => {
  let db: PGlite
  beforeAll(async () => { db = await createDb() })
  afterAll(async () => { await db.close() })

  it('toute clé étrangère du schéma public est couverte par un index', async () => {
    const r = await db.query<{ tbl: string; con: string }>(`
      select c.conrelid::regclass::text as tbl, c.conname as con
      from pg_constraint c join pg_namespace n on n.oid = c.connamespace
      where c.contype = 'f' and n.nspname = 'public'
        and not exists (
          select 1 from pg_index i
          where i.indrelid = c.conrelid and i.indisvalid
            and (i.indkey::int2[])[0:array_length(c.conkey, 1) - 1] = c.conkey)`)
    expect(r.rows).toEqual([])
  })

  it('aucune politique RLS n appelle auth.uid() ligne par ligne', async () => {
    const r = await db.query<{ policyname: string }>(`
      select policyname from pg_policies
      where schemaname = 'public'
        and ((coalesce(qual,'') ~ 'auth\\.uid\\(\\)' and coalesce(qual,'') !~* 'select auth\\.uid\\(\\)')
          or (coalesce(with_check,'') ~ 'auth\\.uid\\(\\)' and coalesce(with_check,'') !~* 'select auth\\.uid\\(\\)'))`)
    expect(r.rows).toEqual([])
  })
})
