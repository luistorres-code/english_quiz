import { SpeakButton } from './Exercise.jsx'

const LABELS = {
  rule: 'Regla',
  rules: 'Reglas',
  examples: 'Ejemplos',
  example: 'Ejemplo',
  translation: 'Traducción',
  structure: 'Estructura',
  description: 'Descripción',
  note: 'Nota',
  type: 'Tipo',
  concept: 'Concepto',
  situation: 'Situación',
  spanish: 'Español',
  english: 'Inglés',
  explanation: 'Explicación',
  expression: 'Expresión',
  meaning: 'Significado',
  mistake: 'Error',
  correct: 'Correcto',
  case: 'Caso',
  subject: 'Sujeto',
  original: 'Original',
  affirmative: 'Afirmativa',
  negative: 'Negativa',
  interrogative: 'Interrogativa',
}

export function labelOf(key) {
  if (LABELS[key]) return LABELS[key]
  const words = key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const ENGLISHY = new Set(['example', 'examples', 'english', 'correct', 'mistake', 'original', 'normal', 'exclamatory'])

function Value({ k, value }) {
  if (Array.isArray(value)) {
    return (
      <ul className="mt-1 space-y-1">
        {value.map((v, i) => (
          <li key={i} lang={ENGLISHY.has(k) ? 'en' : undefined} className={ENGLISHY.has(k) ? 'italic' : ''}>
            {typeof v === 'object' ? <Fields obj={v} /> : v}
          </li>
        ))}
      </ul>
    )
  }
  if (value && typeof value === 'object') return <Fields obj={value} />
  return (
    <span lang={ENGLISHY.has(k) ? 'en' : undefined} className={k === 'mistake' ? 'text-bad line-through decoration-1' : k === 'correct' ? 'text-ok' : ''}>
      {String(value)}
    </span>
  )
}

function Fields({ obj }) {
  return (
    <dl className="grid gap-2">
      {Object.entries(obj).map(([k, v]) => (
        <div key={k}>
          <dt className="text-[11px] font-semibold tracking-[.12em] text-muted uppercase">{labelOf(k)}</dt>
          <dd className="text-[15px] leading-relaxed">
            <Value k={k} value={v} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function Structure({ children }) {
  return (
    <p lang="en" className="inline-block rounded-xl bg-jelly/12 px-3 py-1.5 font-mono text-[14px] leading-snug text-ink">
      {children}
    </p>
  )
}

function Example({ text, translation }) {
  return (
    <div className="flex items-start gap-1">
      <div className="min-w-0 flex-1">
        <p lang="en" className="text-[17px] font-medium">
          {text}
        </p>
        {translation && <p className="text-sm text-muted">{translation}</p>}
      </div>
      <SpeakButton text={text} className="-my-2 shrink-0" />
    </div>
  )
}

export function Uses({ uses }) {
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {uses.map((u, i) => (
        <li key={i} className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
          <p className="mb-2 text-sm font-semibold text-jelly">{u.use}</p>
          <Example text={u.example} translation={u.translation} />
          {u.note && <p className="mt-2 text-sm text-muted">{u.note}</p>}
        </li>
      ))}
    </ul>
  )
}

export function Forms({ forms }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {Object.entries(forms).map(([name, f]) => (
        <div key={name} className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
          <p className="mb-2 text-[11px] font-semibold tracking-[.14em] text-muted uppercase">{labelOf(name)}</p>
          {f.structure && <Structure>{f.structure}</Structure>}
          {f.examples?.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {f.examples.map((e) => (
                <li key={e} lang="en" className="text-[15px]">
                  {e}
                </li>
              ))}
            </ul>
          )}
          {f.rules?.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-4 text-sm text-muted">
              {f.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          )}
          {f.note && <p className="mt-2 text-sm text-muted">{f.note}</p>}
        </div>
      ))}
    </div>
  )
}

function Block({ block, depth }) {
  const title = block.title && <h4 className={`mb-2 font-semibold ${depth ? 'text-[15px]' : 'text-base'}`}>{block.title}</h4>
  switch (block.type) {
    case 'note':
      return (
        <div className="rounded-2xl border-l-4 border-l-ocean bg-ocean/8 px-4 py-3">
          {block.title && <p className="mb-1 text-sm font-semibold text-ocean">{block.title}</p>}
          <p className="text-[15px] leading-relaxed">{block.content}</p>
        </div>
      )
    case 'list':
      return (
        <div>
          {title}
          {block.items.every((i) => typeof i === 'string') ? (
            <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed marker:text-jelly">
              {block.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          ) : (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {block.items.map((i, k) => (
                <li key={k} className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
                  {typeof i === 'string' ? i : <Fields obj={i} />}
                </li>
              ))}
            </ul>
          )}
        </div>
      )
    case 'comparison':
      return (
        <div>
          {title}
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {block.items.map((i, k) => (
              <li key={k} className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
                <Fields obj={i} />
              </li>
            ))}
          </ul>
        </div>
      )
    case 'table': {
      const rows = block.rows.map((r) => (Array.isArray(r) ? r : (block.columns ?? Object.keys(r)).map((c) => r[c])))
      return (
        <div>
          {title}
          <div className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
            <table className="w-full min-w-[32rem] overflow-hidden rounded-2xl border border-line bg-surface text-left text-sm shadow-soft">
              {block.columns && (
                <thead className="bg-ink/4 text-[11px] tracking-[.1em] text-muted uppercase">
                  <tr>
                    {block.columns.map((c) => (
                      <th key={c} className="px-3 py-2 font-semibold">
                        {labelOf(c)}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-line">
                {rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((c, k) => (
                      <td key={k} className="px-3 py-2 align-top">
                        {Array.isArray(c) ? c.join(', ') : String(c ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )
    }
    case 'subsection':
      return (
        <div className="rounded-3xl border border-line p-4 md:p-5">
          {title}
          <Blocks blocks={block.blocks ?? []} depth={depth + 1} />
        </div>
      )
    default:
      return null
  }
}

export function Blocks({ blocks, depth = 0 }) {
  return (
    <div className="grid gap-4">
      {blocks.map((b, i) => (
        <Block key={i} block={b} depth={depth} />
      ))}
    </div>
  )
}
