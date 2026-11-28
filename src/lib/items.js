import { solved } from './frases'

export function display(item) {
  if (item.deck === 'verbos') return { main: `${item.en} · ${item.pasado} · ${item.participio}`, sub: item.es.join(', ') }
  if (item.deck === 'frases') {
    const sub = item.formato === 'traducir' ? item.es : item.formato === 'responder' ? item.pregunta : item.enunciado
    return { main: solved(item), sub: sub ?? '' }
  }
  return { main: item.en.split('/').join(' / '), sub: item.es.join(', ') }
}
