import { retrievability } from './srs'

export const ROUND_SIZE = 25
export const BACKLOG_LIMIT = 50

const isDue = (card, now) => Boolean(card?.due) && new Date(card.due) <= now

export function dueCount(cards, now = new Date()) {
  let n = 0
  for (const card of Object.values(cards)) if (isDue(card, now)) n++
  return n
}

export function duePending(items, cards, now = new Date()) {
  return items.filter((i) => isDue(cards[i.id], now)).length
}

export function newsPaused(cards, now = new Date()) {
  return dueCount(cards, now) > BACKLOG_LIMIT
}

function risk(card, now) {
  if (!(card?.stability > 0)) return -Infinity
  const r = retrievability(card, now)
  return Number.isFinite(r) ? r : -Infinity
}

export function byRisk(items, cards, now = new Date()) {
  const r = new Map(items.map((i) => [i.id, risk(cards[i.id], now)]))
  return [...items].sort((a, b) => r.get(a.id) - r.get(b.id) || cards[a.id].due - cards[b.id].due)
}
