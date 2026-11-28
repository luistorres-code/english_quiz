import { useRef, useState } from 'react'
import { setThemePref, useThemePref } from '../lib/theme'
import { exportProgress, importProgress, resetProgress, setSetting, useProgress } from '../lib/storage'
import { dayKey } from '../lib/dates'
import { Page, PageTitle, buttonClass } from '../components/Page.jsx'
import { Wordmark } from '../components/Seal.jsx'
import Segmented from '../components/Segmented.jsx'

const THEMES = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
]

function Card({ title, children }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-5 shadow-soft md:p-6">
      <h2 className="mb-4 font-display text-lg">{title}</h2>
      {children}
    </section>
  )
}

function Option({ title, text, children }) {
  return (
    <div className="mt-6 border-t border-line pt-5">
      <p className="font-medium">{title}</p>
      <p className="mb-3 text-sm text-muted">{text}</p>
      {children}
    </div>
  )
}

export default function Settings() {
  const theme = useThemePref()
  const { settings } = useProgress()
  const file = useRef(null)
  const [note, setNote] = useState(null)

  async function send() {
    const name = `englifish-progreso-${dayKey()}.json`
    const json = exportProgress()
    const f = new File([json], name, { type: 'application/json' })
    if (navigator.canShare?.({ files: [f] })) {
      try {
        await navigator.share({ files: [f], title: 'Progreso de EngliFish' })
        setNote({ ok: true, text: 'Progreso enviado. Ábrelo en el otro dispositivo con “Recibir progreso”.' })
        return
      } catch (err) {
        if (err?.name === 'AbortError') return
      }
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    a.download = name
    a.click()
    URL.revokeObjectURL(a.href)
    setNote({ ok: true, text: 'Progreso descargado.' })
  }

  async function receive(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      const { added, updated } = importProgress(await f.text())
      const parts = [`${added} ${added === 1 ? 'nueva' : 'nuevas'}`, `${updated} ${updated === 1 ? 'actualizada' : 'actualizadas'}`]
      setNote({ ok: true, text: added || updated ? `Progreso combinado: ${parts.join(', ')}. Great!` : 'Ya estaba todo al día.' })
    } catch (err) {
      setNote({ ok: false, text: err.message })
    }
  }

  function reset() {
    if (confirm('¿Borrar todo tu progreso? Esto no se puede deshacer (envíate un respaldo antes).')) {
      resetProgress()
      setNote({ ok: true, text: 'Progreso reiniciado.' })
    }
  }

  const step = (d) => setSetting('newPerDay', Math.min(50, Math.max(0, settings.newPerDay + d)))

  return (
    <Page>
      <PageTitle title="Ajustes" en="Settings" enClass="text-muted" />
      <div className="grid gap-4 md:gap-5">
        <Card title="Apariencia">
          <Segmented id="theme" label="Tema" value={theme} onChange={setThemePref} options={THEMES} />
        </Card>

        <Card title="Estudio">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-medium">Nuevas por día</p>
              <p className="text-sm text-muted">Palabras, verbos y frases. Menos es más: que se queden.</p>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => step(-5)} aria-label="Menos" className="grid size-11 place-items-center rounded-full border border-line text-lg">
                −
              </button>
              <span className="w-10 text-center font-display text-2xl tabular-nums">{settings.newPerDay}</span>
              <button onClick={() => step(5)} aria-label="Más" className="grid size-11 place-items-center rounded-full border border-line text-lg">
                +
              </button>
            </div>
          </div>
          <Option title="Lo nuevo" text="Por tema: lo aprendes en lotes desde “Aprender”. Mezcladas: además te llega suelto dentro del repaso.">
            <Segmented
              id="new-mode"
              label="Lo nuevo"
              value={settings.nuevas ?? 'tema'}
              onChange={(v) => setSetting('nuevas', v)}
              options={[
                { value: 'tema', label: 'Por tema', hint: 'Aprender' },
                { value: 'mezcladas', label: 'Mezcladas', hint: 'en el repaso' },
              ]}
            />
          </Option>
          <Option title="Dictado" text="En el repaso, a veces escuchas la palabra y la escribes. Necesita una voz en inglés en el dispositivo.">
            <Segmented
              id="dictation"
              label="Dictado"
              value={settings.dictado !== false}
              onChange={(v) => setSetting('dictado', v)}
              options={[
                { value: true, label: 'Sí' },
                { value: false, label: 'No' },
              ]}
            />
          </Option>
          <Option title="También al revés" text="Por defecto siempre escribes en inglés. Actívalo para que a veces veas el inglés y escribas el español.">
            <Segmented
              id="reverse"
              label="También al revés"
              value={Boolean(settings.inverso)}
              onChange={(v) => setSetting('inverso', v)}
              options={[
                { value: false, label: 'Solo inglés', hint: 'español → EN' },
                { value: true, label: 'Ambos', hint: 'EN → español' },
              ]}
            />
          </Option>
        </Card>

        <Card title="Tus datos">
          <p className="mb-4 text-sm text-muted">
            Tu progreso vive en este dispositivo (la app de la pantalla de inicio y la pestaña de Safari guardan cada una el suyo). Para estudiar en dos,
            envíalo y recíbelo en el otro: se combinan y no se pierde nada.
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <button onClick={send} className={buttonClass('secondary')}>
              Enviar progreso
            </button>
            <button onClick={() => file.current?.click()} className={buttonClass('secondary')}>
              Recibir progreso
            </button>
            <input ref={file} type="file" accept="application/json,.json" onChange={receive} className="hidden" />
          </div>
          <button onClick={reset} className={`${buttonClass('quiet')} mt-2 w-full text-bad! md:w-auto`}>
            Reiniciar progreso
          </button>
          {note && <p className={`mt-3 text-sm ${note.ok ? 'text-ok' : 'text-bad'}`}>{note.text}</p>}
        </Card>

        <p className="pt-4 text-center text-xs text-muted">
          <Wordmark className="text-sm" /> · hecho para aprender inglés escribiendo
        </p>
      </div>
    </Page>
  )
}
