import { useSyncExternalStore } from 'react'
import { review } from './srs'
import { dayKey } from './dates'
import { mergeProgress } from './merge'

const KEY = 'englifish:v1'

const defaults = () => ({
  version: 1,
  cards: {},
  days: {},
  lecturas: {},
  settings: { newPerDay: 15, nuevas: 'tema', inverso: false, dictado: true },
})

function reviveCard(c) {
  return { ...c, due: new Date(c.due), last_review: c.last_review ? new Date(c.last_review) : undefined }
}

function revive(raw) {
  const base = defaults()
  const cards = {}
  for (const [id, c] of Object.entries(raw?.cards ?? {})) cards[id] = reviveCard(c)
  return { ...base, cards, days: raw?.days ?? {}, lecturas: raw?.lecturas ?? {}, settings: { ...base.settings, ...raw?.settings } }
}

function load() {
  try {
    const saved = localStorage.getItem(KEY)
    return saved ? revive(JSON.parse(saved)) : defaults()
  } catch {
    return defaults()
  }
}

let state = typeof localStorage === 'undefined' ? defaults() : load()
const listeners = new Set()

export const getState = () => state

function setState(update) {
  state = update(state)
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {}
  listeners.forEach((l) => l())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useProgress() {
  return useSyncExternalStore(subscribe, getState)
}

const emptyDay = () => ({ reviews: 0, newSeen: 0, sealed: false })

export function newLeftToday(s = state, now = new Date()) {
  return Math.max(0, s.settings.newPerDay - (s.days[dayKey(now)]?.newSeen ?? 0))
}

export function recordReview(id, rating, now = new Date()) {
  setState((s) => {
    const prev = s.cards[id]
    const key = dayKey(now)
    const day = s.days[key] ?? emptyDay()
    return {
      ...s,
      cards: { ...s.cards, [id]: review(prev, rating, now) },
      days: { ...s.days, [key]: { ...day, reviews: day.reviews + 1, newSeen: day.newSeen + (prev ? 0 : 1) } },
    }
  })
  return state.cards[id]
}

export function recordReading(id, good, total, now = new Date()) {
  setState((s) => {
    const prev = s.lecturas[id]
    const best = !prev || good / total >= prev.good / prev.total
    return { ...s, lecturas: { ...s.lecturas, [id]: best ? { good, total, at: now.toISOString() } : prev } }
  })
}

export function sealToday(now = new Date()) {
  const key = dayKey(now)
  if (state.days[key]?.sealed) return false
  setState((s) => ({ ...s, days: { ...s.days, [key]: { ...(s.days[key] ?? emptyDay()), sealed: true } } }))
  return true
}

export function setSetting(name, value) {
  setState((s) => ({ ...s, settings: { ...s.settings, [name]: value } }))
}

export function exportProgress() {
  return JSON.stringify({ app: 'englifish', exportedAt: new Date().toISOString(), ...state }, null, 2)
}

export function importProgress(text) {
  let raw
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('El archivo no es JSON válido.')
  }
  if (!raw || typeof raw.cards !== 'object' || typeof raw.days !== 'object') {
    throw new Error('El archivo no parece un respaldo de EngliFish.')
  }
  const { state: merged, added, updated } = mergeProgress(state, revive(raw))
  setState(() => merged)
  return { added, updated }
}

export function resetProgress() {
  setState((s) => ({ ...defaults(), settings: s.settings }))
}
