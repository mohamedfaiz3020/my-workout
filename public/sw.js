// The app works offline: the shell comes from the network first, the 3D files from the phone first.
const SHELL = 'shell-v1', DATA = 'data-v1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  const fixed = /\/data\/(p\d+\.bin|\w+\.jpg)$|\/assets\//.test(url.pathname)
  e.respondWith((async () => {
    const cache = await caches.open(fixed && url.pathname.includes('/data/') ? DATA : SHELL)
    const old = await cache.match(e.request, { ignoreSearch: true })
    if (fixed && old) return old
    try {
      // The page itself is always asked for again, so a new version shows at once.
      const fresh = await (e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request))
      if (fresh.ok) e.waitUntil(cache.put(e.request, fresh.clone()).catch(() => {}))
      return fresh
    } catch (error) {
      const page = old ?? (e.request.mode === 'navigate' ? await cache.match(new URL('./', self.registration.scope)) : null)
      if (page) return page
      throw error
    }
  })())
})
self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data.json() } catch { /* no text */ }
  e.waitUntil(self.registration.showNotification(d.title || 'تمريني', { body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag, lang: 'ar', dir: 'auto' }))
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow(self.registration.scope))))
})
