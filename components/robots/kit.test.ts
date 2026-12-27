import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ball, V } from '@/components/dali/solids';
import { above, ahead, beside, cog, lamp, meet, shop, turned, turning } from './kit';
import { TONES } from './tones';

const p = shop(null, false);

describe('the kit', () => {
  it('finds the skin of a solid from in front, above and beside', () => {
    const f = ball([0, 0, 0], 0.1);
    expect(ahead(f, 0, 0)).toBeCloseTo(0.1, 3);
    expect(above(f, 0, 0)).toBeCloseTo(0.1, 3);
    expect(beside(f, -1, 0.06, 0)).toBeCloseTo(0.08, 3);
  });

  it('says so when it misses', () => {
    expect(meet(ball([0, 0, 0], 0.1), V(1, 0, 1), V(0, 0, -1))).toBeNull();
  });

  it('gives the same paint for the same colour', () => {
    expect(p.worn('#abc', true)).toBe(p.worn('#abc', true));
    expect(p.worn('#abc', true)).not.toBe(p.worn('#abc', false));
  });

  it('keeps a turned corner sharp and a turned curve smooth', () => {
    const g = new THREE.Group();
    const n = (line: [number, number][]) =>
      turned({ p }, g, line, p.black()).geometry.attributes.position.count;
    const sharp = n([
      [0.1, 0],
      [0.1, 0.1],
      [0, 0.1],
    ]);
    const soft = n([
      [0.1, 0],
      [0.1, 0.1],
      [0.098, 0.2],
    ]);
    expect(sharp).toBeGreaterThan(soft);
  });

  it('cuts a gear no wider than its teeth', () => {
    const o = cog({ p }, new THREE.Group(), 0.05, 20, 0.01, p.black());
    const size = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
    expect(size.x).toBeGreaterThan(0.1);
    expect(size.x).toBeLessThan(0.115);
  });

  it('marks what turns, and lights a lamp only for a robot that has a light', () => {
    expect(turning(new THREE.Group(), 2).userData).toMatchObject({ moving: true, spin: 2 });
    const g = new THREE.Group();
    expect(lamp({ p, g, t: TONES.mafia })).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect(lamp({ p, g, t: TONES.pirate })).not.toBeInstanceOf(THREE.MeshBasicMaterial);
  });
});
