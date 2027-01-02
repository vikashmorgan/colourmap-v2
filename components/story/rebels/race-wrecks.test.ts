import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { onLine } from '@/lib/art/gang-race';
import { IRON_RINGS, RIBS } from '@/lib/art/race-wrecks';
import { raceWrecks, ringStands, type Wrecks } from './race-wrecks';

const floor = () => 0;
let w: Wrecks;
const named = (name: string) =>
  w.group.children.filter((o) => o.name === name) as THREE.Mesh<THREE.BufferGeometry>[];
beforeAll(() => {
  w = raceWrecks(floor, floor, false);
}, 60_000);

describe('the wrecks along the race', () => {
  it('makes every ring one drawing, and the giant one', () => {
    expect(named('iron-ring')).toHaveLength(IRON_RINGS.length);
    expect(named('giant-bones')).toHaveLength(1);
    const tris = (m: THREE.Mesh) =>
      (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
    expect(tris(named('giant-bones')[0])).toBeLessThan(130_000);
    for (const ring of named('iron-ring')) expect(tris(ring)).toBeLessThan(12_000);
    for (const m of w.group.children as THREE.Mesh[])
      expect(m.geometry.attributes.aFoot.count).toBe(m.geometry.attributes.position.count);
  });

  it('stands a ring over the line, its foot in the sand on both sides', () => {
    IRON_RINGS.forEach((o, i) => {
      const { at } = onLine(o.s);
      const middle = new THREE.Vector3().setFromMatrixPosition(ringStands(o, floor));
      expect(Math.hypot(middle.x - at[0], middle.z - at[1])).toBeLessThan(0.01);
      const mesh = named('iron-ring')[i];
      mesh.geometry.computeBoundingBox();
      const box = mesh.geometry.boundingBox as THREE.Box3;
      expect(box.min.y).toBeLessThan(-3);
      expect(box.max.y).toBeGreaterThan(8);
    });
  });

  it('leaves the middle of the way free, over the whole width the others ride', () => {
    const marks = [...IRON_RINGS.map((o) => o.s), ...RIBS.map((o) => o.s)];
    expect(w.posts.length).toBeGreaterThan(IRON_RINGS.length * 2);
    for (const s of marks)
      for (let ahead = -12; ahead <= 12; ahead += 2)
        for (let off = -8; off <= 8; off += 2) {
          const { at } = onLine(s + ahead, off);
          for (const p of w.posts)
            expect(Math.hypot(p.x - at[0], p.z - at[1])).toBeGreaterThan(p.r + 0.3);
        }
  });
});
