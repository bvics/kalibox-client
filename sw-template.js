/*
| Kalibox service worker (ginagawa ng vite build — huwag i-edit ang dist/sw.js).
| - Precache: lahat ng files ng app para gumana kahit walang internet.
| - Navigation: network muna, saka cache (index.html) kapag offline.
| - Hindi kina-cache ang /api (laging galing sa server).
*/
const VERSION = '__VERSION__'
const CACHE = `kalibox-${VERSION}`
const PRECACHE = __PRECACHE__

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('kalibox-') && key !== CACHE) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

// Ang app ang nagpapasya kung kailan mag-a-update (may "I-update" button)
self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req)
        // Huwag itabi ang error page bilang offline na kopya ng app
        if (res.ok) {
          const copy = res.clone()
          event.waitUntil(caches.open(CACHE).then(c => c.put('/index.html', copy)).catch(() => {}))
        }
        return res
      } catch {
        return (await caches.match('/index.html')) || Response.error()
      }
    })())
    return
  }

  event.respondWith((async () => {
    const hit = await caches.match(req)
    if (hit) return hit
    const res = await fetch(req).catch(() => Response.error()) // walang internet
    if (res.ok && url.pathname.startsWith('/assets/')) {
      const cache = await caches.open(CACHE)
      cache.put(req, res.clone())
    }
    return res
  })())
})

// ===== Push notifications (staff: expired, hindi bayad, load request) =====
self.addEventListener('push', event => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { body: event.data?.text() || '' } }
  event.waitUntil(self.registration.showNotification(data.title || 'Kalibox', {
    body: data.body || '',
    icon: '/pwa-192.png',
    badge: '/favicon.png',
    tag: data.tag || 'kalibox',
    renotify: true,
    data: { url: data.url || '/alerts' }
  }))
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  const url = event.notification.data?.url || '/alerts'
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const w of wins) {
      if (new URL(w.url).origin === self.location.origin && 'focus' in w) {
        await w.focus()
        if ('navigate' in w) return w.navigate(url).catch(() => {})
        return
      }
    }
    return self.clients.openWindow(url)
  })())
})
