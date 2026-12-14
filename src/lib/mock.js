import { shuffle } from './session'

export function pickMock({ items, cards, size = 20, listen = false, random = Math.random }) {
  const MODES = { vocabulario: listen ? ['type', 'dictado', 'type'] : ['type'], verbos: ['type'], frases: ['type'] }
  const seen = items.filter((i) => cards[i.id])
  const byDeck = Object.keys(MODES).map((d) => shuffle(seen.filter((i) => i.deck === d), random))
  const out = []
  for (let i = 0; out.length < size && byDeck.some((l) => i < l.length); i++) {
    for (const l of byDeck) if (i < l.length && out.length < size) out.push(l[i])
  }
  return shuffle(out, random).map((item, i) => {
    const modes = MODES[item.deck]
    return { item, mode: modes[i % modes.length] }
  })
}

export function mockReport(answers) {
  const areas = new Map()
  for (const { entry, correct } of answers) {
    const key = entry.item.deck === 'frases' ? `frases:${entry.item.set}` : `${entry.item.deck}:${entry.mode}`
    const a = areas.get(key) ?? { key, deck: entry.item.deck, mode: entry.mode, label: entry.item.deck === 'frases' ? entry.item.categoria : null, good: 0, total: 0 }
    a.total++
    if (correct) a.good++
    areas.set(key, a)
  }
  const total = answers.length
  const good = answers.filter((a) => a.correct).length
  return {
    good,
    total,
    areas: [...areas.values()].sort((a, b) => a.good / a.total - b.good / b.total || b.total - a.total),
    missed: answers.filter((a) => !a.correct).map((a) => a.entry.item),
  }
}
