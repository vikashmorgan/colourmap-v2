import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bones } from '@/components/mothership/cowboy';
import { robe, TRUNK, weldersGoggles } from './robe';

const sheetOf = (o: THREE.Object3D) => o.getObjectByName('robe skirts') as THREE.Mesh;

describe('the alien’s robe', () => {
  it('streams back in the wind, never the same twice, whatever way his hips lean', () => {
    const b = bones();
    const blow = robe(b, false);
    b.hips.rotation.x = 0.3;
    blow(0);
    const sheet = sheetOf(b.hips);
    const at = sheet.geometry.attributes.position as THREE.BufferAttribute;
    const was = at.array.slice();
    blow(0.4);
    expect(at.array).not.toEqual(was);
    expect(sheet.rotation.x).toBeCloseTo(-0.3);
    const box = new THREE.Box3().setFromBufferAttribute(at);
    expect(box.min.z).toBeLessThan(-1);
    // Blown each frame: the page may not drop its copy (components/space/spare.ts).
    expect(at.usage).toBe(THREE.DynamicDrawUsage);
  });

  it('goes from violet at the sash to red at the hem', () => {
    const b = bones();
    robe(b, false);
    const { position, color } = sheetOf(b.hips).geometry.attributes;
    const mean = (near: (z: number) => boolean) => {
      const c = new THREE.Color(0, 0, 0);
      let n = 0;
      for (let i = 0; i < position.count; i++)
        if (near(position.getZ(i))) {
          c.add(new THREE.Color(color.getX(i), color.getY(i), color.getZ(i)));
          n++;
        }
      return c.multiplyScalar(1 / n);
    };
    const [top, hem] = [mean((z) => z > -0.3), mean((z) => z < -1.1)];
    expect(top.b / top.r).toBeGreaterThan(hem.b / hem.r);
    expect(hem.r).toBeGreaterThan(hem.b);
  });

  it('covers him: there is a chest under it', () => {
    expect(TRUNK(0, 0.3, 0)).toBeLessThan(0);
    expect(TRUNK(0, 0.3, 0.4)).toBeGreaterThan(0);
  });

  it('the goggles have a cup for each eye, as far apart as asked, and a strap round the head', () => {
    const g = weldersGoggles(null, false, { apart: 0.06, wide: 0.12, deep: 0.2 });
    const cups = g.children.filter((o) => o instanceof THREE.Group);
    expect(cups.map((c) => c.position.x)).toEqual([0.06, -0.06]);
    const box = new THREE.Box3().setFromObject(g);
    expect(box.max.x).toBeCloseTo(-box.min.x, 2);
    expect(box.max.x).toBeGreaterThan(0.11);
    expect(box.min.z).toBeLessThan(-0.15);
  });
});
