import { useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { categoriesOf, SLANG } from '../data/load'
import { list, listItem } from '../lib/motion'
import { Page, PageTitle, buttonClass } from '../components/Page.jsx'
import { SpeakButton } from '../components/Exercise.jsx'

const first = (en) => en.split('/')[0]

function Term({ item, shown, onToggle }) {
  return (
    <li className="rounded-2xl border border-line bg-surface p-4 shadow-soft md:p-5">
      <div className="flex items-start justify-between gap-2">
        <button onClick={onToggle} className="min-w-0 flex-1 text-left">
          <span lang="en" className="block text-xl leading-tight font-semibold tracking-tight">
            {first(item.en)}
          </span>
          <span className={`mt-1 block text-[15px] text-muted transition-[filter,opacity] duration-300 ${shown ? '' : 'opacity-60 blur-[5px] select-none'}`}>
            {item.es.join(' · ')}
          </span>
        </button>
        <SpeakButton text={first(item.en)} className="-mt-2 -mr-2 shrink-0" />
      </div>
      {shown && (
        <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
          {item.ejemplo && (
            <p lang="en" className="mt-3 text-[15px] italic">
              “{item.ejemplo}”
            </p>
          )}
          {item.nota && <p className="mt-1.5 text-sm text-muted">{item.nota}</p>}
        </motion.div>
      )}
    </li>
  )
}

export default function Slang() {
  const [revealAll, setRevealAll] = useState(false)
  const [revealed, setRevealed] = useState(() => new Set())
  const toggle = (id) =>
    setRevealed((s) => {
      const n = new Set(s)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })

  return (
    <Page>
      <PageTitle title="Slang" en="Street talk" enClass="text-coral" />

      <section className="relative mb-8 overflow-hidden rounded-3xl bg-deep p-6 text-deep-ink shadow-soft md:p-8">
        <span aria-hidden lang="en" className="pointer-events-none absolute -top-5 -right-2 font-wordmark text-[6.5rem] leading-none opacity-[.07]">
          Dude
        </span>
        <p className="font-display text-xl leading-snug">Inglés de la calle, de series y de redes.</p>
        <p className="mt-2 max-w-md text-sm opacity-80">
          Para entenderlo cuando lo oigas. Es una sección aparte: no entra en tus repasos ni en tu racha, y practicarlo no guarda nada.
        </p>
        <Link to="/slang/practicar" className={`${buttonClass('primary')} mt-5 w-full bg-deep-ink! text-deep! md:w-auto`}>
          Practicar 10 al azar
        </Link>
      </section>

      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-muted">{SLANG.length} expresiones</p>
        <button onClick={() => setRevealAll((v) => !v)} className="min-h-10 px-1 text-sm font-medium text-muted hover:text-ink">
          {revealAll ? 'Ocultar significado' : 'Mostrar significado'}
        </button>
      </div>

      <motion.div variants={list} initial="initial" animate="animate" className="grid grid-cols-1 gap-8">
        {categoriesOf(SLANG).map((c) => (
          <motion.section key={c} variants={listItem}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-muted">{c}</h2>
              <Link to={`/slang/practicar?categoria=${encodeURIComponent(c)}`} className="text-sm font-medium text-coral hover:underline">
                Practicar →
              </Link>
            </div>
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {SLANG.filter((i) => i.categoria === c).map((item) => (
                <Term key={item.id} item={item} shown={revealAll || revealed.has(item.id)} onToggle={() => toggle(item.id)} />
              ))}
            </ul>
          </motion.section>
        ))}
      </motion.div>
    </Page>
  )
}
