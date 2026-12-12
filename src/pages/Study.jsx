import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { getDeck, TONE } from '../data/load'
import { getState, newLeftToday, recordReview, sealToday, useProgress } from '../lib/storage'
import { buildQueue, modeFor, requeue, shouldRequeue } from '../lib/session'
import { Rating } from '../lib/srs'
import { COPY, pick } from '../lib/copy'
import { enter } from '../lib/motion'
import { buttonClass } from '../components/Page.jsx'
import SessionSummary from '../components/SessionSummary.jsx'
import FreeSetup from '../components/FreeSetup.jsx'
import ItemExercise from '../components/ItemExercise.jsx'
import { CloseLink, frame, SessionHeader } from '../components/StudyFrame.jsx'

const optionsOf = (s) => ({ inverso: s.settings.inverso, dictado: s.settings.dictado })

function makeQueue(deck, category, free, limit) {
  const s = getState()
  const now = new Date()
  const newLimit = s.settings.nuevas === 'mezcladas' ? newLeftToday(s, now) : 0
  return buildQueue({ items: deck.items, cards: s.cards, now, newLimit, category, free, limit, options: optionsOf(s) })
}

function exitPath(deck, category) {
  if (deck.exit) return deck.exit
  if (deck.key === 'todo') return '/'
  return `/s/${deck.key}${category ? `?categoria=${encodeURIComponent(category)}` : ''}`
}

function Session({ deck, category, free, limit }) {
  const [session, setSession] = useState(() => ({ queue: makeQueue(deck, category, free, limit), index: 0, results: [] }))
  const [sealedNow, setSealedNow] = useState(false)
  const [emptyMsg] = useState(() => pick(COPY.empty))
  const progress = useProgress()
  const { queue, index, results } = session
  const entry = queue[index]
  const finished = queue.length > 0 && index >= queue.length

  const base = `/s/${deck.key}`
  const catQuery = category ? `categoria=${encodeURIComponent(category)}` : ''
  const exitTo = exitPath(deck, category)
  const setupTo = deck.exit ? null : `${base}/estudiar?modo=libre${catQuery ? `&${catQuery}` : ''}`
  const learnTo = deck.key === 'todo' || deck.exit ? null : `${base}/aprender${catQuery ? `?${catQuery}&` : '?'}desde=seccion`

  useEffect(() => {
    if (finished) setSealedNow(sealToday())
  }, [finished])

  function handleDone({ rating, correct, mode: done }) {
    const now = new Date()
    const updated = recordReview(entry.item.id, rating, now, { mode: done, correct })
    setSession((s) => {
      const again = free ? rating === Rating.Again : shouldRequeue(updated, now)
      const mode = modeFor(updated, entry.item, optionsOf(getState()))
      const next = again ? requeue(s.queue, s.index, { item: entry.item, mode }) : s.queue
      return { queue: next, index: s.index + 1, results: [...s.results, { item: entry.item, correct }] }
    })
  }

  const again = () => setSession({ queue: makeQueue(deck, category, free, limit), index: 0, results: [] })
  const canGoAgain = finished && (free || makeQueue(deck, category, free, limit).length > 0)
  const tone = TONE[entry ? getDeck(entry.item.deck).tone : deck.tone]

  return (
    <div className={frame}>
      <SessionHeader exitTo={exitTo} done={index} total={queue.length} toneBg={tone.bg} />

      {queue.length === 0 ? (
        <motion.div {...enter} className="flex flex-1 flex-col items-center justify-center text-center">
          <p lang="en" className="font-wordmark text-7xl text-ok">
            Done!
          </p>
          <p className="mt-5 font-display text-2xl leading-snug">{emptyMsg}</p>
          <p className="mt-2 text-muted">{setupTo ? 'Vuelve más tarde, o haz práctica libre.' : 'Vuelve más tarde.'}</p>
          <div className="mt-8 grid w-full max-w-sm gap-3">
            {learnTo && (
              <Link to={learnTo} className={buttonClass('primary', deck.tone)}>
                Aprender nuevas
              </Link>
            )}
            {setupTo && (
              <Link to={setupTo} className={buttonClass(learnTo ? 'secondary' : 'primary')}>
                Práctica libre
              </Link>
            )}
            <Link to={exitTo} className={buttonClass('quiet')}>
              Volver
            </Link>
          </div>
        </motion.div>
      ) : finished ? (
        <SessionSummary results={results} sealedNow={sealedNow} exitTo={exitTo} onAgain={canGoAgain ? again : null} setupTo={free ? setupTo : null} />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={index} {...enter} className="flex flex-1 flex-col pt-8 md:pt-14">
            <ItemExercise item={entry.item} mode={entry.mode} card={progress.cards[entry.item.id]} onDone={handleDone} />
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}

export default function Study() {
  const { deck: key } = useParams()
  const [params] = useSearchParams()
  const location = useLocation()
  const base = getDeck(key)
  if (!base) return <Navigate to="/" replace />
  const punto = params.get('punto')
  const deck = punto ? { ...base, items: base.items.filter((i) => i.punto === punto), exit: `/gramatica/${punto}` } : base
  const category = params.get('categoria')
  const free = params.get('modo') === 'libre'
  const n = params.get('n')

  if (free && !n) {
    return (
      <div className={frame}>
        <header className="flex items-center py-2">
          <CloseLink to={exitPath(deck, category)} />
        </header>
        <FreeSetup key={location.pathname + location.search} scope={deck.key} category={category} exitTo={exitPath(deck, category)} />
      </div>
    )
  }

  return (
    <Session
      key={location.pathname + location.search}
      deck={deck}
      category={category}
      free={free}
      limit={free && n !== 'todas' ? Math.max(1, Number(n) || Infinity) : Infinity}
    />
  )
}
