import { describe, expect, it } from 'vitest'
import { mergeProgress } from './merge'

const card = (day, reps = 1) => ({ due: new Date(`2026-11-${day}T12:00:00`), last_review: new Date(`2026-11-${day}T10:00:00`), reps })
const state = (cards, days = {}, settings = { newPerDay: 16 }) => ({ version: 1, cards, days, settings })

describe('mergeProgress', () => {
  it('agrega tarjetas que solo existen en el otro dispositivo', () => {
    const { state: s, added, updated } = mergeProgress(state({ a: card(10) }), state({ b: card(11) }))
    expect(Object.keys(s.cards).sort()).toEqual(['a', 'b'])
    expect([added, updated]).toEqual([1, 0])
  })

  it('en conflicto gana el repaso más reciente', () => {
    const local = state({ a: card(10), b: card(20) })
    const other = state({ a: card(15), b: card(12) })
    const { state: s, added, updated } = mergeProgress(local, other)
    expect(s.cards.a).toBe(other.cards.a)
    expect(s.cards.b).toBe(local.cards.b)
    expect([added, updated]).toEqual([0, 1])
  })

  it('si la fecha empata, gana la de más repasos', () => {
    const { state: s } = mergeProgress(state({ a: card(10, 2) }), state({ a: card(10, 5) }))
    expect(s.cards.a.reps).toBe(5)
  })

  it('combina días con máximos y el sello de cualquiera', () => {
    const local = state({}, { '2026-11-10': { reviews: 30, newSeen: 5, sealed: false } })
    const other = state({}, { '2026-11-10': { reviews: 12, newSeen: 8, sealed: true }, '2026-11-11': { reviews: 4, newSeen: 0, sealed: true } })
    const { state: s } = mergeProgress(local, other)
    expect(s.days['2026-11-10']).toEqual({ reviews: 30, newSeen: 8, sealed: true })
    expect(s.days['2026-11-11'].sealed).toBe(true)
  })

  it('conserva los ajustes locales', () => {
    const { state: s } = mergeProgress(state({}, {}, { newPerDay: 16 }), state({}, {}, { newPerDay: 50 }))
    expect(s.settings.newPerDay).toBe(16)
  })

  it('es idempotente', () => {
    const local = state({ a: card(10) }, { '2026-11-10': { reviews: 3, newSeen: 1, sealed: true } })
    const other = state({ a: card(12), b: card(9) }, { '2026-11-12': { reviews: 2, newSeen: 2, sealed: false } })
    const once = mergeProgress(local, other).state
    const twice = mergeProgress(once, other)
    expect(twice.state).toEqual(once)
    expect([twice.added, twice.updated]).toEqual([0, 0])
  })
})
