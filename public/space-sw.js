/*
 * The space game, offline (docs/specs/drive-space.md, "Offline"). Asked 2026-12-21: play it
 * with no internet. Registered by /space-play with scope /space-play, so it only ever serves
 * that page and the files it loads; the rest of the site never goes through it.
 *
 * - Install: keeps the page and every script and style it names.
 * - The page: from the network when there is one (so updates arrive), else the kept copy.
 * - Built files (/_next/static, named by their content): the kept copy first, else fetched
 *   and kept.
 * - Anything else of this site: the network, else a kept copy.
 */
const CACHE = 'space-offline-v1';
const PAGE = '/space-play';

/** The built files a page's HTML names. */
function assetsIn(html) {
  const found = new Set();
  for (const m of html.matchAll(/\/_next\/static\/[^"'\s)\\]+/g)) found.add(m[0]);
  return [...found];
}

async function keepPage() {
  const cache = await caches.open(CACHE);
  const res = await fetch(PAGE, { cache: 'no-store' });
  if (!res.ok) return;
  await cache.put(PAGE, res.clone());
  const html = await res.text();
  await Promise.all(
    assetsIn(html).map((url) =>
      fetch(url)
        .then((r) => (r.ok ? cache.put(url, r) : undefined))
        // A file that fails now is fetched and kept the first time the game asks for it.
        .catch(() => undefined),
    ),
  );
}

async function pageFirstFromNetwork(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (res.ok) await cache.put(PAGE, res.clone());
    return res;
  } catch (err) {
    const kept = await cache.match(PAGE);
    if (kept) return kept;
    throw err;
  }
}

async function keptFirst(request) {
  const cache = await caches.open(CACHE);
  const kept = await cache.match(request);
  if (kept) return kept;
  const res = await fetch(request);
  if (res.ok) await cache.put(request, res.clone());
  return res;
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (res.ok) await cache.put(request, res.clone());
    return res;
  } catch (err) {
    const kept = await cache.match(request);
    if (kept) return kept;
    throw err;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(keepPage().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('space-offline-') && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && url.pathname.startsWith(PAGE)) {
    event.respondWith(pageFirstFromNetwork(request));
    return;
  }
  // The framework's live data requests (prefetches of other pages) are left to the network.
  if (url.searchParams.has('_rsc') || request.headers.get('RSC')) return;
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(keptFirst(request));
    return;
  }
  event.respondWith(networkFirst(request));
});
