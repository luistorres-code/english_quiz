import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { useProgress } from '../lib/storage'
import { dayKey } from '../lib/dates'
import {
  bestStreak,
  eachDay,
  forecast,
  formatDuration,
  learnedNow,
  periodRange,
  rangeLabel,
  series,
  streakUntil,
  totals,
  weekdayIndex,
  yearWeeks,
} from '../lib/stats'
import { list, listItem } from '../lib/motion'
import { Page, PageTitle } from '../components/Page.jsx'
import Segmented from '../components/Segmented.jsx'
import DayStamp, { MiniStamp } from '../components/DayStamp.jsx'

const PERIODS = [
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
  { value: 'year', label: 'Año' },
]
const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const MONTH_INITIALS = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const weekday = new Intl.DateTimeFormat('es', { weekday: 'short' })
const dayLong = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' })

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

function Card({ title, aside, children }) {
  return (
    <motion.section variants={listItem} className="min-w-0 rounded-3xl border border-line bg-surface p-5 shadow-soft md:p-6">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg">{title}</h2>
        {aside && <p className="text-sm text-muted">{aside}</p>}
      </div>
      {children}
    </motion.section>
  )
}

function Stat({ label, value, hint }) {
  return (
    <motion.div variants={listItem} className="rounded-3xl border border-line bg-surface p-4 shadow-soft md:p-5">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1.5 font-display text-[1.75rem] leading-none tabular-nums md:text-3xl">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </motion.div>
  )
}

function axisLabel(kind, bucket, i) {
  if (kind !== 'month') return bucket.label
  const n = i + 1
  return n === 1 || n % 5 === 0 ? bucket.label : ''
}

function TimeBars({ buckets, kind }) {
  const [active, setActive] = useState(null)
  const max = Math.max(0, ...buckets.map((b) => b.seconds))
  const shown = active != null ? buckets[active] : null
  return (
    <figure>
      <figcaption className="mb-3 flex min-h-5 items-baseline justify-between gap-3 text-sm">
        <span className="text-muted first-letter:uppercase">{shown ? shown.long : max ? `Máximo: ${formatDuration(max)}` : 'Aún no hay tiempo registrado en este periodo.'}</span>
        {shown && <span className="font-semibold tabular-nums">{formatDuration(shown.seconds)}</span>}
      </figcaption>
      <div aria-hidden className="flex h-32 items-end gap-[2px] md:h-40" onPointerLeave={() => setActive(null)}>
        {buckets.map((b, i) => (
          <button
            key={b.key}
            type="button"
            tabIndex={-1}
            onPointerEnter={() => setActive(i)}
            onClick={() => setActive(i)}
            className="flex h-full min-w-0 flex-1 items-end justify-center"
          >
            <span
              className={`block w-full max-w-7 rounded-t-[4px] bg-seal transition-opacity ${active != null && active !== i ? 'opacity-35' : ''}`}
              style={{ height: b.seconds && max ? `max(3px, ${(b.seconds / max) * 100}%)` : 0 }}
            />
          </button>
        ))}
      </div>
      <div aria-hidden className="mt-1.5 flex gap-[2px] border-t border-line pt-1.5 text-[10px] text-muted tabular-nums">
        {buckets.map((b, i) => (
          <span key={b.key} className="relative h-3 min-w-0 flex-1">
            <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{axisLabel(kind, b, i)}</span>
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Tiempo de estudio</caption>
        <tbody>
          {buckets.map((b) => (
            <tr key={b.key}>
              <th scope="row">{b.long}</th>
              <td>{formatDuration(b.seconds)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

function WeekStamps({ range, days, today }) {
  return (
    <div className="grid grid-cols-7 gap-1">
      {eachDay(range).map((d) => {
        const key = dayKey(d)
        return (
          <div key={key} className="flex flex-col items-center gap-1.5">
            <span className="text-[11px] text-muted capitalize">{weekday.format(d).replace('.', '')}</span>
            <DayStamp day={key} title={dayLong.format(d)} sealed={Boolean(days[key]?.sealed)} future={key > today} today={key === today} size={38} />
            <span className="text-xs text-muted tabular-nums">{d.getDate()}</span>
          </div>
        )
      })}
    </div>
  )
}

function MonthStamps({ range, days, today }) {
  const lead = weekdayIndex(range.start)
  return (
    <div className="grid grid-cols-7 gap-x-1 gap-y-2">
      {WEEKDAYS.map((w, i) => (
        <span key={i} className="text-center text-[11px] text-muted">
          {w}
        </span>
      ))}
      {Array.from({ length: lead }, (_, i) => (
        <span key={`lead-${i}`} />
      ))}
      {eachDay(range).map((d) => {
        const key = dayKey(d)
        return (
          <div key={key} className="relative flex justify-center">
            <DayStamp day={key} title={dayLong.format(d)} sealed={Boolean(days[key]?.sealed)} future={key > today} today={key === today} size={32} />
            {!days[key]?.sealed && <span className="absolute inset-0 grid place-items-center text-[11px] text-muted tabular-nums">{d.getDate()}</span>}
          </div>
        )
      })}
    </div>
  )
}

function YearStamps({ year, days, today }) {
  const weeks = yearWeeks(year)
  const scroller = useRef(null)
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [year])
  return (
    <div ref={scroller} className="no-scrollbar -mx-1 overflow-x-auto px-1">
      <div className="flex w-max gap-[3px]">
        {weeks.map((week, w) => {
          const first = week.find((d) => d.inYear && d.date.getDate() === 1)
          return (
            <div key={week[0].key} className="flex flex-col gap-[3px]">
              <span aria-hidden className="h-3 text-[9px] leading-3 text-muted">
                {first ? MONTH_INITIALS[first.date.getMonth()] : w === 0 ? MONTH_INITIALS[0] : ''}
              </span>
              {week.map((d) =>
                d.inYear ? (
                  <span key={d.key} title={dayLong.format(d.date)}>
                    <MiniStamp sealed={Boolean(days[d.key]?.sealed)} future={d.key > today} />
                  </span>
                ) : (
                  <span key={d.key} className="size-2.5" />
                ),
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Forecast({ cards, now }) {
  const next = forecast(cards, now, 7)
  const max = Math.max(1, ...next.map((d) => d.count))
  return (
    <div className="grid grid-cols-7 gap-1 text-center">
      {next.map((d, i) => (
        <div key={d.key} className="flex flex-col items-center gap-1.5">
          <span className="font-display text-xl leading-none tabular-nums">{d.count}</span>
          <span aria-hidden className="flex h-10 w-full items-end justify-center">
            <span className="block w-full max-w-6 rounded-t-[4px] bg-ink/15" style={{ height: d.count ? `max(3px, ${(d.count / max) * 100}%)` : 0 }} />
          </span>
          <span className="text-[11px] text-muted capitalize">{i === 0 ? 'hoy' : i === 1 ? 'mañana' : weekday.format(d.date).replace('.', '')}</span>
        </div>
      ))}
    </div>
  )
}

export default function Progress() {
  const progress = useProgress()
  const [kind, setKind] = useState('week')
  const [offset, setOffset] = useState(0)
  const now = new Date()
  const today = dayKey(now)
  const range = periodRange(kind, now, offset)
  const t = totals(progress.days, progress.cards, range, now)
  const buckets = series(progress.days, range)
  const current = streakUntil(progress.days, now)
  const best = bestStreak(progress.days)

  function choose(next) {
    setKind(next)
    setOffset(0)
  }

  return (
    <Page>
      <PageTitle title="Tu progreso" en="Progress" enClass="text-muted" />
      <div className="mb-5 grid gap-3">
        <Segmented id="period" label="Periodo" value={kind} onChange={choose} options={PERIODS} />
        <div className="flex items-center justify-between">
          <button onClick={() => setOffset(offset - 1)} aria-label="Periodo anterior" className="grid size-11 place-items-center rounded-full text-lg text-muted hover:text-ink">
            ‹
          </button>
          <p className="font-medium" aria-live="polite">
            {rangeLabel(range, now)}
          </p>
          <button
            onClick={() => setOffset(offset + 1)}
            disabled={offset >= 0}
            aria-label="Periodo siguiente"
            className="grid size-11 place-items-center rounded-full text-lg text-muted hover:text-ink disabled:opacity-0"
          >
            ›
          </button>
        </div>
      </div>

      <motion.div key={`${kind}-${offset}`} variants={list} initial="initial" animate="animate" className="grid min-w-0 gap-4 md:gap-5">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          <Stat label="Tiempo de estudio" value={formatDuration(t.seconds)} hint={t.perActiveDay ? `${formatDuration(t.perActiveDay)} por día de estudio` : 'Cuenta mientras estudias'} />
          <Stat label="Días sellados" value={t.sealed} hint={`de ${plural(t.elapsed, 'día', 'días')}`} />
          <Stat label="Nuevas" value={t.newSeen} hint="vistas por primera vez" />
          <Stat label="Aprendidas" value={t.learned} hint={`${learnedNow(progress.cards)} en total ahora`} />
        </div>

        <Card title="Tiempo de estudio" aside={formatDuration(t.seconds)}>
          <TimeBars buckets={buckets} kind={kind} />
        </Card>

        <Card title="Días sellados" aside={`Racha: ${plural(current, 'día', 'días')} · mejor: ${best}`}>
          {kind === 'week' && <WeekStamps range={range} days={progress.days} today={today} />}
          {kind === 'month' && <MonthStamps range={range} days={progress.days} today={today} />}
          {kind === 'year' && <YearStamps year={range.start.getFullYear()} days={progress.days} today={today} />}
        </Card>

        <Card title="Próximos 7 días" aside="repasos">
          <Forecast cards={progress.cards} now={now} />
        </Card>
      </motion.div>
    </Page>
  )
}
