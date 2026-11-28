import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { ALL, categoriesOf, DECKS, getDeck, TONE } from '../data/load'
import { setSetting, useProgress } from '../lib/storage'
import { enter } from '../lib/motion'
import { buttonClass } from './Page.jsx'
import Segmented from './Segmented.jsx'

const SCOPES = [
  { value: ALL.key, label: 'Mezclado', count: ALL.items.length },
  ...DECKS.map((d) => ({ value: d.key, label: d.title, count: d.items.length })),
]
const COUNTS = [10, 20, 30]

export default function FreeSetup({ scope: initialScope, category: initialCategory, exitTo }) {
  const navigate = useNavigate()
  const { settings } = useProgress()
  const [scope, setScope] = useState(initialScope)
  const [category, setCategory] = useState(initialCategory)
  const [count, setCount] = useState(settings.freeCount ?? 20)

  const deck = getDeck(scope)
  const categories = scope === ALL.key ? [] : categoriesOf(deck.items)
  const pool = category ? deck.items.filter((i) => i.categoria === category) : deck.items
  const counts = COUNTS.filter((n) => n < pool.length)
  const chosen = counts.includes(count) ? count : 'all'
  const total = chosen === 'all' ? pool.length : chosen
  const tone = TONE[deck.tone]

  function pickScope(next) {
    setScope(next)
    setCategory(null)
  }

  function start() {
    if (chosen !== 'all') setSetting('freeCount', chosen)
    const params = new URLSearchParams({ modo: 'libre', n: chosen === 'all' ? 'todas' : String(chosen) })
    if (category) params.set('categoria', category)
    navigate(`/s/${scope}/estudiar?${params}`, { replace: true })
  }

  const chip = (active) =>
    `shrink-0 min-h-10 rounded-full border px-4 text-sm font-medium transition-colors ${
      active ? `${tone.border} ${tone.bg} text-bg` : 'border-line bg-surface text-muted hover:text-ink'
    }`

  return (
    <motion.div {...enter} className="flex flex-1 flex-col pt-6 md:pt-12">
      <h1 className="font-display text-[2rem] leading-tight md:text-[2.5rem]">Práctica libre</h1>
      <p className="mt-1 text-muted">Tarjetas al azar, todas escritas. Sin límite diario; también cuentan para tu repaso.</p>

      <section className="mt-8">
        <h2 className="mb-2.5 text-sm font-semibold text-muted">¿Qué quieres repasar?</h2>
        <Segmented
          id="free-scope"
          label="Qué repasar"
          value={scope}
          onChange={pickScope}
          options={SCOPES.map((s) => ({ value: s.value, label: s.label, hint: s.count }))}
        />
      </section>

      {categories.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2.5 text-sm font-semibold text-muted">Categoría</h2>
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
            <button className={chip(!category)} onClick={() => setCategory(null)}>
              Todas
            </button>
            {categories.map((c) => (
              <button key={c} className={chip(category === c)} onClick={() => setCategory(c)}>
                {c}
              </button>
            ))}
          </div>
        </section>
      )}


      <section className="mt-6">
        <h2 className="mb-2.5 text-sm font-semibold text-muted">¿Cuántas?</h2>
        <Segmented
          id="free-count"
          label="Cuántas tarjetas"
          value={chosen}
          onChange={setCount}
          options={[...counts.map((n) => ({ value: n, label: String(n) })), { value: 'all', label: 'Todas', hint: pool.length }]}
        />
      </section>

      <div className="sticky bottom-[max(env(safe-area-inset-bottom),1rem)] mt-auto grid gap-2 pt-8 md:grid-cols-[1fr_auto]">
        <button onClick={start} className={`${buttonClass('primary', deck.tone)} w-full`}>
          Empezar · {total} {total === 1 ? 'tarjeta' : 'tarjetas'}
        </button>
        <Link to={exitTo} className={buttonClass('quiet')}>
          Cancelar
        </Link>
      </div>
    </motion.div>
  )
}
