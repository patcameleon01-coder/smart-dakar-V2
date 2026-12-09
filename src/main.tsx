import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n'
import './styles/app.css'
import './styles/atlas.css'
import './styles/basket.css'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/figtree'
import './styles/teranga.css'
import { applyTheme, getTheme } from './lib/theme'
import App from './App'
import { startServiceWorker } from './lib/swRegister'

applyTheme(getTheme())
startServiceWorker()
window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => applyTheme(getTheme()))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
