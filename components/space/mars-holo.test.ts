import { afterEach, describe, expect, it, vi } from 'vitest';
import { holoView } from '@/lib/art/mars-holo';
import { MARS_PLACES } from '@/lib/art/mars-places';
import { drawMarsHolo, litSpots } from './mars-holo';

/** A canvas that only remembers what was asked of it, and refuses a number that is not one. */
function fakeContext() {
  const calls: string[] = [];
  const stroked: string[] = [];
  const store: Record<string, unknown> = { canvas: { width: 780, height: 1688 } };
  const ctx = new Proxy(store, {
    get(_, key: string) {
      if (key in store) return store[key];
      return (...args: unknown[]) => {
        for (const a of args)
          if (typeof a === 'number' && !Number.isFinite(a)) throw new Error(`${key}(${args})`);
        calls.push(key);
        if (key === 'stroke') stroked.push(String(store.strokeStyle));
        if (key.startsWith('create')) return { addColorStop: () => {} };
      };
    },
    set(_, key: string, value) {
      store[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls, stroked };
}

const YOU = { x: -640, z: 2590, yaw: 0 };
const RING = 'rgba(232,154,98,0.9)';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('drawing the hologram', () => {
  const draw = (found: typeof MARS_PLACES) => {
    const dark = fakeContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(dark.ctx as never);
    const main = fakeContext();
    drawMarsHolo(main.ctx, holoView(390, 844), found, YOU);
    return { main, dark };
  };

  it('lays the dark over Mars, with a hole for each place found and for you', () => {
    const { main, dark } = draw(MARS_PLACES.filter((p) => p.id === 'dunes'));
    expect(main.calls.filter((c) => c === 'drawImage')).toHaveLength(1);
    expect(dark.calls.filter((c) => c === 'arc')).toHaveLength(2);
    expect(main.stroked).not.toContain(RING);
  });

  it('stands the fallen ring up only once you have found it', () => {
    expect(draw(MARS_PLACES.filter((p) => p.id === 'ring')).main.stroked).toContain(RING);
  });

  it('is lit from edge to edge once you have found everything', () => {
    expect(draw(MARS_PLACES).main.calls).not.toContain('drawImage');
  });

  it('puts back every setting it changed', () => {
    const { calls } = draw(MARS_PLACES).main;
    const count = (name: string) => calls.filter((c) => c === name).length;
    expect(count('save')).toBe(count('restore'));
  });
});

describe('what is lit', () => {
  it('lights a long place from end to end, and the sand round you', () => {
    const wall = MARS_PLACES.filter((p) => p.id === 'wall');
    const spots = litSpots(wall, YOU);
    expect(spots.map(([, z]) => z)).toEqual([-2500, -1400, -300, YOU.z]);
    expect(litSpots([], null)).toEqual([]);
  });
});
