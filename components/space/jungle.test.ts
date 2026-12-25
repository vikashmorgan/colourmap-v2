import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAVE_LIP, MINE } from '@/lib/art/jungle-land';
import { jungle } from './jungle';

describe('the jungle, whole', () => {
  it('draws only what you can see: the valley above, the town in the mine when you look in', () => {
    const j = jungle(true);
    const cam = new THREE.PerspectiveCamera();
    const look = (x: number, y: number, z: number) => {
      cam.position.set(x, y, z);
      cam.updateMatrixWorld();
      j.update(5, cam);
      const seen = { lake: false, cavern: false, fires: false, trees: 0 };
      j.group.traverseVisible((o) => {
        if (o.userData.redLake) seen.lake = true;
        if (o.userData.cavern) seen.cavern = true;
        if (o.userData.motes) seen.fires = true;
        if (o.userData.trees) seen.trees++;
      });
      return seen;
    };
    // The first time everything is there, to throw its shade.
    expect(look(0, 60, 700)).toMatchObject({ lake: true, cavern: true, fires: true });
    expect(look(0, 60, 700)).toMatchObject({ lake: true, fires: false });
    expect(look(-900, 30, 0).cavern).toBe(false);
    expect(look(MINE.x, 300, 320)).toMatchObject({ lake: true, cavern: true, fires: true });
    expect(look(MINE.x, CAVE_LIP - 300, 0)).toMatchObject({
      lake: false,
      cavern: true,
      fires: true,
    });
    expect(j.haze(new THREE.Vector3(1, 0, 0), new THREE.Color()).r).toBeGreaterThan(0.4);
  });
});
