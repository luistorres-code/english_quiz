import { Link } from 'react-router'
import { motion } from 'motion/react'
import { DECKS, LECTURAS, POINTS } from '../data/load'
import { useProgress } from '../lib/storage'
import { State } from '../lib/srs'
import { list, listItem } from '../lib/motion'
import { Page, PageTitle, buttonClass } from '../components/Page.jsx'

const FRASES = DECKS.find((d) => d.key === 'frases').items

export function pointStats(pointId, cards, now = new Date()) {
  const items = FRASES.filter((i) => i.punto === pointId)
  return {
    total: items.length,
    seen: items.filter((i) => cards[i.id]).length,
    learned: items.filter((i) => cards[i.id]?.state === State.Review).length,
    due: items.filter((i) => cards[i.id] && cards[i.id].due <= now).length,
  }
}

function byLevel(points) {
  const groups = new Map()
  for (const p of points) groups.set(p.level, [...(groups.get(p.level) ?? []), p])
  return [...groups.entries()]
}

export default function Grammar() {
  const { cards, lecturas } = useProgress()
  const now = new Date()
  const linked = FRASES.filter((i) => i.punto)
  const seen = linked.filter((i) => cards[i.id]).length

  return (
    <Page>
      <PageTitle title="Gramática" en="Grammar" enClass="text-jelly" />

      <motion.div variants={list} initial="initial" animate="animate" className="grid grid-cols-1 gap-6">
        <motion.section variants={listItem} className="relative overflow-hidden rounded-3xl bg-deep p-6 text-deep-ink shadow-soft md:p-8">
          <span aria-hidden lang="en" className="pointer-events-none absolute -top-5 -right-2 font-wordmark text-[6.5rem] leading-none opacity-[.07]">
            Rules
          </span>
          <p className="text-sm opacity-70">{POINTS.length} temas</p>
          <p className="mt-1 font-display text-5xl leading-none tabular-nums">
            {seen}
            <span className="text-2xl opacity-60"> / {linked.length}</span>
          </p>
          <p className="mt-2 max-w-md text-sm opacity-80">
            frases practicadas de estos temas. Lee la explicación y practica: las frases regresan solas a tu repaso diario.
          </p>
          <Link to="/lecturas" className={`${buttonClass('secondary')} mt-5 w-full border-deep-ink/25! bg-transparent! text-deep-ink! md:w-auto`}>
            Lecturas · {Object.keys(lecturas).length}/{LECTURAS.length}
          </Link>
        </motion.section>

        {byLevel(POINTS).map(([level, points]) => (
          <motion.section key={level} variants={listItem}>
            <h2 className="mb-3 text-sm font-semibold text-muted">{level}</h2>
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {points.map((p) => {
                const s = pointStats(p.id, cards, now)
                return (
                  <li key={p.id}>
                    <Link
                      to={`/gramatica/${p.id}`}
                      className="flex h-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-soft transition-transform active:scale-[.99] md:p-5"
                    >
                      <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-jelly/14 text-xl">
                        {p.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block leading-tight font-semibold">{p.title}</span>
                        <span lang="en" className="mt-1 block truncate text-sm text-muted">
                          {p.subtitle}
                        </span>
                      </span>
                      {s.total > 0 && (
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                            s.due ? 'bg-jelly/15 text-ink' : 'bg-ink/6 text-muted'
                          }`}
                        >
                          {s.due ? `${s.due} hoy` : `${s.seen}/${s.total}`}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </motion.section>
        ))}
      </motion.div>
    </Page>
  )
}
