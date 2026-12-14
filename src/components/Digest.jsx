import { useEffect, useState } from 'react'
import { isActive, useAccount } from '../lib/account'
import { getDigest, setDigest } from '../lib/digest'
import Segmented from './Segmented.jsx'

const ERRORS = {
  offline: 'Sin conexión. Intenta de nuevo cuando vuelva el internet.',
  mail_disabled: 'El resumen por correo aún no está activo en el servidor.',
}

export default function Digest({ appName, color }) {
  const account = useAccount()
  const active = isActive(account)
  const [status, setStatus] = useState('loading')
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!active) return
    let alive = true
    getDigest().then(
      (res) => {
        if (!alive) return
        setEnabled(Boolean(res?.enabled))
        setStatus('ready')
      },
      (e) => alive && setStatus(e?.code === 'mail_disabled' ? 'hidden' : 'error'),
    )
    return () => {
      alive = false
    }
  }, [active, attempt])

  if (!active || status === 'loading' || status === 'hidden') return null

  async function toggle(next) {
    if (busy || next === enabled) return
    setBusy(true)
    setError(null)
    try {
      await setDigest(next, { label: appName, color })
      setEnabled(next)
    } catch (e) {
      setError(ERRORS[e?.code] ?? 'No se pudo guardar. Intenta de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-3xl border border-line bg-surface p-5 shadow-soft md:p-6">
      <h2 className="mb-1 font-display text-lg">Resumen semanal</h2>
      <p className="mb-4 text-sm text-muted">
        Cada lunes a las 8:00 te llega a <span className="break-all text-ink">{account?.user?.email}</span> un resumen de la semana anterior: tiempo,
        días sellados, palabras nuevas y aprendidas. Si no estudiaste, no llega nada.
      </p>
      {status === 'error' ? (
        <p className="text-sm text-muted">
          No se pudo consultar.{' '}
          <button onClick={() => setAttempt((n) => n + 1)} className="text-ink underline underline-offset-4">
            Reintentar
          </button>
        </p>
      ) : (
        <Segmented
          id="digest"
          label="Resumen semanal por correo"
          value={enabled}
          onChange={toggle}
          options={[
            { value: true, label: 'Sí' },
            { value: false, label: 'No' },
          ]}
        />
      )}
      {busy && <p className="mt-3 text-sm text-muted">Guardando…</p>}
      {error && <p className="mt-3 text-sm text-bad">{error}</p>}
    </section>
  )
}
