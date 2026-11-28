export function dayKey(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addDays(d, n) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export function formatInterval(ms) {
  const min = Math.round(ms / 60000)
  if (min < 1) return 'ahora'
  if (min < 60) return `${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `${h} h`
  const d = Math.round(h / 24)
  if (d < 30) return `${d} d`
  const mo = Math.round(d / 30)
  if (mo < 12) return `${mo} mes`
  return `${(d / 365).toFixed(1)} años`
}

export function streak(days, now = new Date()) {
  let d = new Date(now)
  if (!days[dayKey(d)]?.sealed) d = addDays(d, -1)
  let n = 0
  while (days[dayKey(d)]?.sealed) {
    n++
    d = addDays(d, -1)
  }
  return n
}
