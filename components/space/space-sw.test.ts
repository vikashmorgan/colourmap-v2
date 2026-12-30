/**
 * The offline worker in public/space-sw.js, run against stand-ins for the browser's caches and
 * network.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const CODE = readFileSync(join(process.cwd(), 'public/space-sw.js'), 'utf8');
const ORIGIN = 'https://game.example';
const HTML = `<html><script src="/_next/static/chunks/a.js"></script><link href="/_next/static/css/b.css"></html>`;

function world(online: { value: boolean }) {
  const stores = new Map<string, Map<string, Response>>();
  const key = (r: Request | string) => new URL(typeof r === 'string' ? r : r.url, ORIGIN).pathname;
  const caches = {
    async open(name: string) {
      if (!stores.has(name)) stores.set(name, new Map());
      const s = stores.get(name) as Map<string, Response>;
      return {
        async put(r: Request | string, res: Response) {
          s.set(key(r), res);
        },
        async match(r: Request | string) {
          return s.get(key(r))?.clone();
        },
      };
    },
    async keys() {
      return [...stores.keys()];
    },
    async delete(name: string) {
      return stores.delete(name);
    },
  };
  const fetched: string[] = [];
  const fetch = async (r: Request | string) => {
    const path = key(r);
    fetched.push(path);
    if (!online.value) throw new TypeError('offline');
    return new Response(path === '/space-play' ? HTML : `file ${path}`, { status: 200 });
  };
  const handlers: Record<string, (e: unknown) => void> = {};
  const self = {
    location: { origin: ORIGIN },
    clients: { claim: async () => {} },
    skipWaiting: async () => {},
    addEventListener: (t: string, h: (e: unknown) => void) => {
      handlers[t] = h;
    },
  };
  new Function('self', 'caches', 'fetch', CODE)(self, caches, fetch);
  const life = async (type: string) => {
    let done: Promise<unknown> = Promise.resolve();
    handlers[type]({ waitUntil: (p: Promise<unknown>) => (done = p) });
    await done;
  };
  const get = async (path: string, mode: RequestMode = 'no-cors') => {
    let reply: Promise<Response> | undefined;
    const url = path.startsWith('http') ? path : ORIGIN + path;
    const request = { url, method: 'GET', mode, headers: new Headers() };
    handlers.fetch({ request, respondWith: (p: Promise<Response>) => (reply = p) });
    return reply;
  };
  return { stores, fetched, life, get };
}

describe('the space offline worker', () => {
  it("keeps the page, every built file it names, the detective, the canyon's people and the sounds when installed", async () => {
    const w = world({ value: true });
    await w.life('install');
    const kept = [...(w.stores.get('space-offline-v1')?.keys() ?? [])];
    expect(kept.filter((k) => k.startsWith('/sounds/space/')).length).toBeGreaterThan(20);
    expect(kept.filter((k) => !k.startsWith('/sounds/space/')).sort()).toEqual([
      '/_next/static/chunks/a.js',
      '/_next/static/css/b.css',
      '/models/canyon-army.bin',
      '/models/canyon-folk.bin',
      '/models/detective.bin',
      '/space-play',
    ]);
  });

  it('serves the kept page and files with no network', async () => {
    const online = { value: true };
    const w = world(online);
    await w.life('install');
    online.value = false;
    const page = await w.get('/space-play', 'navigate');
    expect(await page?.text()).toBe(HTML);
    const js = await w.get('/_next/static/chunks/a.js');
    expect(await js?.text()).toBe('file /_next/static/chunks/a.js');
  });

  it('takes the page fresh from the network when online', async () => {
    const w = world({ value: true });
    await w.life('install');
    w.fetched.length = 0;
    await w.get('/space-play', 'navigate');
    expect(w.fetched).toEqual(['/space-play']);
  });

  it('keeps a file the game asks for later, then serves it offline', async () => {
    const online = { value: true };
    const w = world(online);
    await (await w.get('/_next/static/chunks/late.js'))?.text();
    online.value = false;
    expect(await (await w.get('/_next/static/chunks/late.js'))?.text()).toBe(
      'file /_next/static/chunks/late.js',
    );
  });

  it('leaves other sites and page prefetches to the browser', async () => {
    const w = world({ value: true });
    expect(await w.get('https://elsewhere.example/x')).toBeUndefined();
    expect(await w.get('/geometry-field/drive?_rsc=1')).toBeUndefined();
  });

  it('drops an old version of its store when a new one takes over', async () => {
    const w = world({ value: true });
    w.stores.set('space-offline-v0', new Map());
    await w.life('activate');
    expect(w.stores.has('space-offline-v0')).toBe(false);
  });
});
