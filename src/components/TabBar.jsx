import { NavLink } from 'react-router'
import { TONE } from '../data/load'
import { Jelly, Seal } from './Seal.jsx'

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </svg>
  )
}

const TABS = [
  { to: '/', label: 'Inicio', icon: <Jelly className="size-6" eyes="var(--ink)" />, tone: 'ink', end: true },
  { to: '/s/vocabulario', label: 'Vocabulario', glyph: 'Aa', tone: 'ocean' },
  { to: '/s/verbos', label: 'Verbos', glyph: 'Vb', tone: 'coral' },
  { to: '/s/frases', label: 'Frases', glyph: 'Fr', tone: 'jelly' },
  { to: '/gramatica', label: 'Gramática', glyph: 'Gr', tone: 'jelly' },
  { to: '/ajustes', label: 'Ajustes', icon: <GearIcon />, tone: 'ink' },
]

export default function TabBar() {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:inset-y-0 lg:right-auto lg:w-24 lg:border-t-0 lg:border-r lg:pt-8 lg:pb-0"
    >
      <div className="mb-10 hidden justify-center lg:flex">
        <Seal className="size-11" />
      </div>
      <ul className="mx-auto flex max-w-xl justify-around px-1 lg:max-w-none lg:flex-col lg:items-center lg:gap-3 lg:px-0">
        {TABS.map((t) => (
          <li key={t.to}>
            <NavLink
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                `flex min-h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[11px] font-medium tracking-tight transition-colors ${
                  isActive ? 'text-ink' : 'text-muted hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`grid size-7 place-items-center rounded-lg text-[13px] leading-none font-bold tracking-tight transition-colors duration-300 ${
                      isActive ? `${TONE[t.tone].bg} text-bg` : 'bg-ink/6'
                    }`}
                  >
                    {t.icon ?? t.glyph}
                  </span>
                  {t.label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
