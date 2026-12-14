import { forwardRef, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { gradeFor, previewIntervals } from '../lib/srs'
import { COPY, pick } from '../lib/copy'
import { sheet, tap } from '../lib/motion'
import { speak, useEnglishVoice } from '../lib/speak'
import { useKeys } from '../lib/useKeys'
import { buttonClass } from './Page.jsx'

export function SpeakButton({ text, className = '', slow = false }) {
  const ok = useEnglishVoice()
  if (!ok) return null
  return (
    <motion.button
      type="button"
      whileTap={tap}
      onClick={(e) => {
        e.stopPropagation()
        speak(text, slow ? 0.7 : 0.9)
      }}
      aria-label={slow ? 'Escuchar despacio' : 'Escuchar'}
      className={`inline-grid size-11 place-items-center rounded-full text-muted transition-colors hover:bg-ink/5 hover:text-ink ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 5 6 9H3v6h3l5 4z" />
        {slow ? <path d="M15.5 8.5a5 5 0 0 1 0 7" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />}
      </svg>
    </motion.button>
  )
}

export function Eyebrow({ children, extra }) {
  return (
    <p className="mb-4 text-center text-[11px] font-semibold tracking-[.18em] text-muted uppercase">
      {children}
      {extra && (
        <>
          <span className="mx-1.5 opacity-50">·</span>
          {extra}
        </>
      )}
    </p>
  )
}

export function Kbd({ children, wide = false }) {
  const show = wide ? 'md:pointer-fine:inline-block' : 'pointer-fine:inline-block'
  return (
    <kbd className={`hidden min-w-6 rounded-md border border-current/25 px-1.5 py-0.5 font-ui text-[11px] font-medium opacity-60 ${show}`}>
      {children}
    </kbd>
  )
}

const FEEDBACK_TONE = { ok: 'text-ok', close: 'text-ok', bad: 'text-bad' }

export function Feedback({ kind, title, children, actions }) {
  return (
    <motion.div
      {...sheet}
      role="status"
      className="sticky bottom-[max(env(safe-area-inset-bottom),1rem)] mt-auto rounded-3xl border border-line bg-surface p-5 shadow-soft md:p-6"
    >
      <p className={`font-display text-xl leading-snug md:text-2xl ${FEEDBACK_TONE[kind]}`}>{title}</p>
      {children && <div className="mt-1.5 text-[15px] text-muted">{children}</div>}
      {actions && <div className="mt-4 grid gap-2.5">{actions}</div>}
    </motion.div>
  )
}

const INPUT_STATE = {
  idle: 'border-line focus:border-ink/40',
  ok: 'border-ok text-ok',
  bad: 'border-bad text-bad line-through decoration-1',
  miss: 'border-bad/70 focus:border-bad',
}

export const TextInput = forwardRef(function TextInput({ state = 'idle', lang = 'en', className = '', size = 'lg', ...props }, ref) {
  return (
    <input
      ref={ref}
      lang={lang}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      enterKeyHint="done"
      className={`w-full rounded-2xl border bg-surface px-5 shadow-soft outline-none transition-colors placeholder:text-muted/60 ${
        size === 'lg' ? 'py-4 text-center text-xl' : 'py-3 text-lg'
      } ${INPUT_STATE[state]} ${className}`}
      {...props}
    />
  )
})

export function SubmitRow({ onGiveUp, onHint, disabled }) {
  return (
    <div className={`mt-4 grid gap-3 ${onHint ? 'grid-cols-[auto_auto_1fr]' : 'grid-cols-[auto_1fr]'}`}>
      <button type="button" onClick={onGiveUp} className={buttonClass('secondary')}>
        No sé
      </button>
      {onHint && (
        <button type="button" onClick={onHint} className={buttonClass('secondary')}>
          Pista
        </button>
      )}
      <button type="submit" disabled={disabled} className={buttonClass('primary')}>
        Comprobar <Kbd>Enter</Kbd>
      </button>
    </div>
  )
}

export function Missed({ given, range }) {
  const chars = [...(given ?? '')]
  return (
    <p className="mt-3 text-center text-sm text-muted">
      Casi.{' '}
      {range && (
        <>
          <span lang="en" className="text-base text-ink">
            {chars.slice(0, range.start).join('')}
            <span className="text-bad underline decoration-2 underline-offset-4">{chars.slice(range.start, range.end).join('') || '·'}</span>
            {chars.slice(range.end).join('')}
          </span>{' '}
        </>
      )}
      Revisa lo marcado y vuelve a intentar.
    </p>
  )
}

export function NextIn({ card, rating }) {
  const when = previewIntervals(card)[rating]
  return <p className="mt-2 text-xs text-muted">{when === 'ahora' ? 'Vuelve enseguida.' : `Vuelve en ${when}.`}</p>
}

export function Verdict({ kind, rating, assisted = false, graded = true, card, typed = true, onDone, children }) {
  const [msg] = useState(() => ({ ok: pick(COPY.correct), close: pick(COPY.close), bad: pick(COPY.wrong) }))
  const done = useRef(false)
  const ok = kind !== 'bad'
  const grade = rating ?? gradeFor({ correct: ok, assisted })

  function finish(correct) {
    if (done.current) return
    done.current = true
    onDone({ rating: correct === ok ? grade : gradeFor({ correct }), correct })
  }

  useKeys((e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      finish(ok)
    }
  })

  const continueButton = (
    <button onClick={() => finish(ok)} className={`${buttonClass('primary', ok ? 'ok' : 'ink')} w-full`}>
      Continuar <Kbd>Enter</Kbd>
    </button>
  )

  return (
    <Feedback
      kind={kind}
      title={msg[kind]}
      actions={
        !ok && typed ? (
          <div className="grid gap-2.5 md:grid-cols-[1fr_auto]">
            {continueButton}
            <button onClick={() => finish(true)} className={buttonClass('quiet')}>
              Yo tenía razón
            </button>
          </div>
        ) : (
          continueButton
        )
      }
    >
      {children}
      {ok && assisted && <p className="mt-1 text-sm">Con ayuda: vuelve un poco antes.</p>}
      {graded && <NextIn card={card} rating={grade} />}
    </Feedback>
  )
}

export function VerdictSlot({ show, ...props }) {
  return <AnimatePresence>{show && <Verdict {...props} />}</AnimatePresence>
}
