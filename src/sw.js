/*
 * Keeps Nudgeling working without internet. vite.config.ts fills in the two values below.
 * Pages come from the network first, so a new version shows at once; files with a hash in
 * their name never change, so they come from the cache.
 */
const VERSION = '__VERSION__'
const FILES = ['__FILES__']
const CACHE = `nudgeling-${VERSION}`

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('nudgeling-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

// Hosts that answer with "Vary: Origin" would otherwise never match scripts and fonts.
const saved = (request) => caches.match(request, { ignoreSearch: true, ignoreVary: true })

/** The network, but not for longer than a slow train tunnel is worth. */
async function page(request) {
  const cached = await saved(request)
  const fresh = fetch(request)
  if (!cached) return fresh
  const late = new Promise((ok) => setTimeout(ok, 3000, cached))
  return Promise.race([fresh.then((r) => (r.ok ? r : cached)).catch(() => cached), late])
}

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  if (request.mode === 'navigate') e.respondWith(page(request))
  else e.respondWith(saved(request).then((r) => r ?? fetch(request)))
})

/** A tapped "time is up" goes back to the open app. */
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((all) => {
      const app = all.find((c) => new URL(c.url).pathname.endsWith('/app/'))
      return app ? app.focus() : self.clients.openWindow(new URL('app/', self.registration.scope))
    }),
  )
})
