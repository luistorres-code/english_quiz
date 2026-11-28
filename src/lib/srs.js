import { fsrs, generatorParameters, createEmptyCard, Rating, State } from 'ts-fsrs'
import { formatInterval } from './dates'

const scheduler = fsrs(generatorParameters({ enable_fuzz: true }))

export { Rating, State }

export const GRADES = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy]

export function review(card, rating, now = new Date()) {
  return scheduler.next(card ?? createEmptyCard(now), now, rating).card
}

export function previewIntervals(card, now = new Date()) {
  const r = scheduler.repeat(card ?? createEmptyCard(now), now)
  return Object.fromEntries(GRADES.map((g) => [g, formatInterval(r[g].card.due - now)]))
}
