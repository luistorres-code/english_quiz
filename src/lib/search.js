import { acceptedAnswers, normalize } from './answer'

function rank(text, q) {
  if (text === q) return 0
  if (text.startsWith(q)) return 1
  if (text.includes(` ${q}`)) return 2
  if (text.includes(q)) return 3
  return null
}

function fieldsOf(item) {
  const en = acceptedAnswers(item.en)
  const forms = item.deck === 'verbos' ? [...acceptedAnswers(item.pasado), ...acceptedAnswers(item.participio)] : []
  return [...en, ...forms, ...acceptedAnswers(item.es)].map(normalize)
}

export function search(items, query, limit = 50) {
  const q = normalize(query) || query.trim().toLowerCase()
  if (!q) return []
  const hits = []
  for (const item of items) {
    const ranks = fieldsOf(item)
      .map((f) => rank(f, q))
      .filter((r) => r !== null)
    if (ranks.length) hits.push({ item, best: Math.min(...ranks) })
  }
  return hits
    .sort((a, b) => a.best - b.best || a.item.en.length - b.item.en.length)
    .slice(0, limit)
    .map((h) => h.item)
}

export function searchGrammar(points, query, limit = 5) {
  const q = normalize(query) || query.trim().toLowerCase()
  if (!q) return []
  const score = (p) => {
    const ranks = [p.title, p.subtitle]
      .map(normalize)
      .map((f) => rank(f, q))
      .filter((r) => r !== null)
    if (ranks.length) return Math.min(...ranks)
    return normalize(p.description).includes(q) ? 4 : null
  }
  return points
    .map((p) => ({ p, s: score(p) }))
    .filter((x) => x.s !== null)
    .sort((a, b) => a.s - b.s)
    .slice(0, limit)
    .map((x) => x.p)
}
