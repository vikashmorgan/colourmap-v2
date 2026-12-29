import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Sand } from './sand';

const at = new THREE.Vector3(0, 0, 0);
const places = (s: Sand) => {
  const p = s.points.geometry.getAttribute('position');
  return Array.from({ length: s.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]);
};

describe('sand', () => {
  it('runs out on every side, stays over the floor, and is gone again', () => {
    const s = new Sand(400, 1, () => 0.5);
    s.pulse(at, 200);
    for (let i = 0; i < 24; i++) s.update(1 / 60);
    const all = places(s);
    expect(all).toHaveLength(200);
    for (const [x, , z] of [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
    ])
      expect(all.some((p) => p[0] * x + p[2] * z > 2)).toBe(true);
    expect(all.every((p) => p[1] > 0)).toBe(true);
    for (let i = 0; i < 180; i++) s.update(1 / 60);
    expect(s.count).toBe(0);
  });

  it('leaves the hand the way it is thrown', () => {
    const s = new Sand(400);
    s.handful(new THREE.Vector3(0, 1.5, 0), new THREE.Vector3(0, 0, -1), 100);
    for (let i = 0; i < 12; i++) s.update(1 / 60);
    expect(places(s).every((p) => p[2] < 0)).toBe(true);
  });

  it('hangs about a head, and never holds more than it may', () => {
    const s = new Sand(30);
    for (let i = 0; i < 90; i++) s.hang(new THREE.Vector3(3, 2, 3));
    s.update(0.01);
    expect(s.count).toBe(30);
    for (const p of places(s)) expect(Math.hypot(p[0] - 3, p[2] - 3)).toBeLessThan(0.6);
  });
});
