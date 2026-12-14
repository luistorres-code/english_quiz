import { useRef, useState } from 'react'
import { motion, useMotionValue, useTransform } from 'motion/react'
import { flip } from '../lib/motion'
import { useKeys } from '../lib/useKeys'
import { buttonClass } from './Page.jsx'
import { Kbd } from './Exercise.jsx'

const SWIPE = 110

const face = 'absolute inset-0 flex flex-col items-center justify-center rounded-[2rem] border border-line bg-surface p-6 text-center shadow-soft'
const hidden = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }

export default function Flashcard({ label, front, back, onDone }) {
  const [flipped, setFlipped] = useState(false)
  const done = useRef(false)
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-260, 260], [-12, 12])

  function next() {
    if (done.current) return
    done.current = true
    onDone({ correct: true })
  }

  useKeys((e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    flipped ? next() : setFlipped(true)
  })

  return (
    <>
      <div className="flex flex-1 flex-col items-center">
        <motion.div
          drag={flipped ? 'x' : false}
          dragSnapToOrigin
          dragElastic={0.7}
          style={{ x, rotate }}
          onDragEnd={(_, info) => {
            if (Math.abs(info.offset.x) > SWIPE || Math.abs(info.velocity.x) > 700) next()
          }}
          onTap={() => !flipped && setFlipped(true)}
          className="relative h-[min(46dvh,22rem)] w-full max-w-md touch-pan-y select-none md:h-[26rem]"
        >
          <motion.div
            className="relative size-full"
            style={{ transformStyle: 'preserve-3d', transformPerspective: 1400 }}
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={flip}
          >
            <div className={face} style={hidden}>
              {label && <p className="absolute top-6 text-[11px] font-semibold tracking-[.18em] text-muted uppercase">{label}</p>}
              {front}
              <p className="absolute bottom-6 text-xs text-muted">Toca para voltear</p>
            </div>
            <div className={face} style={{ ...hidden, transform: 'rotateY(180deg)' }}>
              {back}
            </div>
          </motion.div>
        </motion.div>

        {flipped && <p className="mt-4 hidden text-xs text-muted pointer-coarse:block">Desliza para seguir</p>}
      </div>

      <div className="sticky bottom-[max(env(safe-area-inset-bottom),1rem)] mt-6">
        {!flipped ? (
          <button onClick={() => setFlipped(true)} className={`${buttonClass('primary')} w-full`}>
            Mostrar respuesta <Kbd>Espacio</Kbd>
          </button>
        ) : (
          <button onClick={next} className={`${buttonClass('primary')} w-full`}>
            Siguiente <Kbd>Enter</Kbd>
          </button>
        )}
      </div>
    </>
  )
}
