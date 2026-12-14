import { useMemo } from 'react'
import { getDeck, SLANG } from '../data/load'
import { acceptedAnswers } from '../lib/answer'
import { enAccepted, pickDistractors, shuffle, verbOptions } from '../lib/session'
import { useEnglishVoice } from '../lib/speak'
import WordExercise from './WordExercise.jsx'
import FraseExercise from './FraseExercise.jsx'

const poolOf = (item) => (item.deck === 'slang' ? SLANG : getDeck(item.deck).items)

function choicesFor(item) {
  const pool = poolOf(item)
  if (item.deck === 'verbos') return verbOptions(item, pool)
  return shuffle([item, ...pickDistractors(item, pool)]).map((o) => ({ text: acceptedAnswers(o.en)[0], correct: o.id === item.id }))
}

export default function ItemExercise({ item, mode, graded = true, blind = false, card, onDone }) {
  const voice = useEnglishVoice()
  const accept = useMemo(() => (item.deck === 'vocabulario' || item.deck === 'slang' ? enAccepted(item, poolOf(item)) : null), [item])
  const options = useMemo(() => (mode === 'choice' && item.deck !== 'frases' ? choicesFor(item) : null), [item, mode])
  const tagged = (m) => (r) => onDone(m === 'intro' ? r : { ...r, mode: m })
  if (item.deck === 'frases') {
    const m = mode === 'choice' ? 'hint' : mode === 'reverse' || mode === 'dictado' ? 'type' : mode
    return <FraseExercise item={item} mode={m} graded={graded} blind={blind} card={card} onDone={tagged(m)} />
  }
  let m = mode
  if (m === 'choice' && options.length < 2) m = 'type'
  if (m === 'dictado' && !voice) m = 'type'
  return <WordExercise key={m} item={item} mode={m} options={options} accept={accept} graded={graded} card={card} onDone={tagged(m)} />
}
