import { describe, expect, it } from 'vitest'
import { State } from 'ts-fsrs'
import { buildQueue, enAccepted, modeFor, pickDistractors, verbOptions } from './session'

const now = new Date('2026-11-28T12:00:00')
const past = new Date('2026-11-27T12:00:00')
const word = (en, es, categoria = null) => ({ id: `vocabulario:${en}`, deck: 'vocabulario', en, es: [es], categoria })
const review = { state: State.Review, due: past }
const learning = { state: State.Learning, due: past }

describe('modeFor', () => {
  it('las frases llevan pista hasta madurar', () => {
    expect(modeFor(learning, { deck: 'frases' })).toBe('hint')
    expect(modeFor(review, { deck: 'frases' })).toBe('type')
  })

  it('siempre se escribe; nunca opción múltiple en el repaso', () => {
    expect(modeFor(undefined, { deck: 'vocabulario' })).toBe('type')
    expect(modeFor(learning, { deck: 'verbos' })).toBe('type')
  })

  it('el dictado y la dirección inversa solo entran con tarjetas maduras y si están activados', () => {
    expect(modeFor(review, { deck: 'vocabulario' }, { dictado: true, random: () => 0.1 })).toBe('dictado')
    expect(modeFor(review, { deck: 'vocabulario' }, { inverso: true, random: () => 0.4 })).toBe('reverse')
    expect(modeFor(review, { deck: 'vocabulario' }, { random: () => 0.1 })).toBe('type')
  })
})

describe('buildQueue', () => {
  it('pone vencidas primero y una nueva cada dos', () => {
    const items = ['a', 'b', 'c', 'd'].map((x) => word(x, x))
    const cards = { [items[0].id]: review, [items[1].id]: review }
    const q = buildQueue({ items, cards, now, newLimit: 1 })
    expect(q.map((e) => e.item.en)).toEqual(['a', 'b', 'c'])
  })
})

describe('pickDistractors', () => {
  it('nunca ofrece una palabra con el mismo significado', () => {
    const item = word('car', 'coche', 'Transporte')
    const pool = [item, word('auto', 'coche', 'Transporte'), word('bus', 'autobús', 'Transporte'), word('dog', 'perro')]
    const d = pickDistractors(item, pool, 3, () => 0)
    expect(d.map((o) => o.en)).toEqual(['bus', 'dog'])
  })
})

describe('verbOptions', () => {
  it('incluye el pasado correcto y errores típicos', () => {
    const go = { id: 'verbos:go', en: 'go', pasado: 'went', participio: 'gone', categoria: 'x' }
    const opts = verbOptions(go, [go], () => 0)
    expect(opts.filter((o) => o.correct).map((o) => o.text)).toEqual(['went'])
    expect(opts.map((o) => o.text).sort()).toEqual(['go', 'goed', 'gone', 'went'])
  })
})

describe('enAccepted', () => {
  it('acepta sinónimos que comparten traducción', () => {
    const item = word('appointment', 'cita')
    const pool = [item, word('date', 'cita'), word('meeting', 'reunión')]
    expect(enAccepted(item, pool)).toEqual(['appointment', 'date'])
  })
})
