import { fsrs, generatorParameters, createEmptyCard, Rating, State } from 'ts-fsrs'
import { formatInterval } from './dates'

const scheduler = fsrs(generatorParameters({ enable_fuzz: true }))

export { Rating, State }

export const GRADES = [Rating.Again, Rating.Hard, Rating.Good]

export const LEARNED_DAYS = 7

export function review(card, rating, now = new Date()) {
  return scheduler.next(card ?? createEmptyCard(now), now, rating).card
}

export function previewIntervals(card, now = new Date()) {
  const r = scheduler.repeat(card ?? createEmptyCard(now), now)
  return Object.fromEntries(GRADES.map((g) => [g, formatInterval(r[g].card.due - now)]))
}

export function gradeFor({ correct, assisted = false, mode = null }) {
  if (!correct) return mode === 'dictado' ? Rating.Hard : Rating.Again
  return assisted ? Rating.Hard : Rating.Good
}

export function isLearned(card) {
  return card?.state === State.Review && (card.scheduled_days ?? 0) >= LEARNED_DAYS
}
