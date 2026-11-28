import { motion } from 'motion/react'
import { stamp } from '../lib/motion'

export function Jelly({ className = '', eyes = 'currentColor' }) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden className={className}>
      <path d="M136 262c0-74 54-130 120-130s120 56 120 130c0 10-8 16-18 16H154c-10 0-18-6-18-16z" fill="currentColor" />
      <circle cx="214" cy="222" r="15" fill={eyes} />
      <circle cx="298" cy="222" r="15" fill={eyes} />
      <path d="M234 248q22 16 44 0" fill="none" stroke={eyes} strokeWidth="10" strokeLinecap="round" />
      <g fill="none" stroke="currentColor" strokeWidth="18" strokeLinecap="round">
        <path d="M172 300c-12 26 12 42 0 68" />
        <path d="M226 300c-12 30 14 48 0 80" />
        <path d="M286 300c12 30-14 48 0 80" />
        <path d="M340 300c12 26-12 42 0 68" />
      </g>
    </svg>
  )
}

export function Seal({ className = '' }) {
  return (
    <span aria-hidden className={`relative inline-grid shrink-0 place-items-center rounded-[22%] bg-seal text-seal-ink shadow-soft ${className}`}>
      <span className="absolute inset-[9%] rounded-[18%] border border-current/70" />
      <Jelly className="relative size-[100%]" eyes="var(--seal)" />
    </span>
  )
}

export function SealStamp({ top = 'Well', bottom = 'done!' }) {
  return (
    <motion.div
      {...stamp}
      role="img"
      aria-label={`${top} ${bottom}`}
      className="relative grid size-32 place-items-center rounded-full border-[3px] border-seal text-seal md:size-36"
    >
      <span className="absolute inset-1.5 rounded-full border border-seal/60" />
      <span className="text-center leading-none">
        <Jelly className="mx-auto -mt-1 size-12 md:size-14" eyes="var(--bg)" />
        <span className="block font-wordmark text-2xl md:text-[1.7rem]">{top}</span>
        <span className="block font-wordmark text-lg md:text-xl">{bottom}</span>
      </span>
    </motion.div>
  )
}

export function Wordmark({ className = '' }) {
  return (
    <span className={`font-wordmark ${className}`}>
      Engli<span className="text-ocean">Fish</span>
    </span>
  )
}
