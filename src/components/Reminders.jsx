import { useState } from 'react'
import { useProgress } from '../lib/storage'
import {
  DEFAULT_TIMES,
  disableReminders,
  enableReminders,
  needsInstall,
  pushSupported,
  reminderSettings,
  updateReminderTimes,
  usePermission,
} from '../lib/reminders'
import Segmented from './Segmented.jsx'

const SECOND_DEFAULT = '21:30'

const ERRORS = {
  denied: 'No diste permiso para las notificaciones.',
  unsupported: 'Este navegador no permite notificaciones.',
  offline: 'Sin conexión. Intenta de nuevo cuando vuelva el internet.',
  push_disabled: 'Los recordatorios aún no están activos en el servidor.',
}

function TimeField({ label, value, onChange, disabled }) {
  return (
    <label className="flex items-center justify-between gap-4">
      <span className="text-[15px]">{label}</span>
      <input
        type="time"
        value={value}
        disabled={disabled}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        className="min-h-11 rounded-2xl border border-line bg-surface px-3 text-[15px] text-ink tabular-nums shadow-soft outline-none focus:border-ink/40 disabled:opacity-50"
      />
    </label>
  )
}

export default function Reminders({ appName }) {
  useProgress()
  const settings = reminderSettings()
  const [permission, recheck] = usePermission()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  async function run(action) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(ERRORS[e?.code] ?? 'No se pudo guardar. Intenta de nuevo.')
    } finally {
      setBusy(false)
      recheck()
    }
  }

  const times = settings.times?.length ? settings.times : DEFAULT_TIMES
  const setTimes = (next) => run(() => updateReminderTimes(next))

  let body
  if (needsInstall()) {
    body = (
      <p className="text-sm text-muted">
        En iPhone y iPad los avisos solo funcionan con {appName} instalada: en Safari toca Compartir → <span className="text-ink">Agregar a pantalla de inicio</span>,
        ábrela desde el ícono y vuelve aquí.
      </p>
    )
  } else if (!pushSupported()) {
    body = <p className="text-sm text-muted">{ERRORS.unsupported}</p>
  } else if (permission === 'denied') {
    body = (
      <p className="text-sm text-muted">
        Las notificaciones están bloqueadas para {appName}. Actívalas en los ajustes del navegador (en iPhone: Configuración → Notificaciones → {appName}) y
        vuelve aquí.
      </p>
    )
  } else {
    body = (
      <>
        <Segmented
          id="reminders"
          label="Recordatorios"
          value={settings.on}
          onChange={(on) => !busy && run(() => (on ? enableReminders(times) : disableReminders()))}
          options={[
            { value: true, label: 'Sí' },
            { value: false, label: 'No' },
          ]}
        />
        {settings.on && (
          <div className="mt-5 grid gap-3">
            <TimeField label={times.length > 1 ? 'Primer aviso' : 'Aviso'} value={times[0]} disabled={busy} onChange={(v) => v !== times[1] && setTimes([v, ...times.slice(1)])} />
            {times.length > 1 ? (
              <>
                <TimeField label="Segundo aviso" value={times[1]} disabled={busy} onChange={(v) => v !== times[0] && setTimes([times[0], v])} />
                <button onClick={() => setTimes([times[0]])} disabled={busy} className="justify-self-start text-sm text-muted underline-offset-4 hover:underline">
                  Quitar el segundo aviso
                </button>
              </>
            ) : (
              <button
                onClick={() => setTimes([times[0], times[0] === SECOND_DEFAULT ? '22:00' : SECOND_DEFAULT])}
                disabled={busy}
                className="justify-self-start text-sm text-muted underline-offset-4 hover:underline"
              >
                + Agregar un segundo aviso
              </button>
            )}
          </div>
        )}
      </>
    )
  }

  return (
    <section className="rounded-3xl border border-line bg-surface p-5 shadow-soft md:p-6">
      <h2 className="mb-1 font-display text-lg">Recordatorios</h2>
      <p className="mb-4 text-sm text-muted">Un aviso al día, o dos, solo si todavía no sellas el día. Si ya estudiaste, no llega nada.</p>
      {body}
      {busy && <p className="mt-3 text-sm text-muted">Guardando…</p>}
      {error && <p className="mt-3 text-sm text-bad">{error}</p>}
    </section>
  )
}
