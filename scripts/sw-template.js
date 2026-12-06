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
const SEARCH = 'vnb-search';
const MAX_PAGES = 150;
const MAX_SEARCH = 400;
const scope = self.registration.scope;
const url = (path) => new URL(path, scope).href;

// With data saving on (or on 2G), the search files, about 1 MB, are not
// fetched at install; they are saved as searches are made (ADR 0041).
function lightInstall() {
  const c = self.navigator.connection;
  return Boolean(c && (c.saveData || /2g/.test(c.effectiveType || '')));
}

self.addEventListener('install', (event) => {
  const list = lightInstall() ? PRECACHE.filter((p) => !p.startsWith('pagefind/')) : PRECACHE;
  event.waitUntil(caches.open(CORE).then((cache) => cache.addAll(list.map(url))).then(() => self.skipWaiting()));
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

// Search (ADR 0030). The entry file names the current index, so it comes
// from the network when there is one and from the phone when not; Pagefind
// adds ?ts= to it, hence ignoreSearch. Index and excerpt files have a hash in
// their names, so a saved copy is always right; law excerpts not kept at
// install are saved as they come up in searches made online.
async function searchEntry(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const copy = response.clone();
      caches.open(SEARCH).then((cache) => cache.put(url('pagefind/pagefind-entry.json'), copy));
    }
    return response;
  } catch {
    const saved = await caches.match(url('pagefind/pagefind-entry.json'), { ignoreSearch: true });
    if (saved) return saved;
    throw new Error('offline');
  }
}

async function searchFile(request) {
  const saved = await caches.match(request, { ignoreSearch: true });
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    caches.open(SEARCH).then((cache) => cache.put(request, copy).then(() => trim(SEARCH, MAX_SEARCH)));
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
  if (path === 'sw.js') return;
  if (path.startsWith('pagefind/pagefind-entry.json')) event.respondWith(searchEntry(request));
  else if (/^pagefind\/(index|fragment|filter)\//.test(path) || path.endsWith('.pf_meta')) event.respondWith(searchFile(request));
  else if (path.startsWith('pagefind/')) event.respondWith(staleWhileRevalidate(request));
  else if (request.mode === 'navigate') event.respondWith(page(request));
  else if (path.startsWith('_astro/')) event.respondWith(immutable(request));
  else event.respondWith(staleWhileRevalidate(request));
});
