import { describe, expect, it } from 'vitest'
import { revive } from './storage'

const saved = (version, cursor = 2558) => ({ version, cards: {}, days: {}, settings: {}, sync: { cursor, outbox: [{ id: 'e1' }], dirtyDays: ['2026-12-14'], baselineSent: true, userId: 'u' } })

describe('revive', () => {
  it('un dispositivo que viene de la versión anterior vuelve a descargar todo una vez', () => {
    const s = revive(saved(2))
    expect(s.sync.cursor).toBe(0)
    expect(s.sync.outbox).toEqual([{ id: 'e1' }])
    expect(s.sync.dirtyDays).toEqual(['2026-12-14'])
    expect(s.sync.baselineSent).toBe(true)
    expect(s.version).toBe(3)
  })

  it('ya en la versión nueva conserva su cursor', () => {
    expect(revive(saved(3)).sync.cursor).toBe(2558)
  })
})
