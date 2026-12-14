import { useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router'
import { motion } from 'motion/react'
import { categoriesOf, DECKS, getPoint, SETS, TONE } from '../data/load'
import { newLeftToday, useProgress } from '../lib/storage'
import { summarize } from '../lib/session'
import { topicProgress } from '../lib/learn'
import { display } from '../lib/items'
import { FORMATS } from '../lib/frases'
import { fadeIn } from '../lib/motion'
import { Page, PageTitle, buttonClass } from '../components/Page.jsx'
import CardStatus from '../components/CardStatus.jsx'

function SetList({ deck, cards }) {
  const byTitle = new Map(SETS.map((s) => [s.titulo, s]))
  return (
    <motion.ul {...fadeIn} className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {categoriesOf(deck.items).map((c) => {
        const set = byTitle.get(c)
        const { seen, total } = topicProgress(deck.items, cards, c)
        const point = set?.punto && getPoint(set.punto)
        return (
          <li key={c}>
            <Link
              to={`/s/${deck.key}?categoria=${encodeURIComponent(c)}`}
              className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-line bg-surface p-4 shadow-soft transition-transform active:scale-[.99] md:p-5"
            >
              <span>
                <span className="block leading-snug font-semibold">{c}</span>
                <span className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  {set?.nivel && <span className="rounded-full bg-ink/6 px-2 py-0.5 text-muted">{set.nivel}</span>}
                  {point && <span className="rounded-full bg-jelly/14 px-2 py-0.5 text-ink">{point.title}</span>}
                </span>
              </span>
              <span>
                <span className="mb-1.5 flex justify-between text-xs text-muted">
                  <span>Vistas</span>
                  <span className="tabular-nums">
                    {seen} / {total}
                  </span>
                </span>
                <span className="block h-1.5 overflow-hidden rounded-full bg-ink/6">
                  <span className={`block h-full rounded-full ${TONE[deck.tone].bg}`} style={{ width: `${total ? (seen / total) * 100 : 0}%` }} />
                </span>
              </span>
            </Link>
          </li>
        )
      })}
    </motion.ul>
  )
}

const FIRST_ROWS = 100

export default function Section() {
  const { deck: key } = useParams()
  const deck = DECKS.find((d) => d.key === key)
  const [params, setParams] = useSearchParams()
  const [revealAll, setRevealAll] = useState(false)
  const [revealed, setRevealed] = useState(() => new Set())
  const [fullList, setFullList] = useState(null)
  const progress = useProgress()

  if (!deck) return <Navigate to="/" replace />

  const isFrases = deck.key === 'frases'
  const categories = categoriesOf(deck.items)
  const category = categories.includes(params.get('categoria')) ? params.get('categoria') : null
  const items = category ? deck.items.filter((i) => i.categoria === category) : deck.items
  const listKey = `${deck.key}:${category ?? ''}`
  const rows = fullList === listKey ? items : items.slice(0, FIRST_ROWS)
  const now = new Date()
  const { due, fresh } = summarize(items, progress.cards, now)
  const mixedNew = progress.settings.nuevas === 'mezcladas'
  const toStudy = due + (mixedNew ? Math.min(fresh, newLeftToday(progress, now)) : 0)
  const query = category ? `categoria=${encodeURIComponent(category)}` : ''
  const tone = TONE[deck.tone]
  const set = isFrases && category ? SETS.find((s) => s.titulo === category) : null
  const point = set?.punto && getPoint(set.punto)

  const toggle = (id) =>
    setRevealed((s) => {
      const n = new Set(s)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })

  const chip = (active) =>
    `shrink-0 min-h-10 rounded-full border px-4 text-sm font-medium transition-colors ${
      active ? `${tone.border} ${tone.bg} text-bg` : 'border-line bg-surface text-muted hover:text-ink'
    }`

  return (
    <Page>
      {isFrases && category ? (
        <header className="mb-8 md:mb-10">
          <Link to={`/s/${deck.key}`} replace className="mb-2 inline-block text-sm text-muted hover:text-ink">
            ← Frases
          </Link>
          <h1 className="font-display text-[1.75rem] leading-tight md:text-[2.25rem]">{category}</h1>
          {set?.descripcion && <p className="mt-2 max-w-xl text-[15px] text-muted">{set.descripcion}</p>}
          {point && (
            <Link to={`/gramatica/${point.id}`} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-jelly/14 px-3 py-1.5 text-sm font-semibold">
              Ver la explicación: {point.title} →
            </Link>
          )}
        </header>
      ) : (
        <PageTitle title={deck.title} en={deck.en} enClass={tone.text} />
      )}

      {!isFrases && categories.length > 0 && (
        <div className="no-scrollbar -mx-5 mb-6 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
          <button className={chip(!category)} onClick={() => setParams({}, { replace: true })}>
            Todas
          </button>
          {categories.map((c) => (
            <button
              key={c}
              ref={category === c ? (el) => el?.scrollIntoView({ block: 'nearest', inline: 'center' }) : undefined}
              className={chip(category === c)}
              onClick={() => setParams({ categoria: c }, { replace: true })}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      <div className="mb-8 grid grid-cols-2 gap-3 md:flex">
        <Link
          to={`/s/${deck.key}/aprender?${query ? `${query}&` : ''}desde=seccion`}
          className={`${buttonClass('primary', deck.tone)} col-span-2 ${fresh ? '' : 'pointer-events-none opacity-40'}`}
          aria-disabled={!fresh}
        >
          {category ? 'Aprender este tema' : 'Aprender'}
          {fresh > 0 && <span className="tabular-nums opacity-80">· {fresh} sin ver</span>}
        </Link>
        <Link
          to={`/s/${deck.key}/estudiar${query ? `?${query}` : ''}`}
          className={`${buttonClass('secondary')} ${toStudy ? '' : 'pointer-events-none opacity-40'}`}
          aria-disabled={!toStudy}
        >
          Repasar{toStudy > 0 && <span className="tabular-nums opacity-80">· {toStudy}</span>}
        </Link>
        <Link to={`/s/${deck.key}/estudiar?modo=libre${query ? `&${query}` : ''}`} className={buttonClass('secondary')}>
          Tarjetas libres
        </Link>
      </div>

      {isFrases && !category ? (
        <SetList deck={deck} cards={progress.cards} />
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm text-muted">
              {items.length} {isFrases ? (items.length === 1 ? 'frase' : 'frases') : items.length === 1 ? 'palabra' : 'palabras'}
            </p>
            <button onClick={() => setRevealAll((v) => !v)} className="min-h-10 px-1 text-sm font-medium text-muted hover:text-ink">
              {revealAll ? 'Ocultar respuesta' : 'Mostrar respuesta'}
            </button>
          </div>

          <motion.ul
            key={category ?? 'all'}
            {...fadeIn}
            className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface shadow-soft"
          >
            {rows.map((item) => {
              const shown = revealAll || revealed.has(item.id)
              const d = display(item)
              const front = isFrases ? d.sub || FORMATS[item.formato]?.label : d.sub
              const back = d.main
              return (
                <li key={item.id} className="[contain-intrinsic-size:auto_4rem] [content-visibility:auto]">
                  <button onClick={() => toggle(item.id)} className="flex min-h-16 w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-ink/3">
                    <span className="min-w-0 flex-1">
                      <span className={`block leading-tight ${isFrases ? 'text-[15px] text-muted' : 'font-display text-xl'}`}>{front}</span>
                      <span
                        lang="en"
                        className={`mt-0.5 block text-[17px] font-medium transition-[filter,opacity] duration-300 ${isFrases ? '' : 'truncate'} ${
                          shown ? '' : 'opacity-60 blur-[5px] select-none'
                        }`}
                      >
                        {back}
                      </span>
                    </span>
                    {!category && item.categoria && <span className="hidden text-xs text-muted md:block">{item.categoria}</span>}
                    <CardStatus card={progress.cards[item.id]} now={now} tone={deck.tone} />
                  </button>
                </li>
              )
            })}
          </motion.ul>
          {rows.length < items.length && (
            <button onClick={() => setFullList(listKey)} className={`${buttonClass('secondary')} mt-4 w-full`}>
              Ver las {items.length - rows.length} restantes
            </button>
          )}
        </>
      )}
    </Page>
  )
}
