import { describe, expect, it } from 'vitest'
import { gradeFor, isLearned, previewIntervals, Rating, review, State } from './srs'

describe('gradeFor', () => {
  it('fallo = Again, con ayuda = Hard, limpio = Good', () => {
    expect(gradeFor({ correct: false })).toBe(Rating.Again)
    expect(gradeFor({ correct: true, assisted: true })).toBe(Rating.Hard)
    expect(gradeFor({ correct: true })).toBe(Rating.Good)
  })
  it('fallar la escucha nunca baja de Hard', () => {
    expect(gradeFor({ correct: false, mode: 'dictado' })).toBe(Rating.Hard)
    expect(gradeFor({ correct: true, mode: 'dictado' })).toBe(Rating.Good)
  })
  it('nunca da Easy', () => {
    for (const correct of [true, false]) for (const assisted of [true, false]) for (const mode of [null, 'dictado', 'type'])
      expect(gradeFor({ correct, assisted, mode })).not.toBe(Rating.Easy)
  })
})

describe('previewIntervals', () => {
  it('solo ofrece Again, Hard y Good', () => {
    expect(Object.keys(previewIntervals(undefined)).map(Number)).toEqual([Rating.Again, Rating.Hard, Rating.Good])
  })
})

describe('isLearned', () => {
  it('pide estado Review con intervalo de al menos 7 días', () => {
    expect(isLearned(undefined)).toBe(false)
    expect(isLearned({ state: State.Learning, scheduled_days: 10 })).toBe(false)
    expect(isLearned({ state: State.Review, scheduled_days: 3 })).toBe(false)
    expect(isLearned({ state: State.Review, scheduled_days: 7 })).toBe(true)
  })
  it('no se alcanza en un solo día de aciertos', () => {
    const now = new Date('2026-12-11T10:00:00')
    let card = review(undefined, Rating.Good, now)
    card = review(card, Rating.Good, new Date(+card.due))
    expect(isLearned(card)).toBe(false)
  })
})
