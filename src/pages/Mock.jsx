import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ALL, DECKS, TONE } from '../data/load'
import { getState, recordReview, sealToday, useProgress } from '../lib/storage'
import { mockReport, pickMock } from '../lib/mock'
import { Rating } from '../lib/srs'
import { useEnglishVoice } from '../lib/speak'
import { display } from '../lib/items'
import { enter } from '../lib/motion'
import { buttonClass } from '../components/Page.jsx'
import { SealStamp } from '../components/Seal.jsx'
import { frame, SessionHeader } from '../components/StudyFrame.jsx'
import ItemExercise from '../components/ItemExercise.jsx'

const AREA = { 'vocabulario:type': 'Vocabulario · escribir', 'vocabulario:dictado': 'Vocabulario · escuchar', 'verbos:type': 'Verbos irregulares' }

function Report({ answers, sealedNow, onAgain }) {
  const report = useMemo(() => mockReport(answers), [answers])
  const pct = report.total ? Math.round((report.good / report.total) * 100) : 0
  return (
    <motion.div {...enter} className="flex flex-1 flex-col items-center pt-8 text-center md:pt-14">
      <SealStamp top={`${pct}%`} bottom="score" />
      <h2 className="mt-8 font-display text-2xl leading-snug md:text-3xl">
        {report.good} de {report.total} correctas
      </h2>
      {sealedNow && <p className="mt-2 text-sm text-muted">Día sellado. Tu racha sigue viva.</p>}
      <section className="mt-8 w-full text-left">
        <h3 className="mb-2 text-sm font-semibold text-muted">Por área, de la más floja a la más fuerte</h3>
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface shadow-soft">
          {report.areas.map((a) => {
            const tone = TONE[DECKS.find((d) => d.key === a.deck).tone]
            return (
              <li key={a.key} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="min-w-0 truncate text-[15px]">{a.label ?? AREA[a.key]}</span>
                  <span className="shrink-0 text-sm text-muted tabular-nums">
                    {a.good}/{a.total}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/6">
                  <div className={`h-full rounded-full ${tone.bg}`} style={{ width: `${(a.good / a.total) * 100}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      </section>
      {report.missed.length > 0 && (
        <section className="mt-6 w-full text-left">
          <h3 className="mb-2 text-sm font-semibold text-muted">Para reforzar</h3>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface shadow-soft">
            {report.missed.map((item) => (
              <li key={item.id} lang="en" className="px-4 py-3 text-[15px]">
                {display(item).main}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="mt-auto grid w-full gap-3 pt-8 md:grid-cols-2">
        <Link to="/" className={buttonClass('secondary')}>
          Volver
        </Link>
        <button onClick={onAgain} className={buttonClass('primary')}>
          Otro simulacro
        </button>
      </div>
    </motion.div>
  )
}

function Exam({ onAgain }) {
  const voice = useEnglishVoice()
  const [queue] = useState(() => pickMock({ items: ALL.items, cards: getState().cards, listen: voice && getState().settings.escucha !== false }))
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const [sealedNow, setSealedNow] = useState(false)
  const progress = useProgress()
  const finished = queue.length > 0 && index >= queue.length
  const entry = queue[index]

  useEffect(() => {
    if (finished) setSealedNow(sealToday())
  }, [finished])

  function done({ correct, rating, mode }) {
    recordReview(entry.item.id, rating ?? (correct ? Rating.Good : Rating.Again), new Date(), { mode, correct })
    setAnswers((a) => [...a, { entry, correct }])
    setIndex((i) => i + 1)
  }

  return (
    <div className={frame}>
      <SessionHeader exitTo="/" done={index} total={queue.length} toneBg="bg-coral" />
      {queue.length === 0 ? (
        <p className="pt-16 text-center text-muted">Aprende algunas tarjetas primero: el simulacro solo pregunta lo que ya viste.</p>
      ) : finished ? (
        <Report answers={answers} sealedNow={sealedNow} onAgain={onAgain} />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={index} {...enter} className="flex flex-1 flex-col pt-8 md:pt-14">
            <ItemExercise item={entry.item} mode={entry.mode} graded={false} blind card={progress.cards[entry.item.id]} onDone={done} />
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}

export default function Mock() {
  const [round, setRound] = useState(0)
  return <Exam key={round} onAgain={() => setRound((r) => r + 1)} />
}
