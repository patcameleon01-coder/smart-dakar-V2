import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import fr from './fr.json'
import en from './en.json'
import transitFr from './transit.fr.json'
import transitEn from './transit.en.json'
import lotaFr from './lota.fr.json'
import lotaEn from './lota.en.json'
import lotdFr from './lotd.fr.json'
import lotdEn from './lotd.en.json'
import lotbFr from './lotb.fr.json'
import lotbEn from './lotb.en.json'
import loteFr from './lote.fr.json'
import loteEn from './lote.en.json'
import lotfFr from './lotf.fr.json'
import lotfEn from './lotf.en.json'
import lotgFr from './lotg.fr.json'
import lotgEn from './lotg.en.json'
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
  void i18n.changeLanguage(lang)
  document.documentElement.lang = lang
}

void i18n.use(initReactI18next).init({
  resources: { fr: { translation: { ...fr, ...transitFr, ...lotaFr, ...lotdFr, ...lotbFr, ...loteFr, ...lotfFr, ...lotgFr } }, en: { translation: { ...en, ...transitEn, ...lotaEn, ...lotdEn, ...lotbEn, ...loteEn, ...lotfEn, ...lotgEn } } },
  lng: detectLang(),
  fallbackLng: 'fr',
  interpolation: { escapeValue: false }, // React échappe déjà
  returnNull: false,
})

if (typeof document !== 'undefined') document.documentElement.lang = detectLang()

export default i18n
