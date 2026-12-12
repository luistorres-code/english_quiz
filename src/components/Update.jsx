import { AnimatePresence, motion } from 'motion/react'
import { applyUpdate, useUpdateReady, versionLabel } from '../lib/update'

export function UpdateBanner() {
  const ready = useUpdateReady()
  return (
    <AnimatePresence>
      {ready && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          className="pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),0.75rem)] z-50 flex justify-center px-4"
        >
          <div role="status" className="pointer-events-auto flex items-center gap-3 rounded-full border border-line bg-surface py-1.5 pr-1.5 pl-4 text-sm shadow-soft">
            <span className="text-ink">Hay una versión nueva</span>
            <button onClick={applyUpdate} className="rounded-full bg-ink px-3.5 py-1.5 font-semibold text-bg transition-opacity hover:opacity-90 active:scale-[.98]">
              Actualizar
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function AppVersion({ className = '' }) {
  return <p className={`text-center text-xs text-muted tabular-nums ${className}`}>{versionLabel}</p>
}
