// Génère supabase/seed/categories.sql à partir de src/lib/categories.ts (source unique).
import { mkdirSync, writeFileSync } from 'node:fs'
import { CATEGORY_SEED } from '../src/lib/categories'

const q = (s: string) => `'${s.replace(/'/g, "''")}'`
const lines: string[] = [
  '-- GÉNÉRÉ par scripts/gen-seed.ts — ne pas éditer à la main.',
  '-- Catégories uniquement (structure). Aucune fiche d\'établissement n\'est créée ici.',
]

CATEGORY_SEED.forEach((c, i) => {
  lines.push(
    `insert into public.categories (slug, icon, sort_order, name_fr, name_en) values (${q(c.slug)}, ${q(c.icon)}, ${(i + 1) * 10}, ${q(c.fr)}, ${q(c.en)}) on conflict (slug) do update set icon = excluded.icon, sort_order = excluded.sort_order, name_fr = excluded.name_fr, name_en = excluded.name_en;`,
  )
  ;(c.children ?? []).forEach((k, j) => {
    lines.push(
      `insert into public.categories (slug, parent_id, icon, sort_order, name_fr, name_en) values (${q(k.slug)}, (select id from public.categories where slug = ${q(c.slug)}), ${q(k.icon ?? c.icon)}, ${j + 1}, ${q(k.fr)}, ${q(k.en)}) on conflict (slug) do update set parent_id = excluded.parent_id, icon = excluded.icon, sort_order = excluded.sort_order, name_fr = excluded.name_fr, name_en = excluded.name_en;`,
    )
  })
})

mkdirSync('supabase/seed', { recursive: true })
writeFileSync('supabase/seed/categories.sql', lines.join('\n') + '\n')
console.log(`categories.sql : ${lines.length - 2} catégories`)
