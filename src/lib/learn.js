import { Rating } from 'ts-fsrs'

export const STEPS = ['intro', 'reconoce', 'produce']

const GAP = { intro: 2, reconoce: 3, produce: 3, miss: 2 }

export function nextBatch(items, cards, { size = 8, category = null } = {}) {
  const unseen = items.filter((i) => !cards[i.id])
  const scoped = category ? unseen.filter((i) => i.categoria === category) : unseen
  if (!scoped.length || size <= 0) return { items: [], category }
  const topic = category ?? scoped[0].categoria ?? null
  const same = scoped.filter((i) => (i.categoria ?? null) === topic)
  return { items: same.slice(0, size), category: topic }
}

export function topicProgress(items, cards, category) {
  const scoped = items.filter((i) => category == null || i.categoria === category)
  return { seen: scoped.filter((i) => cards[i.id]).length, total: scoped.length }
}

export function startLesson(items) {
  return { queue: items.map((i) => ({ id: i.id, step: 'intro' })), index: 0, misses: {}, done: [] }
}

function insert(queue, at, entry) {
  const q = [...queue]
  q.splice(Math.min(q.length, at), 0, entry)
  return q
}

export function advance(lesson, correct) {
  const { queue, index, misses, done } = lesson
  const { id, step } = queue[index]
  const at = STEPS.indexOf(step)
  const next = { ...lesson, index: index + 1 }

  if (step === 'intro' || correct) {
    if (step === 'produce') return { lesson: { ...next, done: [...done, id] }, finished: id }
    return { lesson: { ...next, queue: insert(queue, index + 1 + GAP[step], { id, step: STEPS[at + 1] }) }, finished: null }
  }
  const down = STEPS[Math.max(1, at - 1)]
  return {
    lesson: { ...next, misses: { ...misses, [id]: (misses[id] ?? 0) + 1 }, queue: insert(queue, index + 1 + GAP.miss, { id, step: down }) },
    finished: null,
  }
}

export function learnRating(misses = 0) {
  return misses ? Rating.Hard : Rating.Good
}
