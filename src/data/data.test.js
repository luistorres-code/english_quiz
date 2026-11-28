import { describe, expect, it } from 'vitest'
import { ALL, DECKS, LECTURAS, POINTS, SETS, SLANG } from './load'
import { checkFrase, parseFrase, validateSet } from '../lib/frases'
import { acceptedAnswers, checkEnglish } from '../lib/answer'

const frases = DECKS.find((d) => d.key === 'frases').items
const pointIds = new Set(POINTS.map((p) => p.id))

describe('frases', () => {
  it('todos los archivos pasan la validación', () => {
    expect(SETS.flatMap(validateSet)).toEqual([])
  })

  it('los ids de progreso son únicos', () => {
    const ids = DECKS.flatMap((d) => d.items.map((i) => i.id))
    expect(ids.length).toBe(new Set(ids).size)
  })

  it('cada "punto" existe en gramática', () => {
    expect(SETS.filter((s) => s.punto && !pointIds.has(s.punto)).map((s) => s.id)).toEqual([])
  })

  it.each(frases.map((f) => [f.id, f]))('%s: toda respuesta aceptada se califica como correcta', (_, item) => {
    if (item.formato === 'completar') {
      const blanks = parseFrase(item.frase).filter((p) => p.blank !== undefined)
      const longest = Math.max(...blanks.map((b) => b.answers.length))
      for (let k = 0; k < longest; k++) {
        const given = blanks.map((b) => b.answers[Math.min(k, b.answers.length - 1)])
        expect(checkFrase(item, given).correct).toBe(true)
      }
      for (const e of blanks.length === 1 ? item.errores ?? [] : []) {
        expect(checkFrase(item, [e]).correct, `"${e}" figura como error pero se acepta`).toBe(false)
      }
    } else {
      for (const r of item.respuesta) expect(checkFrase(item, [r]).correct).toBe(true)
    }
  })

  it('corregir: la frase incorrecta no se acepta tal cual', () => {
    const bad = frases.filter((f) => f.formato === 'corregir' && checkFrase(f, [f.incorrecta]).correct)
    expect(bad.map((f) => f.id)).toEqual([])
  })

  it('ordenar: las fichas alcanzan para escribir la respuesta', () => {
    const bad = frases.filter((f) => {
      if (f.formato !== 'ordenar') return false
      const tiles = f.palabras.join(' ').toLowerCase().replace(/[.,!?]/g, '').split(/\s+/).sort().join(' ')
      const answer = f.respuesta[0].toLowerCase().replace(/[.,!?]/g, '').split(/\s+/).sort().join(' ')
      return tiles !== answer && !answer.split(' ').every((w) => tiles.split(' ').includes(w))
    })
    expect(bad.map((f) => f.id)).toEqual([])
  })
})

describe('vocabulario y verbos', () => {
  it.each(DECKS.slice(0, 2).flatMap((d) => d.items).map((i) => [i.id, i]))('%s está completo', (_, item) => {
    expect(item.en?.trim()).toBeTruthy()
    expect(item.es.length).toBeGreaterThan(0)
    if (item.deck === 'verbos') {
      for (const f of ['pasado', 'participio']) for (const a of acceptedAnswers(item[f])) expect(checkEnglish(a, item[f]).result).toBe('correct')
    }
  })
})

describe('lecturas', () => {
  it.each(LECTURAS.map((l) => [l.id, l]))('%s tiene texto y preguntas válidas', (_, l) => {
    expect(l.texto.length).toBeGreaterThan(0)
    for (const q of l.preguntas) {
      if (q.formato === 'elegir') expect(q.opciones).toContain(q.respuesta)
      if (q.formato === 'responder') expect(q.respuesta.length).toBeGreaterThan(0)
      if (q.formato === 'verdadero') expect(typeof q.respuesta).toBe('boolean')
    }
  })
})

describe('slang', () => {
  it('no entra en ningún mazo ni en el repaso', () => {
    const ids = new Set(ALL.items.map((i) => i.id))
    expect(SLANG.filter((s) => ids.has(s.id))).toEqual([])
    expect(DECKS.map((d) => d.key)).not.toContain('slang')
  })

  it.each(SLANG.map((i) => [i.id, i]))('%s está completo y se califica bien', (_, item) => {
    expect(item.es.length).toBeGreaterThan(0)
    expect(item.ejemplo).toBeTruthy()
    for (const a of acceptedAnswers(item.en)) expect(checkEnglish(a, item.en, { loose: true }).result).toBe('correct')
  })
})
