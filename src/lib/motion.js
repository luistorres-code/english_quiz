export const ease = [0.22, 1, 0.36, 1]

export const spring = { type: 'spring', stiffness: 420, damping: 32 }

export const enter = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.36, ease } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.2, ease } },
}

export const fadeIn = { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.3, ease } } }

export const list = { animate: { transition: { staggerChildren: 0.04 } } }
export const listItem = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease } },
}

export const sheet = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0, transition: spring },
  exit: { opacity: 0, y: 24, transition: { duration: 0.15 } },
}

export const shake = [{ x: [0, -10, 10, -6, 6, -2, 0] }, { duration: 0.45, ease: 'easeInOut' }]

export const flip = { type: 'spring', stiffness: 260, damping: 26 }

export const stamp = {
  initial: { scale: 2.4, opacity: 0, rotate: -24 },
  animate: { scale: 1, opacity: 1, rotate: -8, transition: { type: 'spring', stiffness: 520, damping: 17, delay: 0.25 } },
}

export const tap = { scale: 0.97 }
