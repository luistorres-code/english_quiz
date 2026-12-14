import { describe, expect, it } from 'vitest'
import { Rating, review } from './srs'
import { BACKLOG_LIMIT, byRisk, dueCount, duePending, newsPaused, ROUND_SIZE } from './pace'
import { buildQueue } from './session'
import { newLeftToday } from './storage'

const now = new Date('2026-12-14T18:00:00.000Z')
const day = 86400000

function reviewedCard(steps, lastAt) {
  let card
  let t = new Date(+lastAt - steps * 3 * day)
  for (let i = 0; i < steps; i++) {
    card = review(card, Rating.Good, t)
    t = new Date(+t + 3 * day)
  }
  return { ...card, due: new Date(+now - day) }
}

function manyDue(n) {
  const items = Array.from({ length: n }, (_, i) => ({ id: `vocabulario:w${i}`, es: ['x'] }))
  const cards = Object.fromEntries(items.map((it, i) => [it.id, { due: new Date(+now - (i + 1) * 60_000), state: 2, scheduled_days: 1 }]))
  return { items, cards }
}

describe('pendientes', () => {
  it('cuenta lo vencido', () => {
    const { items, cards } = manyDue(3)
    cards.later = { due: new Date(+now + day) }
    expect(dueCount(cards, now)).toBe(3)
    expect(duePending(items.slice(0, 2), cards, now)).toBe(2)
  })

  it('pausa lo nuevo solo por encima del límite', () => {
    expect(newsPaused(manyDue(BACKLOG_LIMIT).cards, now)).toBe(false)
    expect(newsPaused(manyDue(BACKLOG_LIMIT + 1).cards, now)).toBe(true)
    const base = { settings: { newPerDay: 15 }, days: {} }
    expect(newLeftToday({ ...base, cards: manyDue(BACKLOG_LIMIT).cards }, now)).toBe(15)
    expect(newLeftToday({ ...base, cards: manyDue(BACKLOG_LIMIT + 1).cards }, now)).toBe(0)
  })
})

describe('rondas', () => {
  it('una ronda toma como máximo ROUND_SIZE repasos', () => {
    const { items, cards } = manyDue(80)
    const q = buildQueue({ items, cards, now, newLimit: 0, round: ROUND_SIZE, random: () => 0.9 })
    expect(q).toHaveLength(ROUND_SIZE)
    expect(buildQueue({ items, cards, now, newLimit: 0, random: () => 0.9 })).toHaveLength(80)
  })

  it('primero lo que más riesgo tiene de olvidarse', () => {
    const solid = reviewedCard(5, now)
    const fragile = reviewedCard(1, now)
    const items = [{ id: 'solid' }, { id: 'fragile' }]
    const cards = { solid, fragile }
    expect(byRisk(items, cards, now).map((i) => i.id)).toEqual(['fragile', 'solid'])
  })

  it('sin datos de FSRS ordena por vencimiento', () => {
    const { items, cards } = manyDue(3)
    expect(byRisk(items, cards, now).map((i) => i.id)).toEqual(['vocabulario:w2', 'vocabulario:w1', 'vocabulario:w0'])
  })
})
