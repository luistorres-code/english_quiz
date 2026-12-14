import { authed } from './account'
import { APP } from './storage'

const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

export const getDigest = () => authed(`/digest?app=${APP}`)

export function setDigest(enabled, { label, color }) {
  return authed('/digest', { method: 'POST', body: { app: APP, label, color, url: window.location.origin, tz: timeZone(), enabled } })
}

export const sendTestDigest = () => authed('/digest/test', { method: 'POST' })
