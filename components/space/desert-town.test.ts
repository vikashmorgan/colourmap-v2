import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CITADEL, CLAY_HOUSES, DESERT_TOWN, TOWN_PALMS, TOWN_TOWER } from '@/lib/art/desert-town';
import { MARS_GROUND } from '@/lib/art/space';
import { ONE_GOLD } from './copper';
import { desertTown, farTown } from './desert-town';

const meshes = (o: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) out.push(m);
  });
  return out;
};
const weigh = (o: THREE.Object3D) =>
  meshes(o).reduce(
    (n, m) =>
      n +
      ((m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3) *
        (m instanceof THREE.InstancedMesh ? m.count : 1),
    0,
  );

describe('the desert town', () => {
  const g = desertTown(-320);
  const lods = g.children.filter((o): o is THREE.LOD => o instanceof THREE.LOD);

  it('stands in its place, as tall as its plan', () => {
    expect(g.position.toArray()).toEqual([DESERT_TOWN.x, -320, DESERT_TOWN.z]);
    expect(g.userData.desertTown).toBe(CLAY_HOUSES.length);
    const box = new THREE.Box3().setFromObject(lods[0].levels[0].object);
    expect(box.max.y - box.min.y).toBeGreaterThan(TOWN_TOWER.h * 0.95);
    expect(box.max.y - box.min.y).toBeLessThan(TOWN_TOWER.h * 1.15);
  });

  it('is drawn plainer from far off, and stays light enough for a phone', () => {
    expect(lods).toHaveLength(2);
    for (const l of lods) {
      const [near, far] = l.levels.map((v) => weigh(v.object));
      expect(far).toBeLessThan(near / 2);
    }
    expect(weigh(lods[0].levels[0].object)).toBeLessThan(130000);
  });

  it('wears the Mars air everywhere, with one golden dome over the citadel', () => {
    const gold = new THREE.Color(ONE_GOLD);
    let high = 0;
    for (const m of meshes(lods[0].levels[0].object)) {
      const mat = m.material as THREE.MeshStandardMaterial;
      expect(mat.userData.air).toBe(true);
      const [at, c] = [m.geometry.attributes.position, m.geometry.attributes.color];
      if (!c || !(mat.metalness > 0)) continue;
      if (Math.abs(c.getX(0) / c.getZ(0) - gold.r / gold.b) > 0.2) continue;
      for (let i = 0; i < at.count; i++) {
        expect(Math.hypot(at.getX(i), at.getZ(i))).toBeLessThan(CITADEL.dome * 1.2);
        high = Math.max(high, at.getY(i));
      }
    }
    expect(high).toBeGreaterThan(CITADEL.h + CITADEL.dome * 0.9);
  });

  it('plants every palm of the plan', () => {
    let palms = 0;
    lods[1].levels[0].object.traverse((o) => {
      palms += (o.userData.palms as number) ?? 0;
    });
    expect(palms).toBe(TOWN_PALMS.length);
  });
});

describe('the far town', () => {
  const far = farTown();

  it('is hundreds of roofs on the horizon, in few drawings, low where the dark towers stood', () => {
    expect(far.userData.farTown).toBeGreaterThan(300);
    expect(meshes(far)).toHaveLength(4);
    const box = new THREE.Box3().setFromObject(far);
    expect(box.min.y).toBeLessThan(MARS_GROUND);
    expect(box.max.y - MARS_GROUND).toBeLessThan(620);
    // Out of reach.
    const at = new THREE.Matrix4();
    for (const m of meshes(far) as THREE.InstancedMesh[])
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, at);
        expect(Math.hypot(at.elements[12], at.elements[14])).toBeGreaterThan(4600);
      }
  });
});
