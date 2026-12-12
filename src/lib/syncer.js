import { useSyncExternalStore } from 'react'
import { applySync, APP, getState, subscribe } from './storage'
import { authed, getAccount, isActive, subscribeAccount } from './account'
import { buildBody } from './sync'

const WAIT = 2500
const MAX_ROUNDS = 5

let status = { state: 'idle', error: null }
const listeners = new Set()
let running = null
let timer = null

function setStatus(next) {
  status = next
  listeners.forEach((l) => l())
}

export function useSyncStatus() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => status,
  )
}

const pending = (s = getState()) => s.sync.outbox.length > 0 || s.sync.dirtyDays.length > 0 || s.sync.dirtyReadings.length > 0 || !s.sync.baselineSent

export function syncNow() {
  if (!isActive()) return Promise.resolve()
  if (running) return running
  clearTimeout(timer)
  running = (async () => {
    setStatus({ state: 'syncing', error: null })
    try {
      let round = 0
      do {
        const body = buildBody(APP, getState())
        const payload = await authed('/sync', { method: 'POST', body })
        applySync(body, payload)
      } while (pending() && ++round < MAX_ROUNDS && getState().sync.outbox.length)
      setStatus({ state: 'idle', error: null })
      if (pending()) schedule()
    } catch (e) {
      setStatus({ state: e.code === 'offline' ? 'offline' : 'error', error: e })
    } finally {
      running = null
    }
  })()
  return running
}

function schedule() {
  clearTimeout(timer)
  timer = setTimeout(syncNow, WAIT)
}

export function startSync() {
  let wasActive = isActive()
  subscribeAccount(() => {
    const active = isActive(getAccount())
    if (active && !wasActive) syncNow()
    wasActive = active
  })
  subscribe(() => {
    if (!running && pending()) schedule()
  })
  window.addEventListener('online', () => syncNow())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncNow()
  })
  syncNow()
}
