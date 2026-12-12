import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { login, recover, resend as resendCode, setPassword, signup, useAccount, verify } from '../lib/account'
import { messageFor } from '../lib/api'
import { enter } from '../lib/motion'
import { buttonClass } from '../components/Page.jsx'
import Segmented from '../components/Segmented.jsx'
import { AppVersion } from '../components/Update.jsx'
import { Medusa, Wordmark } from '../components/Seal.jsx'

const input =
  'w-full rounded-2xl border border-line bg-surface px-4 py-3.5 text-[17px] shadow-soft outline-none transition-colors placeholder:text-muted/60 focus:border-ink/40'

function Field({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-muted">{label}</span>
      <input className={input} autoCapitalize="off" autoCorrect="off" spellCheck={false} {...props} />
    </label>
  )
}

const TITLES = {
  entrar: 'Entra para seguir donde te quedaste.',
  crear: 'Crea tu cuenta. Tu progreso se guarda y se sincroniza entre tus dispositivos.',
  codigo: 'Te mandamos un código a tu correo.',
  olvide: 'Te mandamos un código para cambiar tu contraseña.',
  nueva: 'Escribe el código y tu nueva contraseña.',
}

export default function Account() {
  const account = useAccount()
  const [step, setStep] = useState('entrar')
  const [email, setEmail] = useState(account?.user?.email ?? '')
  const [password, setPass] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [note, setNote] = useState(null)

  function go(next) {
    setStep(next)
    setError(null)
    setNote(null)
    setCode('')
  }

  async function run(action) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      if (e.code === 'email_not_confirmed') {
        go('codigo')
        setNote(messageFor(e))
      } else setError(messageFor(e))
    } finally {
      setBusy(false)
    }
  }

  function submit(e) {
    e.preventDefault()
    const mail = email.trim().toLowerCase()
    if (step === 'entrar') return run(() => login(mail, password))
    if (step === 'crear')
      return run(async () => {
        const { needsCode } = await signup(mail, password)
        if (needsCode) go('codigo')
      })
    if (step === 'codigo') return run(() => verify(mail, code.trim(), 'signup'))
    if (step === 'olvide')
      return run(async () => {
        await recover(mail)
        go('nueva')
      })
    if (step === 'nueva')
      return run(async () => {
        await verify(mail, code.trim(), 'recovery')
        await setPassword(password)
      })
  }

  const resend = () =>
    run(async () => {
      await (step === 'nueva' ? recover(email.trim().toLowerCase()) : resendCode(email.trim().toLowerCase()))
      setNote('Te mandamos otro código.')
    })

  const offline = typeof navigator !== 'undefined' && navigator.onLine === false
  const tabs = step === 'entrar' || step === 'crear'
  const label = { entrar: 'Entrar', crear: 'Crear cuenta', codigo: 'Confirmar', olvide: 'Mandar código', nueva: 'Cambiar contraseña' }[step]

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),3rem)] pb-[max(env(safe-area-inset-bottom),2rem)] md:justify-center md:pt-12">
      <motion.div {...enter}>
        <header className="mb-8 text-center">
          <h1 className="flex items-center justify-center gap-2 text-[2.5rem] leading-none">
            <Medusa className="size-14" />
            <Wordmark />
          </h1>
          <p className="mt-3 text-[15px] text-muted">{account?.expired ? 'Tu sesión venció. Entra de nuevo; lo que estudiaste aquí no se pierde.' : TITLES[step]}</p>
        </header>

        <section className="rounded-3xl border border-line bg-surface p-5 shadow-soft md:p-6">
          {tabs && (
            <div className="mb-5">
              <Segmented
                id="account-mode"
                label="Cuenta"
                value={step}
                onChange={go}
                options={[
                  { value: 'entrar', label: 'Entrar' },
                  { value: 'crear', label: 'Crear cuenta' },
                ]}
              />
            </div>
          )}

          <form onSubmit={submit} className="grid gap-4">
            {step !== 'codigo' && step !== 'nueva' && (
              <Field label="Correo" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            )}
            {(step === 'codigo' || step === 'nueva') && (
              <Field
                label={`Código que llegó a ${email}`}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6,10}"
                maxLength={10}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                required
                autoFocus
              />
            )}
            {(step === 'entrar' || step === 'crear' || step === 'nueva') && (
              <Field
                label={step === 'nueva' ? 'Nueva contraseña' : 'Contraseña'}
                type="password"
                autoComplete={step === 'entrar' ? 'current-password' : 'new-password'}
                minLength={8}
                value={password}
                onChange={(e) => setPass(e.target.value)}
                required
              />
            )}

            <AnimatePresence>
              {(error || note || offline) && (
                <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`text-sm ${error ? 'text-bad' : 'text-muted'}`}>
                  {error ?? note ?? 'Sin conexión: para entrar necesitas internet. Después puedes estudiar sin red.'}
                </motion.p>
              )}
            </AnimatePresence>

            <button type="submit" disabled={busy} className={`${buttonClass('primary')} w-full`}>
              {busy ? 'Un momento…' : label}
            </button>
          </form>

          <div className="mt-3 flex flex-wrap justify-center gap-x-4 text-sm">
            {step === 'entrar' && (
              <button onClick={() => go('olvide')} className={buttonClass('quiet')}>
                Olvidé mi contraseña
              </button>
            )}
            {(step === 'codigo' || step === 'nueva') && (
              <button onClick={resend} disabled={busy} className={buttonClass('quiet')}>
                Reenviar código
              </button>
            )}
            {!tabs && (
              <button onClick={() => go('entrar')} className={buttonClass('quiet')}>
                Volver
              </button>
            )}
          </div>
        </section>
        <AppVersion className="mt-6" />
      </motion.div>
    </div>
  )
}
