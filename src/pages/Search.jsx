import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { DECKS, POINTS, TONE } from '../data/load'
import { search, searchGrammar } from '../lib/search'
import { display } from '../lib/items'
import { ease } from '../lib/motion'
import { Page, PageTitle } from '../components/Page.jsx'
import { SpeakButton } from '../components/Exercise.jsx'
import SearchIcon from '../components/SearchIcon.jsx'

const DECK_LABEL = { vocabulario: 'Vocabulario', verbos: 'Verbo' }
const WORDS = DECKS.filter((d) => d.key !== 'frases').flatMap((d) => d.items)

export default function Search() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const results = useMemo(() => search(WORDS, q), [q])
  const grammar = useMemo(() => searchGrammar(POINTS, q), [q])
  const setQ = (v) => setParams(v ? { q: v } : {}, { replace: true })

  return (
    <Page>
      <PageTitle title="Buscar" en="Search" enClass="text-ocean" />

      <div className="sticky top-[max(env(safe-area-inset-top),.75rem)] z-10 mb-4">
        <label className="flex min-h-14 items-center gap-3 rounded-2xl border border-line bg-surface px-4 shadow-soft focus-within:border-ink/40">
          <SearchIcon className="size-5 shrink-0 text-muted" />
          <input
            type="search"
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="En español o en inglés…"
            aria-label="Buscar palabra"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="search"
            className="w-full bg-transparent text-lg outline-none placeholder:text-muted/60 [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button onClick={() => setQ('')} aria-label="Borrar" className="-mr-2 grid size-10 shrink-0 place-items-center rounded-full text-muted hover:text-ink">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          )}
        </label>
      </div>

      {!q.trim() ? (
        <p className="pt-2 text-center text-sm text-muted">
          Busca entre tus {WORDS.length} palabras y verbos y {POINTS.length} temas de gramática, en español o en inglés.
        </p>
      ) : results.length === 0 && grammar.length === 0 ? (
        <div className="pt-6 text-center">
          <p className="font-display text-xl">Aún no está en tu vocabulario.</p>
          <p className="mt-1 text-sm text-muted">Si la viste en clase, agrégala a src/data/vocabulario.json.</p>
        </div>
      ) : (
        <>
          {grammar.length > 0 && (
            <ul className="mb-4 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
              {grammar.map((p) => (
                <li key={p.id}>
                  <Link to={`/gramatica/${p.id}`} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-ink/3">
                    <span aria-hidden className="text-2xl">
                      {p.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.title}</span>
                      <span lang="en" className="block truncate text-sm text-muted">
                        {p.subtitle}
                      </span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${TONE.jelly.soft} text-ink`}>Gramática</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {results.length > 0 && (
            <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
              <AnimatePresence initial={false}>
                {results.map((item) => {
                  const tone = TONE[DECKS.find((d) => d.key === item.deck).tone]
                  const d = display(item)
                  return (
                    <motion.li
                      key={item.id}
                      layout="position"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2, ease }}
                      className="flex items-center gap-3 px-5 py-4"
                    >
                      <span className="min-w-0 flex-1">
                        <span lang="en" className="block text-xl font-semibold tracking-tight">
                          {d.main}
                        </span>
                        <span className="block text-[15px] text-muted">{d.sub}</span>
                        <span className="mt-1 flex gap-1.5 text-[11px] font-semibold">
                          <span className={`rounded-full px-2 py-0.5 ${tone.soft} ${tone.text}`}>{DECK_LABEL[item.deck]}</span>
                          {item.categoria && <span className="rounded-full bg-ink/6 px-2 py-0.5 text-muted">{item.categoria}</span>}
                        </span>
                      </span>
                      <SpeakButton text={item.en.split('/')[0]} className="shrink-0" />
                    </motion.li>
                  )
                })}
              </AnimatePresence>
            </ul>
          )}
        </>
      )}
    </Page>
  )
}
