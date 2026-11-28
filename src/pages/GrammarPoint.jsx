import { Link, Navigate, useParams } from 'react-router'
import { motion } from 'motion/react'
import { getPoint, SETS } from '../data/load'
import { useProgress } from '../lib/storage'
import { list, listItem } from '../lib/motion'
import { Page, buttonClass } from '../components/Page.jsx'
import { Blocks, Forms, Structure, Uses } from '../components/GrammarBlocks.jsx'
import { pointStats } from './Grammar.jsx'

export default function GrammarPoint() {
  const { id } = useParams()
  const point = getPoint(id)
  const { cards } = useProgress()
  if (!point) return <Navigate to="/gramatica" replace />
  const stats = pointStats(point.id, cards)
  const sets = SETS.filter((s) => s.punto === point.id)

  return (
    <Page>
      <Link to="/gramatica" className="mb-3 inline-block text-sm text-muted hover:text-ink">
        ← Gramática
      </Link>
      <header className="mb-8">
        <p className="mb-2 flex items-center gap-2 text-sm text-muted">
          <span aria-hidden className="text-xl">
            {point.icon}
          </span>
          {point.level}
        </p>
        <h1 className="font-display text-[2rem] leading-tight md:text-[2.5rem]">{point.title}</h1>
        <p lang="en" className="mt-1 text-jelly">
          {point.subtitle}
        </p>
        {point.description && <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{point.description}</p>}
      </header>

      <motion.div variants={list} initial="initial" animate="animate" className="grid gap-10">
        {point.sections.map((s, i) => (
          <motion.section key={i} variants={listItem} className="grid gap-4">
            <h2 className="font-display text-xl leading-tight md:text-2xl">
              <span className="mr-2 text-jelly tabular-nums">{i + 1}.</span>
              {s.title}
            </h2>
            {s.structure && (
              <div>
                <Structure>{s.structure}</Structure>
              </div>
            )}
            {s.description && <p className="max-w-2xl text-[15px] leading-relaxed text-muted">{s.description}</p>}
            {s.uses?.length > 0 && <Uses uses={s.uses} />}
            {s.forms && <Forms forms={s.forms} />}
            {s.blocks?.length > 0 && <Blocks blocks={s.blocks} />}
          </motion.section>
        ))}

        {point.tips?.length > 0 && (
          <motion.section variants={listItem}>
            <h2 className="mb-4 font-display text-xl md:text-2xl">Tips</h2>
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {point.tips.map((t) => (
                <li key={t.title} className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
                  <p className="font-semibold">{t.title}</p>
                  <p className="mt-1 text-[15px] text-muted">{t.content}</p>
                  {t.example && (
                    <p lang="en" className="mt-2 text-sm italic">
                      {t.example}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </motion.section>
        )}
      </motion.div>

      {stats.total > 0 && (
        <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-10 mt-10 lg:bottom-6">
          <div className="flex items-center justify-between gap-3 rounded-3xl border border-line bg-surface/95 p-3 pl-5 shadow-soft backdrop-blur md:p-4 md:pl-6">
            <p className="min-w-0 text-sm text-muted">
              <span className="font-semibold text-ink tabular-nums">
                {stats.seen}/{stats.total}
              </span>{' '}
              frases practicadas<span className="hidden md:inline">{sets.length === 1 ? ` · ${sets[0].titulo}` : ''}</span>
            </p>
            <Link to={`/s/frases/estudiar?modo=libre&n=10&punto=${point.id}`} className={`${buttonClass('primary', 'jelly')} shrink-0`}>
              Practicar 10
            </Link>
          </div>
        </div>
      )}
    </Page>
  )
}
