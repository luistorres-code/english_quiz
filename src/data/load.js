import vocabulario from './vocabulario.json'
import verbos from './verbos.json'
import slang from './slang.json'
import { validateSet } from '../lib/frases'

const LEVELS = ['A1', 'A2', 'A2-B1', 'B1', 'B1-B2', 'B2', 'Mixto']
const levelRank = (l) => (LEVELS.includes(l) ? LEVELS.indexOf(l) : LEVELS.length)

const asList = (v) => (Array.isArray(v) ? v : [v]).filter(Boolean)

function prepareWords(deck, list) {
  return list.map((raw, order) => ({
    ...raw,
    es: asList(raw.es),
    categoria: raw.categoria?.trim() || null,
    id: `${deck}:${raw.id ?? raw.en}`,
    deck,
    order,
  }))
}

function validateWords(deck, items) {
  const seen = new Set()
  items.forEach((it, i) => {
    const where = `[EngliFish] ${deck}.json #${i + 1}${it.en ? ` (${it.en})` : ''}`
    if (!it.en?.trim()) console.warn(`${where}: falta "en".`)
    if (!it.es.length) console.warn(`${where}: "es" está vacío.`)
    if (deck === 'verbos' && (!it.pasado || !it.participio)) console.warn(`${where}: faltan "pasado" o "participio".`)
    if (seen.has(it.id)) console.warn(`${where}: id duplicado "${it.id}". Agrega un "id" único.`)
    seen.add(it.id)
  })
}

export const SETS = Object.values(import.meta.glob('./frases/*.json', { eager: true, import: 'default' })).sort(
  (a, b) => (a.orden ?? 999) - (b.orden ?? 999) || levelRank(a.nivel) - levelRank(b.nivel) || a.titulo.localeCompare(b.titulo),
)

const frases = SETS.flatMap((set) =>
  set.items.map((raw, order) => ({
    ...raw,
    id: `frases:${set.id}:${raw.id}`,
    deck: 'frases',
    set: set.id,
    punto: set.punto ?? null,
    nivel: set.nivel,
    categoria: set.titulo,
    order,
  })),
)

export const DECKS = [
  { key: 'vocabulario', title: 'Vocabulario', en: 'Vocabulary', tone: 'ocean', glyph: 'Aa', items: prepareWords('vocabulario', vocabulario) },
  { key: 'verbos', title: 'Verbos', en: 'Irregular verbs', tone: 'coral', glyph: 'Vb', items: prepareWords('verbos', verbos) },
  { key: 'frases', title: 'Frases', en: 'Sentences', tone: 'jelly', glyph: 'Fr', items: frases },
]

export const SLANG = prepareWords('slang', slang)

export const POINTS = Object.values(import.meta.glob('./gramatica/*.json', { eager: true, import: 'default' })).sort(
  (a, b) => levelRank(a.level) - levelRank(b.level) || a.title.localeCompare(b.title),
)

export function getPoint(id) {
  return POINTS.find((p) => p.id === id)
}

export const LECTURAS = Object.values(import.meta.glob('./lecturas/*.json', { eager: true, import: 'default' })).sort(
  (a, b) => levelRank(a.nivel) - levelRank(b.nivel) || a.id.localeCompare(b.id),
)

export function getLectura(id) {
  return LECTURAS.find((l) => l.id === id)
}

function interleave(lists) {
  const out = []
  for (let i = 0; i < Math.max(...lists.map((l) => l.length)); i++) lists.forEach((l) => i < l.length && out.push(l[i]))
  return out
}

export const ALL = {
  key: 'todo',
  title: 'Repaso del día',
  en: 'Today',
  tone: 'ink',
  items: interleave(DECKS.map((d) => d.items)),
}

export function getDeck(key) {
  return key === ALL.key ? ALL : DECKS.find((d) => d.key === key)
}

export function categoriesOf(items) {
  return [...new Set(items.map((i) => i.categoria).filter(Boolean))]
}

export const TONE = {
  ocean: { text: 'text-ocean', bg: 'bg-ocean', soft: 'bg-ocean/12', border: 'border-ocean', on: 'text-white dark:text-bg' },
  coral: { text: 'text-coral', bg: 'bg-coral', soft: 'bg-coral/12', border: 'border-coral', on: 'text-white dark:text-bg' },
  jelly: { text: 'text-jelly', bg: 'bg-jelly', soft: 'bg-jelly/14', border: 'border-jelly', on: 'text-white dark:text-bg' },
  ok: { text: 'text-ok', bg: 'bg-ok', soft: 'bg-ok/10', border: 'border-ok', on: 'text-white dark:text-bg' },
  ink: { text: 'text-ink', bg: 'bg-ink', soft: 'bg-ink/5', border: 'border-ink', on: 'text-bg' },
}

if (import.meta.env.DEV) {
  DECKS.slice(0, 2).forEach((d) => validateWords(d.key, d.items))
  validateWords('slang', SLANG)
  SETS.flatMap(validateSet).forEach((w) => console.warn(w))
  const ids = new Set(POINTS.map((p) => p.id))
  SETS.filter((s) => s.punto && !ids.has(s.punto)).forEach((s) => console.warn(`[EngliFish] frases/${s.id}.json: "punto" ${s.punto} no existe.`))
}
