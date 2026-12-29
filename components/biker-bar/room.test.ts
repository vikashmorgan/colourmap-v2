import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Kit, V } from '@/components/lake/kit';
import { HOLE, HULL, LAMP } from '@/lib/art/biker-bar';
import { bikerBar, chain } from './room';

const lights = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => {
    if (o instanceof THREE.Light) n++;
  });
  return n;
};
const few = bikerBar(null, { fine: false, size: 2, lamps: 'few' });

describe('the room of the bikers’ bar', () => {
  it('is as big as asked, and light enough', () => {
    expect(few.group.scale.x).toBe(2);
    expect(few.lamp.position.toArray()).toEqual([LAMP.x, LAMP.y, LAMP.z]);
    let n = 0;
    few.group.traverse((o) => {
      if (o instanceof THREE.Mesh)
        n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
    });
    expect(n).toBeLessThan(320_000);
  });

  it('is torn open on its left, and nowhere else', () => {
    few.group.updateMatrixWorld(true);
    const hull = few.group.children[0] as THREE.Mesh;
    const looks = (x: number, z: number) =>
      new THREE.Raycaster(
        V(0, 1.4, z).multiplyScalar(2),
        V(x, 0, 0),
        0,
        HULL.r * 2 + 2,
      ).intersectObject(hull).length;
    expect(looks(-1, HOLE.z)).toBe(0);
    expect(looks(1, HOLE.z)).toBeGreaterThan(0);
    expect(looks(-1, 0)).toBeGreaterThan(0);
  });

  it('has fewer lamps on a phone, and none of them throws a shadow', () => {
    const most = bikerBar(null, { fine: false, lamps: 'most' });
    expect(lights(few.group)).toBeLessThan(lights(most.group));
    few.group.traverse((o) => expect(o instanceof THREE.Light && o.castShadow).toBe(false));
  });

  it('wears the light it is given, and flickers a little', () => {
    const env = new THREE.Texture();
    few.dress(env);
    let worn = 0;
    few.group.traverse((o) => {
      if (o instanceof THREE.Mesh && (o.material as THREE.MeshStandardMaterial).envMap === env)
        worn++;
    });
    expect(worn).toBeGreaterThan(4);
    const glow = () => {
      const all: number[] = [];
      few.group.traverse((o) => {
        if (o instanceof THREE.PointLight) all.push(o.intensity);
      });
      return all.join();
    };
    few.update(0);
    const a = glow();
    few.update(0.4);
    expect(glow()).not.toBe(a);
  });

  it('hangs a chain from one place to the other', () => {
    const k = new Kit(false);
    chain(k, V(0, 0, 0), V(0, 1, 0));
    const g = k.done();
    g.computeBoundingBox();
    expect(g.boundingBox?.max.y).toBeCloseTo(1, 1);
  });
});
