import { useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { SLANG } from '../data/load'
import { shuffle } from '../lib/session'
import { enter } from '../lib/motion'
import { frame, SessionHeader } from '../components/StudyFrame.jsx'
import ItemExercise from '../components/ItemExercise.jsx'
import SessionSummary from '../components/SessionSummary.jsx'

const ROUND = 10

function Round({ category, onAgain }) {
  const [queue] = useState(() => shuffle(category ? SLANG.filter((i) => i.categoria === category) : SLANG).slice(0, ROUND))
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState([])
  const item = queue[index]

  function done({ correct }) {
    setResults((r) => [...r, { item, correct }])
    setIndex((i) => i + 1)
  }

  return (
    <div className={frame}>
      <SessionHeader exitTo="/slang" done={index} total={queue.length} toneBg="bg-coral" />
      {index >= queue.length ? (
        <SessionSummary results={results} sealedNow={false} exitTo="/slang" onAgain={onAgain} />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={index} {...enter} className="flex flex-1 flex-col pt-8 md:pt-14">
            <ItemExercise item={item} mode="type" graded={false} onDone={done} />
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}

export default function SlangPractice() {
  const [params] = useSearchParams()
  const location = useLocation()
  const [round, setRound] = useState(0)
  return <Round key={`${location.search}-${round}`} category={params.get('categoria')} onAgain={() => setRound((r) => r + 1)} />
}
