import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { LIFT, liftAt, TOP } from '@/lib/art/wall-village';
import { type WallVillageView, wallVillage } from './wall-village';

describe('the wall village, drawn', () => {
  let view: WallVillageView;
  const meshes: THREE.Mesh[] = [];
  beforeAll(() => {
    view = wallVillage();
    view.group.traverse((o) => {
      if (o instanceof THREE.Mesh) meshes.push(o);
    });
  }, 30000);

  it('is a few pieces, so a phone can draw it', () => {
    expect(meshes.length).toBeLessThanOrEqual(26);
    const tris = meshes.reduce((n, m) => {
      const count = m instanceof THREE.InstancedMesh ? m.count : 1;
      return n + ((m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3) * count;
    }, 0);
    expect(tris).toBeLessThan(300000);
  });

  it('has its glass, its cloth, its people and its lanterns', () => {
    for (const k of ['glass', 'cloth', 'people', 'lanterns'])
      expect(meshes.some((m) => m.userData[k])).toBe(true);
  });

  it('moves the cabins with the plan, and rests when you are far away', () => {
    const cars = () =>
      LIFT.z.map((z) => {
        let y = Number.NaN;
        view.group.traverse((o) => {
          if (
            o instanceof THREE.Group &&
            Math.abs(o.position.z - z) < 0.01 &&
            o.position.y < TOP + 1
          )
            y = o.position.y;
        });
        return y;
      });
    view.update(23);
    expect(cars()[0]).toBeCloseTo(liftAt(23, 0));
    expect(cars()[1]).toBeCloseTo(liftAt(23, 1));
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(4000, 200, 3000);
    camera.updateMatrixWorld();
    view.update(60, camera);
    expect(cars()[0]).toBeCloseTo(liftAt(23, 0));
    camera.position.set(-2200, 300, -800);
    camera.updateMatrixWorld();
    view.update(60, camera);
    expect(cars()[0]).toBeCloseTo(liftAt(60, 0));
  });
});
