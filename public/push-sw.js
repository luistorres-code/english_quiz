const TITLE = 'EngliFish'

function body({ slot = 0, streak = 0 }) {
  if (streak > 1) return `Llevas ${streak} días seguidos. Unos minutos hoy y la racha sigue viva.`
  if (streak === 1) return 'Ayer sellaste el día. ¿Repetimos hoy? Little by little.'
  return slot === 0 ? '¿Cinco minutos de inglés? Tus tarjetas te esperan.' : 'Aún estás a tiempo de sellar el día.'
}

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {}
  event.waitUntil(
    self.registration.showNotification(TITLE, {
      body: body(data),
      icon: 'pwa-192.png',
      tag: 'reminder',
      renotify: false,
      lang: 'es',
      data: { url: self.registration.scope },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = event.notification.data?.url ?? self.registration.scope
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => w.url.startsWith(self.registration.scope))
      return open ? open.focus() : self.clients.openWindow(url)
    }),
  )
})
