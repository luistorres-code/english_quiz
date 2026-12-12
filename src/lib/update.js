import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'

const HOUR = 60 * 60 * 1000
const listeners = new Set()
let ready = false
let apply = () => {}

function setReady(value) {
  ready = value
  listeners.forEach((listener) => listener())
}

export function startUpdates() {
  if (!('serviceWorker' in navigator)) return
  apply = registerSW({
    immediate: true,
    onNeedRefresh: () => setReady(true),
    onRegisteredSW(_url, registration) {
      if (!registration) return
      const check = () => {
        if (navigator.onLine !== false) registration.update().catch(() => {})
      }
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
      })
      setInterval(check, HOUR)
    },
  })
}

export function applyUpdate() {
  apply()
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useUpdateReady() {
  return useSyncExternalStore(subscribe, () => ready)
}

const built = new Date(__BUILT_AT__)

export const versionLabel = `Versión ${__APP_VERSION__} · ${new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(built)}`
