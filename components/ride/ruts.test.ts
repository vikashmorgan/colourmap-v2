import { describe, expect, it } from 'vitest';
import { Ruts } from './ruts';

const sand = (x: number, z: number) => 0.2 * x - 0.1 * z;
const ride = (r: Ruts, who: string, from: number, to: number, deep = 1) => {
  for (let z = from; z <= to; z += 0.7) r.go(who, 0, z, deep);
};

describe('the tracks of a hover bike', () => {
  it('is one ribbon behind a rider, just over the sand, each piece on where the last ended', () => {
    const r = new Ruts(50, sand);
    ride(r, 'you', 0, 20);
    expect(r.left).toBeGreaterThan(9);
    const { position: p, aAt } = r.mesh.geometry.attributes;
    for (let i = 0; i < r.left * 8; i++) {
      const over = p.getY(i) - sand(p.getX(i), p.getZ(i));
      expect(over).toBeGreaterThan(0);
      expect(over).toBeLessThan(0.1);
    }
    for (let k = 0; k < 4; k++) {
      expect(p.getZ(4 + k)).toBeCloseTo(p.getZ(8 + k));
      expect(aAt.getY(4 + k)).toBeCloseTo(aAt.getY(8 + k));
    }
    r.dispose();
  });

  it('ends where he flies, jumps or comes to rock, and begins again after it', () => {
    const r = new Ruts(50, (x, z) => (z > 30 && z < 36 ? null : sand(x, z)));
    ride(r, 'you', 0, 10);
    const one = r.left;
    ride(r, 'you', 10, 20, 0);
    expect(r.left).toBe(one);
    r.go('you', 0, 60, 1);
    expect(r.left).toBe(one);
    ride(r, 'hammer', 30.5, 35);
    expect(r.left).toBe(one);
    ride(r, 'hammer', 36.5, 44);
    expect(r.left).toBeGreaterThan(one);
    r.dispose();
  });

  it('keeps every rider’s own, and gives the oldest pieces to new ones', () => {
    const r = new Ruts(8, sand);
    for (let z = 0; z < 30; z += 1) {
      r.go('a', -20, z, 1);
      r.go('b', 20, z, 1);
    }
    r.update(0.5);
    expect(r.mesh.material.uniforms.uTime.value).toBe(0.5);
    expect(r.left).toBeGreaterThan(8);
    const p = r.mesh.geometry.attributes.position;
    for (let i = 0; i < 8; i++) {
      const xs = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => p.getX(i * 8 + k));
      // No piece goes across from one to the other.
      expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(5);
      expect(p.getZ(i * 8)).toBeGreaterThan(15);
    }
    r.dispose();
  });
});
