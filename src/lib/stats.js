import { addDays, dayKey } from './dates'
import { isLearned } from './srs'

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const WEEKDAY_INITIAL = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const longDay = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short' })
const shortDay = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' })

export function daySeconds(day) {
  return Object.values(day?.seconds ?? {}).reduce((sum, s) => sum + s, 0)
}

export function parseDay(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

export const weekdayIndex = (d) => (d.getDay() + 6) % 7

export function mondayOf(d) {
  const day = startOfDay(d)
  return addDays(day, -weekdayIndex(day))
}

export function periodRange(kind, now = new Date(), offset = 0) {
  if (kind === 'week') {
    const start = addDays(mondayOf(now), 7 * offset)
    return { kind, start, end: addDays(start, 7) }
  }
  if (kind === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth() + offset, 1)
    return { kind, start, end: new Date(start.getFullYear(), start.getMonth() + 1, 1) }
  }
  const start = new Date(now.getFullYear() + offset, 0, 1)
  return { kind, start, end: new Date(start.getFullYear() + 1, 0, 1) }
}

export function rangeLabel(range, now = new Date()) {
  const current = periodRange(range.kind, now)
  if (+current.start === +range.start) return { week: 'Esta semana', month: 'Este mes', year: 'Este año' }[range.kind]
  if (range.kind === 'week') return `${shortDay.format(range.start)} – ${shortDay.format(addDays(range.end, -1))}`
  if (range.kind === 'month') {
    const name = MONTHS[range.start.getMonth()]
    return range.start.getFullYear() === now.getFullYear() ? cap(name) : `${cap(name)} ${range.start.getFullYear()}`
  }
  return String(range.start.getFullYear())
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

export function eachDay(range) {
  const out = []
  for (let d = range.start; d < range.end; d = addDays(d, 1)) out.push(d)
  return out
}

const inRange = (key, range) => key >= dayKey(range.start) && key < dayKey(range.end)

export function totals(days, cards, range, now = new Date()) {
  let seconds = 0
  let newSeen = 0
  let sealed = 0
  let active = 0
  for (const [key, day] of Object.entries(days)) {
    if (!inRange(key, range)) continue
    const s = daySeconds(day)
    seconds += s
    newSeen += day?.newSeen ?? 0
    if (day?.sealed) sealed++
    if (s > 0) active++
  }
  const from = +range.start
  const to = +range.end
  let learned = 0
  for (const card of Object.values(cards)) {
    const t = card?.learned_at ? +new Date(card.learned_at) : NaN
    if (t >= from && t < to) learned++
  }
  const today = dayKey(now)
  const elapsed = eachDay(range).filter((d) => dayKey(d) <= today).length
  return { seconds, newSeen, learned, sealed, elapsed, perActiveDay: active ? Math.round(seconds / active) : 0 }
}

export function series(days, range) {
  if (range.kind === 'year') {
    const year = range.start.getFullYear()
    return MONTHS.map((name, m) => {
      const prefix = `${year}-${String(m + 1).padStart(2, '0')}`
      let seconds = 0
      for (const [key, day] of Object.entries(days)) if (key.startsWith(prefix)) seconds += daySeconds(day)
      return { key: prefix, label: name.charAt(0).toUpperCase(), long: `${cap(name)} ${year}`, seconds }
    })
  }
  return eachDay(range).map((d) => {
    const key = dayKey(d)
    return {
      key,
      label: range.kind === 'week' ? WEEKDAY_INITIAL[weekdayIndex(d)] : String(d.getDate()),
      long: longDay.format(d),
      seconds: daySeconds(days[key]),
    }
  })
}

export function streakUntil(days, now = new Date()) {
  let d = startOfDay(now)
  if (!days[dayKey(d)]?.sealed) d = addDays(d, -1)
  let n = 0
  while (days[dayKey(d)]?.sealed) {
    n++
    d = addDays(d, -1)
  }
  return n
}

export function bestStreak(days) {
  const keys = Object.keys(days)
    .filter((k) => days[k]?.sealed)
    .sort()
  let best = 0
  let run = 0
  let prev = null
  for (const key of keys) {
    run = prev && dayKey(addDays(parseDay(prev), 1)) === key ? run + 1 : 1
    best = Math.max(best, run)
    prev = key
  }
  return best
}

export function forecast(cards, now = new Date(), n = 7) {
  const today = startOfDay(now)
  const out = Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i)
    return { key: dayKey(date), date, count: 0 }
  })
  const index = new Map(out.map((d, i) => [d.key, i]))
  const end = +addDays(today, n)
  for (const card of Object.values(cards)) {
    if (!card?.due) continue
    const due = new Date(card.due)
    if (+due >= end) continue
    out[+due < +today ? 0 : index.get(dayKey(due))].count++
  }
  return out
}

export function learnedNow(cards) {
  return Object.values(cards).filter(isLearned).length
}

export function yearWeeks(year) {
  const first = new Date(year, 0, 1)
  const last = new Date(year, 11, 31)
  const weeks = []
  for (let start = mondayOf(first); start <= last; start = addDays(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((d) => ({ date: d, key: dayKey(d), inYear: d.getFullYear() === year })))
  }
  return weeks
}

export function formatDuration(seconds) {
  if (!seconds) return '0 min'
  const minutes = Math.round(seconds / 60)
  if (minutes < 1) return '< 1 min'
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h} h ${m} min` : `${h} h`
}
