export const BATCH = 1000

const READING = 'lectura:'

export const emptySync = () => ({ cursor: 0, outbox: [], dirtyDays: [], dirtyReadings: [], baselineSent: false, lastSync: null, userId: null })

export function reviveSync(raw) {
  return { ...emptySync(), ...raw, outbox: raw?.outbox ?? [], dirtyDays: raw?.dirtyDays ?? [], dirtyReadings: raw?.dirtyReadings ?? [] }
}

export function apiMode(mode) {
  if (mode === 'dictado') return 'escuchar'
  if (mode === 'reverse' || mode === 'choice' || mode === 'flash') return 'reconocer'
  return 'escribir'
}

export function mergeSeconds(a = {}, b = {}) {
  const out = { ...a }
  for (const [device, seconds] of Object.entries(b)) out[device] = Math.max(out[device] ?? 0, seconds)
  return out
}

export function mergeDay(a, b) {
  return {
    reviews: Math.max(a?.reviews ?? 0, b?.reviews ?? 0),
    newSeen: Math.max(a?.newSeen ?? 0, b?.newSeen ?? 0),
    sealed: Boolean(a?.sealed || b?.sealed),
    seconds: mergeSeconds(a?.seconds, b?.seconds),
  }
}

function sameSeconds(a = {}, b = {}) {
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if ((a[k] ?? 0) !== (b[k] ?? 0)) return false
  return true
}

export function sameDay(a, b) {
  const x = mergeDay(a, {})
  const y = mergeDay(b, {})
  return x.reviews === y.reviews && x.newSeen === y.newSeen && x.sealed === y.sealed && sameSeconds(x.seconds, y.seconds)
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

const score = (r) => (r?.total ? r.good / r.total : -1)

export function bestReading(a, b) {
  if (!a) return b
  if (!b) return a
  return score(b) > score(a) ? b : a
}

export function makeEvent(itemId, { mode, rating = null, correct, now, id }) {
  return { id, item_id: itemId, mode, rating, correct, reviewed_at: now.toISOString() }
}

const mark = (list, key) => (list.includes(key) ? list : [...list, key])

export function markDay(sync, key) {
  return { ...sync, dirtyDays: mark(sync.dirtyDays, key) }
}

export function markReading(sync, id) {
  return { ...sync, dirtyReadings: mark(sync.dirtyReadings, id) }
}

export function reviveCard(c) {
  return {
    ...c,
    due: new Date(c.due),
    last_review: c.last_review ? new Date(c.last_review) : undefined,
    learned_at: c.learned_at ? new Date(c.learned_at) : undefined,
  }
}

export function buildBody(app, state) {
  const { sync } = state
  const body = { app, cursor: sync.cursor, reviews: sync.outbox.slice(0, BATCH), days: {}, extras: {} }
  const days = sync.baselineSent ? sync.dirtyDays : Object.keys(state.days)
  for (const k of days) if (state.days[k]) body.days[k] = state.days[k]
  const readings = sync.baselineSent ? sync.dirtyReadings : Object.keys(state.lecturas ?? {})
  for (const id of readings) if (state.lecturas?.[id]) body.extras[READING + id] = state.lecturas[id]
  if (!sync.baselineSent) body.baseline = { cards: JSON.parse(JSON.stringify(state.cards)) }
  return body
}

export function applyServer(state, sent, payload, { now = new Date(), skillOfPass = () => null, addPass = (s) => s } = {}) {
  const sentIds = new Set(sent.reviews.map((r) => r.id))
  const outbox = state.sync.outbox.filter((e) => !sentIds.has(e.id))
  const pending = new Set(outbox.map((e) => e.item_id))

  const cards = { ...state.cards }
  for (const [id, raw] of Object.entries(payload.cards ?? {})) if (!pending.has(id)) cards[id] = reviveCard(raw)

  const days = { ...state.days }
  for (const [k, d] of Object.entries(payload.days ?? {})) days[k] = mergeDay(days[k], d)

  const sentExtras = sent.extras ?? {}
  let dirtyReadings = state.sync.dirtyReadings.filter((id) => !same(state.lecturas?.[id], sentExtras[READING + id]))
  const lecturas = { ...(state.lecturas ?? {}) }
  for (const [key, value] of Object.entries(payload.extras ?? {})) {
    if (!key.startsWith(READING)) continue
    const id = key.slice(READING.length)
    lecturas[id] = bestReading(lecturas[id], value)
    if (!same(lecturas[id], value)) dirtyReadings = mark(dirtyReadings, id)
  }

  let skills = state.skills ?? {}
  for (const p of payload.passes ?? []) skills = addPass(skills, p.item_id, skillOfPass(p.mode))

  const dirtyDays = state.sync.dirtyDays.filter((k) => !(k in sent.days) || !sameDay(state.days[k], sent.days[k]))

  return {
    ...state,
    cards,
    days,
    lecturas,
    skills,
    sync: {
      ...state.sync,
      outbox,
      dirtyDays,
      dirtyReadings,
      cursor: Math.max(state.sync.cursor, payload.cursor ?? 0),
      baselineSent: true,
      lastSync: now.toISOString(),
    },
  }
}
