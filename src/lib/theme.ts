export type ThemeChoice = 'light' | 'dark' | 'system'
const KEY = 'sd:theme'

export function getTheme(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'light' || v === 'dark' || v === 'system') return v
  } catch { /* ignore */ }
  return 'light' // thème clair par défaut
}

export function applyTheme(choice: ThemeChoice): void {
  const dark = choice === 'dark' || (choice === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}

export function setTheme(choice: ThemeChoice): void {
  try { localStorage.setItem(KEY, choice) } catch { /* ignore */ }
  applyTheme(choice)
}
