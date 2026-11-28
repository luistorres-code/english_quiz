import { Link } from 'react-router'
import { motion } from 'motion/react'
import { spring } from '../lib/motion'

export const frame =
  'mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-5 pt-[max(env(safe-area-inset-top),.75rem)] pb-[max(env(safe-area-inset-bottom),1rem)] md:px-8'

export function CloseLink({ to }) {
  return (
    <Link
      to={to}
      aria-label="Salir"
      className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-ink/5 hover:text-ink"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </Link>
  )
}

export function SessionHeader({ exitTo, done, total, toneBg }) {
  const pct = total ? (Math.min(done, total) / total) * 100 : 0
  return (
    <header className="flex items-center gap-3 py-2">
      <CloseLink to={exitTo} />
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/6">
        <motion.div className={`h-full rounded-full ${toneBg}`} initial={false} animate={{ width: `${pct}%` }} transition={spring} />
      </div>
      <span className="min-w-12 text-right text-sm text-muted tabular-nums">
        {Math.min(done + 1, total)}/{total}
      </span>
    </header>
  )
}
