import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { AnimatePresence, motion, useAnimate } from 'motion/react'
import { getLectura } from '../data/load'
import { checkEnglish } from '../lib/answer'
import { recordReading, sealToday } from '../lib/storage'
import { enter, shake, tap } from '../lib/motion'
import { useKeys } from '../lib/useKeys'
import { buttonClass } from '../components/Page.jsx'
import { Kbd, SpeakButton, SubmitRow, TextInput, VerdictSlot } from '../components/Exercise.jsx'
import { SealStamp } from '../components/Seal.jsx'
import { frame, SessionHeader } from '../components/StudyFrame.jsx'
import { readingTitle } from './Readings.jsx'

function Text({ lectura, compact = false }) {
  return (
    <div lang="en" className={`space-y-4 leading-relaxed ${compact ? 'text-[15px]' : 'text-[17px] md:text-lg'}`}>
      {lectura.texto.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  )
}

const OPTION_STATE = {
  idle: 'border-line bg-surface hover:border-ink/30',
  right: 'border-ok bg-ok/10 text-ok',
  wrong: 'border-bad bg-bad/10 text-bad',
  dim: 'border-line bg-surface opacity-40',
}

function Question({ q, onDone }) {
  const [value, setValue] = useState('')
  const [picked, setPicked] = useState(null)
  const [res, setRes] = useState(null)
  const [scope, animate] = useAnimate()
  const input = useRef(null)
  const options = q.formato === 'verdadero' ? ['True', 'False'] : q.opciones
  const right = q.formato === 'verdadero' ? (q.respuesta ? 'True' : 'False') : q.respuesta

  function settle(correct) {
    setRes({ correct })
    if (!correct) animate(scope.current, ...shake)
  }

  function submit(e) {
    e?.preventDefault()
    if (res) return
    input.current?.blur()
    settle(checkEnglish(value, q.respuesta, { split: false, loose: true }).result !== 'wrong')
  }

  function choose(i) {
    if (res) return
    setPicked(i)
    settle(options[i] === right)
  }

  useKeys((e) => {
    const n = Number(e.key)
    if (!res && options && n >= 1 && n <= options.length) choose(n - 1)
  })

  return (
    <>
      <div ref={scope}>
        <p lang="en" className="text-center font-display text-2xl leading-snug md:text-3xl">
          {q.pregunta}
        </p>
      </div>
      {options ? (
        <div className={`mt-8 grid gap-3 ${options.length === 2 ? 'grid-cols-2' : 'md:grid-cols-2'}`}>
          {options.map((o, i) => {
            const state = !res ? 'idle' : o === right ? 'right' : i === picked ? 'wrong' : 'dim'
            return (
              <motion.button
                key={o}
                whileTap={res ? undefined : tap}
                onClick={() => choose(i)}
                className={`flex min-h-14 items-center gap-3 rounded-2xl border px-5 py-3 text-left text-[17px] font-medium shadow-soft transition-colors ${OPTION_STATE[state]}`}
              >
                <Kbd>{i + 1}</Kbd>
                <span lang="en">{q.formato === 'verdadero' ? (o === 'True' ? 'Verdadero' : 'Falso') : o}</span>
              </motion.button>
            )
          })}
        </div>
      ) : (
        <form onSubmit={submit} className="mt-8">
          <TextInput ref={input} autoFocus value={value} readOnly={!!res} state={!res ? 'idle' : res.correct ? 'ok' : 'bad'} placeholder="In English…" onChange={(e) => setValue(e.target.value)} />
          {!res && <SubmitRow onGiveUp={() => submit()} />}
        </form>
      )}
      <VerdictSlot show={!!res} kind={res?.correct ? 'ok' : 'bad'} graded={false} typed={!options} onDone={({ correct }) => onDone(correct)}>
        {!res?.correct && (
          <p>
            Respuesta: <strong lang="en" className="text-ink">{q.formato === 'verdadero' ? (q.respuesta ? 'Verdadero' : 'Falso') : Array.isArray(q.respuesta) ? q.respuesta[0] : q.respuesta}</strong>
          </p>
        )}
        {q.explicacion && <p className="mt-1 text-sm">{q.explicacion}</p>}
      </VerdictSlot>
    </>
  )
}

function Intro({ lectura, onStart }) {
  useKeys((e) => {
    if (e.key === 'Enter') onStart()
  })
  const all = lectura.texto.join(' ')
  return (
    <motion.div {...enter} className="flex flex-1 flex-col pt-6 md:pt-10">
      <p className="mb-2 text-[11px] font-semibold tracking-[.18em] text-muted uppercase">Lectura · {lectura.nivel}</p>
      <div className="flex items-start justify-between gap-2">
        <h1 lang="en" className="font-display text-[1.75rem] leading-tight md:text-[2.25rem]">
          {readingTitle(lectura)}
        </h1>
        <SpeakButton text={all} className="shrink-0" />
      </div>
      {lectura.enunciado && <p className="mt-2 text-[15px] text-muted">{lectura.enunciado}</p>}
      <div className="mt-6 rounded-3xl border border-line bg-surface p-5 shadow-soft md:p-7">
        <Text lectura={lectura} />
      </div>
      <div className="sticky bottom-[max(env(safe-area-inset-bottom),1rem)] mt-auto pt-6">
        <button onClick={onStart} className={`${buttonClass('primary', 'ocean')} w-full md:mx-auto md:flex md:w-80`}>
          Responder {lectura.preguntas.length} preguntas <Kbd>Enter</Kbd>
        </button>
      </div>
    </motion.div>
  )
}

function Summary({ lectura, good, sealedNow }) {
  return (
    <motion.div {...enter} className="flex flex-1 flex-col items-center pt-8 text-center md:pt-14">
      <SealStamp />
      <h2 className="mt-8 font-display text-2xl leading-snug md:text-3xl">
        {good} de {lectura.preguntas.length} correctas
      </h2>
      {sealedNow && <p className="mt-2 text-sm text-muted">Día sellado. Tu racha sigue viva.</p>}
      <div className="mt-auto grid w-full gap-3 pt-8 md:grid-cols-2">
        <Link to="/lecturas" className={buttonClass('secondary')}>
          Otras lecturas
        </Link>
        <Link to="/" className={buttonClass('primary')}>
          Inicio
        </Link>
      </div>
    </motion.div>
  )
}

export default function Reading() {
  const { id } = useParams()
  const lectura = getLectura(id)
  const [started, setStarted] = useState(false)
  const [index, setIndex] = useState(0)
  const [good, setGood] = useState(0)
  const [showText, setShowText] = useState(false)
  const [sealedNow, setSealedNow] = useState(false)
  const finished = lectura && index >= lectura.preguntas.length

  useEffect(() => {
    if (!finished) return
    recordReading(lectura.id, good, lectura.preguntas.length)
    setSealedNow(sealToday())
  }, [finished])

  if (!lectura) return <Navigate to="/lecturas" replace />
  const q = lectura.preguntas[index]

  return (
    <div className={frame}>
      <SessionHeader exitTo="/lecturas" done={started ? index : 0} total={lectura.preguntas.length} toneBg="bg-ocean" />
      {!started ? (
        <Intro lectura={lectura} onStart={() => setStarted(true)} />
      ) : finished ? (
        <Summary lectura={lectura} good={good} sealedNow={sealedNow} />
      ) : (
        <>
          <div className="pt-4">
            <button onClick={() => setShowText((v) => !v)} className="text-sm font-medium text-muted hover:text-ink">
              {showText ? 'Ocultar texto ↑' : 'Ver texto ↓'}
            </button>
            <AnimatePresence initial={false}>
              {showText && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="mt-3 max-h-[40dvh] overflow-y-auto rounded-2xl border border-line bg-surface p-4 shadow-soft">
                    <Text lectura={lectura} compact />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={index} {...enter} className="flex flex-1 flex-col pt-6 md:pt-10">
              <Question
                q={q}
                onDone={(correct) => {
                  if (correct) setGood((g) => g + 1)
                  setIndex((i) => i + 1)
                }}
              />
            </motion.div>
          </AnimatePresence>
        </>
      )}
    </div>
  )
}
