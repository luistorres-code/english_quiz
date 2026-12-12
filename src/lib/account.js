import { useSyncExternalStore } from 'react'
import { ApiError, request } from './api'
import { adoptUser, APP } from './storage'

const KEY = `${APP}:account`
const listeners = new Set()

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? null
  } catch {
    return null
  }
}

let account = typeof localStorage === 'undefined' ? null : load()

function save(next) {
  account = next
  try {
    next ? localStorage.setItem(KEY, JSON.stringify(next)) : localStorage.removeItem(KEY)
  } catch {}
  listeners.forEach((l) => l())
}

export const getAccount = () => account

export function subscribeAccount(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useAccount() {
  return useSyncExternalStore(subscribeAccount, getAccount)
}

export const isActive = (a = account) => Boolean(a?.session && !a.expired)

function keep(session) {
  save({ session: { access_token: session.access_token, refresh_token: session.refresh_token, expires_at: session.expires_at }, user: session.user, expired: false })
}

function start(session) {
  adoptUser(session.user.id)
  keep(session)
}

export async function signup(email, password) {
  const r = await request('/auth/signup', { method: 'POST', body: { email, password } })
  if (r.session) start(r.session)
  return { needsCode: r.needsCode }
}

export async function verify(email, code, type) {
  const r = await request('/auth/verify', { method: 'POST', body: { email, code, type } })
  start(r.session)
}

export async function login(email, password) {
  const r = await request('/auth/login', { method: 'POST', body: { email, password } })
  start(r.session)
}

export async function resend(email) {
  await request('/auth/resend', { method: 'POST', body: { email } })
}

export async function recover(email) {
  await request('/auth/recover', { method: 'POST', body: { email } })
}

let refreshing = null

function refresh() {
  if (refreshing) return refreshing
  const token = account?.session?.refresh_token
  refreshing = request('/auth/refresh', { method: 'POST', body: { refresh_token: token } })
    .then((r) => keep(r.session))
    .catch((e) => {
      if (e.status === 401 || e.status === 400) save({ ...account, expired: true })
      throw e
    })
    .finally(() => (refreshing = null))
  return refreshing
}

export async function authed(path, options = {}) {
  if (!isActive()) throw new ApiError(401, 'unauthorized')
  if (account.session.expires_at * 1000 - Date.now() < 60_000) await refresh()
  try {
    return await request(path, { ...options, token: account.session.access_token })
  } catch (e) {
    if (e.status !== 401) throw e
    await refresh()
    return request(path, { ...options, token: account.session.access_token })
  }
}

export async function setPassword(password) {
  await authed('/auth/password', { method: 'POST', body: { password } })
}

export function signOut() {
  save(null)
}
