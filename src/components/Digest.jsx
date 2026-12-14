import { useEffect, useState } from 'react'
import { isActive, useAccount } from '../lib/account'
import { getDigest, sendTestDigest, setDigest } from '../lib/digest'
import Segmented from './Segmented.jsx'

const ERRORS = {
  offline: 'Sin conexión. Intenta de nuevo cuando vuelva el internet.',
  mail_disabled: 'El resumen por correo aún no está activo en el servidor.',
  too_soon: 'Ya mandamos uno hace poco. Espera 10 minutos para otra prueba.',
  digest_off: 'Primero activa el resumen.',
}

function failure(e) {
  if (e?.code === 'mail_failed') return `El servicio de correo rechazó el envío (código ${e.message}). Revisa RESEND_API_KEY y MAIL_FROM en Vercel.`
  return ERRORS[e?.code] ?? 'No se pudo. Intenta de nuevo.'
}

export default function Digest({ appName, color }) {
  const account = useAccount()
  const active = isActive(account)
  const [status, setStatus] = useState('loading')
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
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
    setBusy('save')
    setError(null)
    setNotice(null)
    try {
      await setDigest(next, { label: appName, color })
      setEnabled(next)
    } catch (e) {
      setError(failure(e))
    } finally {
      setBusy(false)
    }
  }

  async function test() {
    if (busy) return
    setBusy('test')
    setError(null)
    setNotice(null)
    try {
      await sendTestDigest()
      setNotice('Listo: revisa tu correo en un minuto (y la carpeta de spam, por si acaso).')
    } catch (e) {
      setError(failure(e))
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
      {enabled && status === 'ready' && (
        <button onClick={test} disabled={Boolean(busy)} className="mt-4 text-sm text-muted underline-offset-4 hover:underline disabled:opacity-50">
          Mandarme uno de prueba ahora
        </button>
      )}
      {busy && <p className="mt-3 text-sm text-muted">{busy === 'test' ? 'Enviando…' : 'Guardando…'}</p>}
      {notice && <p className="mt-3 text-sm text-muted">{notice}</p>}
      {error && <p className="mt-3 text-sm text-bad">{error}</p>}
    </section>
  )
}
