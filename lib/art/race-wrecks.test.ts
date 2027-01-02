import { describe, expect, it } from 'vitest';
import { LONG, START_S } from './gang-race';
import {
  GIANT,
  hip,
  IRON_RINGS,
  jaw,
  joint,
  RIBS,
  ribLine,
  skull,
  throughRing,
} from './race-wrecks';

describe('the iron rings', () => {
  it('stand one after the other, each broken, each wide enough for the whole field', () => {
    let was = START_S;
    for (const { s, r, gap, up } of IRON_RINGS) {
      expect(s).toBeGreaterThan(was);
      was = s;
      expect(gap[1]).toBeGreaterThan(gap[0]);
      // How wide it is where you ride.
      expect(Math.sqrt(r * r - up * up)).toBeGreaterThan(10);
    }
    expect(was).toBeLessThan(LONG);
  });

  it('knows when you went through one, and when beside it', () => {
    const [{ s, r }] = IRON_RINGS;
    expect(throughRing(s - 1, s + 1, 3)).toBe(IRON_RINGS[0]);
    expect(throughRing(s - 1, s + 1, r + 2)).toBeNull();
    expect(throughRing(s + 1, s + 3, 0)).toBeNull();
    expect(throughRing(s - 3, s - 1, 0)).toBeNull();
  });
});

describe('the giant', () => {
  it('lies along the way from its skull to its tail, clear of the rings', () => {
    const { skull: head, neck, ribs, hips, tail } = GIANT;
    expect([head, neck, ...ribs, hips, tail]).toEqual(
      [head, neck, ...ribs, hips, tail].toSorted((a, b) => a - b),
    );
    for (const { s } of IRON_RINGS) expect(s < head - 40 || s > tail + 40).toBe(true);
  });

  it('has ribs you ride under, that come down into the sand on both sides', () => {
    for (const pair of RIBS) {
      const line = ribLine(pair);
      expect(line[0][1]).toBeCloseTo(pair.high);
      expect(line.at(-1)?.[1]).toBeCloseTo(-4);
      // Over your head in the middle, and far out where a bike is.
      for (const [out, y] of line) if (y < 5) expect(out).toBeGreaterThan(9);
      expect(pair.high).toBeGreaterThan(10);
    }
    expect(RIBS.some(({ left }) => Math.min(...left) < 1)).toBe(true);
  });

  it('has three round eyes, a snout, and a mouth that is hollow', () => {
    expect(skull(0, 3.5, 1.7)).toBeLessThan(0);
    expect(skull(0, 3, 7)).toBeLessThan(0);
    for (const eye of [
      [1.95, 3.65, 2.8],
      [-1.95, 3.65, 2.8],
      [0, 5.1, 2.7],
      [0, 1.4, 3],
    ] as const)
      expect(skull(eye[0], eye[1], eye[2])).toBeGreaterThan(0);
  });

  it('has a jaw, a backbone and hips of its own, the same on both sides', () => {
    expect(jaw(2.05, 0.1, 0.5)).toBeLessThan(0);
    expect(jaw(0, 0, 3)).toBeGreaterThan(0);
    expect(joint(0, 0, 0)).toBeLessThan(0);
    expect(joint(0, 2.4, -0.4)).toBeLessThan(0);
    for (const bone of [jaw, joint, skull]) expect(bone(1.1, 0.4, 0.6)).toBe(bone(-1.1, 0.4, 0.6));
    // Where the leg sat there is a hole.
    expect(hip(-0.35, -0.25, 0)).toBeGreaterThan(0);
    expect(hip(-0.3, 1.2, 0)).toBeLessThan(0);
  });
});
