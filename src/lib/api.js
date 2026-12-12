const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(status, code, message = code) {
    super(message)
    this.status = status
    this.code = code
  }
}

export async function request(path, { method = 'GET', body, token } = {}) {
  let res
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'offline')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data?.error ?? 'server_error', data?.message)
  return data
}

const MESSAGES = {
  offline: 'Sin conexión con el servidor. Revisa tu internet e intenta de nuevo.',
  invalid_credentials: 'Correo o contraseña incorrectos.',
  email_not_confirmed: 'Falta confirmar tu correo. Escribe el código que te mandamos.',
  user_already_exists: 'Ya hay una cuenta con ese correo. Entra o recupera tu contraseña.',
  email_exists: 'Ya hay una cuenta con ese correo. Entra o recupera tu contraseña.',
  weak_password: 'Esa contraseña es muy débil. Usa al menos 8 caracteres.',
  otp_expired: 'El código no es válido o ya venció.',
  over_email_send_rate_limit: 'Demasiados correos seguidos. Espera unos minutos.',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos.',
  invalid: 'Revisa los datos: el correo debe ser válido y la contraseña de al menos 8 caracteres.',
}

export function messageFor(err) {
  return MESSAGES[err?.code] ?? 'Algo falló. Intenta de nuevo en un momento.'
}
