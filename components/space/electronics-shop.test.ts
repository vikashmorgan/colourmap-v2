import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { stepWalker, TownMap, type Walker } from '@/lib/art/town-walk';
import { electronicsShop, SHOP } from './electronics-shop';
import type { Smoke } from './town-kit';
import { TownForge } from './town-kit';

const forge = () =>
  new TownForge(
    { sand: '#b3a695', copper: '#241d1a', burnt: '#30231e', iron: '#171210' },
    { neon: ['#ff4020', 1], window: ['#ffb060', 1], deep: ['#8a1408', 1] },
  );
const build = (x = 0, z = 0, turn = 0) => {
  const f = forge();
  const smoke: Smoke[] = [];
  f.at(x, 0, z, turn, () => electronicsShop(f, smoke));
  const shop = f.alive[0];
  shop.updateMatrixWorld(true);
  return { f, shop, smoke };
};
const meshes = (o: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) out.push(m);
  });
  return out;
};
const solid = (o: THREE.Object3D) => meshes(o).filter((m) => m.castShadow && m.geometry.index);

describe('Dead Air, the electronics shop', () => {
  let made: ReturnType<typeof build>;
  let map: TownMap;
  beforeAll(() => {
    made = build();
    map = new TownMap(40, () => 0);
    for (const m of solid(made.shop)) {
      const g = m.geometry as THREE.BufferGeometry;
      map.read(g.attributes.position.array, (g.index as THREE.BufferAttribute).array);
    }
  });

  it('keeps to its plot, with only its sign out over the street', () => {
    const box = new THREE.Box3();
    const at = new THREE.Vector3();
    // The feet of its drifts lie under the sand, and may reach a little farther.
    for (const m of solid(made.shop)) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++)
        if (at.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).y > 0.1) box.expandByPoint(at);
    }
    expect(box.min.z).toBeGreaterThan(-SHOP.wide / 2 - 0.8);
    expect(box.max.z).toBeLessThan(SHOP.wide / 2 + 0.8);
    expect(box.min.x).toBeGreaterThan(-SHOP.deep - 0.8);
    // What reaches past the porch hangs over your head.
    const v = new THREE.Vector3();
    let low = Number.POSITIVE_INFINITY;
    for (const m of solid(made.shop)) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++)
        if (v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).x > SHOP.porch + 2)
          low = Math.min(low, v.y);
    }
    expect(low).toBeLessThan(6);
    expect(low).toBeGreaterThan(3.6);
  });

  it('lets you walk in from the street, through its doors, to the great fan', () => {
    // A quarter turn back faces -x.
    const w: Walker = { pos: [8, 0], yaw: -Math.PI / 2, speed: 0 };
    for (let i = 0; i < 200; i++) stepWalker(w, { x: 0, y: 1, run: false }, map, 0.03);
    expect(w.pos[0]).toBeLessThan(-6);
    expect(Math.abs(w.pos[1])).toBeLessThan(1.7);
  });

  it('has walls, a counter and televisions you do not walk through', () => {
    expect(map.free(0, 4)).toBe(false);
    expect(map.free(-1, -4)).toBe(false);
    expect(map.free(-4, 6.8)).toBe(false);
  });

  it('is full of old televisions, all drawn as one', () => {
    const walls = meshes(made.shop).filter((m) => m.userData.screens);
    expect(walls).toHaveLength(1);
    expect(walls[0].userData.screens).toBeGreaterThanOrEqual(35);
  });

  it('puts what is on its shelves away when you are far off', () => {
    const lod = made.shop.children.find((o): o is THREE.LOD => o instanceof THREE.LOD) as THREE.LOD;
    const camera = new THREE.PerspectiveCamera();
    const shown = (x: number) => {
      camera.position.set(x, 2, 0);
      camera.updateMatrixWorld();
      lod.update(camera);
      return lod.levels[0].object.visible;
    };
    expect(shown(20)).toBe(true);
    expect(shown(120)).toBe(false);
  });

  it('lays carpets on its floor and hangs one, all inside its own plot', () => {
    // The kit draws all carpets of a place as one, beside the shop.
    const [, ...rest] = made.f.alive;
    const box = new THREE.Box3();
    for (const o of rest) box.union(new THREE.Box3().setFromObject(o));
    expect(rest.length).toBeGreaterThan(0);
    expect(box.min.y).toBeGreaterThan(0.05);
    expect(box.max.y).toBeGreaterThan(4);
    expect(box.max.y).toBeLessThan(5);
    expect(Math.max(-box.min.z, box.max.z)).toBeLessThan(SHOP.wide / 2);
    expect(box.min.x).toBeGreaterThan(-SHOP.deep);
    expect(box.max.x).toBeLessThan(SHOP.porch);
  });

  it('stays light enough for a phone', () => {
    const count = (m: THREE.Mesh) =>
      ((m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3) *
      (m instanceof THREE.InstancedMesh ? m.count : 1);
    const all = meshes(made.shop);
    expect(all.length).toBeLessThan(14);
    expect(all.reduce((n, m) => n + count(m), 0)).toBeLessThan(140000);
  });

  it('comes out the same wherever the town puts it, and smokes from its own flue', () => {
    const there = build(30, -12, Math.PI / 2);
    const middle = (o: THREE.Object3D) => {
      const box = new THREE.Box3();
      for (const m of solid(o)) box.union(new THREE.Box3().setFromObject(m));
      return box.getCenter(new THREE.Vector3());
    };
    const want = middle(made.shop).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    want.add(new THREE.Vector3(30, 0, -12));
    expect(middle(there.shop).distanceTo(want)).toBeLessThan(0.5);
    expect(made.smoke).toHaveLength(1);
    expect(
      there.smoke[0].at.distanceTo(new THREE.Vector3(30, there.smoke[0].at.y, -12)),
    ).toBeCloseTo(Math.hypot(made.smoke[0].at.x, made.smoke[0].at.z), 3);
  });
});
