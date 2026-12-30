/*
 * The space game, offline (docs/specs/drive-space.md, "Offline"). Asked 2026-12-21: play it
 * with no internet. Registered by /space-play with scope /space-play, so it only ever serves
 * that page and the files it loads; the rest of the site never goes through it.
 *
 * - Install: keeps the page, every script and style it names, the game's
 *   sounds and the figure you play.
 * - The page: from the network when there is one (so updates arrive), else the kept copy.
 * - Built files (/_next/static, named by their content): the kept copy first, else fetched
 *   and kept.
 * - Anything else of this site: the network, else a kept copy.
 */
const CACHE = 'space-offline-v1';
const PAGE = '/space-play';
/** The game's recordings: the same list as sampleFiles() in components/space/sound.ts. */
const SOUNDS = [
  'ally-1',
  'ally-2',
  'big-boom-1',
  'big-boom-2',
  'blast-1',
  'boom-1',
  'boom-2',
  'boom-3',
  'boots',
  'bump-1',
  'cannon-1',
  'cannon-2',
  'cannon-3',
  'chain-1',
  'chain-2',
  'chime-1',
  'creak-1',
  'creak-2',
  'crowd',
  'drip-1',
  'drip-2',
  'echo-1',
  'echo-2',
  'echo-3',
  'echo-4',
  'engine',
  'foe-1',
  'foe-2',
  'foe-3',
  'freeze-1',
  'hit-1',
  'hit-2',
  'hit-3',
  'hit-you-1',
  'hit-you-2',
  'jam-1',
  'lance-1',
  'laser-1',
  'laser-2',
  'laser-3',
  'laser-4',
  'nova-1',
  'pick-1',
  'pick-2',
  'pick-3',
  'radio-1',
  'shock-1',
  'shock-2',
  'shockwave-1',
  'siren-1',
  'sonic-1',
  'spread-1',
  'spread-2',
  'spread-3',
  'five',
  'applause',
  'start',
  'start-canyon',
  'start-short',
  'thrust',
  'warp-1',
].map((name) => `/sounds/space/${name}.mp3`);

/** The robot detective, the one you play (components/mothership/detective.ts). */
const DETECTIVE = '/models/detective.bin';
/** The people along the Canyon Race (components/canyon/folk-pack.ts). */
const FOLK = '/models/canyon-folk.bin';
/** The soldiers at its start (components/canyon/army-pack.ts). */
const ARMY = '/models/canyon-army.bin';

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
    [...assetsIn(html), DETECTIVE, FOLK, ARMY, ...SOUNDS].map((url) =>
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
