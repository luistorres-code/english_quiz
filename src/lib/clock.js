import { useEffect } from 'react'
import { recordTime } from './storage'

export const IDLE_MS = 60_000
export const FLUSH_MS = 30_000
const MAX_STEP_MS = 2_000
const INPUTS = ['pointerdown', 'keydown', 'touchstart', 'wheel']

export function createClock({ now = () => Date.now(), visible = () => true, onFlush }) {
  let lastInput = -Infinity
  let lastTick = null
  let pending = 0
  const clock = {
    touch() {
      lastInput = now()
    },
    tick() {
      const t = now()
      if (lastTick != null && visible() && t - lastInput < IDLE_MS) pending += Math.min(t - lastTick, MAX_STEP_MS)
      lastTick = t
    },
    flush() {
      clock.tick()
      const seconds = Math.floor(pending / 1000)
      if (seconds > 0) {
        pending -= seconds * 1000
        onFlush(seconds)
      }
    },
  }
  return clock
}

let current = null

export function touchClock() {
  current?.touch()
}

export function useStudyClock(active) {
  useEffect(() => {
    if (!active) return
    const clock = createClock({ visible: () => document.visibilityState === 'visible', onFlush: (seconds) => recordTime(seconds) })
    current = clock
    clock.touch()
    clock.tick()
    const onInput = () => clock.touch()
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') clock.flush()
    }
    for (const name of INPUTS) window.addEventListener(name, onInput, { passive: true, capture: true })
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', clock.flush)
    const ticking = setInterval(clock.tick, 1000)
    const flushing = setInterval(clock.flush, FLUSH_MS)
    return () => {
      for (const name of INPUTS) window.removeEventListener(name, onInput, { capture: true })
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', clock.flush)
      clearInterval(ticking)
      clearInterval(flushing)
      clock.flush()
      if (current === clock) current = null
    }
  }, [active])
}
