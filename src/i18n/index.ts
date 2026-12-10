import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import fr from './fr.json'
import transitFr from './transit.fr.json'
import lotaFr from './lota.fr.json'
import lotdFr from './lotd.fr.json'
import lotbFr from './lotb.fr.json'
import loteFr from './lote.fr.json'
import lotfFr from './lotf.fr.json'
import lotgFr from './lotg.fr.json'
import type { Lang } from '../lib/types'

export const LANG_KEY = 'sd:lang'

export function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY)
    if (saved === 'fr' || saved === 'en') return saved
  } catch { /* stockage indisponible */ }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en') ? 'en' : 'fr'
}

export function hasChosenLang(): boolean {
  try { return localStorage.getItem(LANG_KEY) !== null } catch { return true }
}

export function setLang(lang: Lang): void {
  try { localStorage.setItem(LANG_KEY, lang) } catch { /* ignore */ }
  // Hors ligne et anglais jamais chargé : on reste en français plutôt que d'afficher des clés.
  void ensureLang(lang).then(() => i18n.changeLanguage(lang), () => undefined)
  document.documentElement.lang = lang
}

const FR = { ...fr, ...transitFr, ...lotaFr, ...lotdFr, ...lotbFr, ...loteFr, ...lotfFr, ...lotgFr }

/** Les textes anglais ne sont téléchargés que si l'anglais est choisi (premier chargement plus léger en français). */
let enLoading: Promise<void> | null = null
export function ensureLang(lang: Lang): Promise<void> {
  if (lang !== 'en' || i18n.hasResourceBundle('en', 'translation')) return Promise.resolve()
  enLoading ??= Promise.all([
    import('./en.json'), import('./transit.en.json'), import('./lota.en.json'), import('./lotd.en.json'),
    import('./lotb.en.json'), import('./lote.en.json'), import('./lotf.en.json'), import('./lotg.en.json'),
  ]).then(async (mods) => {
    i18n.addResourceBundle('en', 'translation', Object.assign({}, ...mods.map((m) => m.default)), true, true)
    // La langue demandée au démarrage était déjà « en » sans textes : on la résout à nouveau maintenant qu'ils sont là.
    if (i18n.language === 'en') await i18n.changeLanguage('en')
  }).catch((e) => { enLoading = null; throw e })
  return enLoading
}

void i18n.use(initReactI18next).init({
  resources: { fr: { translation: FR } },
  lng: detectLang(),
  fallbackLng: 'fr',
  interpolation: { escapeValue: false }, // React échappe déjà
  returnNull: false,
})

if (typeof document !== 'undefined') document.documentElement.lang = detectLang()

export default i18n
