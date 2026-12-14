import { useEffect, useState } from 'react'
import { request } from './api'
import { authed, isActive } from './account'
import { APP, getState, setSetting } from './storage'

export const DEFAULT_TIMES = ['20:00']

export class ReminderError extends Error {
  constructor(code) {
    super(code)
    this.code = code
  }
}

const hasWindow = typeof window !== 'undefined'

export function pushSupported() {
  return hasWindow && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

export function isIos() {
  if (!hasWindow) return false
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function isStandalone() {
  return hasWindow && (window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true)
}

export const needsInstall = () => isIos() && !isStandalone()

export const permission = () => (hasWindow && 'Notification' in window ? Notification.permission : 'unsupported')

export const reminderSettings = (s = getState()) => ({ on: false, times: DEFAULT_TIMES, key: null, ...s.settings.recordatorios })

const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

function keyBytes(base64url) {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(base64url.length / 4) * 4, '=')
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
}

async function registration() {
  return Promise.race([navigator.serviceWorker.ready, new Promise((_, reject) => setTimeout(() => reject(new ReminderError('no_service_worker')), 10_000))])
}

async function subscribeWith(times, previousKey) {
  const reg = await registration()
  const { key } = await request('/push/key')
  let sub = await reg.pushManager.getSubscription()
  if (sub && previousKey !== key) {
    await sub.unsubscribe().catch(() => {})
    sub = null
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) })
  await authed('/push/subscribe', { method: 'POST', body: { app: APP, subscription: sub.toJSON(), tz: timeZone(), times } })
  setSetting('recordatorios', { on: true, times, key })
}

export async function enableReminders(times = reminderSettings().times) {
  if (!pushSupported()) throw new ReminderError('unsupported')
  const answer = await Notification.requestPermission()
  if (answer !== 'granted') throw new ReminderError('denied')
  await subscribeWith(times, reminderSettings().key)
}

export async function updateReminderTimes(times) {
  const current = reminderSettings()
  if (!current.on) return setSetting('recordatorios', { ...current, times })
  await subscribeWith(times, current.key)
}

export async function disableReminders() {
  const current = reminderSettings()
  setSetting('recordatorios', { ...current, on: false })
  if (!pushSupported()) return
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  if (!sub) return
  await authed('/push/unsubscribe', { method: 'POST', body: { endpoint: sub.endpoint } }).catch(() => {})
  await sub.unsubscribe().catch(() => {})
}

export async function refreshReminders() {
  const current = reminderSettings()
  if (!current.on || !pushSupported() || !isActive()) return
  if (permission() !== 'granted') return setSetting('recordatorios', { ...current, on: false })
  await subscribeWith(current.times, current.key).catch(() => {})
}

export function usePermission() {
  const [value, setValue] = useState(permission)
  useEffect(() => {
    const update = () => setValue(permission())
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  return [value, () => setValue(permission())]
}
