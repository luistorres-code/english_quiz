import { describe, expect, it } from 'vitest'
import { State } from 'ts-fsrs'
import { buildQueue, enAccepted, freeMode, modeFor, nextDue, pickDistractors, summarize, verbOptions } from './session'

const now = new Date('2026-11-28T12:00:00')
const past = new Date('2026-11-27T12:00:00')
const word = (en, es, categoria = null) => ({ id: `vocabulario:${en}`, deck: 'vocabulario', en, es: [es], categoria })
const review = { state: State.Review, due: past }
const learning = { state: State.Learning, due: past }

describe('modeFor', () => {
  it('las frases se escriben sin pista desde el principio', () => {
    expect(modeFor(learning, { deck: 'frases' })).toBe('type')
    expect(modeFor(review, { deck: 'frases' })).toBe('type')
  })

  it('siempre se escribe; nunca opción múltiple ni inverso en el repaso', () => {
    expect(modeFor(undefined, { deck: 'vocabulario' })).toBe('type')
    expect(modeFor(learning, { deck: 'verbos' })).toBe('type')
    for (const r of [0, 0.4, 0.6, 0.99]) expect(modeFor(review, { deck: 'vocabulario' }, { random: () => r })).not.toBe('reverse')
  })

  it('la escucha solo entra con vocabulario maduro y si está activada', () => {
    expect(modeFor(review, { deck: 'vocabulario' }, { random: () => 0.1 })).toBe('dictado')
    expect(modeFor(review, { deck: 'vocabulario' }, { random: () => 0.5 })).toBe('type')
    expect(modeFor(review, { deck: 'vocabulario' }, { escucha: false, random: () => 0.1 })).toBe('type')
    expect(modeFor(learning, { deck: 'vocabulario' }, { random: () => 0.1 })).toBe('type')
    expect(modeFor(review, { deck: 'verbos' }, { random: () => 0.1 })).toBe('type')
  })
})

describe('freeMode', () => {
  it('voltear y reconocer no ponen nota; producir y escuchar sí', () => {
    expect(freeMode({ formato: 'voltear', dir: 'oido' })).toEqual({ mode: 'flash', graded: false })
    expect(freeMode({ dir: 'en' })).toEqual({ mode: 'reverse', graded: false })
    expect(freeMode({ dir: 'oido' })).toEqual({ mode: 'dictado' })
    expect(freeMode()).toEqual({ mode: 'type' })
  })
  it('buildQueue libre aplica el formato a cada tarjeta', () => {
    const items = ['a', 'b'].map((x) => word(x, x))
    const q = buildQueue({ items, cards: {}, now, free: true, formato: 'voltear' })
    expect(q.every((e) => e.mode === 'flash' && e.graded === false)).toBe(true)
  })
})

describe('summarize', () => {
  it('aprendida pide intervalo de 7 días o más', () => {
    const items = ['a', 'b', 'c'].map((x) => word(x, x))
    const cards = {
      [items[0].id]: { state: State.Review, due: new Date('2026-12-20'), scheduled_days: 10 },
      [items[1].id]: { state: State.Review, due: new Date('2026-11-30'), scheduled_days: 2 },
    }
    expect(summarize(items, cards, now)).toEqual({ due: 0, fresh: 1, learned: 1, total: 3 })
  })
})

describe('nextDue', () => {
  it('da la próxima tarjeta y cuántas caen en la hora siguiente', () => {
    const items = ['a', 'b', 'c', 'd'].map((x) => word(x, x))
    const at = (min) => new Date(+now + min * 60_000)
    const cards = { [items[0].id]: { due: at(30) }, [items[1].id]: { due: at(80) }, [items[2].id]: { due: at(200) }, [items[3].id]: { due: past } }
    expect(nextDue(items, cards, now)).toEqual({ at: at(30), count: 2 })
    expect(nextDue(items, {}, now)).toBe(null)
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
