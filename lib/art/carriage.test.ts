import { describe, expect, it } from 'vitest';
import { carriage } from './carriage';

const BEATS = Array.from({ length: 40 }, (_, i) => (i / 40) * Math.PI * 2);
/** The shoulders as they stand in the world: the hips' turn and the chest's on it. */
const shoulders = (c: ReturnType<typeof carriage>, axis: 1 | 2) => c.hips[axis] + c.chest[axis];

describe('carriage', () => {
  it('goes over the leg that stands, that hip up and that shoulder down', () => {
    // The left foot is under the body at about 0.2, the right one half a round later.
    for (const [beat, side] of [
      [0.2, 1],
      [0.2 + Math.PI, -1],
    ]) {
      const c = carriage(beat, 1, 0, 0);
      expect(Math.sign(c.shift)).toBe(side);
      expect(Math.sign(c.hips[2])).toBe(side);
      expect(Math.sign(shoulders(c, 2))).toBe(-side);
    }
  });

  it('swings each arm against its own leg, the shoulders with it', () => {
    // At −π/2 the left foot is furthest in front.
    const c = carriage(-Math.PI / 2, 1, 0, 0);
    expect(c.hips[1]).toBeLessThan(0);
    expect(shoulders(c, 1)).toBeGreaterThan(0);
    expect(c.arms[0].swing).toBeGreaterThan(0.2);
    expect(c.arms[1].swing).toBeLessThan(-0.2);
    // The arm in front bends more.
    expect(c.arms[1].elbow).toBeLessThan(c.arms[0].elbow);
  });

  it('keeps the head calm: it turns far less in the world than the shoulders', () => {
    const most = (f: (c: ReturnType<typeof carriage>) => number) =>
      Math.max(...BEATS.map((b) => Math.abs(f(carriage(b, 1, 0, 0)))));
    for (const axis of [1, 2] as const) {
      const head = most((c) => shoulders(c, axis) + c.head[axis]);
      expect(head).toBeLessThan(0.3 * most((c) => shoulders(c, axis)));
    }
  });

  it('stays subtle: the hips never tilt or turn more than about ten degrees', () => {
    for (const beat of BEATS)
      for (const v of carriage(beat, 1, 0, 0, { sway: 1.3 }).hips)
        expect(Math.abs(v)).toBeLessThan(0.18);
  });

  it('rests on one leg when it stands, hips and shoulders against each other', () => {
    for (const on of [1, -1]) {
      const c = carriage(0, 0, 3, on);
      expect(Math.sign(c.shift)).toBe(on);
      expect(Math.sign(c.hips[2])).toBe(on);
      expect(Math.sign(shoulders(c, 2))).toBe(-on);
    }
    expect(carriage(0, 0, 3, 0).shift).toBeCloseTo(0);
  });

  it('is stiff at sway 0, and two of them apart in time do not look round together', () => {
    const c = carriage(1, 1, 2, 0, { sway: 0 });
    expect(c.shift).toBeCloseTo(0);
    expect(c.hips[2]).toBeCloseTo(0);
    expect(shoulders(c, 1)).toBeCloseTo(0);
    const look = (late: number) => carriage(0, 0, 2, 1, { late }).head[1];
    expect(Math.abs(look(0) - look(5))).toBeGreaterThan(0.02);
  });

  it('drives bent arms back and forth when it runs, further in a sprint', () => {
    const reach = (run: number, sprint: number) => {
      const swings = BEATS.map((b) => carriage(b, 1, 0, 0, {}, { run, sprint }).arms[0].swing);
      return Math.max(...swings) - Math.min(...swings);
    };
    expect(reach(1, 0)).toBeGreaterThan(reach(0, 0) * 1.3);
    expect(reach(1, 1)).toBeGreaterThan(reach(1, 0) * 1.4);
    for (const beat of BEATS)
      for (const { elbow } of carriage(beat, 1, 0, 0, {}, { run: 1, sprint: 1 }).arms) {
        expect(elbow).toBeLessThan(-1);
        expect(elbow).toBeGreaterThan(-1.9);
      }
  });

  it('leans into a sprint, the head ahead of it and still a little down', () => {
    const lean = (sprint: number) => {
      const c = carriage(0.2, 1, 0, 0, {}, { brisk: 1, run: 1, sprint });
      const body = c.hips[0] + c.chest[0];
      return { body, face: body + c.head[0] };
    };
    expect(lean(1).body).toBeGreaterThan(lean(0).body + 0.1);
    expect(lean(1).body).toBeGreaterThan(0.4);
    expect(lean(1).body).toBeLessThan(0.7);
    expect(lean(1).face).toBeGreaterThan(lean(0).face);
    expect(lean(1).face).toBeLessThan(0.25);
  });
});
