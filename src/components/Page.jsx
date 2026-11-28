import { motion } from 'motion/react'
import { enter } from '../lib/motion'

export function Page({ children, className = '' }) {
  return (
    <motion.div
      {...enter}
      className={`mx-auto w-full max-w-3xl px-5 pt-[max(env(safe-area-inset-top),1.75rem)] pb-10 md:px-10 md:pt-12 ${className}`}
    >
      {children}
    </motion.div>
  )
}

export function PageTitle({ eyebrow, title, en, enClass = 'text-ocean' }) {
  return (
    <header className="mb-8 md:mb-10">
      {eyebrow && <p className="mb-1 text-sm text-muted">{eyebrow}</p>}
      <h1 className="font-display text-[2rem] leading-tight md:text-[2.5rem]">
        {title} {en && <span lang="en" className={`text-[0.55em] font-medium tracking-normal ${enClass}`}>{en}</span>}
      </h1>
    </header>
  )
}

export function buttonClass(variant = 'primary', tone = 'ink') {
  const base =
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-semibold transition-[transform,background-color,opacity] active:scale-[.98] disabled:opacity-40'
  const tones = { ink: 'bg-ink', ocean: 'bg-ocean', coral: 'bg-coral', jelly: 'bg-jelly', ok: 'bg-ok', deep: 'bg-deep' }
  if (variant === 'primary') return `${base} ${tones[tone]} ${tone === 'deep' ? 'text-deep-ink' : 'text-bg'} shadow-soft hover:opacity-90`
  if (variant === 'secondary') return `${base} border border-line bg-surface text-ink hover:bg-ink/4`
  return `${base} text-muted hover:text-ink`
}
