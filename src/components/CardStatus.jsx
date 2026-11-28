import { TONE } from '../data/load'
import { State } from '../lib/srs'
import { formatInterval } from '../lib/dates'

export default function CardStatus({ card, now, tone, newLabel = 'Nueva' }) {
  let label = newLabel
  let cls = 'bg-ink/6 text-muted'
  if (card && card.due <= now) {
    label = 'Toca hoy'
    cls = `${TONE[tone].soft} ${TONE[tone].text}`
  } else if (card?.state === State.Review) {
    label = `en ${formatInterval(card.due - now)}`
    cls = 'bg-ok/10 text-ok'
  } else if (card) {
    label = 'Aprendiendo'
    cls = 'bg-jelly/15 text-ink'
  }
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${cls}`}>{label}</span>
}
