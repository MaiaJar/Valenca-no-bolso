/*
 * Valença no Bolso service worker (ADR 0025), written into site/dist/sw.js by
 * scripts/build-sw.ts after each build. It keeps the essential pages and the
 * site's styles and fonts on the phone so they open without internet, and
 * saves every other page the person visits. Nothing leaves the phone.
 */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const CORE = `vnb-core-${VERSION}`;
const PAGES = 'vnb-pages';
const ASSETS = 'vnb-assets';
const MAX_PAGES = 150;
const scope = self.registration.scope;
const url = (path) => new URL(path, scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CORE).then((cache) => cache.addAll(PRECACHE.map(url))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('vnb-core-') && k !== CORE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - max))) await cache.delete(key);
}

// Pages: the newest version when online; the saved copy when not.
async function page(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const copy = response.clone();
      caches.open(PAGES).then((cache) => cache.put(request, copy).then(() => trim(PAGES, MAX_PAGES)));
    }
    return response;
  } catch {
    return (
      (await caches.match(request, { ignoreSearch: true })) ||
      (await caches.match(url('offline/'))) ||
      new Response('Sem internet.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
    );
  }
}

// Files with a hash in the name never change: the saved copy is always right.
async function immutable(request) {
  const saved = await caches.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    caches.open(ASSETS).then((cache) => cache.put(request, copy));
  }
  return response;
}

// Anything else: the saved copy at once, refreshed in the background.
async function staleWhileRevalidate(request) {
  const saved = await caches.match(request);
  const fresh = fetch(request)
    .then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(ASSETS).then((cache) => cache.put(request, copy));
      }
      return response;
    })
    .catch(() => saved);
  return saved || fresh;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const path = request.url.slice(scope.length);
  if (path.startsWith('pagefind/') || path === 'sw.js') return; // search needs the internet
  if (request.mode === 'navigate') event.respondWith(page(request));
  else if (path.startsWith('_astro/')) event.respondWith(immutable(request));
  else event.respondWith(staleWhileRevalidate(request));
});
