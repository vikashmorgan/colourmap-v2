import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Smith } from '@/components/tower/smith';
import { bottle, Guard } from './guard';
import { JACK } from './skin';

const paints = (o: THREE.Object3D) => {
  const worn = new Set<number>();
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    const look = m.geometry.getAttribute('aLook');
    for (let i = 0; i < look.count; i++) worn.add(look.getX(i));
  });
  return worn;
};
const skin = new THREE.MeshStandardMaterial();
const [folded, drinks] = [new Guard(skin, false, false), new Guard(skin, false, true)];

describe("Jack's men on the roof", () => {
  it('stand on the floor in bath robes', () => {
    for (const g of [folded, drinks]) {
      g.group.updateMatrixWorld(true);
      expect(Math.abs(new THREE.Box3().setFromObject(g.group, true).min.y)).toBeLessThan(0.12);
      expect(paints(g.group).has(JACK.robe.paint)).toBe(true);
    }
  });

  it('gives the juice to one of them only', () => {
    expect(paints(drinks.group).has(JACK.juice.paint)).toBe(true);
    expect(paints(folded.group).has(JACK.juice.paint)).toBe(false);
  });

  it('turn their heads to what they watch', () => {
    folded.update(1, -0.6);
    const left = folded.head.rotation.y;
    folded.update(1, 0.6);
    expect(folded.head.rotation.y).toBeGreaterThan(left + 0.5);
  });

  it('has a bottle that stands, with its stopper on top', () => {
    const m = new Smith();
    bottle(m);
    const g = m.finish();
    g.computeBoundingBox();
    const b = g.boundingBox as THREE.Box3;
    expect(b.min.y).toBeGreaterThan(-0.01);
    expect(b.max.y).toBeCloseTo(0.34, 1);
  });
});
