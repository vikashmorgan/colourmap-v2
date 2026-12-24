import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { OASIS, OASIS_DOMES, OASIS_PALMS } from '@/lib/art/mars-oasis';
import { Forge, GOLD } from './copper';
import { greatDome, marsOasis, palmShape } from './oasis';

const corners = (m: THREE.Mesh) =>
  (m.geometry.index?.count ?? m.geometry.attributes.position.count) *
  (m instanceof THREE.InstancedMesh ? m.count : 1);

describe('the oasis', () => {
  const g = marsOasis(-320);
  const all: THREE.Mesh[] = [];
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) all.push(o);
  });
  const growth = g.children.find((o) => o instanceof THREE.LOD) as THREE.LOD;

  it('stands in its place on Mars, with a lake, golden domes and palms', () => {
    expect(g.position.toArray()).toEqual([OASIS.x, -320, OASIS.z]);
    expect(all.some((m) => m.userData.lake)).toBe(true);
    expect(g.children.some((o) => o.userData.golden === OASIS_DOMES.length)).toBe(true);
    let palms = 0;
    growth.levels[0].object.traverse((o) => {
      palms += (o.userData.palms as number) ?? 0;
    });
    expect(palms).toBe(OASIS_PALMS.length);
  });

  it('is light enough for a phone, and lighter still from far away', () => {
    const weigh = (o: THREE.Object3D) => {
      let n = 0;
      o.traverse((m) => {
        if (m instanceof THREE.Mesh) n += corners(m);
      });
      return n / 3;
    };
    const [near, far] = growth.levels.map((l) => weigh(l.object));
    expect(far).toBeLessThan(near / 4);
    expect(weigh(g) - far).toBeLessThan(340000);
    expect(all.length).toBeLessThanOrEqual(13);
  });

  it('wears the Mars air on all that stands or grows', () => {
    for (const m of all) {
      if (m.userData.lake || m.userData.halos) continue;
      expect((m.material as THREE.Material).userData.air).toBe(true);
    }
  });

  it('lays its ground over the desert before anything see-through', () => {
    const m = all.find((q) => q.userData.oasisGround) as THREE.Mesh;
    expect(m.renderOrder).toBeLessThan(0);
    // The faces look up.
    expect(m.geometry.attributes.normal.getY(200)).toBeGreaterThan(0.8);
  });
});

describe('its pieces', () => {
  it('grows a palm one unit tall whose crown moves in the wind and whose foot does not', () => {
    const p = palmShape(0.3, 5);
    p.computeBoundingBox();
    const box = p.boundingBox as THREE.Box3;
    expect(box.min.y).toBeGreaterThan(-0.05);
    expect(box.max.y).toBeGreaterThan(1);
    expect(box.max.y).toBeLessThan(1.6);
    const [at, sway] = [p.attributes.position, p.attributes.aSway];
    for (let i = 0; i < at.count; i++)
      if (at.getY(i) < 0.01) expect(sway.getX(i)).toBeLessThan(0.1);
    expect(Math.max(...Array.from(sway.array))).toBeGreaterThan(0.9);
  });

  it('makes the great dome flatter than a half circle, in gold', () => {
    const f = new Forge(false, GOLD);
    greatDome(f, 100);
    const g = f.finish(new THREE.Vector3(0, 1, 0), [], [], new THREE.MeshStandardMaterial());
    const metal = g.children[0] as THREE.Mesh;
    // Inside the ledge the shell rises from its foot; the lantern stands on its narrow crown.
    const p = metal.geometry.attributes.position;
    let [low, high] = [Number.POSITIVE_INFINITY, 0];
    for (let i = 0; i < p.count; i++) {
      const out = Math.hypot(p.getX(i), p.getZ(i));
      if (out > 101 && out < 107 && p.getY(i) > 36) low = Math.min(low, p.getY(i));
      if (out > 25 && out < 100) high = Math.max(high, p.getY(i));
    }
    expect(high).toBeGreaterThan(80);
    expect(high - low).toBeLessThan(75);
    const gold = new THREE.Color(GOLD.copper);
    const c = metal.geometry.attributes.color;
    let found = false;
    for (let i = 0; i < c.count && !found; i++) found = Math.abs(c.getX(i) - gold.r) < 1e-4;
    expect(found).toBe(true);
  });
});
