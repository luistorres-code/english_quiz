import { describe, expect, it } from 'vitest'
import { Rating } from 'ts-fsrs'
import { advance, learnRating, nextBatch, startLesson, topicProgress } from './learn'

const item = (id, categoria = null) => ({ id, en: id, es: [id], categoria })
const vocab = [item('a', 'Familia'), item('b', 'Familia'), item('c', 'Familia'), item('d', 'Comida'), item('e', 'Comida')]
const seen = { due: new Date(), state: 2 }

describe('nextBatch', () => {
  it('toma las no vistas del primer tema sin terminar', () => {
    const { items, category } = nextBatch(vocab, { a: seen }, { size: 8 })
    expect(category).toBe('Familia')
    expect(items.map((i) => i.id)).toEqual(['b', 'c'])
  })
  it('pasa al siguiente tema cuando uno se termina', () => {
    const { items, category } = nextBatch(vocab, { a: seen, b: seen, c: seen })
    expect(category).toBe('Comida')
    expect(items.map((i) => i.id)).toEqual(['d', 'e'])
  })
  it('respeta tamaño y tema pedido', () => {
    expect(nextBatch(vocab, {}, { size: 1 }).items.map((i) => i.id)).toEqual(['a'])
    expect(nextBatch(vocab, {}, { category: 'Comida' }).items.map((i) => i.id)).toEqual(['d', 'e'])
    expect(nextBatch(vocab, {}, { size: 0 }).items).toEqual([])
  })
  it('sin temas (verbos) va en orden', () => {
    const verbs = ['x', 'y', 'z'].map((id) => item(id))
    expect(nextBatch(verbs, { x: seen }, { size: 8 }).items.map((i) => i.id)).toEqual(['y', 'z'])
  })
})

describe('topicProgress', () => {
  it('cuenta vistas por tema', () => {
    expect(topicProgress(vocab, { a: seen, d: seen }, 'Familia')).toEqual({ seen: 1, total: 3 })
  })
})

function run(items, answer) {
  let lesson = startLesson(items)
  const order = []
  const finished = []
  while (lesson.index < lesson.queue.length) {
    const entry = lesson.queue[lesson.index]
    order.push(`${entry.id}:${entry.step}`)
    const r = advance(lesson, answer(entry))
    lesson = r.lesson
    if (r.finished) finished.push(r.finished)
  }
  return { lesson, order, finished }
}

describe('advance', () => {
  it('cada palabra pasa por conocer → reconocer → producir, espaciadas', () => {
    const { order, finished, lesson } = run(vocab.slice(0, 3), () => true)
    expect(finished.sort()).toEqual(['a', 'b', 'c'])
    for (const id of ['a', 'b', 'c']) {
      const steps = order.filter((o) => o.startsWith(`${id}:`))
      expect(steps).toEqual([`${id}:intro`, `${id}:reconoce`, `${id}:produce`])
    }
    expect(order.slice(0, 3)).toEqual(['a:intro', 'b:intro', 'c:intro'])
    expect(lesson.misses).toEqual({})
  })

  it('al fallar producir baja a reconocer y cuenta el error', () => {
    let failed = false
    const { order, lesson, finished } = run([item('a')], (e) => {
      if (e.step === 'produce' && !failed) return !(failed = true)
      return true
    })
    expect(order).toEqual(['a:intro', 'a:reconoce', 'a:produce', 'a:reconoce', 'a:produce'])
    expect(lesson.misses).toEqual({ a: 1 })
    expect(finished).toEqual(['a'])
  })

  it('al fallar reconocer se queda en reconocer', () => {
    let failed = false
    const { order } = run([item('a')], (e) => (e.step === 'reconoce' && !failed ? !(failed = true) : true))
    expect(order).toEqual(['a:intro', 'a:reconoce', 'a:reconoce', 'a:produce'])
  })
})

describe('learnRating', () => {
  it('Good sin errores, Hard con errores', () => {
    expect(learnRating(0)).toBe(Rating.Good)
    expect(learnRating(2)).toBe(Rating.Hard)
  })
})
