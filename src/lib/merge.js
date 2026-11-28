const time = (d) => (d ? new Date(d).getTime() : 0)

function newerCard(a, b) {
  const ta = time(a.last_review)
  const tb = time(b.last_review)
  if (ta !== tb) return ta > tb ? a : b
  return (b.reps ?? 0) > (a.reps ?? 0) ? b : a
}

function mergeDay(a = {}, b = {}) {
  return {
    reviews: Math.max(a.reviews ?? 0, b.reviews ?? 0),
    newSeen: Math.max(a.newSeen ?? 0, b.newSeen ?? 0),
    sealed: Boolean(a.sealed || b.sealed),
  }
}

export function mergeProgress(local, incoming) {
  const cards = { ...local.cards }
  let added = 0
  let updated = 0
  for (const [id, card] of Object.entries(incoming.cards ?? {})) {
    const mine = cards[id]
    if (!mine) {
      cards[id] = card
      added++
    } else if (newerCard(mine, card) !== mine) {
      cards[id] = card
      updated++
    }
  }

  const days = { ...local.days }
  for (const [key, day] of Object.entries(incoming.days ?? {})) days[key] = mergeDay(days[key], day)

  const lecturas = { ...(local.lecturas ?? {}) }
  for (const [id, r] of Object.entries(incoming.lecturas ?? {})) {
    const mine = lecturas[id]
    if (!mine || r.good / r.total > mine.good / mine.total) lecturas[id] = r
  }

  return { state: { ...local, cards, days, lecturas }, added, updated }
}
