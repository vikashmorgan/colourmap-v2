import { describe, expect, it, vi } from 'vitest';
import { Frieze, happyWorkers, longWay } from './frieze';

/** A canvas that only counts. */
const paper = () => {
  const calls: Record<string, number[][]> = {};
  const c = new Proxy({} as Record<string, unknown>, {
    get: (o, k: string) =>
      k in o
        ? o[k]
        : (...a: number[]) => {
            calls[k] ??= [];
            calls[k].push(a);
            return { addColorStop: () => {} };
          },
    set: (o, k: string, v) => {
      o[k] = v;
      return true;
    },
  });
  return { c: c as unknown as CanvasRenderingContext2D, calls };
};

describe('the pictures in small stones', () => {
  it('shows only happy workers in the factory: five who carry, eight arm in arm', () => {
    const f = new Frieze(paper().c, 19.4, 12.3);
    const robot = vi.spyOn(f, 'robot');
    happyWorkers(f);
    expect(robot).toHaveBeenCalledTimes(13);
    expect(robot.mock.calls.every(([r]) => r.happy)).toBe(true);
  });

  it('draws numbers only, on both walls', () => {
    for (const draw of [happyWorkers, longWay]) {
      const { c, calls } = paper();
      draw(new Frieze(c, 40, 5));
      for (const a of Object.values(calls).flat(2))
        if (typeof a === 'number') expect(Number.isFinite(a)).toBe(true);
    }
  });
});
