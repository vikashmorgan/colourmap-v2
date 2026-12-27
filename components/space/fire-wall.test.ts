import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { fireWall, ringPath } from './fire-wall';

const of = (m: THREE.Mesh) => (m.material as THREE.ShaderMaterial).uniforms;
const feet = (m: THREE.Mesh) => m.geometry.getAttribute('aFoot') as THREE.BufferAttribute;

describe('fireWall', () => {
  it('closes a ring: its last foot stands on its first', () => {
    const { mesh } = fireWall(ringPath(24), { high: 3, closed: true });
    const p = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const last = p.count - 1;
    expect(p.getX(last)).toBeCloseTo(p.getX(0));
    expect(p.getZ(last)).toBeCloseTo(p.getZ(0));
    // All the way round, a little less than the circle through its points.
    expect(feet(mesh).getX(last)).toBeGreaterThan(2 * Math.PI * 24 * 0.99);
  });

  it('burns as high as asked at every place, with gaps where that is nothing', () => {
    const { mesh } = fireWall(ringPath(10, 0, 40), {
      high: (u) => (u < 0.5 ? 6 : 0),
      closed: true,
    });
    const f = feet(mesh);
    expect(f.getY(2)).toBe(6);
    expect(f.getY(60)).toBe(0);
    expect(of(mesh).uHigh.value).toBe(6);
  });

  it('runs along an open line, and burns harder and lower when told to', () => {
    const w = fireWall(
      [
        [0, 0, 0],
        [14, 0, 0],
      ],
      { high: 3 },
    );
    const u = of(w.mesh);
    expect(u.uRun.value).toBe(14);
    w.run(0.5);
    w.burn(1.6);
    w.up(0.25);
    expect([u.uRun.value, u.uHard.value, u.uUp.value]).toEqual([7, 1.6, 0.25]);
  });

  it('has no head left once a ring is all alight', () => {
    const w = fireWall(ringPath(5), { high: 1, closed: true });
    const whole = of(w.mesh).uRun.value;
    w.run(0.5);
    expect(of(w.mesh).uRun.value).toBeLessThan(whole / 2);
    w.run(1);
    expect(of(w.mesh).uRun.value).toBe(whole);
  });
});
