import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n'
import '@fontsource-variable/archivo'
import '@fontsource/ibm-plex-mono/500.css'
import '@fontsource/ibm-plex-mono/600.css'
import './styles/app.css'
import './styles/atlas.css'
import { applyTheme, getTheme } from './lib/theme'
import App from './App'

applyTheme(getTheme())
window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => applyTheme(getTheme()))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
