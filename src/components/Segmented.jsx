import { motion } from 'motion/react'
import { spring } from '../lib/motion'

export default function Segmented({ id, label, options, value, onChange }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid rounded-2xl bg-ink/5 p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => {
        const on = value === o.value
        return (
          <button
            key={String(o.value)}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`relative flex min-h-11 flex-col items-center justify-center rounded-xl px-2 py-1.5 text-sm font-medium transition-colors ${
              on ? 'text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {on && <motion.span layoutId={`${id}-pill`} transition={spring} className="absolute inset-0 rounded-xl bg-surface shadow-soft" />}
            <span className="relative">{o.label}</span>
            {o.hint !== undefined && <span className="relative text-[11px] font-normal text-muted tabular-nums">{o.hint}</span>}
          </button>
        )
      })}
    </div>
  )
}
