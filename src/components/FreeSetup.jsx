import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { ALL, categoriesOf, DECKS, getDeck, TONE } from '../data/load'
import { setSetting, useProgress } from '../lib/storage'
import { useEnglishVoice } from '../lib/speak'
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
  const voice = useEnglishVoice()
  const [dirPref, setDir] = useState(['es', 'en', 'oido'].includes(settings.freeDir) ? settings.freeDir : 'es')
  const [formato, setFormato] = useState(settings.freeFormato === 'voltear' ? 'voltear' : 'escribir')
  const flip = formato === 'voltear'
  const directions = scope !== 'frases'
  const dir = !directions || (dirPref === 'oido' && !voice) ? 'es' : dirPref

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
    if (directions) setSetting('freeDir', dir)
    setSetting('freeFormato', formato)
    const params = new URLSearchParams({ modo: 'libre', n: chosen === 'all' ? 'todas' : String(chosen) })
    if (flip) params.set('formato', 'voltear')
    else params.set('dir', dir)
    if (category) params.set('categoria', category)
    navigate(`/s/${scope}/estudiar?${params}`, { replace: true })
  }

  const chip = (active) =>
    `shrink-0 min-h-10 rounded-full border px-4 text-sm font-medium transition-colors ${
      active ? `${tone.border} ${tone.bg} text-bg` : 'border-line bg-surface text-muted hover:text-ink'
    }`

  return (
    <motion.div {...enter} className="flex flex-1 flex-col pt-6 md:pt-12">
      <h1 className="font-display text-[2rem] leading-tight md:text-[2.5rem]">Tarjetas libres</h1>
      <p className="mt-1 text-muted">
        {flip
          ? 'Tocas para voltear y sigues. Es calentamiento: no cuenta para el repaso.'
          : dir === 'es'
            ? 'Ves el español y escribes el inglés. Cuenta para tu repaso.'
            : dir === 'oido'
              ? 'Escuchas la palabra y la escribes. Cuenta para tu repaso.'
              : 'Ves el inglés y escribes el español. Es calentamiento: no cuenta para el repaso.'}{' '}
        Sin límite diario.
      </p>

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
        <h2 className="mb-2.5 text-sm font-semibold text-muted">Formato</h2>
        <Segmented
          id="free-format"
          label="Formato"
          value={formato}
          onChange={setFormato}
          options={[
            { value: 'escribir', label: 'Escribir', hint: 'con nota' },
            { value: 'voltear', label: 'Voltear', hint: 'sin nota' },
          ]}
        />
      </section>

      {!flip && directions && (
        <section className="mt-6">
          <h2 className="mb-2.5 text-sm font-semibold text-muted">Dirección</h2>
          <Segmented
            id="free-dir"
            label="Dirección"
            value={dir}
            onChange={setDir}
            options={[
              { value: 'es', label: 'Producir', hint: 'español → EN' },
              ...(voice ? [{ value: 'oido', label: 'Escuchar', hint: 'dictado' }] : []),
              { value: 'en', label: 'Reconocer', hint: 'sin nota' },
            ]}
          />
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
