import { useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { COPY, pick } from '../lib/copy'
import { enter } from '../lib/motion'
import { buttonClass } from './Page.jsx'
import { SealStamp } from './Seal.jsx'
import { display } from '../lib/items'

export default function SessionSummary({ results, sealedNow, exitTo, onAgain, setupTo, left = 0 }) {
  const [msg] = useState(() => pick(COPY.end))

  const firstTry = new Map()
  const missed = new Map()
  for (const r of results) {
    if (!firstTry.has(r.item.id)) firstTry.set(r.item.id, r.correct)
    if (!r.correct) missed.set(r.item.id, r.item)
  }
  const words = firstTry.size
  const good = [...firstTry.values()].filter(Boolean).length
  const pct = words ? Math.round((good / words) * 100) : 0

  return (
    <motion.div {...enter} className="flex flex-1 flex-col items-center pt-8 text-center md:pt-14">
      <SealStamp />
      <h2 className="mt-8 font-display text-2xl leading-snug md:text-3xl">{msg}</h2>
      {sealedNow && <p className="mt-2 text-sm text-muted">Día sellado. Tu racha sigue viva.</p>}
      {left > 0 && (
        <p className="mt-2 text-sm text-muted">
          {left === 1 ? 'Queda 1 repaso pendiente.' : `Quedan ${left} repasos pendientes.`} Puedes seguir con otra ronda o dejarlo para más tarde.
        </p>
      )}

      <dl className="mt-8 grid w-full grid-cols-2 gap-3">
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
          <dt className="text-xs text-muted">A la primera</dt>
          <dd className="mt-1 font-display text-3xl tabular-nums">{pct}%</dd>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
          <dt className="text-xs text-muted">Tarjetas</dt>
          <dd className="mt-1 font-display text-3xl tabular-nums">{words}</dd>
        </div>
      </dl>

      {missed.size > 0 && (
        <section className="mt-6 w-full text-left">
          <h3 className="mb-2 text-sm font-semibold text-muted">Para reforzar</h3>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface shadow-soft">
            {[...missed.values()].map((item) => (
              <li key={item.id} className="flex items-baseline justify-between gap-4 px-4 py-3">
                <span lang="en" className="min-w-0 text-[17px] font-medium">
                  {display(item).main}
                </span>
                <span className="shrink-0 text-right text-sm text-muted">{item.deck === 'frases' ? '' : display(item).sub}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-auto grid w-full gap-3 pt-8 md:grid-cols-2">
        <Link to={exitTo} className={buttonClass('secondary')}>
          Volver
        </Link>
        {onAgain && (
          <button onClick={onAgain} className={buttonClass('primary')}>
            Otra ronda
          </button>
        )}
        {setupTo && (
          <Link to={setupTo} replace className={`${buttonClass('quiet')} md:col-span-2`}>
            Cambiar práctica
          </Link>
        )}
      </div>
    </motion.div>
  )
}
