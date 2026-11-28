import { addDays, dayKey, streak } from '../lib/dates'

const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

export default function Streak({ days, now = new Date() }) {
  const monday = addDays(now, -((now.getDay() + 6) % 7))
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const today = dayKey(now)
  const count = streak(days, now)

  return (
    <div className="flex flex-col items-end gap-1.5" aria-label={`Racha de ${count} ${count === 1 ? 'día' : 'días'}`}>
      <div className="flex gap-1" aria-hidden>
        {week.map((d, i) => {
          const key = dayKey(d)
          const sealed = days[key]?.sealed
          return (
            <span
              key={key}
              title={WEEKDAYS[i]}
              className={`size-2.5 rounded-[3px] transition-colors ${
                sealed ? 'bg-seal' : key > today ? 'bg-ink/5' : 'bg-ink/12'
              } ${key === today ? 'ring-1 ring-ink/40 ring-offset-2 ring-offset-bg' : ''}`}
            />
          )
        })}
      </div>
      <p className="text-xs text-muted">
        <span className="font-semibold text-ink tabular-nums">{count}</span> {count === 1 ? 'día' : 'días'} de racha
      </p>
    </div>
  )
}
