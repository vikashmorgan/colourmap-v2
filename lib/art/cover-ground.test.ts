import { describe, expect, it } from 'vitest';
import {
  alongAt,
  clear,
  GROUND,
  hideAt,
  keepOnWay,
  LOW,
  onPath,
  PATH_LONG,
  reachOf,
  roundTo,
  TRIBE,
  type V3,
  WAY_LONG,
} from './cover-ground';

const off = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('the ground on the way up', () => {
  it('measures the path from its foot to the gate', () => {
    expect(PATH_LONG).toBeGreaterThan(150);
    for (const s of [5, 40, 90, 150]) expect(alongAt(onPath(s))).toBeCloseTo(s, 0);
  });

  it('keeps every place of yours where you can stand', () => {
    const yours = GROUND.spots.filter((s) => s.yours);
    expect(yours.length).toBeGreaterThan(6);
    for (const s of yours) {
      const at = hideAt(s, -1);
      expect(off(keepOnWay(at), at)).toBeLessThan(0.3);
    }
  });

  it('is never too far a run from one rock of yours to the next in a stretch', () => {
    const at = GROUND.spots.filter((s) => s.yours).map((s) => alongAt(s.at));
    for (const [from, to] of [
      [9, 21],
      [46, 58.5],
      [92, 104],
    ]) {
      const here = at.filter((s) => s > from - 1.5 && s < to + 1.5).sort((a, b) => a - b);
      for (let i = 1; i < here.length; i++) expect(here[i] - here[i - 1]).toBeLessThan(13);
    }
  });

  it('stops a shot at a rock and lets one pass over it', () => {
    const s = GROUND.spots.find((x) => x.kind === 'low' && x.yours);
    if (!s) throw new Error('no low rock');
    const [a, b] = [hideAt(s, -1), hideAt(s, 1)];
    const at = (p: number[], up: number): V3 => [p[0], s.y + up, p[1]];
    expect(clear(at(a, 0.5), at(b, 0.5))).toBe(false);
    expect(clear(at(a, LOW + 0.5), at(b, LOW + 0.5))).toBe(true);
  });

  it('reaches as far as asked when nothing is in the way', () => {
    expect(reachOf([0, 900, 0], [0, 1, 0], 30)).toBe(30);
  });

  it('goes round a rock, not through it', () => {
    const r = GROUND.rocks[0];
    const s = GROUND.spots[0];
    const by = roundTo(hideAt(s, -1), hideAt(s, 1));
    expect(off(by, r.at)).toBeGreaterThan(r.half * 0.9);
  });

  it('leads through the gate and round the yard to the stair', () => {
    expect(WAY_LONG).toBeGreaterThan(PATH_LONG + 50);
    for (let s = PATH_LONG + 8; s < WAY_LONG - 2; s += 3) {
      expect(alongAt(onPath(s))).toBeCloseTo(s, 0);
      expect(off(keepOnWay(onPath(s), 0), onPath(s))).toBeLessThan(1.6);
    }
  });

  it('gets there from any hiding place of theirs to another, without going in circles', () => {
    const theirs = GROUND.spots.filter((s) => !s.yours && (s.kind === 'low' || s.kind === 'door'));
    for (const a of theirs)
      for (const b of theirs) {
        const to = hideAt(b, 1);
        let p = hideAt(a, 1);
        const far = off(p, to);
        if (far > 16) continue;
        let gone = 0;
        while (off(p, to) > 0.3 && gone < 40) {
          const by = roundTo(p, to);
          const k = Math.min(1, 0.12 / off(by, p));
          p = keepOnWay([p[0] + (by[0] - p[0]) * k, p[1] + (by[1] - p[1]) * k], 0.3);
          gone += 0.12;
        }
        expect(gone, `${a.id} to ${b.id}`).toBeLessThan(far * 2 + 4);
      }
  });

  it('has a window, a door and a roof in every shack', () => {
    for (const kind of ['window', 'door', 'roof'])
      expect(GROUND.spots.filter((s) => s.kind === kind)).toHaveLength(GROUND.shacks.length);
  });

  it('knows the Robot Mafia by name', () => {
    expect(TRIBE.all).toBe('the Robot Mafia');
  });
});
