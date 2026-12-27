import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GUN_IDS } from '@/lib/art/space-crabs';
import { gunsOf } from './hand-guns';
import { pocketRay } from './pocket-rays';
import { buildGun, RayFx } from './ray-guns';
import { buildYou } from './rebels';

const long = (o: THREE.Object3D) => {
  const b = new THREE.Box3();
  o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) b.union(new THREE.Box3().setFromObject(m, true));
  });
  return b.getSize(new THREE.Vector3());
};

describe('his small ray gun', () => {
  it.each(GUN_IDS)('is small enough for one hand (%s), its light leaving at the mouth', (id) => {
    const g = gunsOf('yellow', null, false)[id];
    const size = long(g.group);
    expect(size.z).toBeLessThan(0.45);
    expect(size.y).toBeLessThan(0.27);
    expect(size.x).toBeLessThan(0.12);
    expect(size.z * 2).toBeLessThan(long(buildGun(id).group).z);
    expect(g.tip.position.z).toBeGreaterThan(0.15);
    expect(g.mouth).toBeLessThan(buildGun(id).mouth);
  });

  it('burns hotter at a shot; the quick one is longer', () => {
    const g = pocketRay(null, false);
    const glow = () => {
      const o = g.group.children.find((c) => c instanceof THREE.Sprite) as THREE.Sprite;
      return o.material.opacity;
    };
    g.update(0, 0);
    const calm = glow();
    g.update(1, 0);
    expect(glow()).toBeGreaterThan(calm * 3);
    expect(pocketRay(null, false, true).tip.position.z).toBeGreaterThan(g.tip.position.z + 0.05);
  });

  it('is only for the yellow robot', () => {
    expect(gunsOf('yellow', null, false).ray.group.name).toBe('pocket-ray');
    for (const who of ['detective', 'lantern', 'shades'] as const)
      expect(gunsOf(who, null).ray.group.name).toBe('gun-ray');
  });

  it('is held: his fingers shut round the grip, the other hand stays open', () => {
    const v = buildYou('yellow', null, false);
    const hands = () => {
      const all: THREE.Object3D[] = [];
      v.group.traverse((o) => {
        if (o.userData.part === 'hand metal') all.push(o);
      });
      return all;
    };
    const before = hands();
    expect(before).toHaveLength(2);
    const gun = gunsOf('yellow', null, false).ray;
    v.hold(gun.group);
    const after = hands();
    expect(after).toHaveLength(2);
    expect(after.filter((h) => before.includes(h))).toHaveLength(1);
    // The grip lies in the hand.
    v.group.updateMatrixWorld(true);
    const shut = after.find((h) => !before.includes(h)) as THREE.Object3D;
    const box = new THREE.Box3().setFromObject(shut, true);
    const grip = gun.group.localToWorld(new THREE.Vector3(0, 0, -0.036));
    expect(box.containsPoint(grip)).toBe(true);
    expect(box.containsPoint(gun.tip.getWorldPosition(new THREE.Vector3()))).toBe(false);
  });

  it('has a filled hand: a ray through the middle of the palm meets it', () => {
    const v = buildYou('yellow', null, false);
    v.group.updateMatrixWorld(true);
    const all: THREE.Object3D[] = [];
    v.group.traverse((o) => {
      if (o.userData.part === 'hand metal') all.push(o);
    });
    expect(all).toHaveLength(2);
    // Beside the seam in the middle, where a ray can slip between two faces.
    for (const hand of all)
      for (const z of [-0.02, 0.002, 0.02]) {
        const from = hand.localToWorld(new THREE.Vector3(1, -0.075, z));
        const to = hand.localToWorld(new THREE.Vector3(0, -0.075, z));
        const ray = new THREE.Raycaster(from, to.sub(from).normalize());
        expect(ray.intersectObject(hand).length).toBeGreaterThan(0);
      }
  });

  it('has a smaller light at its mouth than the ray gun', () => {
    const rings = (mouth: number) => {
      const fx = new RayFx();
      fx.mouth = mouth;
      fx.on(
        { type: 'shot', gun: 'ray', from: [0, 2, 0], to: [0, 2, 30] },
        new THREE.Vector3(0, 2, 0),
      );
      fx.update(1 / 60, [], new THREE.Vector3(0, 5, -9));
      const all = fx.group.children.filter(
        (o) => o instanceof THREE.Mesh && o.geometry instanceof THREE.TorusGeometry && o.visible,
      );
      const size = Math.max(...all.map((o) => o.scale.x));
      fx.dispose();
      return size;
    };
    expect(rings(0.4)).toBeCloseTo(rings(1) * 0.4);
  });
});
