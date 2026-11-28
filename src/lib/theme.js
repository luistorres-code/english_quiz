import { useSyncExternalStore } from 'react'

const KEY = 'englifish:theme'
const COLORS = { light: '#EEF3F4', dark: '#0B1622' }
const media = matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set()

function readPref() {
  try {
    return localStorage.getItem(KEY) || 'system'
  } catch {
    return 'system'
  }
}

let pref = readPref()

function apply() {
  const dark = pref === 'dark' || (pref === 'system' && media.matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? COLORS.dark : COLORS.light)
}

media.addEventListener('change', () => pref === 'system' && apply())

export function setThemePref(next) {
  pref = next
  try {
    localStorage.setItem(KEY, next)
  } catch {}
  apply()
  listeners.forEach((l) => l())
}

export function useThemePref() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => pref,
  )
}
