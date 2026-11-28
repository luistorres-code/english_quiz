import { motion } from 'motion/react'
import { stamp } from '../lib/motion'
import medusa from '../assets/medusa.svg'

export function Medusa({ className = '' }) {
  return <img src={medusa} alt="" aria-hidden draggable={false} className={`shrink-0 select-none ${className}`} />
}

export function Seal({ className = '' }) {
  return <Medusa className={className} />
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
        <Medusa className="mx-auto -mt-1 size-12 md:size-14" />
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
