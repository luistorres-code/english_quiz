import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { addDays, dayKey, streak } from '../lib/dates'
import DayStamp from './DayStamp.jsx'

const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
const STAMPED = 'stamped-day'

function stampedDay() {
  try {
    return sessionStorage.getItem(STAMPED)
  } catch {
    return null
  }
}

function useStampOnce(today, sealedToday) {
  const [fresh] = useState(() => sealedToday && stampedDay() !== today)
  useEffect(() => {
    if (!fresh) return
    try {
      sessionStorage.setItem(STAMPED, today)
    } catch {}
  }, [fresh, today])
  return fresh
}

export default function Streak({ days, now = new Date() }) {
  const monday = addDays(now, -((now.getDay() + 6) % 7))
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const today = dayKey(now)
  const count = streak(days, now)
  const animateToday = useStampOnce(today, Boolean(days[today]?.sealed))

  return (
    <Link
      to="/progreso"
      aria-label={`Racha de ${count} ${count === 1 ? 'día' : 'días'}. Ver tu progreso`}
      className="-m-1.5 flex flex-col items-end gap-1.5 rounded-2xl p-1.5 transition-colors hover:bg-ink/4"
    >
      <div className="flex gap-[3px]" aria-hidden>
        {week.map((d, i) => {
          const key = dayKey(d)
          return (
            <DayStamp
              key={key}
              day={key}
              title={WEEKDAYS[i]}
              sealed={Boolean(days[key]?.sealed)}
              future={key > today}
              today={key === today}
              size={19}
              animate={key === today && animateToday}
            />
          )
        })}
      </div>
      <p className="text-xs text-muted">
        <span className="font-semibold text-ink tabular-nums">{count}</span> {count === 1 ? 'día' : 'días'} de racha <span aria-hidden>→</span>
      </p>
    </Link>
  )
}
