import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { alongRoad, SIGNS, SWITCHES } from '@/lib/art/red-lamp';
import { roadside, Sheet, Switches, stationKey } from './red-lamp-road';

const box = (o: THREE.Object3D) => {
  o.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(o, true);
};

describe('along the old road', () => {
  it('has a sign for each of its words, beside the road, on the sand there', () => {
    const g = roadside(() => 5);
    const faces = g.children.filter((o) => o.name === 'sign');
    expect(faces).toHaveLength(SIGNS.length);
    faces.forEach((f, i) => {
      const at = box(f).getCenter(new THREE.Vector3());
      const { ahead, left } = alongRoad([at.x, at.z]);
      expect(ahead).toBeCloseTo(SIGNS[i].ahead, 0);
      expect(left * Math.sign(SIGNS[i].left)).toBeGreaterThan(5);
      expect(at.y).toBeGreaterThan(6);
    });
  });

  it('has a switch box where each switch is, and its lever goes over once it is on', () => {
    const s = new Switches(() => 0);
    expect(s.group.children).toHaveLength(SWITCHES.length);
    s.group.children.forEach((b, i) => {
      expect(b.position.x).toBeCloseTo(SWITCHES[i].at[0]);
      expect(b.position.z).toBeCloseTo(SWITCHES[i].at[1]);
    });
    const lever = (i: number) => s.group.children[i].children[1].rotation.x;
    s.update(0, 1);
    const off = lever(0);
    for (let i = 0; i < 60; i++) s.update(1, 0.05);
    expect(Math.abs(lever(0) - off)).toBeGreaterThan(1.5);
    expect(lever(1)).toBeCloseTo(off);
  });

  it('makes a key that fits in a hand', () => {
    const size = box(stationKey()).getSize(new THREE.Vector3());
    expect(size.y).toBeGreaterThan(0.1);
    expect(size.y).toBeLessThan(0.5);
  });

  it('has the sheet over the bike, and then in a heap behind it', () => {
    const s = new Sheet();
    const over = box(s.mesh);
    expect(over.max.y).toBeGreaterThan(1);
    s.slide(1);
    s.mesh.geometry.computeBoundingBox();
    const gone = box(s.mesh);
    expect(gone.max.y).toBeLessThan(0.6);
    expect(gone.max.z).toBeLessThan(0);
  });
});
