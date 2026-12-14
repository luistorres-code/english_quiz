import { useId } from 'react'
import { motion } from 'motion/react'
import { StampMark } from './Seal.jsx'

function hash(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function stampLook(day) {
  const h = hash(day)
  return { rotate: -14 + (h % 21), opacity: 0.88 + ((h >>> 8) % 10) / 100, seed: (h >>> 16) % 997 }
}

const drop = {
  initial: { scale: 2.4, opacity: 0 },
  animate: { scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 520, damping: 17, delay: 0.35 } },
}

export function InkStamp({ day, size = 22, animate = false, className = '' }) {
  const id = `ink-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const { rotate, opacity, seed } = stampLook(day)
  const svg = (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden className={`block overflow-visible text-seal ${className}`} style={{ opacity }}>
      <defs>
        <filter id={id} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed={seed} result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="worn" />
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed={seed + 7} result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -6 0 0 0 4.6" result="gaps" />
          <feComposite in="worn" in2="gaps" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${id})`} transform={`rotate(${rotate} 20 20)`}>
        <circle cx="20" cy="20" r="17.2" fill="none" stroke="currentColor" strokeWidth="2.8" />
        <circle cx="20" cy="20" r="13.6" fill="none" stroke="currentColor" strokeWidth="0.9" />
        <StampMark id={id} />
      </g>
    </svg>
  )
  if (!animate) return svg
  return (
    <motion.span {...drop} className="block">
      {svg}
    </motion.span>
  )
}

export function EmptyStamp({ size = 22, future = false }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden className={`block ${future ? 'text-ink/10' : 'text-ink/25'}`}>
      <circle cx="20" cy="20" r="16.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.6 3.4" strokeLinecap="round" />
    </svg>
  )
}

export default function DayStamp({ day, sealed, future = false, today = false, size = 22, animate = false, title }) {
  return (
    <span title={title} className={`relative grid shrink-0 place-items-center rounded-full ${today ? 'ring-1 ring-ink/40 ring-offset-2 ring-offset-bg' : ''}`}>
      {sealed ? <InkStamp day={day} size={size} animate={animate} /> : <EmptyStamp size={size} future={future} />}
    </span>
  )
}

export function MiniStamp({ sealed, future = false }) {
  if (sealed)
    return (
      <span aria-hidden className="grid size-2.5 place-items-center rounded-full border-[1.5px] border-seal opacity-90">
        <span className="size-[3px] rounded-full bg-seal" />
      </span>
    )
  return <span aria-hidden className={`block size-2.5 rounded-full ${future ? 'bg-ink/4' : 'bg-ink/10'}`} />
}
