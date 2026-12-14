import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { DECKS, TONE } from '../data/load'
import { advance, learnRating, nextBatch, startLesson } from '../lib/learn'
import { getState, newLeftToday, recordPractice, recordReview, sealToday } from '../lib/storage'
import { shuffle } from '../lib/session'
import { Rating } from '../lib/srs'
import { display } from '../lib/items'
import { COPY, pick } from '../lib/copy'
import { enter } from '../lib/motion'
import { buttonClass } from '../components/Page.jsx'
import { SealStamp } from '../components/Seal.jsx'
import { CloseLink, frame, SessionHeader } from '../components/StudyFrame.jsx'
import ItemExercise from '../components/ItemExercise.jsx'
import { BACKLOG_LIMIT, dueCount, newsPaused } from '../lib/pace'

export const BATCH = 8

const STEP_MODE = { intro: 'intro', reconoce: 'choice', produce: 'type' }

function Summary({ words, misses, exitTo, nextTo, sealedNow }) {
  const [msg] = useState(() => pick(COPY.end))
  return (
    <motion.div {...enter} className="flex flex-1 flex-col items-center pt-8 text-center md:pt-14">
      <SealStamp />
      <h2 className="mt-8 font-display text-2xl leading-snug md:text-3xl">{msg}</h2>
      {sealedNow && <p className="mt-2 text-sm text-muted">Día sellado. Tu racha sigue viva.</p>}
      <p className="mt-3 max-w-md text-[15px] text-muted">
        Aprendiste {words.length} {words.length === 1 ? 'tarjeta' : 'tarjetas'}. Vuelven en tu repaso de más tarde y otra vez mañana: ese segundo encuentro es el
        que las fija.
      </p>
      <ul className="mt-6 w-full divide-y divide-line rounded-2xl border border-line bg-surface text-left shadow-soft">
        {words.map((item) => {
          const d = display(item)
          return (
            <li key={item.id} className="flex items-baseline justify-between gap-4 px-4 py-3">
              <span lang="en" className="min-w-0 text-[17px] font-medium">
                {d.main}
              </span>
              <span className="shrink-0 text-right text-sm text-muted">
                {item.deck === 'frases' ? '' : d.sub}
                {misses[item.id] ? <span className="ml-2 text-bad">· reforzar</span> : null}
              </span>
            </li>
          )
        })}
      </ul>
      <div className="mt-auto grid w-full gap-3 pt-8 md:grid-cols-2">
        <Link to={exitTo} className={buttonClass('secondary')}>
          Volver
        </Link>
        {nextTo && (
          <Link to={nextTo} replace className={buttonClass('primary')}>
            Otro lote
          </Link>
        )}
      </div>
    </motion.div>
  )
}

function Lesson({ deck, batch, exitTo, nextTo }) {
  const [lesson, setLesson] = useState(() => startLesson(deck.key === 'frases' ? batch : shuffle(batch)))
  const [learned, setLearned] = useState([])
  const [sealedNow, setSealedNow] = useState(false)
  const byId = useMemo(() => new Map(batch.map((i) => [i.id, i])), [batch])
  const entry = lesson.queue[lesson.index]
  const item = entry && byId.get(entry.id)
  const finished = !entry

  useEffect(() => {
    if (finished) setSealedNow(sealToday())
  }, [finished])

  function done({ correct, rating, mode }) {
    const r = advance(lesson, correct)
    if (r.finished) {
      const final = Math.min(learnRating(r.lesson.misses[r.finished]), rating ?? Rating.Good)
      recordReview(r.finished, final, new Date(), { mode, correct: true })
      setLearned((l) => [...l, byId.get(r.finished)])
    } else if (mode) recordPractice(entry.id, { mode, correct })
    setLesson(r.lesson)
  }

  return (
    <div className={frame}>
      <SessionHeader exitTo={exitTo} done={learned.length} total={batch.length} toneBg={TONE[deck.tone].bg} />
      {finished ? (
        <Summary words={learned} misses={lesson.misses} exitTo={exitTo} nextTo={nextTo} sealedNow={sealedNow} />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={`${lesson.index}-${entry.id}`} {...enter} className="flex flex-1 flex-col pt-8 md:pt-14">
            <ItemExercise item={item} mode={STEP_MODE[entry.step]} graded={false} onDone={done} />
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}

function Empty({ title, text, exitTo, extraTo, done = true }) {
  return (
    <div className={frame}>
      <header className="flex items-center py-2">
        <CloseLink to={exitTo} />
      </header>
      <motion.div {...enter} className="flex flex-1 flex-col items-center justify-center text-center">
        {done && (
          <p lang="en" className="font-wordmark text-7xl text-ok">
            Done!
          </p>
        )}
        <p className="mt-5 font-display text-2xl leading-snug">{title}</p>
        <p className="mt-2 max-w-md text-muted">{text}</p>
        <div className="mt-8 grid w-full max-w-sm gap-3">
          <Link to={exitTo} className={buttonClass('primary')}>
            Volver
          </Link>
          {extraTo && (
            <Link to={extraTo} replace className={buttonClass('quiet')}>
              Aprender {BATCH} más de todos modos
            </Link>
          )}
        </div>
      </motion.div>
    </div>
  )
}

export default function Learn() {
  const { deck: key } = useParams()
  const [params] = useSearchParams()
  const location = useLocation()
  const deck = DECKS.find((d) => d.key === key)
  const category = params.get('categoria')
  const extra = params.get('extra') === '1'
  const from = params.get('desde')
  const plan = useMemo(() => {
    if (!deck) return null
    const s = getState()
    const left = extra ? BATCH : newLeftToday(s)
    return { left, paused: newsPaused(s.cards), due: dueCount(s.cards), batch: nextBatch(deck.items, s.cards, { size: Math.min(BATCH, left), category }) }
  }, [location.key])

  if (!deck) return <Navigate to="/" replace />
  const exitTo = from === 'seccion' ? `/s/${deck.key}${category ? `?categoria=${encodeURIComponent(category)}` : ''}` : '/'
  const query = new URLSearchParams({ ...(category ? { categoria: category } : {}), ...(from ? { desde: from } : {}) })
  const sameTopic = `/s/${deck.key}/aprender${query.size ? `?${query}` : ''}`

  if (plan.left <= 0 && plan.paused) {
    query.set('extra', '1')
    return (
      <Empty
        done={false}
        title="Primero, pon al día tu repaso."
        text={`Tienes ${plan.due} repasos pendientes. Las palabras nuevas vuelven cuando bajen de ${BACKLOG_LIMIT}; así no se te junta todo.`}
        exitTo={exitTo}
        extraTo={`/s/${deck.key}/aprender?${query}`}
      />
    )
  }
  if (plan.left <= 0) {
    query.set('extra', '1')
    return (
      <Empty
        title="Por hoy ya aprendiste suficiente."
        text="Lo nuevo de hoy se fija en el repaso de más tarde. Si te sobra tiempo, repasa o practica con tarjetas libres."
        exitTo={exitTo}
        extraTo={`/s/${deck.key}/aprender?${query}`}
      />
    )
  }
  if (!plan.batch.items.length) {
    return <Empty title="Ya viste todo lo de aquí." text="Ahora solo toca repasarlo cuando venza." exitTo={exitTo} />
  }

  const moreLeft = newLeftToday(getState()) > 0 || extra
  return (
    <Lesson
      key={location.key}
      deck={deck}
      batch={plan.batch.items}
      exitTo={exitTo}
      nextTo={moreLeft ? `${sameTopic}${extra ? `${query.size ? '&' : '?'}extra=1` : ''}` : null}
    />
  )
}
