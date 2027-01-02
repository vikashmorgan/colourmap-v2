import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BIG, DOMES, familyAt, GARDEN } from '@/lib/art/sky-compound';
import { bubble, MANY } from '@/lib/art/sky-language';
import { apart, Garden, roofLights, rounder } from './garden';

/** From the middle of the dome to bubble `i` of a family. */
function toward(family: number, i: number, t: number): THREE.Ray {
  const { at, yaw } = familyAt(family);
  const b = bubble(family, i, t).at.map((v) => v * GARDEN.big);
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const d = DOMES[BIG];
  const eye = new THREE.Vector3(d.x, 1.9, d.z);
  const to = new THREE.Vector3(
    at[0] + b[0] * c + b[2] * s,
    GARDEN.y + b[1],
    at[1] - b[0] * s + b[2] * c,
  );
  return new THREE.Ray(eye, to.sub(eye).normalize());
}

describe('the big dome', () => {
  it('lights what you touch, and lets it go again', () => {
    const g = new Garden();
    g.update(1, 0.1, null);
    for (const [family, i] of [
      [0, 4],
      [1, 30],
      [3, 20],
    ]) {
      expect(g.tap(toward(family, i, 1), 1)).toBe(true);
      expect(g.chosen.has(family * MANY + i)).toBe(true);
    }
    expect(g.tap(toward(0, 4, 1), 1)).toBe(true);
    expect(g.chosen.size).toBe(2);
    expect(g.tap(new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0)), 1)).toBe(false);
    g.update(1.5, 0.1, toward(0, 4, 1), 0);
    g.dispose();
  });
  it('goes from tiles to bubbles by the dial, its middle as it is made', () => {
    for (const own of [0, 1]) {
      expect(rounder(own, 0)).toBe(0);
      expect(rounder(own, 0.5)).toBe(own);
      expect(rounder(own, 1)).toBe(1);
    }
  });
  it('counts round the ring the short way', () => {
    expect(apart(0, 7)).toBe(1);
    expect(apart(2, 6)).toBe(4);
    expect(apart(1, -0.5)).toBe(1.5);
  });
  it('has its lights under every roof', () => {
    DOMES.forEach((d, nr) => {
      for (const { at } of roofLights(nr, 3)) {
        expect(Math.hypot(at[0] - d.x, at[2] - d.z)).toBeLessThan(d.r);
        expect(at[1]).toBeGreaterThan(1.5);
      }
    });
  });
});
