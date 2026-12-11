self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})

// Réception d'une notification
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = {}
  }

  const taches = [
    self.registration.showNotification(data.title || 'Nouvelle annonce', {
      body: data.body || '',
      icon: '/icon-192.png',
      badge: '/badge-96.png',
      data: { url: data.url || '/annonces' },
    }),
  ]

  // Chiffre sur l'icône de l'application, si le téléphone le permet
  const n = Number(data.badge)
  if (n > 0 && self.navigator && typeof self.navigator.setAppBadge === 'function') {
    taches.push(self.navigator.setAppBadge(n).catch(() => {}))
  }

  event.waitUntil(Promise.all(taches))
})

// Clic sur la notification : ouvre la page des annonces
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/annonces'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((fenetres) => {
      for (const f of fenetres) {
        if (f.url.startsWith(self.location.origin) && 'focus' in f) {
          return f.focus().then((w) => (w && 'navigate' in w ? w.navigate(url) : w))
        }
      }
      return self.clients.openWindow(url)
    })
  )
})