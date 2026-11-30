import { describe, expect, it } from 'vitest'
import { dedupeKey, parseCsv, parseInput, summarize, toDbRow, validateRows } from './importer'

const header = 'name,category_slug,address,commune,lat,lng,phone,price_min,price_as_of,source_name,source_consulted_on'

describe('import CSV', () => {
  it('gère guillemets, virgules et lignes vides', () => {
    const rows = parseCsv('name,address\n"Resto, Chez X","12 rue ""A"""\n\n')
    expect(rows).toEqual([{ name: 'Resto, Chez X', address: '12 rue "A"' }])
  })
  it('accepte le JSON', () => {
    expect(parseInput('a.json', '[{"name":"X","lat":14.7}]')[0]).toEqual({ name: 'X', lat: '14.7' })
  })
  it('rejette les lignes invalides avec des raisons précises', () => {
    const rows = parseCsv([
      header,
      'Bon,sante,1 rue,Plateau,14.67,-17.43,+221 77 123 45 67,,,Source A,2026-10-01',
      'Mauvais GPS,sante,,Plateau,48.8,2.3,,,,Source A,2026-10-01',
      'Mauvais tel,sante,,Plateau,,,12345,,,Source A,2026-10-01',
      'Prix sans date,sante,,Plateau,,,,5000,,Source A,2026-10-01',
      'Sans source,sante,,Plateau,,,,,,,',
      ',sante,,,,,,,,Source A,',
    ].join('\n'))
    const r = validateRows(rows)
    expect(r[0].errors).toEqual([])
    expect(r[1].errors.join()).toMatch(/hors du Sénégal/)
    expect(r[2].errors.join()).toMatch(/phone invalide/)
    expect(r[3].errors.join()).toMatch(/exige une date/)
    expect(r[4].errors.join()).toMatch(/source_name obligatoire/)
    expect(r[5].errors.join()).toMatch(/nom manquant/)
    expect(summarize(r)).toMatchObject({ total: 6, valid: 1, rejected: 5 })
  })
  it('détecte les doublons (accents et casse ignorés) et signale les fiches incomplètes', () => {
    const r = validateRows(parseCsv([header, 'Pharmacie Étoile,sante,,Plateau,,,,,,S,2026-10-01', 'pharmacie etoile,sante,,PLATEAU,,,,,,S,2026-10-01'].join('\n')))
    expect(r[0].errors).toEqual([])
    expect(r[0].warnings.join()).toMatch(/adresse non renseigné/)
    expect(r[1].errors.join()).toMatch(/doublon de la ligne 2/)
    expect(dedupeKey(r[0].row)).toBe(dedupeKey(r[1].row))
  })
  it('contrôle les catégories connues', () => {
    const r = validateRows(parseCsv([header, 'X,inconnue,,,,,,,,S,2026-10-01'].join('\n')), new Set(['sante']))
    expect(r[0].errors.join()).toMatch(/catégorie inconnue/)
  })
  it('insère toujours en brouillon / non vérifié', () => {
    const row = parseCsv([header, 'Bon,sante,1 rue,Plateau,14.67,-17.43,,,,S,2026-10-01'].join('\n'))[0]
    const db = toDbRow(row, 'cat-id', 'src-id')
    expect(db).toMatchObject({ status: 'draft', verification: 'unverified', lat: 14.67, lng: -17.43, phone: null })
  })
  it('conserve sous-catégorie et descriptions du fichier (rien n\'est perdu à l\'import)', () => {
    const row = parseCsv([
      'name,category_slug,subcategory,description_fr,description_en,source_name',
      'Bon,sante,Hôpital public,"Une phrase.","One sentence.",S',
    ].join('\n'))[0]
    expect(toDbRow(row, 'c', 's')).toMatchObject({
      subcategory: 'Hôpital public', description_fr: 'Une phrase.', description_en: 'One sentence.',
    })
    const bare = parseCsv(['name,category_slug,source_name', 'Bon,sante,S'].join('\n'))[0]
    expect(toDbRow(bare, 'c', 's')).toMatchObject({ subcategory: null, description_fr: null, description_en: null })
  })
})
