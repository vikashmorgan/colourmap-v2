import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STAGE } from '@/lib/art/jazz-cellar';
import { CellarBand, lessPieces } from './cellar-band';

const pieces = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((x) => {
    if (x instanceof THREE.Mesh) n++;
  });
  return n;
};

describe('drawing somebody in fewer pieces', () => {
  it('lays together what stays put, and leaves free what moves', () => {
    const root = new THREE.Group();
    const arm = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial();
    const one = (on: THREE.Object3D, x: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(), mat);
      m.position.x = x;
      on.add(m);
      return m;
    };
    one(root, 0);
    one(root, 2);
    one(arm, 4);
    one(arm, 6);
    const key = one(root, 8);
    root.add(arm);
    lessPieces(
      root,
      (i) => {
        arm.rotation.y = i;
        key.position.y = i;
      },
      2,
    );
    expect(pieces(root)).toBe(3);
    expect(key.parent).toBe(root);
    arm.rotation.y = 0;
    root.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(arm);
    expect([b.min.x, b.max.x]).toEqual([expect.closeTo(3.5), expect.closeTo(6.5)]);
  });
});

describe('the band on the stage', () => {
  it('has the alien with his afro and two lids that still shut, and no robot in his place', () => {
    const band = new CellarBand(null, 0.4);
    const lids: THREE.Object3D[] = [];
    let hair = 0;
    band.group.traverse((o) => {
      if (o.name === 'lid') lids.push(o);
      if (o.name === 'afro') hair++;
    });
    expect([lids.length, hair]).toEqual([2, 1]);
    const seen = new Set<number>();
    for (let t = 0; t < 12; t += 0.05) {
      band.update(t);
      seen.add(Math.round(lids[0].rotation.x * 10));
      // One may be lower than the other: he smirks.
      expect(Math.abs(lids[1].rotation.x - lids[0].rotation.x)).toBeLessThan(0.35);
    }
    expect(seen.size).toBeGreaterThan(3);
  });
  it('is three men on the boards, in few pieces, and they play', () => {
    const band = new CellarBand(null, 0.4);
    expect(band.group.children).toHaveLength(3);
    for (const m of band.group.children) {
      expect(Math.hypot(m.position.x, m.position.z - STAGE.z)).toBeLessThan(STAGE.r);
      expect(m.position.y).toBe(STAGE.y);
    }
    expect(pieces(band.group)).toBeLessThan(330);
    const turns = () => {
      const all: string[] = [];
      band.group.traverse((o) => all.push(o.quaternion.toArray().join()));
      return all.join();
    };
    band.update(0.1);
    const a = turns();
    band.update(1);
    expect(turns()).not.toBe(a);
  });
});
