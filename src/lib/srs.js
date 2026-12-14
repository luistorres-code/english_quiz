import { fsrs, generatorParameters, createEmptyCard, Rating, State } from 'ts-fsrs'
import { formatInterval } from './dates'

const scheduler = fsrs(generatorParameters({ enable_fuzz: true }))

export { Rating, State }

export const GRADES = [Rating.Again, Rating.Hard, Rating.Good]

export const LEARNED_DAYS = 7

export function learnedAt(card) {
  if (!card) return undefined
  return card.learned_at ?? (isLearned(card) ? card.last_review : undefined)
}

export function review(card, rating, now = new Date()) {
  const { learned_at, ...plain } = card ?? createEmptyCard(now)
  const next = scheduler.next(plain, now, rating).card
  const learned = learnedAt(card) ?? (isLearned(next) ? now : undefined)
  return learned ? { ...next, learned_at: learned } : next
}

export function previewIntervals(card, now = new Date()) {
  const r = scheduler.repeat(card ?? createEmptyCard(now), now)
  return Object.fromEntries(GRADES.map((g) => [g, formatInterval(r[g].card.due - now)]))
}

export function gradeFor({ correct, assisted = false, mode = null }) {
  if (!correct) return mode === 'dictado' ? Rating.Hard : Rating.Again
  return assisted ? Rating.Hard : Rating.Good
}

export function retrievability(card, now = new Date()) {
  return scheduler.get_retrievability(card, now, false)
}

export function isLearned(card) {
  return card?.state === State.Review && (card.scheduled_days ?? 0) >= LEARNED_DAYS
}
