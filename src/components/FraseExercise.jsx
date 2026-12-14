import { useMemo, useRef, useState } from 'react'
import { motion, useAnimate } from 'motion/react'
import { diffRange } from '../lib/answer'
import { checkFrase, firstLetters, FORMATS, inputCount, parseFrase, solved } from '../lib/frases'
import { gradeFor, Rating } from '../lib/srs'
import { shake, tap } from '../lib/motion'
import { speak } from '../lib/speak'
import { useKeys } from '../lib/useKeys'
import { buttonClass } from './Page.jsx'
import { Eyebrow, Kbd, Missed, SpeakButton, SubmitRow, TextInput, VerdictSlot } from './Exercise.jsx'
import Flashcard from './Flashcard.jsx'

const SENTENCE = 'text-center text-[1.6rem] leading-[1.6] font-semibold tracking-tight md:text-[2rem]'

function Header({ item, blind }) {
  return (
    <>
      <Eyebrow extra={blind ? null : item.categoria}>{FORMATS[item.formato]?.label}</Eyebrow>
      {item.enunciado && <p className="mx-auto mb-5 max-w-lg text-center text-[15px] text-muted">{item.enunciado}</p>}
    </>
  )
}

function Hint({ item }) {
  if (!item.pista) return null
  return (
    <p className="mx-auto mt-5 w-fit max-w-lg rounded-2xl bg-jelly/12 px-4 py-2.5 text-center text-sm text-ink">
      <span className="font-semibold text-jelly">Pista · </span>
      {item.pista}
    </p>
  )
}

function Blanks({ item, values, setValue, refs, res, missed, hint, intro, masked = false, onEnter }) {
  const parts = parseFrase(item.frase)
  return (
    <p lang="en" className={SENTENCE}>
      {parts.map((p, i) => {
        if (p.text !== undefined) return <span key={i}>{p.text}</span>
        const answer = p.answers[0]
        if (intro && masked) {
          return (
            <span key={i} className="mx-1 inline-block rounded-lg border-2 border-dashed border-jelly/60 px-2 tracking-[.2em] text-muted/60">
              {'·'.repeat(Math.max(3, Math.min(answer.length, 8)))}
            </span>
          )
        }
        if (intro) {
          return (
            <motion.span key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg bg-ok/12 px-1.5 text-ok">
              {answer}
            </motion.span>
          )
        }
        const r = res?.blanks[p.blank]
        const miss = !r && missed?.blanks[p.blank]?.result === 'wrong'
        const state = r
          ? r.result === 'correct'
            ? 'border-ok bg-ok/10 text-ok'
            : 'border-bad bg-bad/10 text-bad line-through decoration-1'
          : miss
            ? 'border-solid border-bad/70 bg-bad/5 focus:border-bad'
            : 'border-jelly/70 bg-jelly/8 focus:border-jelly'
        return (
          <span key={i} className="mx-1 inline-flex flex-col items-center align-baseline">
            <input
              ref={(el) => (refs.current[p.blank] = el)}
              lang="en"
              aria-label={`Espacio ${p.blank + 1}`}
              autoFocus={p.blank === 0}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint={p.blank === refs.current.length - 1 ? 'done' : 'next'}
              readOnly={!!res}
              value={values[p.blank] ?? ''}
              placeholder={hint ? firstLetters(answer) : ''}
              onChange={(e) => setValue(p.blank, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  onEnter(p.blank)
                }
              }}
              style={{ width: `${Math.max(4, answer.length + 2)}ch` }}
              className={`max-w-[80vw] rounded-xl border-2 border-dashed px-2 py-0.5 text-center font-semibold outline-none transition-colors placeholder:font-normal placeholder:tracking-[.2em] placeholder:text-muted/50 ${state}`}
            />
            {hint && item.pistas?.[p.blank] && <span className="mt-1 text-xs font-normal tracking-normal text-muted">{item.pistas[p.blank]}</span>}
          </span>
        )
      })}
    </p>
  )
}

function Tiles({ words, value, onPick, disabled }) {
  const used = useMemo(() => {
    const counts = new Map()
    for (const w of value.toLowerCase().split(/\s+/).filter(Boolean)) counts.set(w, (counts.get(w) ?? 0) + 1)
    return counts
  }, [value])
  const seen = new Map()
  return (
    <div className="mt-6 flex flex-wrap justify-center gap-2">
      {words.map((w, i) => {
        const key = w.toLowerCase()
        const n = (seen.get(key) ?? 0) + 1
        seen.set(key, n)
        const isUsed = key.split(' ').every((part) => (used.get(part) ?? 0) >= n)
        return (
          <motion.button
            key={`${w}-${i}`}
            type="button"
            whileTap={tap}
            disabled={disabled}
            onClick={() => onPick(w)}
            className={`min-h-11 rounded-xl border px-3.5 py-1.5 text-lg font-medium shadow-soft transition-[opacity,border-color] ${
              isUsed ? 'border-line bg-surface opacity-35' : 'border-line bg-surface hover:border-ink/30'
            }`}
          >
            <span lang="en">{w}</span>
          </motion.button>
        )
      })}
    </div>
  )
}

function Prompt({ item }) {
  if (item.formato === 'responder') return <p className="text-center font-display text-2xl leading-snug md:text-3xl">{item.pregunta}</p>
  if (item.formato === 'traducir') return <p className="text-center font-display text-3xl leading-snug md:text-4xl">«{item.es}»</p>
  if (item.formato === 'corregir') {
    return (
      <p lang="en" className="mx-auto max-w-xl rounded-2xl border border-line border-l-4 border-l-bad/40 bg-surface px-5 py-4 text-center text-2xl leading-snug font-semibold shadow-soft md:text-[1.7rem]">
        {item.incorrecta}
      </p>
    )
  }
  if (item.formato === 'ordenar' && item.es) return <p className="text-center font-display text-2xl leading-snug md:text-3xl">«{item.es}»</p>
  return null
}

function Answer({ item, kind = 'ok' }) {
  const text = solved(item)
  return (
    <p className="flex items-center gap-1">
      <strong lang="en" className={kind === 'ok' ? 'text-ok' : 'text-ink'}>
        {text}
      </strong>
      <SpeakButton text={text} className="-my-2 shrink-0" />
    </p>
  )
}

function Intro({ item, onDone }) {
  const [shown, setShown] = useState(false)
  const reveal = () => {
    setShown(true)
    speak(solved(item))
  }
  const next = () => (shown ? onDone({ correct: true, rating: Rating.Good }) : reveal())
  useKeys((e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      next()
    }
  })
  return (
    <>
      <Header item={item} />
      {item.formato === 'completar' ? (
        <Blanks item={item} intro masked={!shown} values={[]} refs={{ current: [] }} />
      ) : (
        <>
          <Prompt item={item} />
          {item.formato === 'ordenar' && <p className="mt-4 text-center text-sm text-muted">{item.palabras.join(' · ')}</p>}
          {shown && (
            <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} lang="en" className="mt-6 text-center text-2xl font-semibold text-ok md:text-3xl">
              {solved(item)}
            </motion.p>
          )}
        </>
      )}
      {shown ? (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mt-3 flex justify-center">
            <SpeakButton text={solved(item)} />
          </div>
          {item.explicacion && <p className="mx-auto mt-4 max-w-lg text-center text-[15px] text-muted">{item.explicacion}</p>}
          <Hint item={item} />
          <p className="mt-8 text-center text-sm text-muted">Léela en voz alta. Enseguida te toca escribirla.</p>
        </motion.div>
      ) : (
        <p className="mt-8 text-center text-sm text-muted">¿Cómo lo dirías? Piénsalo antes de verlo.</p>
      )}
      <button onClick={next} className={`${buttonClass('primary')} mt-auto w-full md:mx-auto md:w-80`}>
        {shown ? 'Siguiente' : 'Mostrar respuesta'} <Kbd>{shown ? 'Enter' : 'Espacio'}</Kbd>
      </button>
    </>
  )
}

function Flash({ item, onDone }) {
  return (
    <Flashcard
      label={item.categoria}
      onDone={onDone}
      front={
        <div className="w-full">
          {item.formato === 'completar' ? <Blanks item={item} intro masked values={[]} refs={{ current: [] }} /> : <Prompt item={item} />}
        </div>
      }
      back={
        <>
          <p lang="en" className="text-2xl leading-snug font-semibold text-ok md:text-3xl">
            {solved(item)}
          </p>
          <SpeakButton text={solved(item)} className="mt-2" />
          {item.explicacion && <p className="mt-4 max-w-sm text-sm text-muted">{item.explicacion}</p>}
        </>
      }
    />
  )
}

function Write({ item, hint, blind, graded, card, onDone }) {
  const n = inputCount(item)
  const [values, setValues] = useState(() => Array.from({ length: n }, () => (item.formato === 'corregir' ? item.incorrecta : '')))
  const [res, setRes] = useState(null)
  const [missed, setMissed] = useState(null)
  const [hinted, setHinted] = useState(false)
  const [scope, animate] = useAnimate()
  const refs = useRef([])
  const setValue = (i, v) => setValues((vs) => vs.map((x, k) => (k === i ? v : x)))
  const help = hint || hinted
  const single = item.formato !== 'completar'

  function settle(r) {
    setRes(r)
    refs.current.forEach((el) => el?.blur())
    if (!r.correct) animate(scope.current, ...shake)
    else speak(solved(item))
  }

  function submit(e) {
    e?.preventDefault?.()
    if (res || values.every((v) => !v.trim())) return
    const r = checkFrase(item, values)
    if (!r.correct && !missed) {
      const given = values[0].trim()
      setMissed({ blanks: r.blanks, given: single ? given : null, range: single ? diffRange(r.match ?? item.respuesta?.[0], given) : null })
      animate(scope.current, ...shake)
      const wrong = r.blanks.findIndex((b) => b.result !== 'correct')
      refs.current[Math.max(0, wrong)]?.focus()
      return
    }
    settle(r)
  }

  function giveUp() {
    if (res) return
    settle({ correct: false, gaveUp: true, blanks: Array.from({ length: n }, () => ({ result: 'wrong' })) })
  }

  function showHint() {
    setHinted(true)
    refs.current[0]?.focus()
  }

  function onEnter(i) {
    if (i < n - 1 && !values[i + 1]) refs.current[i + 1]?.focus()
    else submit()
  }

  const assisted = Boolean(missed || hinted)
  const rating = res && gradeFor({ correct: res.correct, assisted })
  const placeholder = help && item.formato !== 'corregir' && item.respuesta ? firstLetters(item.respuesta[0]) : 'In English…'

  return (
    <>
      <Header item={item} blind={blind} />
      <div ref={scope}>
        {single ? <Prompt item={item} /> : <Blanks item={item} values={values} setValue={setValue} refs={refs} res={res} missed={missed} hint={help} onEnter={onEnter} />}
      </div>

      <form onSubmit={submit} className="mt-8 md:mt-12">
        {single && (
          <>
            <label className="sr-only" htmlFor="frase-answer">
              Respuesta en inglés
            </label>
            <TextInput
              id="frase-answer"
              ref={(el) => (refs.current[0] = el)}
              autoFocus
              size={item.formato === 'responder' ? 'lg' : 'md'}
              className={item.formato === 'responder' ? '' : 'text-center'}
              value={values[0]}
              readOnly={!!res}
              state={res ? (res.correct ? 'ok' : 'bad') : missed ? 'miss' : 'idle'}
              placeholder={placeholder}
              onChange={(e) => setValue(0, e.target.value)}
              onFocus={(e) => item.formato === 'corregir' && e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
            />
          </>
        )}
        {item.formato === 'ordenar' && (
          <Tiles words={item.palabras} value={values[0]} disabled={!!res} onPick={(w) => setValue(0, `${values[0].trimEnd()} ${w}`.trimStart())} />
        )}
        {!res && missed && <Missed given={missed.given} range={missed.range} />}
        {help && <Hint item={item} />}
        {!res && <SubmitRow onGiveUp={giveUp} onHint={help ? null : showHint} />}
      </form>

      <VerdictSlot show={!!res} kind={res?.correct ? 'ok' : 'bad'} rating={rating} assisted={assisted} graded={graded} card={card} typed={!res?.gaveUp} onDone={onDone}>
        {res && !res.correct && (
          <>
            <p className="mb-1 text-sm">Correcto:</p>
            <Answer item={item} kind="bad" />
            {res.known && <p className="mt-1 text-sm">Es un error muy común; fíjate en la explicación.</p>}
          </>
        )}
        {res?.correct && single && res.match && res.match !== values[0] && item.respuesta.length > 1 && (
          <p className="text-sm">También: {item.respuesta.filter((r) => r !== res.match).join(' · ')}</p>
        )}
        {blind && <p className="mt-1 text-xs tracking-wide uppercase">{item.categoria}</p>}
        {item.explicacion && <p className="mt-2 text-sm">{item.explicacion}</p>}
      </VerdictSlot>
    </>
  )
}

export default function FraseExercise({ item, mode, graded = true, blind = false, card, onDone }) {
  if (mode === 'intro') return <Intro item={item} onDone={onDone} />
  if (mode === 'flash') return <Flash item={item} onDone={onDone} />
  return <Write item={item} hint={mode === 'hint'} blind={blind} graded={graded} card={card} onDone={onDone} />
}
