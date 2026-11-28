import { Link } from 'react-router'
import { motion } from 'motion/react'
import { LECTURAS } from '../data/load'
import { useProgress } from '../lib/storage'
import { list, listItem } from '../lib/motion'
import { Page, PageTitle } from '../components/Page.jsx'

export function readingTitle(l) {
  return l.titulo ?? l.fuente
}

export default function Readings() {
  const { lecturas } = useProgress()
  return (
    <Page>
      <PageTitle title="Lecturas" en="Reading" enClass="text-ocean" />
      <p className="-mt-4 mb-6 max-w-xl text-[15px] text-muted">Lee el texto con calma y responde. Aquí sí hay preguntas de opción múltiple, pero las abiertas se escriben.</p>
      <motion.ul variants={list} initial="initial" animate="animate" className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {LECTURAS.map((l) => {
          const r = lecturas[l.id]
          return (
            <motion.li key={l.id} variants={listItem}>
              <Link
                to={`/lecturas/${l.id}`}
                className="flex h-full items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 shadow-soft transition-transform active:scale-[.99] md:p-5"
              >
                <span className="min-w-0">
                  <span lang="en" className="block leading-snug font-semibold">
                    {readingTitle(l)}
                  </span>
                  <span className="mt-1 block text-sm text-muted">
                    {l.nivel} · {l.preguntas.length} preguntas
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums ${r ? 'bg-ok/10 text-ok' : 'bg-ink/6 text-muted'}`}
                >
                  {r ? `${r.good}/${r.total}` : 'Sin leer'}
                </span>
              </Link>
            </motion.li>
          )
        })}
      </motion.ul>
    </Page>
  )
}
