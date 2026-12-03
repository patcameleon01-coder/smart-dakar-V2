import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n'
import '@fontsource/poppins/400.css'
import '@fontsource/poppins/500.css'
import '@fontsource/poppins/600.css'
import '@fontsource/poppins/700.css'
import './styles/app.css'
import './styles/atlas.css'
import './styles/basket.css'
import { applyTheme, getTheme } from './lib/theme'
import App from './App'
import { setupAutoUpdate } from './lib/swUpdate'

applyTheme(getTheme())
setupAutoUpdate()
window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => applyTheme(getTheme()))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
