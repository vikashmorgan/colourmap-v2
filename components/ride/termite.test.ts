import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Foe } from '@/lib/art/lizard-ride';
import { buildNest, buildTermite } from './termite';

const foe = (o: Partial<Foe>): Foe => ({
  id: 3,
  kind: 'mason',
  pos: [900, -400],
  y: 5,
  hp: 4,
  yaw: 0,
  state: 'run',
  since: 0,
  side: 1,
  turnAt: 9,
  push: [0, 0],
  hurt: 0,
  ...o,
});
const middle = (o: THREE.Object3D) => {
  o.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
};

describe('a termite on the dunes', () => {
  it('stands where the rules have it, on the slope, and rises as it springs', () => {
    const v = buildTermite('mason', null, 0);
    const floor = (x: number) => 5 + (x - 900) * 0.3;
    for (let i = 0; i < 20; i++) v.update(i / 60, foe({}), floor, 1 / 60);
    const at = middle(v.group);
    expect(Math.hypot(at.x - 900, at.z + 400)).toBeLessThan(2.5);
    expect(at.y).toBeGreaterThan(5);
    // Its own up leans away from the climb.
    expect(new THREE.Vector3(0, 1, 0).applyQuaternion(v.group.quaternion).x).toBeLessThan(-0.2);
    v.update(1, foe({ state: 'leap', since: 0.6, y: 8 }), floor, 1 / 60);
    expect(middle(v.group).y).toBeGreaterThan(at.y + 1.5);
    v.dispose();
  });
});

describe('a mound on the dunes', () => {
  it('stands taller than the lizard and dims once it is empty', () => {
    const v = buildNest();
    const flat = () => 5;
    v.update(0, foe({ kind: 'nest', brood: ['mason'] }), flat, 0);
    v.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(v.group.children[0]);
    expect(box.max.y).toBeGreaterThan(11);
    const glow = (v.group.children[1] as THREE.Sprite).material;
    const lit = glow.opacity;
    v.update(0, foe({ kind: 'nest', brood: [] }), flat, 0);
    expect(glow.opacity).toBeLessThan(lit);
    v.dispose();
  });
});
