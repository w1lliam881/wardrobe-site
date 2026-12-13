import { useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'
const KEY = 'theme'
const COLOR: Record<Theme, string> = { dark: '#151c28', light: '#f4f3ef' }

/** The theme is set on <html> before React starts (see index.html), so this only reads and switches it. */
export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

const listeners = new Set<() => void>()

export function setTheme(t: Theme) {
  const html = document.documentElement
  const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (animate) html.classList.add('theme-swap')
  html.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLOR[t])
  try { localStorage.setItem(KEY, t) } catch { /* private mode: the choice lasts this visit */ }
  listeners.forEach(l => l())
  if (animate) setTimeout(() => html.classList.remove('theme-swap'), 350)
}

export function useTheme(): [Theme, () => void] {
  const theme = useSyncExternalStore(
    l => { listeners.add(l); return () => listeners.delete(l) },
    currentTheme,
  )
  return [theme, () => setTheme(theme === 'dark' ? 'light' : 'dark')]
}
