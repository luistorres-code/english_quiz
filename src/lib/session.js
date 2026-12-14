import { State } from 'ts-fsrs'
import { acceptedAnswers, normalize } from './answer'
import { isLearned } from './srs'
import { byRisk } from './pace'

export const LISTEN_SHARE = 0.3

export function modeFor(card, item, { escucha = true, random = Math.random } = {}) {
  if (item.deck !== 'vocabulario' || card?.state !== State.Review) return 'type'
  return escucha && random() < LISTEN_SHARE ? 'dictado' : 'type'
}

export function freeMode({ dir = 'es', formato = 'escribir' } = {}) {
  if (formato === 'voltear') return { mode: 'flash', graded: false }
  if (dir === 'en') return { mode: 'reverse', graded: false }
  if (dir === 'oido') return { mode: 'dictado' }
  return { mode: 'type' }
}

export function shuffle(list, random = Math.random) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function buildQueue({
  items,
  cards,
  now = new Date(),
  newLimit = 10,
  category = null,
  free = false,
  limit = Infinity,
  escucha = true,
  dir = 'es',
  formato = 'escribir',
  round = Infinity,
  random = Math.random,
}) {
  const pool = category ? items.filter((i) => i.categoria === category) : items
  if (free) {
    const entry = freeMode({ dir, formato })
    return shuffle(pool, random)
      .slice(0, limit)
      .map((item) => ({ item, ...entry }))
  }

  const due = byRisk(
    pool.filter((i) => cards[i.id] && cards[i.id].due <= now),
    cards,
    now,
  ).slice(0, round)
  const fresh = pool.filter((i) => !cards[i.id]).slice(0, Math.max(0, newLimit))

  const out = []
  let d = 0
  let n = 0
  while (d < due.length || n < fresh.length) {
    for (let k = 0; k < 2 && d < due.length; k++) out.push(due[d++])
    if (n < fresh.length) out.push(fresh[n++])
  }
  return out.map((item) => ({ item, mode: modeFor(cards[item.id], item, { escucha, random }) }))
}

export function shouldRequeue(card, now = new Date(), windowMinutes = 20) {
  return card.due - now <= windowMinutes * 60_000
}

export function requeue(queue, index, entry, gap = 4) {
  const q = [...queue]
  q.splice(Math.min(q.length, index + 1 + gap), 0, entry)
  return q
}

export function summarize(items, cards, now = new Date()) {
  let due = 0
  let fresh = 0
  let learned = 0
  for (const i of items) {
    const c = cards[i.id]
    if (!c) fresh++
    else {
      if (c.due <= now) due++
      if (isLearned(c)) learned++
    }
  }
  return { due, fresh, learned, total: items.length }
}

export function nextDue(items, cards, now = new Date(), windowMinutes = 60) {
  const upcoming = items
    .map((i) => cards[i.id]?.due)
    .filter((d) => d && d > now)
    .sort((a, b) => a - b)
  if (!upcoming.length) return null
  const at = upcoming[0]
  const until = +at + windowMinutes * 60_000
  return { at, count: upcoming.filter((d) => d <= until).length }
}

export function pickDistractors(item, pool, n = 3, random = Math.random) {
  const meanings = new Set(acceptedAnswers(item.es).map(normalize))
  const own = new Set(acceptedAnswers(item.en).map((e) => e.toLowerCase()))
  const valid = pool.filter(
    (o) =>
      o.id !== item.id &&
      !acceptedAnswers(o.en).some((e) => own.has(e.toLowerCase())) &&
      !acceptedAnswers(o.es).some((e) => meanings.has(normalize(e))),
  )
  const related = (o) => item.categoria && o.categoria === item.categoria
  const same = shuffle(valid.filter(related), random)
  const other = shuffle(valid.filter((o) => !related(o)), random)
  return [...same, ...other].slice(0, n)
}

export function enAccepted(item, pool) {
  const meanings = new Set(acceptedAnswers(item.es).map(normalize))
  const same = pool.filter((o) => o.id !== item.id && acceptedAnswers(o.es).some((e) => meanings.has(normalize(e))))
  return [...new Set([...acceptedAnswers(item.en), ...same.flatMap((o) => acceptedAnswers(o.en))])]
}

export function regular(base) {
  if (base.endsWith('e')) return `${base}d`
  if (/[^aeiou]y$/.test(base)) return `${base.slice(0, -1)}ied`
  return `${base}ed`
}

export function verbOptions(item, pool, random = Math.random) {
  const right = acceptedAnswers(item.pasado)
  const taken = new Set(right.map((r) => r.toLowerCase()))
  const candidates = [regular(item.en), ...acceptedAnswers(item.participio), item.en, `${item.en}s`]
  const others = shuffle(
    pool.filter((o) => o.id !== item.id && o.categoria === item.categoria),
    random,
  ).map((o) => acceptedAnswers(o.pasado)[0])
  const wrong = []
  for (const c of [...candidates, ...others]) {
    if (wrong.length >= 3) break
    if (!taken.has(c.toLowerCase())) {
      taken.add(c.toLowerCase())
      wrong.push(c)
    }
  }
  return shuffle([{ text: right[0], correct: true }, ...wrong.map((text) => ({ text, correct: false }))], random)
}
