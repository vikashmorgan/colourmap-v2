import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildCaptain } from './captain';
import { CHESTS } from './captain-chest';

const made = buildCaptain(null, false);
const named = (g: THREE.Object3D, is: (o: THREE.Object3D) => boolean) => {
  const out: THREE.Object3D[] = [];
  g.traverse((o) => {
    if (is(o)) out.push(o);
  });
  return out;
};
const feet = named(
  made.group,
  (o) => o instanceof THREE.Mesh && /foot|boot/.test(`${o.userData.part} ${o.name}`),
);

describe('the captain on his feet', () => {
  it('walks with a foot on the floor that stays where it was put', () => {
    expect(feet.length).toBeGreaterThan(0);
    const box = new THREE.Box3();
    const low: number[] = [];
    let before: { l: number; flat: boolean; z: number }[] = [];
    let [slid, flat] = [0, 0];
    for (let i = 1; i < 240; i++) {
      made.update(i / 30, 1);
      made.group.position.z = made.gone();
      made.group.updateMatrixWorld(true);
      if (i < 90) continue;
      const now = feet.map((f) => {
        box.setFromObject(f, true);
        const q = f.getWorldQuaternion(new THREE.Quaternion());
        return {
          l: box.min.y,
          flat: Math.abs(q.x) < 0.004,
          z: f.getWorldPosition(new THREE.Vector3()).z,
        };
      });
      low.push(Math.min(...now.map((n) => n.l)));
      now.forEach((n, k) => {
        const b = before[k];
        if (!b?.flat || !n.flat || n.l > 0.02) return;
        flat++;
        slid = Math.max(slid, Math.abs(n.z - b.z));
      });
      before = now;
    }
    // A toe that pushes off presses a little into the sand.
    expect(Math.min(...low)).toBeGreaterThan(-0.03);
    expect(Math.max(...low)).toBeLessThan(0.015);
    expect(flat).toBeGreaterThan(40);
    expect(slid).toBeLessThan(0.004);
  });

  it('stands with his weight on one leg when he stops', () => {
    for (let i = 240; i < 400; i++) made.update(i / 30, 0);
    const far = made.gone();
    made.update(14, 0);
    expect(made.gone() - far).toBeLessThan(0.001);
    const z = feet.map((f) => f.getWorldPosition(new THREE.Vector3()).z);
    expect(Math.max(...z) - Math.min(...z)).toBeGreaterThan(0.12);
  });

  it('wears a brush in the brown of his fur, or the head its own crest without it', () => {
    const tall = (g: THREE.Object3D) => new THREE.Box3().setFromObject(g, true).max.y;
    const bare = buildCaptain(null, false, { brush: null });
    const fresh = buildCaptain(null, false);
    expect(tall(fresh.group) - tall(bare.group)).toBeGreaterThan(0.1);
  });

  it('has cloth over his thighs, from the belt down into the boots', () => {
    const cloth = named(made.group, (o) => /trousers/.test(`${o.userData.part}`))[0] as THREE.Mesh;
    cloth.geometry.computeBoundingBox();
    const box = cloth.geometry.boundingBox as THREE.Box3;
    expect(box.max.y).toBeGreaterThan(0);
    expect(box.min.y).toBeLessThan(-0.5);
  });

  it('has a chest of golden chrome under a copper head, and of iron under an iron one', () => {
    const shells = (g: THREE.Object3D) => {
      const m = named(g, (o) => o.userData.part === 'shells metal')[0] as THREE.Mesh;
      const c = m.geometry.attributes.color;
      return {
        warm: c.getX(0) / c.getZ(0),
        rough: (m.material as THREE.MeshStandardMaterial).roughness,
      };
    };
    const gold = shells(made.group);
    const iron = shells(buildCaptain(null, false, { head: 'warlord' }).group);
    expect(gold.warm).toBeGreaterThan(3);
    expect(iron.warm).toBeLessThan(1.6);
    expect(gold.rough).toBeLessThan(iron.rough);
  });

  it.each(CHESTS)('has a chest of %s with nothing on it that glows', (chest) => {
    const v = chest === 'shell' ? made : buildCaptain(null, false, { chest });
    const g = named(v.group, (o) => o.userData.chest === chest)[0];
    const parts = named(g, (o) => o instanceof THREE.Mesh) as THREE.Mesh[];
    expect(parts.length).toBeGreaterThan(0);
    for (const m of parts) expect(m.material).not.toBeInstanceOf(THREE.MeshBasicMaterial);
  });
});
