import { afterEach, describe, expect, it, vi } from 'vitest';
import { type TalkTeam, TEAM_BOXES } from '@/lib/art/talk-teams';
import { along, paintBox, ragged } from './boxes';

/** A brush that notes what is asked of it. */
function brush() {
  const calls: string[] = [];
  const numbers: number[] = [];
  const stop = { addColorStop: () => {} };
  const x = new Proxy({} as Record<string, unknown>, {
    get: (o, k: string) =>
      o[k] ??
      ((...a: unknown[]) => {
        calls.push(k);
        for (const n of a) if (typeof n === 'number') numbers.push(n);
        if (k.startsWith('createLinear')) return stop;
        if (k === 'createImageData')
          return { data: new Uint8ClampedArray(Number(a[0]) * Number(a[1]) * 4) };
      }),
  });
  return { calls, numbers, x: x as unknown as CanvasRenderingContext2D };
}

describe('the boxes of the teams', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each(Object.keys(TEAM_BOXES) as TalkTeam[])('%s is filled and edged', (team) => {
    const b = brush();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(b.x as never);
    const c = document.createElement('canvas');
    paintBox(c, 120, 60, TEAM_BOXES[team], 7);
    expect(c.width).toBeGreaterThanOrEqual(144);
    expect(b.calls).toContain('clip');
    expect(b.calls).toContain('fill');
    expect(b.calls.filter((k) => k === 'save').length).toBe(
      b.calls.filter((k) => k === 'restore').length,
    );
    expect(b.numbers.every(Number.isFinite)).toBe(true);
  });

  it('paints nothing where nothing stands', () => {
    const b = brush();
    const c = document.createElement('canvas');
    vi.spyOn(c, 'getContext').mockReturnValue(b.x as never);
    paintBox(c, 0, 0, TEAM_BOXES.mafia, 1);
    expect(b.calls).toEqual([]);
  });

  it('tears only inward, all the way round', () => {
    const pts = ragged(100, 50, 5, () => 2);
    expect(pts).toHaveLength(60);
    for (const [x, y] of pts) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(100);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(50);
    }
  });

  it('puts stitches evenly along a frame, each knowing which way is out', () => {
    const all = along(100, 60, 10, 10);
    expect(all).toHaveLength(8 + 4 + 8 + 4);
    expect(all[0]).toEqual([
      [15, 10],
      [0, -1],
    ]);
  });
});
