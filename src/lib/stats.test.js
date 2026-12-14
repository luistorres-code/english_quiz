import { describe, expect, it } from 'vitest'
import { bestStreak, daySeconds, forecast, formatDuration, periodRange, rangeLabel, series, streakUntil, totals, yearWeeks } from './stats'
import { dayKey } from './dates'

const now = new Date(2026, 11, 14, 18, 30)
const learnedCard = (iso) => ({ due: new Date(2027, 0, 30), state: 2, scheduled_days: 20, learned_at: iso })

describe('periodRange', () => {
  it('semana de lunes a domingo, mes y año', () => {
    const w = periodRange('week', now)
    expect([dayKey(w.start), dayKey(w.end)]).toEqual(['2026-12-14', '2026-12-21'])
    expect(dayKey(periodRange('week', now, -1).start)).toBe('2026-12-07')
    const m = periodRange('month', now, 1)
    expect([dayKey(m.start), dayKey(m.end)]).toEqual(['2027-01-01', '2027-02-01'])
    const y = periodRange('year', now)
    expect([dayKey(y.start), dayKey(y.end)]).toEqual(['2026-01-01', '2027-01-01'])
  })

  it('domingo pertenece a la semana que empezó el lunes anterior', () => {
    expect(dayKey(periodRange('week', new Date(2026, 11, 20, 23)).start)).toBe('2026-12-14')
  })

  it('etiquetas', () => {
    expect(rangeLabel(periodRange('week', now), now)).toBe('Esta semana')
    expect(rangeLabel(periodRange('month', now, -1), now)).toBe('Noviembre')
    expect(rangeLabel(periodRange('month', now, -12), now)).toBe('Diciembre 2025')
    expect(rangeLabel(periodRange('year', now, -1), now)).toBe('2025')
  })
})

describe('totals y series', () => {
  const days = {
    '2026-12-13': { reviews: 10, newSeen: 4, sealed: true, seconds: { a: 600 } },
    '2026-12-14': { reviews: 5, newSeen: 2, sealed: true, seconds: { a: 300, b: 120 } },
    '2026-12-15': { reviews: 1, newSeen: 1, sealed: false },
    '2026-11-30': { reviews: 3, newSeen: 0, sealed: true, seconds: { a: 60 } },
  }
  const cards = { x: learnedCard('2026-12-14T10:00:00.000Z'), y: learnedCard('2026-12-01T10:00:00.000Z'), z: { due: new Date() } }

  it('suma segundos de todos los dispositivos', () => {
    expect(daySeconds(days['2026-12-14'])).toBe(420)
    expect(daySeconds(undefined)).toBe(0)
  })

  it('semana: tiempo, nuevas, aprendidas, sellados y días transcurridos', () => {
    const t = totals(days, cards, periodRange('week', now), now)
    expect(t).toEqual({ seconds: 420, newSeen: 3, learned: 1, sealed: 1, elapsed: 1, perActiveDay: 420 })
  })

  it('mes y año', () => {
    const m = totals(days, cards, periodRange('month', now), now)
    expect(m).toMatchObject({ seconds: 1020, newSeen: 7, learned: 2, sealed: 2, elapsed: 14, perActiveDay: 510 })
    expect(totals(days, cards, periodRange('year', now), now).seconds).toBe(1080)
  })

  it('series por día y por mes', () => {
    const week = series(days, periodRange('week', now))
    expect(week.map((b) => b.label)).toEqual(['L', 'M', 'M', 'J', 'V', 'S', 'D'])
    expect(week[0].seconds).toBe(420)
    expect(series(days, periodRange('month', now))).toHaveLength(31)
    const year = series(days, periodRange('year', now))
    expect(year).toHaveLength(12)
    expect(year[10].seconds).toBe(60)
    expect(year[11].seconds).toBe(1020)
  })
})

describe('rachas', () => {
  const days = {
    '2026-12-01': { sealed: true },
    '2026-12-02': { sealed: true },
    '2026-12-03': { sealed: true },
    '2026-12-04': { sealed: false },
    '2026-12-12': { sealed: true },
    '2026-12-13': { sealed: true },
  }
  it('racha actual sin contar hoy si aún no se sella', () => {
    expect(streakUntil(days, now)).toBe(2)
    expect(streakUntil({ ...days, '2026-12-14': { sealed: true } }, now)).toBe(3)
  })
  it('mejor racha, cruzando fin de mes', () => {
    expect(bestStreak(days)).toBe(3)
    expect(bestStreak({ '2026-11-30': { sealed: true }, '2026-12-01': { sealed: true } })).toBe(2)
    expect(bestStreak({})).toBe(0)
  })
})

describe('forecast', () => {
  it('lo vencido cuenta hoy y lo lejano no aparece', () => {
    const cards = {
      a: { due: new Date(2026, 11, 10) },
      b: { due: new Date(2026, 11, 14, 23) },
      c: { due: new Date(2026, 11, 15, 8) },
      d: { due: new Date(2026, 11, 20, 9) },
      e: { due: new Date(2026, 11, 21, 9) },
    }
    expect(forecast(cards, now).map((d) => d.count)).toEqual([2, 1, 0, 0, 0, 0, 1])
  })
})

describe('otros', () => {
  it('semanas del año empiezan en lunes y cubren todo el año', () => {
    const weeks = yearWeeks(2026)
    const days = weeks.flat().filter((d) => d.inYear)
    expect(days).toHaveLength(365)
    expect(weeks[0][0].date.getDay()).toBe(1)
  })
  it('formato de duración', () => {
    expect(formatDuration(0)).toBe('0 min')
    expect(formatDuration(20)).toBe('< 1 min')
    expect(formatDuration(45 * 60)).toBe('45 min')
    expect(formatDuration(3 * 3600)).toBe('3 h')
    expect(formatDuration(3 * 3600 + 20 * 60)).toBe('3 h 20 min')
  })
})
