import { checkEnglish } from './answer'

export const FORMATS = {
  completar: { label: 'Completa', hint: 'Escribe lo que falta' },
  responder: { label: 'Responde', hint: 'Escribe la respuesta' },
  corregir: { label: 'Corrige', hint: 'Reescribe la frase sin el error' },
  ordenar: { label: 'Ordena', hint: 'Escribe la frase en orden' },
  traducir: { label: 'Traduce', hint: 'Escríbelo en inglés' },
}

const BLANK = /\[([^\]]+)\]/g

export function parseFrase(frase) {
  const parts = []
  let last = 0
  let n = 0
  for (const m of String(frase).matchAll(BLANK)) {
    if (m.index > last) parts.push({ text: frase.slice(last, m.index) })
    parts.push({ blank: n++, answers: m[1].split('|').map((s) => s.trim()).filter(Boolean) })
    last = m.index + m[0].length
  }
  if (last < frase.length) parts.push({ text: frase.slice(last) })
  return parts
}

export function blanksOf(item) {
  return parseFrase(item.frase).filter((p) => p.blank !== undefined)
}

export function solved(item) {
  switch (item.formato) {
    case 'completar':
      return parseFrase(item.frase)
        .map((p) => p.text ?? p.answers[0])
        .join('')
    default:
      return item.respuesta?.[0] ?? ''
  }
}

export function inputCount(item) {
  return item.formato === 'completar' ? blanksOf(item).length : 1
}

export function checkFrase(item, given) {
  if (item.formato === 'completar') {
    const blanks = blanksOf(item)
    const errors = blanks.length === 1 ? item.errores ?? [] : []
    const results = blanks.map((b, i) => checkEnglish(given[i] ?? '', b.answers, { split: false, errors }))
    return {
      correct: results.every((r) => r.result === 'correct'),
      known: results.some((r) => r.known),
      blanks: results,
    }
  }
  const r = checkEnglish(given[0] ?? '', item.respuesta, { split: false })
  return { correct: r.result === 'correct', known: false, match: r.match, blanks: [r] }
}

export function firstLetters(answer) {
  return String(answer)
    .split(' ')
    .map((w) => (w.length <= 1 ? w : w[0] + '·'.repeat(Math.min(w.length - 1, 8))))
    .join(' ')
}

export function validateSet(set) {
  const warn = []
  const where = (i) => `[EngliFish] frases/${set.id}.json #${i + 1}`
  const seen = new Set()
  if (!set.id || !set.titulo) warn.push(`[EngliFish] frases: un archivo no tiene id o titulo.`)
  ;(set.items ?? []).forEach((it, i) => {
    if (!it.id) warn.push(`${where(i)}: falta "id".`)
    if (seen.has(it.id)) warn.push(`${where(i)}: id duplicado "${it.id}".`)
    seen.add(it.id)
    if (!FORMATS[it.formato]) warn.push(`${where(i)}: formato desconocido "${it.formato}".`)
    if (it.formato === 'completar') {
      if (!blanksOf(it).length) warn.push(`${where(i)}: "frase" no tiene huecos [ ].`)
      if (/[[\]|]/.test(parseFrase(it.frase).filter((p) => p.text).map((p) => p.text).join(''))) warn.push(`${where(i)}: corchetes o | sueltos en "frase".`)
    } else if (!Array.isArray(it.respuesta) || !it.respuesta.length) warn.push(`${where(i)}: falta "respuesta".`)
    if (it.formato === 'corregir' && !it.incorrecta) warn.push(`${where(i)}: falta "incorrecta".`)
    if (it.formato === 'ordenar' && !it.palabras?.length) warn.push(`${where(i)}: falta "palabras".`)
    if (it.formato === 'traducir' && !it.es) warn.push(`${where(i)}: falta "es".`)
    if (it.formato === 'responder' && !it.pregunta) warn.push(`${where(i)}: falta "pregunta".`)
  })
  return warn
}
