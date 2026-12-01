/**
 * Pays : codes ISO 3166-1, noms français → code, et URL du drapeau.
 * Les drapeaux sont des SVG locaux (public/flags, jeu « flag-icons », licence MIT) : ils s'affichent sur tous les
 * appareils (les drapeaux emoji ne s'affichent pas sous Windows) et ne dépendent d'aucun service externe.
 */
export const COUNTRY_CODES: string[] = [...new Set('AD,AE,AF,AG,AI,AL,AM,AO,AR,AS,AT,AU,AW,AX,AZ,BA,BB,BD,BE,BF,BG,BH,BI,BJ,BL,BM,BN,BO,BQ,BR,BS,BT,BW,BY,BZ,CA,CC,CD,CF,CG,CH,CI,CK,CL,CM,CN,CO,CR,CU,CV,CW,CX,CY,CZ,DE,DJ,DK,DM,DO,DZ,EC,EE,EG,EH,ER,ES,ET,FI,FJ,FK,FM,FO,FR,GA,GB,GD,GE,GF,GG,GH,GI,GL,GM,GN,GP,GQ,GR,GT,GU,GW,GY,HK,HN,HR,HT,HU,ID,IE,IL,IM,IN,IQ,IR,IS,IT,JE,JM,JO,JP,KE,KG,KH,KI,KM,KN,KP,KR,KW,KY,KZ,LA,LB,LC,LI,LK,LR,LS,LT,LU,LV,LY,MA,MC,MD,ME,MF,MG,MH,MK,ML,MM,MN,MO,MP,MQ,MR,MS,MT,MU,MV,MW,MX,MY,MZ,NA,NC,NE,NF,NG,NI,NL,NO,NP,NR,NU,NZ,OM,PA,PE,PF,PG,PH,PK,PL,PM,PN,PR,PS,PT,PW,PY,QA,RE,RO,RS,RU,RW,SA,SB,SC,SD,SE,SG,SH,SI,SJ,SK,SL,SM,SN,SO,SR,SS,ST,SV,SX,SY,SZ,TC,TD,TG,TH,TJ,TK,TL,TM,TN,TO,TR,TT,TV,TW,TZ,UA,UG,US,UY,UZ,VA,VC,VE,VG,VI,VN,VU,WF,WS,XK,YE,YT,ZA,ZM,ZW,XK'.split(','))]

export function flagUrl(code: string): string {
  return `/flags/${code.toLowerCase()}.svg`
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’‘]/g, "'")

/** Appellations courantes qui diffèrent du nom officiel renvoyé par Intl. */
const ALIASES: [string, string][] = [
  ['etats-unis', 'US'], ['etats unis', 'US'], ['usa', 'US'], ['royaume-uni', 'GB'], ['grande-bretagne', 'GB'],
  ['tchequie', 'CZ'], ['republique tcheque', 'CZ'], ['coree', 'KR'], ['republique de coree', 'KR'], ['coree du sud', 'KR'],
  ['coree du nord', 'KP'], ['republique democratique du congo', 'CD'], ['rdc', 'CD'], ['republique du congo', 'CG'],
  ['congo-brazzaville', 'CG'], ['congo', 'CG'], ['guinee equatoriale', 'GQ'], ['guinee-bissau', 'GW'], ['guinee bissau', 'GW'],
  ["cote d'ivoire", 'CI'], ['maurice', 'MU'], ['cap-vert', 'CV'], ['cabo verde', 'CV'], ['palestine', 'PS'],
  ['etat de palestine', 'PS'], ['kosovo', 'XK'], ['emirats arabes unis', 'AE'], ['saint-siege', 'VA'], ['nonciature apostolique', 'VA'],
  ['vatican', 'VA'], ['union europeenne', 'EU'], ['turquie', 'TR'], ['turkiye', 'TR'], ['birmanie', 'MM'], ['lybie', 'LY'],
  ['ordre souverain militaire de malte', ''], // l'Ordre a son propre drapeau : pas celui de Malte
  ['republique centrafricaine', 'CF'], ['arabie saoudite', 'SA'], ['sao tome-et-principe', 'ST'], ['eswatini', 'SZ'],
]

let table: [RegExp, string][] | null = null
function build(): [RegExp, string][] {
  const m = new Map<string, string>(ALIASES)
  try {
    const dn = new Intl.DisplayNames(['fr'], { type: 'region' })
    for (const c of COUNTRY_CODES) { const n = dn.of(c); if (n && n !== c) m.set(norm(n), c) }
  } catch { /* Intl indisponible : les alias suffisent pour l'essentiel */ }
  return [...m.entries()]
    .sort((a, b) => b[0].length - a[0].length) // « republique democratique du congo » avant « congo »
    .map(([k, c]) => [new RegExp(`(^|[^a-z])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z])`), c])
}

const cache = new Map<string, string | null>()

/** Code ISO du pays cité dans un texte (« Ambassade du Japon » → JP), ou null. Sans effet de bord, mémoïsé. */
export function countryCode(text: string): string | null {
  if (cache.has(text)) return cache.get(text) ?? null
  table ??= build()
  const n = norm(text)
  const code = table.find(([re]) => re.test(n))?.[1] || null
  cache.set(text, code)
  return code
}

/** Nom du pays dans la langue demandée. */
export function countryName(code: string, lang: string): string {
  if (code === 'XK') return lang === 'en' ? 'Kosovo' : 'Kosovo'
  try { return new Intl.DisplayNames([lang], { type: 'region' }).of(code) ?? code } catch { return code }
}

/** Drapeau à utiliser comme image d'une fiche d'ambassade/consulat sans photo (SVG local, libre de droits). */
export function embassyFlag(categorySlug: string | null | undefined, name: string): string | null {
  if (categorySlug !== 'ambassades') return null
  const code = countryCode(name)
  return code ? flagUrl(code) : null
}
