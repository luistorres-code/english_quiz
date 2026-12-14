import { describe, expect, it } from 'vitest'
import { addPass, skillOfMode } from './skills'
import { apiMode, applyServer, bestReading, buildBody, emptySync, makeEvent, markDay, markReading, mergeDay } from './sync'

const now = new Date('2026-12-11T12:00:00.000Z')
const card = (iso, reps = 1) => ({ due: new Date(iso), last_review: new Date(iso), reps, state: 2, stability: 3, difficulty: 5 })
const base = (over = {}) => ({ cards: {}, days: {}, lecturas: {}, sync: emptySync(), ...over })
const reading = (good, total) => ({ good, total, at: '2026-12-10T00:00:00.000Z' })

describe('apiMode', () => {
  it('traduce los modos de la app a los del servidor', () => {
    expect(apiMode('type')).toBe('escribir')
    expect(apiMode('hint')).toBe('escribir')
    expect(apiMode('dictado')).toBe('escuchar')
    expect(apiMode('reverse')).toBe('reconocer')
    expect(apiMode('choice')).toBe('reconocer')
    expect(apiMode('flash')).toBe('reconocer')
  })
})

describe('buildBody', () => {
  it('la primera vez manda todo: tarjetas, días y lecturas', () => {
    const s = base({
      cards: { a: card('2026-12-01T00:00:00Z') },
      days: { '2026-12-01': { reviews: 2, newSeen: 1, sealed: true } },
      lecturas: { l1: reading(3, 4) },
    })
    const body = buildBody('englifish', s)
    expect(body.baseline.cards.a.due).toBe('2026-12-01T00:00:00.000Z')
    expect(body.days).toEqual(s.days)
    expect(body.extras).toEqual({ 'lectura:l1': reading(3, 4) })
  })
  it('después solo la cola, los días y las lecturas tocadas', () => {
    const ev = makeEvent('a', { id: 'e1', mode: 'escribir', rating: 3, correct: true, now })
    const s = base({
      days: { '2026-12-01': { reviews: 1 }, '2026-12-11': { reviews: 4 } },
      lecturas: { l1: reading(3, 4), l2: reading(1, 4) },
      sync: { ...emptySync(), baselineSent: true, cursor: 9, outbox: [ev], dirtyDays: ['2026-12-11'], dirtyReadings: ['l2'] },
    })
    const body = buildBody('englifish', s)
    expect(body.baseline).toBeUndefined()
    expect(body.reviews).toEqual([ev])
    expect(Object.keys(body.days)).toEqual(['2026-12-11'])
    expect(body.extras).toEqual({ 'lectura:l2': reading(1, 4) })
  })
})

describe('applyServer', () => {
  it('suma las habilidades que el servidor reporta', () => {
    const s = base({ skills: { a: { leer: true } } })
    const passes = [{ item_id: 'a', mode: 'escuchar' }, { item_id: 'b', mode: 'escribir' }, { item_id: 'c', mode: 'producir' }]
    const next = applyServer(s, { reviews: [], days: {} }, { cursor: 1, cards: {}, days: {}, extras: {}, passes }, { now, skillOfPass: skillOfMode, addPass })
    expect(next.skills).toEqual({ a: { leer: true, escuchar: true }, b: { escribir: true } })
  })
  it('el servidor manda, salvo en tarjetas con repasos aún en la cola', () => {
    const sentEv = makeEvent('a', { id: 'e1', mode: 'escribir', rating: 3, correct: true, now })
    const newEv = makeEvent('b', { id: 'e2', mode: 'escribir', rating: 3, correct: true, now })
    const s = base({
      cards: { a: card('2026-12-01T00:00:00Z'), b: card('2026-12-11T12:00:00Z', 5) },
      sync: { ...emptySync(), baselineSent: true, outbox: [sentEv, newEv] },
    })
    const sent = { reviews: [sentEv], days: {} }
    const payload = { cursor: 12, cards: { a: { due: '2026-12-20T00:00:00.000Z', reps: 4 }, b: { due: '2026-12-02T00:00:00.000Z', reps: 1 } }, days: {}, extras: {} }
    const next = applyServer(s, sent, payload, { now })
    expect(next.cards.a.reps).toBe(4)
    expect(next.cards.a.due).toEqual(new Date('2026-12-20T00:00:00.000Z'))
    expect(next.cards.b.reps).toBe(5)
    expect(next.sync.outbox).toEqual([newEv])
    expect(next.sync.cursor).toBe(12)
    expect(next.sync.lastSync).toBe(now.toISOString())
  })
  it('combina días y suelta solo los que no cambiaron desde el envío', () => {
    const s = base({
      days: { '2026-12-10': { reviews: 2, newSeen: 0, sealed: false }, '2026-12-11': { reviews: 5, newSeen: 0, sealed: false } },
      sync: markDay(markDay(emptySync(), '2026-12-10'), '2026-12-11'),
    })
    const sent = { reviews: [], days: { '2026-12-10': { reviews: 2, newSeen: 0, sealed: false }, '2026-12-11': { reviews: 4, newSeen: 0, sealed: false } } }
    const payload = { cursor: 3, cards: {}, days: { '2026-12-10': { reviews: 7, newSeen: 1, sealed: true } }, extras: {} }
    const next = applyServer(s, sent, payload, { now })
    expect(next.days['2026-12-10']).toEqual(mergeDay({ reviews: 7, newSeen: 1, sealed: true }))
    expect(next.sync.dirtyDays).toEqual(['2026-12-11'])
  })
  it('cada lectura se queda con el mejor puntaje y vuelve a subir si la local es mejor', () => {
    const s = base({
      lecturas: { l1: reading(4, 4), l2: reading(1, 4) },
      sync: markReading({ ...emptySync(), baselineSent: true }, 'l1'),
    })
    const sent = { reviews: [], days: {}, extras: { 'lectura:l1': reading(4, 4) } }
    const payload = { cursor: 5, cards: {}, days: {}, extras: { 'lectura:l1': reading(2, 4), 'lectura:l2': reading(3, 4), 'lectura:l3': reading(1, 2) } }
    const next = applyServer(s, sent, payload, { now })
    expect(next.lecturas).toEqual({ l1: reading(4, 4), l2: reading(3, 4), l3: reading(1, 2) })
    expect(next.sync.dirtyReadings).toEqual(['l1'])
  })
  it('una lectura subida sin cambios deja de estar pendiente', () => {
    const s = base({ lecturas: { l1: reading(3, 4) }, sync: markReading({ ...emptySync(), baselineSent: true }, 'l1') })
    const sent = { reviews: [], days: {}, extras: { 'lectura:l1': reading(3, 4) } }
    const next = applyServer(s, sent, { cursor: 6, cards: {}, days: {}, extras: { 'lectura:l1': reading(3, 4) } }, { now })
    expect(next.sync.dirtyReadings).toEqual([])
  })
  it('bestReading prefiere el mejor porcentaje y, si empatan, el que ya había', () => {
    expect(bestReading(reading(2, 4), reading(3, 4))).toEqual(reading(3, 4))
    const mine = { good: 2, total: 4, at: 'x' }
    expect(bestReading(mine, reading(1, 2))).toBe(mine)
    expect(bestReading(undefined, mine)).toBe(mine)
  })
})
