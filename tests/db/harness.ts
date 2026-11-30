// Harnais de test base de données : PGlite (vrai PostgreSQL en WASM) + émulation minimale de Supabase
// (schéma auth, rôles anon/authenticated/service_role, auth.uid()). Les migrations réelles sont rejouées telles quelles.
import { PGlite } from '@electric-sql/pglite'
import { cube } from '@electric-sql/pglite/contrib/cube'
import { earthdistance } from '@electric-sql/pglite/contrib/earthdistance'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { unaccent } from '@electric-sql/pglite/contrib/unaccent'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const MIGRATIONS_DIR = join(__dirname, '../../supabase/migrations')

const SUPABASE_STUBS = `
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public, auth to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`

export async function createDb(): Promise<PGlite> {
  const db = new PGlite({ extensions: { cube, earthdistance, pg_trgm, unaccent } })
  await db.exec(SUPABASE_STUBS)
  const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()
  for (const f of files) {
    await db.exec(readFileSync(join(MIGRATIONS_DIR, f), 'utf8'))
  }
  return db
}

export type Actor = { role: 'anon' } | { role: 'authenticated'; uid: string } | { role: 'service_role' }

/** Exécute `fn` avec l'identité demandée (équivalent d'un appel API Supabase), puis restaure le superutilisateur. */
export async function as<T>(db: PGlite, actor: Actor, fn: () => Promise<T>): Promise<T> {
  const uid = actor.role === 'authenticated' ? actor.uid : ''
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid])
  await db.exec(`set role ${actor.role}`)
  try {
    return await fn()
  } finally {
    await db.exec('reset role')
    await db.query(`select set_config('request.jwt.claim.sub', '', false)`)
  }
}

export async function createUser(db: PGlite, email: string, roles: string[] = []): Promise<string> {
  const r = await db.query<{ id: string }>(
    `insert into auth.users (email) values ($1) returning id`,
    [email],
  )
  const id = r.rows[0].id
  for (const role of roles) {
    await db.query(`insert into public.user_roles (user_id, role) values ($1, $2) on conflict do nothing`, [id, role])
  }
  return id
}
