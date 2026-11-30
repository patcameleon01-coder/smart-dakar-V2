// Usage : npm run import:check -- data/mon-fichier.csv|json
// Contrôle à blanc (aucune écriture) : valide, détecte les doublons et affiche le rapport.
import { readFileSync } from 'node:fs'
import { CATEGORY_SEED } from '../src/lib/categories'
import { formatReport, parseInput, summarize, validateRows } from './lib/importer'

const file = process.argv[2]
if (!file) { console.error('Usage : npm run import:check -- <fichier.csv|json>'); process.exit(2) }

const cats = new Set(CATEGORY_SEED.flatMap((c) => [c.slug, ...(c.children ?? []).map((k) => k.slug)]))
const results = validateRows(parseInput(file, readFileSync(file, 'utf8')), cats)
console.log(formatReport(results))
process.exit(summarize(results).rejected > 0 ? 1 : 0)
