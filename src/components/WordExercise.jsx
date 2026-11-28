import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useAnimate } from 'motion/react'
import { checkAnswer, checkEnglish, acceptedAnswers } from '../lib/answer'
import { Rating } from '../lib/srs'
import { shake, tap } from '../lib/motion'
import { speak } from '../lib/speak'
import { regular } from '../lib/session'
import { useKeys } from '../lib/useKeys'
import { buttonClass } from './Page.jsx'
import { Eyebrow, Kbd, SpeakButton, SubmitRow, TextInput, VerdictSlot } from './Exercise.jsx'

const first = (v) => acceptedAnswers(v)[0]

export function VerbForms({ item, className = '' }) {
  const forms = [
    { label: 'Base', value: item.en },
    { label: 'Pasado', value: item.pasado },
    { label: 'Participio', value: item.participio },
  ]
  return (
    <dl className={`grid grid-cols-3 gap-2 ${className}`}>
      {forms.map((f) => (
        <div key={f.label} className="rounded-2xl border border-line bg-surface px-2 py-3 text-center shadow-soft">
          <dt className="text-[11px] font-semibold tracking-[.14em] text-muted uppercase">{f.label}</dt>
          <dd lang="en" className="mt-1 text-xl font-semibold tracking-tight text-ink md:text-2xl">
            {f.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function EnglishWord({ item, hint }) {
  return (
    <div className="text-center">
      <Eyebrow extra={item.categoria}>{hint}</Eyebrow>
      <p lang="en" className="text-5xl leading-tight font-semibold tracking-tight md:text-6xl">
        {first(item.en)}
      </p>
      <SpeakButton text={first(item.en)} className="mt-2" />
    </div>
  )
}

function SpanishWord({ item, hint }) {
  return (
    <div className="text-center">
      <Eyebrow extra={item.categoria}>{hint}</Eyebrow>
      <p className="font-display text-4xl leading-tight md:text-5xl">{item.es.join(' · ')}</p>
    </div>
  )
}

function Example({ item }) {
  if (!item.ejemplo) return null
  return (
    <p lang="en" className="mx-auto mt-4 flex max-w-md items-center justify-center gap-1 text-[15px] text-muted italic">
      “{item.ejemplo}”
      <SpeakButton text={item.ejemplo} className="-my-2 size-9 shrink-0 not-italic" />
    </p>
  )
}

function Intro({ item, onDone }) {
  useKeys((e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onDone({ correct: true, rating: Rating.Good })
    }
  })
  const verb = item.deck === 'verbos'
  return (
    <>
      <EnglishWord item={item} hint="Nueva" />
      <div className="mt-6 text-center">
        <p className="font-display text-3xl leading-snug md:text-4xl">{item.es.join(' · ')}</p>
        {item.nota && <p className="mx-auto mt-3 max-w-md text-[15px] text-muted">{item.nota}</p>}
      </div>
      {verb && <VerbForms item={item} className="mx-auto mt-8 w-full max-w-md" />}
      <Example item={item} />
      <p className="mt-8 text-center text-sm text-muted">
        {verb ? 'Dilas en voz alta: base, pasado, participio.' : 'Dila en voz alta. Enseguida te pido que la escribas.'}
      </p>
      <button onClick={() => onDone({ correct: true, rating: Rating.Good })} className={`${buttonClass('primary')} mt-auto w-full md:mx-auto md:w-80`}>
        Siguiente <Kbd>Enter</Kbd>
      </button>
    </>
  )
}

const OPTION_STATE = {
  idle: 'border-line bg-surface hover:border-ink/30',
  right: 'border-ok bg-ok/10 text-ok',
  wrong: 'border-bad bg-bad/10 text-bad',
  dim: 'border-line bg-surface opacity-40',
}

function Choice({ item, options, graded, card, onDone }) {
  const [picked, setPicked] = useState(null)
  const [scope, animate] = useAnimate()
  const answered = picked !== null
  const correct = answered && options[picked].correct
  const verb = item.deck === 'verbos'

  function choose(i) {
    if (answered) return
    setPicked(i)
    if (!options[i].correct) animate(scope.current, ...shake)
    else speak(options[i].text)
  }

  useKeys((e) => {
    const n = Number(e.key)
    if (!answered && n >= 1 && n <= options.length) choose(n - 1)
  })

  return (
    <>
      <div ref={scope}>
        {verb ? (
          <div className="text-center">
            <Eyebrow extra={item.es[0]}>Elige el pasado</Eyebrow>
            <p lang="en" className="text-5xl leading-tight font-semibold tracking-tight md:text-6xl">
              {item.en}
            </p>
          </div>
        ) : (
          <SpanishWord item={item} hint="Elige en inglés" />
        )}
      </div>

      <div className="mt-10 grid gap-3 md:mt-14 md:grid-cols-2">
        {options.map((opt, i) => {
          const state = !answered ? 'idle' : opt.correct ? 'right' : i === picked ? 'wrong' : 'dim'
          return (
            <motion.button
              key={opt.text}
              whileTap={answered ? undefined : tap}
              onClick={() => choose(i)}
              aria-disabled={answered}
              className={`flex min-h-14 items-center gap-3 rounded-2xl border px-5 py-3 text-left text-[17px] font-medium shadow-soft transition-colors ${OPTION_STATE[state]}`}
            >
              <Kbd>{i + 1}</Kbd>
              <span lang="en">{opt.text}</span>
            </motion.button>
          )
        })}
      </div>

      <VerdictSlot show={answered} kind={correct ? 'ok' : 'bad'} graded={graded} card={card} typed={false} onDone={onDone}>
        {verb && answered && !correct && options[picked].text === regular(item.en) && (
          <p className="mb-2 text-sm">«{regular(item.en)}» es un error muy común: {item.en} es irregular.</p>
        )}
        {verb ? <VerbForms item={item} className="mt-2" /> : !correct && <Pair item={item} />}
      </VerdictSlot>
    </>
  )
}

function Pair({ item }) {
  return (
    <p className="flex items-center gap-1">
      <span>
        <strong lang="en" className="text-ink">
          {item.en.split('/').join(' / ')}
        </strong>{' '}
        = {item.es.join(', ')}
      </span>
      <SpeakButton text={first(item.en)} className="-my-2" />
    </p>
  )
}

function Write({ item, mode, accept, graded, card, onDone }) {
  const verb = item.deck === 'verbos'
  const fields = verb ? ['pasado', 'participio'] : ['answer']
  const [values, setValues] = useState(() => fields.map(() => ''))
  const [res, setRes] = useState(null)
  const [scope, animate] = useAnimate()
  const refs = useRef([])

  useEffect(() => {
    if (mode === 'dictado') speak(first(item.en))
  }, [item, mode])

  function evaluate() {
    if (verb) {
      const parts = fields.map((f, i) => checkEnglish(values[i], item[f], { errors: [regular(item.en)] }))
      return { kind: parts.every((p) => p.result === 'correct') ? 'ok' : 'bad', known: parts.some((p) => p.known), parts }
    }
    if (mode === 'reverse') {
      const r = checkAnswer(values[0], item.es)
      return { kind: r.result === 'wrong' ? 'bad' : r.result === 'close' ? 'close' : 'ok', match: r.match, parts: [r] }
    }
    const r = checkEnglish(values[0], mode === 'dictado' || !accept ? item.en : accept, { loose: true })
    return { kind: r.result === 'wrong' ? 'bad' : r.result === 'close' ? 'close' : 'ok', match: r.match, parts: [r] }
  }

  function submit(e) {
    e?.preventDefault()
    if (res) return
    const at = refs.current.indexOf(document.activeElement)
    if (e && at >= 0 && at < fields.length - 1) {
      refs.current[at + 1]?.focus()
      return
    }
    const r = evaluate()
    setRes(r)
    refs.current.forEach((el) => el?.blur())
    if (r.kind === 'bad') animate(scope.current, ...shake)
    else if (mode !== 'reverse') speak(verb ? `${item.en}, ${first(item.pasado)}, ${first(item.participio)}` : first(item.en))
  }

  const state = (i) => (!res ? 'idle' : res.parts[i].result === 'wrong' ? 'bad' : 'ok')

  const prompt =
    mode === 'dictado' ? (
      <div className="text-center">
        <Eyebrow>Dictado · escribe lo que oyes</Eyebrow>
        <div className="flex items-center justify-center gap-3">
          <motion.button
            whileTap={tap}
            type="button"
            onClick={() => speak(first(item.en))}
            aria-label="Escuchar otra vez"
            className="grid size-24 place-items-center rounded-full bg-ocean text-bg shadow-soft"
          >
            <svg viewBox="0 0 24 24" className="size-10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5 6 9H3v6h3l5 4z" />
              <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
            </svg>
          </motion.button>
          <SpeakButton text={first(item.en)} slow />
        </div>
      </div>
    ) : mode === 'reverse' ? (
      <EnglishWord item={item} hint="En español" />
    ) : verb ? (
      <div className="text-center">
        <Eyebrow extra={item.es.slice(0, 2).join(', ')}>Escribe pasado y participio</Eyebrow>
        <p lang="en" className="text-5xl leading-tight font-semibold tracking-tight md:text-6xl">
          {item.en}
        </p>
      </div>
    ) : (
      <SpanishWord item={item} hint="Escríbelo en inglés" />
    )

  return (
    <>
      <div ref={scope}>{prompt}</div>

      <form onSubmit={submit} className="mt-10 md:mt-14">
        <div className={verb ? 'grid grid-cols-2 gap-3' : ''}>
          {fields.map((f, i) => (
            <label key={f} className="block">
              {verb && <span className="mb-1.5 block text-center text-xs font-semibold text-muted">{f === 'pasado' ? 'Pasado' : 'Participio'}</span>}
              <span className="sr-only">{verb ? f : mode === 'reverse' ? 'Traducción al español' : 'Respuesta en inglés'}</span>
              <TextInput
                ref={(el) => (refs.current[i] = el)}
                autoFocus={i === 0}
                value={values[i]}
                readOnly={!!res}
                state={state(i)}
                lang={mode === 'reverse' ? 'es' : 'en'}
                placeholder={mode === 'reverse' ? 'En español…' : verb ? '' : 'In English…'}
                onChange={(e) => setValues((v) => v.map((x, k) => (k === i ? e.target.value : x)))}
              />
            </label>
          ))}
        </div>
        {!res && <SubmitRow onGiveUp={() => submit()} />}
      </form>

      <VerdictSlot show={!!res} kind={res?.kind} graded={graded} card={card} onDone={onDone}>
        {res?.kind === 'ok' && !verb && mode !== 'reverse' && res.match && !acceptedAnswers(item.en).includes(res.match) && (
          <p>
            También vale. Esta tarjeta era <strong className="text-ink">{first(item.en)}</strong>.
          </p>
        )}
        {res?.kind === 'close' && (
          <p>
            Lo correcto: <strong className="text-ink">{res.match}</strong>
          </p>
        )}
        {res?.known && <p className="mb-2 text-sm">«{regular(item.en)}» es un error muy común: {item.en} es irregular.</p>}
        {verb ? <VerbForms item={item} className="mt-2" /> : res?.kind === 'bad' || mode === 'dictado' || mode === 'reverse' ? <Pair item={item} /> : null}
        {item.ejemplo && (
          <p lang="en" className="mt-2 text-sm italic">
            “{item.ejemplo}”
          </p>
        )}
        {item.nota && <p className="mt-1 text-sm">{item.nota}</p>}
      </VerdictSlot>
    </>
  )
}

export default function WordExercise({ item, mode, options, accept, graded = true, card, onDone }) {
  const opts = useMemo(() => options, [options])
  if (mode === 'intro') return <Intro item={item} onDone={onDone} />
  if (mode === 'choice') return <Choice item={item} options={opts} graded={graded} card={card} onDone={onDone} />
  return <Write item={item} mode={mode} accept={accept} graded={graded} card={card} onDone={onDone} />
}
