import { useSyncExternalStore } from 'react'
import { review } from './srs'
import { dayKey } from './dates'
import { newsPaused } from './pace'
import { addPass, skillOfMode } from './skills'
import { apiMode, applyServer, emptySync, makeEvent, markDay, markReading, reviveSync } from './sync'

export const APP = 'englifish'

const KEY = 'englifish:v1'

const VERSION = 3

const FULL_RESYNC_BEFORE = 3

const defaults = () => ({
  version: VERSION,
  cards: {},
  days: {},
  lecturas: {},
  skills: {},
  sync: emptySync(),
  settings: { newPerDay: 15, nuevas: 'tema', escucha: true, voz: null },
})

function reviveCard(c) {
  return {
    ...c,
    due: new Date(c.due),
    last_review: c.last_review ? new Date(c.last_review) : undefined,
    learned_at: c.learned_at ? new Date(c.learned_at) : undefined,
  }
}

function resync(raw) {
  const sync = reviveSync(raw?.sync)
  return (raw?.version ?? 1) < FULL_RESYNC_BEFORE ? { ...sync, cursor: 0 } : sync
}

export function revive(raw) {
  const base = defaults()
  const cards = {}
  for (const [id, c] of Object.entries(raw?.cards ?? {})) cards[id] = reviveCard(c)
  const settings = { ...base.settings, ...raw?.settings }
  if ((raw?.version ?? 1) < 2) settings.escucha = raw?.settings?.dictado !== false
  delete settings.dictado
  delete settings.inverso
  return {
    ...base,
    cards,
    days: raw?.days ?? {},
    lecturas: raw?.lecturas ?? {},
    skills: raw?.skills ?? {},
    sync: resync(raw),
    settings,
  }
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

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useProgress() {
  return useSyncExternalStore(subscribe, getState)
}

const emptyDay = () => ({ reviews: 0, newSeen: 0, sealed: false, seconds: {} })

const DEVICE_KEY = `${APP}:device`
let device = null

export function deviceId() {
  if (device) return device
  try {
    device = localStorage.getItem(DEVICE_KEY)
  } catch {}
  if (!device) {
    device = crypto.randomUUID()
    try {
      localStorage.setItem(DEVICE_KEY, device)
    } catch {}
  }
  return device
}

export const MAX_DAY_SECONDS = 86400

export function recordTime(seconds, now = new Date()) {
  if (!(seconds > 0)) return
  const key = dayKey(now)
  const id = deviceId()
  setState((s) => {
    const day = s.days[key] ?? emptyDay()
    const mine = Math.min(MAX_DAY_SECONDS, (day.seconds?.[id] ?? 0) + Math.round(seconds))
    return { ...s, days: { ...s.days, [key]: { ...day, seconds: { ...day.seconds, [id]: mine } } }, sync: markDay(s.sync, key) }
  })
}

export function newLeftToday(s = state, now = new Date()) {
  if (newsPaused(s.cards, now)) return 0
  return Math.max(0, s.settings.newPerDay - (s.days[dayKey(now)]?.newSeen ?? 0))
}

function logged(s, itemId, { mode, rating, correct, now }) {
  const event = makeEvent(itemId, { id: crypto.randomUUID(), mode, rating, correct, now })
  return { ...s.sync, outbox: [...s.sync.outbox, event] }
}

export function recordReview(id, rating, now = new Date(), { mode = 'type', correct = rating > 1 } = {}) {
  const api = apiMode(mode)
  setState((s) => {
    const prev = s.cards[id]
    const key = dayKey(now)
    const day = s.days[key] ?? emptyDay()
    return {
      ...s,
      cards: { ...s.cards, [id]: review(prev, rating, now) },
      skills: correct ? addPass(s.skills, id, skillOfMode(api)) : s.skills,
      days: { ...s.days, [key]: { ...day, reviews: day.reviews + 1, newSeen: day.newSeen + (prev ? 0 : 1) } },
      sync: markDay(logged(s, id, { mode: api, rating, correct, now }), key),
    }
  })
  return state.cards[id]
}

export function recordPractice(id, { mode = 'choice', correct = true } = {}, now = new Date()) {
  const api = apiMode(mode)
  setState((s) => ({
    ...s,
    skills: correct ? addPass(s.skills, id, skillOfMode(api)) : s.skills,
    sync: logged(s, id, { mode: api, rating: null, correct, now }),
  }))
}

export function recordReading(id, good, total, now = new Date()) {
  setState((s) => {
    const prev = s.lecturas[id]
    const best = !prev || good / total >= prev.good / prev.total
    if (!best) return s
    return { ...s, lecturas: { ...s.lecturas, [id]: { good, total, at: now.toISOString() } }, sync: markReading(s.sync, id) }
  })
}

export function sealToday(now = new Date()) {
  const key = dayKey(now)
  if (state.days[key]?.sealed) return false
  setState((s) => ({ ...s, days: { ...s.days, [key]: { ...(s.days[key] ?? emptyDay()), sealed: true } }, sync: markDay(s.sync, key) }))
  return true
}

export function setSetting(name, value) {
  setState((s) => ({ ...s, settings: { ...s.settings, [name]: value } }))
}

export function applySync(sent, payload) {
  setState((s) => applyServer(s, sent, payload, { skillOfPass: skillOfMode, addPass }))
}

export function adoptUser(userId) {
  setState((s) => {
    if (s.sync.userId && s.sync.userId !== userId) return { ...defaults(), settings: s.settings, sync: { ...emptySync(), userId } }
    return { ...s, sync: { ...s.sync, userId } }
  })
}

export function clearLocal() {
  setState((s) => ({ ...defaults(), settings: s.settings }))
}

export function exportProgress() {
  const { sync, ...rest } = state
  return JSON.stringify({ app: APP, exportedAt: new Date().toISOString(), ...rest }, null, 2)
}
