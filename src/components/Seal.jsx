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

const TENTACLES = [
  'M60 125 Q45 150 40 170 Q35 190 45 195 Q55 190 60 175 Q70 155 75 135',
  'M90 130 Q75 155 70 175 Q65 195 75 200 Q85 195 90 180 Q100 160 105 140',
  'M110 130 Q125 155 130 175 Q135 195 125 200 Q115 195 110 180 Q100 160 95 140',
  'M140 125 Q155 150 160 170 Q165 190 155 195 Q145 190 140 175 Q130 155 125 135',
]

export function StampMark({ id }) {
  const eyes = `${id}-eyes`
  return (
    <g transform="translate(20 20.5) scale(0.1) translate(-100 -122)">
      <mask id={eyes} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="220">
        <rect width="200" height="220" fill="white" />
        <ellipse cx="80" cy="72" rx="9" ry="13" fill="black" />
        <ellipse cx="120" cy="72" rx="9" ry="13" fill="black" />
      </mask>
      <g fill="currentColor" mask={`url(#${eyes})`}>
        <ellipse cx="100" cy="82" rx="68" ry="48" />
        {TENTACLES.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </g>
  )
}
