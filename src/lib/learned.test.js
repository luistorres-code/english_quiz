import { describe, expect, it } from 'vitest'
import { isLearned, Rating, review } from './srs'
import { mergeDay, reviveCard, sameDay } from './sync'

function goods(n, start = new Date('2026-10-01T10:00:00.000Z')) {
  let card
  let t = start
  const steps = []
  for (let i = 0; i < n; i++) {
    card = review(card, Rating.Good, t)
    steps.push({ card, at: t })
    t = new Date(+card.due)
  }
  return steps
}

describe('learned_at', () => {
  it('se fija con el repaso que deja la tarjeta aprendida', () => {
    const steps = goods(6)
    const first = steps.find((s) => isLearned(s.card))
    expect(first).toBeDefined()
    expect(first.card.learned_at).toEqual(first.at)
    expect(steps.at(-1).card.learned_at).toEqual(first.at)
    expect(steps[0].card.learned_at).toBeUndefined()
  })

  it('sobrevive a un olvido', () => {
    const last = goods(6).at(-1).card
    const lapsed = review(last, Rating.Again, new Date(+last.due + 86400000))
    expect(isLearned(lapsed)).toBe(false)
    expect(lapsed.learned_at).toEqual(last.learned_at)
  })

  it('no cambia el cálculo de FSRS', () => {
    const last = goods(6).at(-1).card
    const at = new Date(+last.due)
    const { learned_at, ...bare } = last
    const { learned_at: _a, ...withField } = review(last, Rating.Good, at)
    const { learned_at: _b, ...without } = review({ ...bare, learned_at: undefined }, Rating.Good, at)
    expect(withField).toEqual(without)
  })

  it('llega del servidor como texto y se revive como fecha', () => {
    const card = reviveCard({ due: '2026-12-20T00:00:00.000Z', learned_at: '2026-12-01T10:00:00.000Z' })
    expect(card.learned_at).toEqual(new Date('2026-12-01T10:00:00.000Z'))
    expect(reviveCard({ due: '2026-12-20T00:00:00.000Z' }).learned_at).toBeUndefined()
  })
})

describe('segundos por dispositivo', () => {
  it('máximo por dispositivo, idempotente', () => {
    const merged = mergeDay({ seconds: { cel: 300, compu: 120 } }, { seconds: { cel: 240, tablet: 60 } })
    expect(merged.seconds).toEqual({ cel: 300, compu: 120, tablet: 60 })
    expect(mergeDay(merged, { seconds: { cel: 240 } })).toEqual(merged)
  })

  it('sameDay compara los segundos sin importar el orden de las llaves', () => {
    expect(sameDay({ seconds: { a: 1, b: 2 } }, { seconds: { b: 2, a: 1 } })).toBe(true)
    expect(sameDay({ seconds: { a: 1 } }, { seconds: { a: 2 } })).toBe(false)
    expect(sameDay({ reviews: 1 }, { reviews: 1, seconds: {} })).toBe(true)
  })
})
