import { describe, expect, it } from 'vitest';
import { Footfall, type Footstep } from './footfall';

const DT = 1 / 60;
const hill = (x: number, z: number) => 0.2 * x + 0.1 * Math.sin(z);

/** Walks along +z, and gives every step with where the body was then. */
function walk(
  speed: number,
  seconds: number,
  each?: (f: Footfall, z: number) => void,
  floor = hill,
) {
  const f = new Footfall(1.1, 0.15);
  const steps: (Footstep & { body: number })[] = [];
  for (let t = 0; t < seconds; t += DT) {
    const z = speed * t;
    for (const s of f.go(0, z, 0, DT, floor)) steps.push({ ...s, body: z });
    each?.(f, z);
  }
  return { f, steps };
}

describe('footfall', () => {
  it('keeps a foot that is down on one place of the ground', () => {
    for (const speed of [0.6, 2, 6]) {
      const was: (string | null)[] = [null, null];
      walk(speed, 6, (f) =>
        f.feet.forEach((foot, i) => {
          const at = foot.at.join();
          if (foot.down && was[i]) expect(at).toBe(was[i]);
          if (foot.down) expect(foot.at[1]).toBeCloseTo(hill(foot.at[0], foot.at[2]), 6);
          was[i] = foot.down ? at : null;
        }),
      );
    }
  });

  it('steps left and right in turn, each foot on its own side', () => {
    const { steps } = walk(2, 6);
    const land = steps.filter((s) => s.kind === 'land');
    expect(land.length).toBeGreaterThan(8);
    land.forEach((s, i) => {
      if (i) expect(s.foot).toBe(1 - land[i - 1].foot);
      expect(s.at[0]).toBeCloseTo(s.foot === 0 ? 0.15 : -0.15, 3);
    });
  });

  it('lands ahead of the body and leaves behind it, within reach of the leg', () => {
    for (const speed of [1, 2, 6]) {
      const { steps } = walk(speed, 6);
      for (const s of steps.slice(4)) {
        const ahead = (s.at[2] - s.body) * (s.kind === 'land' ? 1 : -1);
        expect(ahead, `${speed} ${s.kind}`).toBeGreaterThan(0.15);
        expect(ahead, `${speed} ${s.kind}`).toBeLessThan(0.8);
      }
    }
  });

  it('never moves a foot by more than its swing in a frame, setting off and stopping too', () => {
    const f = new Footfall(1.1, 0.15);
    let z = 0;
    let was: number[][] | null = null;
    for (let t = 0; t < 6; t += DT) {
      if (t > 1 && t < 3.3) z += 2 * DT;
      f.go(0, z, 0, DT, hill);
      f.feet.forEach((foot, i) => {
        const w = was?.[i];
        if (w) expect(Math.hypot(foot.at[0] - w[0], foot.at[2] - w[2])).toBeLessThan(0.17);
      });
      was = f.feet.map((foot) => [...foot.at]);
    }
    expect(f.pace).toBeLessThan(0.01);
    for (const foot of f.feet) {
      expect(foot.down).toBe(true);
      expect(foot.pitch).toBeCloseTo(0, 2);
    }
    // It has come to rest on one foot under it, the other loose, a little in front, toes out.
    const loose = f.loose as 0 | 1;
    const [free, firm] = [f.feet[loose], f.feet[1 - loose]];
    expect(Math.abs(firm.at[2] - z)).toBeLessThan(0.11);
    expect(free.at[2] - z).toBeGreaterThan(0.08);
    expect(free.at[2] - z).toBeLessThan(0.25);
    expect(Math.abs(free.yaw)).toBeGreaterThan(0.2);
    expect(Math.sign(free.yaw)).toBe(loose === 0 ? 1 : -1);
  });

  it('has no loose foot while it walks, or where it was only put down', () => {
    const f = new Footfall(1.1, 0.15);
    f.go(0, 0, 0, DT, () => 0);
    expect(f.loose).toBeNull();
    for (let t = 0; t < 1; t += DT) f.go(0, t * 2, 0, DT, () => 0);
    expect(f.loose).toBeNull();
  });

  it('turns on the spot with small steps', () => {
    const f = new Footfall(1.1, 0.15);
    for (let t = 0; t < 4; t += DT) f.go(0, 0, Math.min(2, t), DT, () => 0);
    for (const foot of f.feet) expect(Math.abs(foot.yaw - 2)).toBeLessThan(0.45);
  });

  it('stands at once in a new place', () => {
    const f = new Footfall(1.1, 0.15);
    f.go(0, 0, 0, DT, () => 0);
    expect(f.go(50, 50, 0, DT, () => 3)).toEqual([]);
    for (const foot of f.feet) expect(foot.at[1]).toBe(3);
  });

  it('tilts with the slope', () => {
    const f = new Footfall(1.1, 0.15);
    f.stand(0, 0, 0, (x) => 0.5 * x);
    expect(f.feet[0].up[0]).toBeLessThan(-0.3);
  });
});
