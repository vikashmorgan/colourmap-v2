import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { Streaks } from './light';
import { Cuts, RedFloor } from './signs';

describe('the red floor', () => {
  it('comes up under a red blow, as wide as it reaches, and goes when it is over', () => {
    const f = new RedFloor();
    expect(f.mesh.visible).toBe(false);
    f.show({ x: 2, z: -3, r: 4, u: 0.5 }, 0.1);
    expect(f.mesh.visible).toBe(true);
    expect(f.mesh.position.x).toBe(2);
    expect(f.mesh.position.z).toBe(-3);
    expect(f.mesh.scale.x).toBe(4);
    for (let i = 0; i < 60; i++) f.show(null, 1 / 60);
    expect(f.mesh.visible).toBe(false);
  });
});

describe('cuts of light', () => {
  const into = () => ({ add: vi.fn() });
  it('wait their turn, open from the middle, and thin away', () => {
    const c = new Cuts();
    const at = new THREE.Vector3(0, 1, 0);
    c.add(at, new THREE.Vector3(2, 0, 0), 3, new THREE.Color(1, 1, 1), { life: 0.5, delay: 0.1 });
    const s = into();
    c.draw(0.05, s as unknown as Streaks);
    expect(s.add).not.toHaveBeenCalled();
    c.draw(0.08, s as unknown as Streaks);
    c.draw(0.3, s as unknown as Streaks);
    const long = s.add.mock.calls.map(([a, b]) => a.distanceTo(b));
    expect(long[1]).toBeGreaterThan(long[0]);
    expect(long[1]).toBeCloseTo(6);
    expect(s.add.mock.calls[1][2]).toBeLessThan(s.add.mock.calls[0][2]);
    c.draw(0.3, s as unknown as Streaks);
    expect(c.count).toBe(0);
  });

  it('cross in a star square to the eye', () => {
    const c = new Cuts();
    c.star(new THREE.Vector3(), new THREE.Vector3(0, 0, 5), 1, new THREE.Color(1, 1, 1));
    const s = into();
    c.draw(0.1, s as unknown as Streaks);
    expect(s.add).toHaveBeenCalledTimes(2);
    for (const [a, b] of s.add.mock.calls) expect(b.clone().sub(a).z).toBeCloseTo(0);
  });
});
