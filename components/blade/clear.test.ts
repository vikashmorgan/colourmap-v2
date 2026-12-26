import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type Ball, Clear } from './clear';

const DT = 1 / 60;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const head: Ball = { at: v(0, 1, 0), r: 0.25 };

/** How near the light of a blade comes to a ball. */
function gap(at: THREE.Vector3, dir: THREE.Vector3, from: number, to: number, b: Ball) {
  const s = Math.max(from, Math.min(to, b.at.clone().sub(at).dot(dir)));
  return at.clone().addScaledVector(dir, s).distanceTo(b.at);
}

describe('a blade kept out of heads', () => {
  it('is left alone while it is clear of them', () => {
    const [at, dir] = [v(0.6, 0.5, 0), v(0, 1, 0)];
    new Clear().step(at, dir, 0, 1.2, [head], DT);
    expect(at).toEqual(v(0.6, 0.5, 0));
    expect(dir).toEqual(v(0, 1, 0));
  });

  it('is moved aside until it runs past, near the fist and far out along it', () => {
    for (const [at, dir] of [
      [v(0.1, 0.8, 0), v(0, 1, 0)],
      [v(0.1, 1, -0.9), v(0, 0, 1)],
    ]) {
      new Clear().step(at, dir, 0, 1.2, [head], DT);
      expect(gap(at, dir, 0, 1.2, head)).toBeGreaterThan(head.r - 0.02);
      expect(dir.length()).toBeCloseTo(1);
    }
  });

  it('keeps the second blade, the other way from the fists, out too', () => {
    const [at, dir] = [v(0.1, 1, 0.8), v(0, 0, 1)];
    new Clear().step(at, dir, -1.4, 0, [head], DT);
    expect(gap(at, dir, -1.4, 0, head)).toBeGreaterThan(head.r - 0.02);
  });

  it('goes round a head as its swing crosses to the other side, and never jumps', () => {
    const c = new Clear();
    let was: THREE.Vector3 | null = null;
    for (let i = 0; i <= 90; i++) {
      const [at, dir] = [v(0.45 - i * 0.01, 1, -0.9), v(0, 0, 1)];
      c.step(at, dir, 0, 1.3, [head], DT);
      const near = at.clone().addScaledVector(dir, 0.9);
      if (was) expect(near.distanceTo(was)).toBeLessThan(0.16);
      if (Math.abs(0.45 - i * 0.01) < 0.2)
        expect(gap(at, dir, 0, 1.3, head)).toBeGreaterThan(head.r - 0.03);
      was = near;
    }
    expect(was?.x).toBeLessThan(-0.4);
  });
});
