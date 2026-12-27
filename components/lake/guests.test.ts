import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BOATS, boatAt } from '@/lib/art/jack-lake';
import { Boats, Guest } from './guests';
import { skin } from './kit';

const mat = skin(null, false);

describe('the robots at the party', () => {
  it('wear three kinds of head over a coat to the floor, about 3 m tall', () => {
    const sizes = [0, 1, 2].map((nr) => {
      const g = new Guest(nr, mat, false);
      const b = new THREE.Box3().setFromObject(g.group);
      expect(b.min.y).toBeGreaterThan(-0.1);
      expect(b.min.y).toBeLessThan(0.15);
      expect(b.max.y).toBeGreaterThan(2.6);
      expect(b.max.y).toBeLessThan(4);
      return b.max.y;
    });
    expect(new Set(sizes.map((s) => s.toFixed(2))).size).toBe(3);
  });

  it('turn their heads to you, not further than a neck goes', () => {
    const g = new Guest(1, mat, false);
    for (let i = 0; i < 60; i++) g.update(i / 10, 3, 0.1);
    expect(g.group.children[1].rotation.y).toBeCloseTo(1.1, 1);
  });
});

describe('the lamp boats', () => {
  it('go their round on the water with their guests in them', () => {
    const b = new Boats(BOATS, mat, false);
    b.update(0, 0.1);
    b.update(20, 0.1);
    const at = boatAt(BOATS[0], 20);
    expect(b.group.children).toHaveLength(BOATS.length);
    expect(b.group.children[0].position.x).toBeCloseTo(at.x);
    expect(b.group.children[0].position.z).toBeCloseTo(at.z);
    let people = 0;
    b.group.traverse((o) => {
      if (o instanceof THREE.SkinnedMesh) people++;
    });
    expect(people).toBe(BOATS.flatMap((x) => x.guests).filter((g) => g !== 'robot').length);
  });
});
