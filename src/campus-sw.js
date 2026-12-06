const scope = new URL(self.registration.scope)
const cachePrefix = `jomkumpul-campus:${scope.pathname}:`
const cacheName = cachePrefix + buildVersion
const precache = new Set(shellFiles.map(path => new URL(path, scope).href))

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...precache])))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(cachePrefix) && key !== cacheName).map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== scope.origin) return

  if (request.mode === 'navigate') {
    if (url.pathname !== scope.pathname && url.pathname !== new URL('index.html', scope).pathname) return
    event.respondWith(fetch(request).catch(async () => (await caches.open(cacheName)).match(scope.href)))
  } else if (precache.has(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName)
      const cached = await cache.match(url.href, { ignoreVary: true })
      return cached ?? fetch(request)
    })())
  }
})
