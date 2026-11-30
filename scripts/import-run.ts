// Usage : SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… npm run import:run -- data/fichier.csv|json [--publish]
// N'importe QUE si toutes les lignes sont valides. Fiches créées en brouillon et NON vérifiées ;
// --publish les publie (toujours non vérifiées) uniquement si l'opérateur le demande explicitement.
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { CATEGORY_SEED } from '../src/lib/categories'
import { formatReport, parseInput, summarize, toDbRow, validateRows } from './lib/importer'

const file = process.argv[2]
const publish = process.argv.includes('--publish')
const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!file || !url || !key) {
  console.error('Usage : SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… npm run import:run -- <fichier> [--publish]')
  process.exit(2)
}

const cats = new Set(CATEGORY_SEED.flatMap((c) => [c.slug, ...(c.children ?? []).map((k) => k.slug)]))
const results = validateRows(parseInput(file, readFileSync(file, 'utf8')), cats)
console.log(formatReport(results))
if (summarize(results).rejected > 0) {
  console.error('\nCorrigez les erreurs avant import : aucune écriture effectuée.')
  process.exit(1)
}

const sb = createClient(url, key, { auth: { persistSession: false } })
const { data: catRows, error: ce } = await sb.from('categories').select('id,slug')
if (ce) throw ce
const catId = new Map((catRows ?? []).map((c: { id: string; slug: string }) => [c.slug, c.id]))

const sourceId = new Map<string, string>()
for (const name of new Set(results.map((r) => (r.row.source_name ?? '').trim()))) {
  // Garde la provenance complète (URL, licence, confiance, date) de la première ligne qui cite cette source.
  const r = results.find((x) => (x.row.source_name ?? '').trim() === name)!.row
  const trust = Number(r.source_trust)
  const { data, error } = await sb.from('sources').upsert({
    name,
    url: (r.source_url ?? '').trim() || null,
    license_terms: (r.source_license ?? '').trim() || null,
    trust_level: trust >= 1 && trust <= 5 ? trust : 1,
    consulted_on: (r.source_consulted_on ?? '').trim() || null,
  }, { onConflict: 'name' }).select('id').single()
  if (error) throw error
  sourceId.set(name, data.id)
}

let inserted = 0, skipped = 0
for (const r of results) {
  const cid = catId.get((r.row.category_slug ?? '').trim())
  if (!cid) { console.error(`Catégorie absente en base : ${r.row.category_slug} (appliquez supabase/seed/categories.sql)`); process.exit(1) }
  const { error } = await sb.from('establishments').insert(toDbRow(r.row, cid, sourceId.get((r.row.source_name ?? '').trim()) as string, publish))
  if (error) {
    if (error.code === '23505') skipped++
    else { console.error(`Échec ligne ${r.line} : ${error.message}`); process.exit(1) }
  } else inserted++
}
console.log(`\nImport terminé : ${inserted} insérées, ${skipped} déjà présentes (doublon en base).`)
