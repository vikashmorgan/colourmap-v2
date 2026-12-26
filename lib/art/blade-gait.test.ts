import { describe, expect, it } from 'vitest';
import type { Vec2 } from './blade-duel';
import { dutyOf, Gait, type Going, runOf, strideOf } from './blade-gait';

const DT = 1 / 120;
const stand = (pos: Vec2): [Vec2, Vec2] => [
  [pos[0] + 0.15, pos[1] + 0.3],
  [pos[0] - 0.2, pos[1] - 0.3],
];
const at = (pos: Vec2, vel: Vec2, over: Partial<Going> = {}): Going => ({
  pos,
  vel,
  face: 0,
  size: 1.25,
  stand: stand(pos),
  free: true,
  ...over,
});

/** Goes at a steady pace, and looks at every step. */
function walk(vel: Vec2, secs: number, look: (g: Gait, pos: Vec2) => void, gait = new Gait()) {
  const pos: Vec2 = [0, 0];
  gait.set(at(pos, vel));
  for (let t = 0; t < secs; t += DT) {
    pos[0] += vel[0] * DT;
    pos[1] += vel[1] * DT;
    gait.step(at([...pos], vel), DT);
    if (t > 1) look(gait, [...pos]);
  }
  return { gait, pos };
}

describe('how a fighter walks', () => {
  it.each([
    ['a stroll', [0, 1.4]],
    ['a run', [0, 6.2]],
    ['sideways', [4, 0]],
    ['backward', [0, -3]],
  ] as [string, Vec2][])('never slides a foot that is down: %s', (_, vel) => {
    const was: (Vec2 | null)[] = [null, null];
    let stood = 0;
    walk(vel, 4, (g) => {
      g.feet.forEach((s, i) => {
        const last = was[i];
        if (s.down && last) {
          expect(Math.hypot(s.at[0] - last[0], s.at[1] - last[1])).toBeLessThan(1e-9);
          stood++;
        }
        was[i] = s.down ? [...s.at] : null;
      });
    });
    expect(stood).toBeGreaterThan(100);
  });

  it('keeps a foot on the floor in a walk, and leaves it in a run', () => {
    const down = (vel: Vec2) => {
      let least = 2;
      walk(vel, 4, (g) => {
        least = Math.min(least, g.feet.filter((s) => s.down).length);
      });
      return least;
    };
    expect(down([0, 1.4])).toBe(1);
    expect(down([0, 6.2])).toBe(0);
  });

  it('takes both feet along, one after the other, under the body', () => {
    const steps = [0, 0];
    const up = [false, false];
    const { gait, pos } = walk([0, 6.2], 4, (g, p) => {
      g.feet.forEach((s, i) => {
        if (!s.down && !up[i]) steps[i]++;
        up[i] = !s.down;
        expect(Math.abs(s.at[1] - p[1])).toBeLessThan(2.2);
      });
    });
    expect(steps[0]).toBeGreaterThan(3);
    expect(Math.abs(steps[0] - steps[1])).toBeLessThan(2);
    expect(pos[1]).toBeGreaterThan(20);
    // Leaning into it, an arm swinging.
    expect(gait.ride.lean).toBeGreaterThan(0.12);
    expect(gait.ride.on).toBeGreaterThan(0.95);
    expect(gait.ride.run).toBeGreaterThan(0.95);
  });

  it('turns hips and shoulders against each other', () => {
    let [hips, chest] = [0, 0];
    walk([0, 3], 4, ({ ride }) => {
      hips = Math.max(hips, ride.hips);
      chest = Math.max(chest, ride.chest);
      expect(ride.hips * ride.chest).toBeLessThanOrEqual(1e-6);
    });
    expect(hips).toBeGreaterThan(0.1);
    expect(chest).toBeGreaterThan(0.1);
  });

  it('turns the hips toward the way it goes, and less than all the way', () => {
    // Facing +z, +x is to its left.
    let left = 0;
    walk([4, 0], 3, ({ ride }) => {
      left += ride.hips;
    });
    expect(left).toBeLessThan(0);
    let back = 0;
    let n = 0;
    walk([0, -3], 3, ({ ride }) => {
      back += ride.hips;
      n++;
    });
    expect(Math.abs(back / n)).toBeLessThan(0.1);
  });

  it('comes to a stand where the body wants its feet', () => {
    const { gait, pos } = walk([0, 5], 3, () => {});
    for (let i = 0; i < 180; i++) gait.step(at(pos, [0, 0]), DT);
    const want = stand(pos);
    gait.feet.forEach((s, i) => {
      expect(s.down).toBe(true);
      expect(Math.hypot(s.at[0] - want[i][0], s.at[1] - want[i][1])).toBeLessThan(0.25);
    });
    expect(gait.ride.on).toBeLessThan(0.01);
  });

  it('steps round when it turns on the spot', () => {
    const g = new Gait();
    g.set(at([0, 0], [0, 0]));
    for (let i = 0; i < 120; i++) g.step(at([0, 0], [0, 0], { face: 1.6 }), DT);
    for (const s of g.feet) expect(Math.abs(s.yaw - 1.6)).toBeLessThan(0.65);
  });

  it.each([
    'cowboy',
    'loose',
    'strut',
    'prowl',
  ] as const)('has a manner of its own: a %s', (manner) => {
    const range = (m: typeof manner | null) => {
      const seen = { up: [9, -9], right: [9, -9], tilt: [9, -9], lift: [9, -9] };
      const g = new Gait();
      const pos: Vec2 = [0, 0];
      let slid = 0;
      let was: (Vec2 | null)[] = [null, null];
      for (let t = 0; t < 4; t += DT) {
        pos[1] += 2 * DT;
        g.step(at([...pos], [0, 2], { manner: m }), DT);
        if (t < 1.5) continue;
        const now = { up: g.ride.up, right: g.ride.right, tilt: g.ride.tilt, lift: g.feet[0].lift };
        for (const k of ['up', 'right', 'tilt', 'lift'] as const)
          seen[k] = [Math.min(seen[k][0], now[k]), Math.max(seen[k][1], now[k])];
        g.feet.forEach((s, i) => {
          const w = was[i];
          if (s.down && w) slid = Math.max(slid, Math.hypot(s.at[0] - w[0], s.at[1] - w[1]));
        });
        was = g.feet.map((s) => (s.down ? [...s.at] : null));
      }
      const far = (k: keyof typeof seen) => seen[k][1] - seen[k][0];
      return { up: far('up'), right: far('right'), tilt: far('tilt'), lift: far('lift'), slid, g };
    };
    const plain = range(null);
    const own = range(manner);
    for (const k of ['up', 'right', 'tilt', 'lift'] as const)
      expect(own[k]).toBeGreaterThan(plain[k] * 1.1 + 0.005);
    // Only the cowboy goes bow-legged, and nobody is as loose in the neck as the loose one.
    expect(own.g.ride.bow > 0.5).toBe(manner === 'cowboy');
    expect(own.tilt > 0.5).toBe(manner === 'loose');
    // However it moves, a foot that is down stays put.
    expect(own.slid).toBeLessThan(1e-9);
    expect(own.g.ride.rounds).toBeGreaterThan(2);
    expect(plain.g.ride.funk).toBe(0);
    // Somebody comes near: it is gone in a moment.
    for (let i = 0; i < 60; i++) own.g.step(at([0, 8], [0, 2], { manner: null }), DT);
    expect(own.g.ride.funk).toBeLessThan(0.02);
  });

  it('sets the feet across each other in a prowl', () => {
    const apart = (manner: 'strut' | 'prowl') => {
      const g = new Gait();
      let sum = 0;
      const pos: Vec2 = [0, 0];
      for (let t = 0; t < 4; t += DT) {
        pos[1] += 2 * DT;
        g.step(at([...pos], [0, 2], { manner }), DT);
        // Facing +z, +x is to the left.
        if (t > 2) sum += g.feet[0].at[0] - g.feet[1].at[0];
      }
      return sum;
    };
    expect(apart('strut')).toBeGreaterThan(0);
    expect(apart('prowl')).toBeLessThan(0);
  });

  it('goes farther and quicker with each step the faster it is', () => {
    expect(strideOf(6)).toBeGreaterThan(strideOf(1.5) * 2);
    expect(strideOf(6) / 6).toBeLessThan(strideOf(1.5) / 1.5);
    expect(runOf(1.4)).toBe(0);
    expect(runOf(6.2)).toBe(1);
    expect(dutyOf(0)).toBeGreaterThan(0.5);
    expect(dutyOf(1)).toBeLessThan(0.5);
  });
});
