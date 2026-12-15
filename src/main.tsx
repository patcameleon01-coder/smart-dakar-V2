import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { detectLang, ensureLang } from './i18n'
import './styles/app.css'
import './styles/atlas.css'
import './styles/basket.css'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/figtree'
import './styles/teranga.css'
import { applyTheme, getTheme } from './lib/theme'
import App from './App'
import { startServiceWorker } from './lib/swRegister'
import { importMigration } from './lib/migrate'

// Arrivée depuis l'ancienne adresse : on reprend préférences, favoris et « chez moi » avant tout le reste.
importMigration()

applyTheme(getTheme())
startServiceWorker()
window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => applyTheme(getTheme()))

const render = () => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
// Anglais : on attend ses textes (fichier en cache après la première fois) ; en cas d'échec on affiche en français.
ensureLang(detectLang()).then(render, render)
