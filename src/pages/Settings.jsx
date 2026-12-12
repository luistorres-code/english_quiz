import { setThemePref, useThemePref } from '../lib/theme'
import { clearLocal, exportProgress, getState, setSetting, useProgress } from '../lib/storage'
import { signOut, useAccount } from '../lib/account'
import { syncNow, useSyncStatus } from '../lib/syncer'
import { speak, useEnglishVoices } from '../lib/speak'
import { chooseVoice, QUALITY_LABEL, voiceQuality } from '../lib/voices'
import { dayKey, formatInterval } from '../lib/dates'
import { Page, PageTitle, buttonClass } from '../components/Page.jsx'
import { Wordmark } from '../components/Seal.jsx'
import Segmented from '../components/Segmented.jsx'
import { AppVersion } from '../components/Update.jsx'

const THEMES = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
]

function syncLabel(sync, lastSync, pending) {
  if (sync.state === 'syncing') return 'Sincronizando…'
  const waiting = pending ? ` · ${pending} ${pending === 1 ? 'repaso espera' : 'repasos esperan'} conexión` : ''
  if (sync.state === 'offline') return `Sin conexión${waiting}`
  if (sync.state === 'error') return `No se pudo sincronizar${waiting}. Se reintenta solo.`
  if (!lastSync) return `Aún sin sincronizar${waiting}`
  return `Sincronizado hace ${formatInterval(Date.now() - new Date(lastSync))}${waiting}`.replace('hace ahora', 'hace un momento')
}

const voiceLabel = (v) => `${v.name.replace(/\s*\(.*\)$/, '')} · ${QUALITY_LABEL[voiceQuality(v)]}${/en[-_]us/i.test(v.lang) ? '' : ` (${v.lang.replace('_', '-')})`}`

function VoicePicker({ value }) {
  const voices = useEnglishVoices()
  if (!voices.length)
    return <p className="text-sm text-muted">Este dispositivo no tiene voz en inglés. En el iPad: Ajustes → Accesibilidad → Contenido leído → Voces → Inglés.</p>
  const current = chooseVoice(voices, 'en-US', value)
  const plain = voiceQuality(current) === 'robotica' || voiceQuality(current) === 'basica'
  return (
    <>
      <div className="flex gap-2">
        <select
          aria-label="Voz en inglés"
          value={value && voices.some((v) => v.voiceURI === value) ? value : ''}
          onChange={(e) => setSetting('voz', e.target.value || null)}
          className="min-h-12 min-w-0 flex-1 rounded-2xl border border-line bg-surface px-4 text-[15px] text-ink shadow-soft outline-none focus:border-ink/40"
        >
          <option value="">Automática ({voiceLabel(voices[0])})</option>
          {voices.map((v) => (
            <option key={v.voiceURI} value={v.voiceURI}>
              {voiceLabel(v)}
            </option>
          ))}
        </select>
        <button onClick={() => speak('Hello! I go to school every day.', 0.9, current)} className={`${buttonClass('secondary')} shrink-0`}>
          Probar
        </button>
      </div>
      {plain && (
        <p className="mt-2 text-sm text-muted">
          Para una voz más natural, descarga una versión Superior: Ajustes del iPad → Accesibilidad → Contenido leído → Voces → Inglés. Luego cierra
          EngliFish desde el selector de apps y vuelve a abrirla.
        </p>
      )}
    </>
  )
}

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
  const progress = useProgress()
  const account = useAccount()
  const sync = useSyncStatus()
  const pendingCount = progress.sync.outbox.length

  function backup() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([exportProgress()], { type: 'application/json' }))
    a.download = `englifish-respaldo-${dayKey()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  async function leave() {
    await syncNow()
    const left = getState().sync.outbox.length
    const ask = left
      ? `Hay ${left} ${left === 1 ? 'repaso' : 'repasos'} sin subir (no hay conexión). Si sales ahora se pierden. ¿Salir de todos modos?`
      : '¿Cerrar sesión? Tu progreso queda guardado en tu cuenta y se borra de este dispositivo.'
    if (!confirm(ask)) return
    signOut()
    clearLocal()
  }

  const { settings } = progress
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
          <Option title="Voz" text="La que lee las palabras, las frases y el dictado. Automática usa la mejor que tenga este dispositivo.">
            <VoicePicker value={settings.voz} />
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

        <Card title="Cuenta">
          <p className="text-[15px] font-medium break-all">{account?.user?.email}</p>
          <p className={`mt-1 text-sm ${sync.state === 'error' ? 'text-bad' : 'text-muted'}`}>{syncLabel(sync, progress.sync.lastSync, pendingCount)}</p>
          <p className="mt-3 text-sm text-muted">
            Tu progreso se guarda en tu cuenta y se sincroniza entre tus dispositivos. Sin conexión puedes estudiar igual: se sube cuando vuelva el
            internet.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <button onClick={() => syncNow()} disabled={sync.state === 'syncing'} className={buttonClass('secondary')}>
              {sync.state === 'syncing' ? 'Sincronizando…' : 'Sincronizar ahora'}
            </button>
            <button onClick={backup} className={buttonClass('secondary')}>
              Descargar respaldo
            </button>
          </div>
          <button onClick={leave} className={`${buttonClass('quiet')} mt-2 w-full text-bad! md:w-auto`}>
            Cerrar sesión
          </button>
        </Card>

        <p className="pt-4 text-center text-xs text-muted">
          <Wordmark className="text-sm" /> · hecho para aprender inglés escribiendo
        </p>
        <AppVersion className="-mt-3" />
      </div>
    </Page>
  )
}
