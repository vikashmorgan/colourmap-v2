import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { LAMPS, LONG, OPENING } from '@/lib/art/old-mine';
import { type MineView, mineInside, mineMouth, mineYard, yardAt } from './old-mine';
import { MINE_AIR } from './old-mine-skin';

const meshes = (g: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) out.push(o);
  });
  return out;
};
const triangles = (g: THREE.Object3D) =>
  meshes(g).reduce(
    (n, m) => n + (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3,
    0,
  );
const whole = (g: THREE.Object3D) => {
  for (const m of meshes(g)) {
    m.geometry.computeBoundingSphere();
    expect(Number.isFinite(m.geometry.boundingSphere?.radius)).toBe(true);
  }
};

describe('inside the old mine', () => {
  let view: MineView;
  beforeAll(() => {
    view = mineInside({ phone: true });
  }, 60_000);

  it('is one whole place from the mouth to the far end', () => {
    whole(view.group);
    const box = new THREE.Box3().setFromObject(view.group);
    expect(box.min.z).toBeLessThan(-LONG + 1);
    expect(box.max.z).toBeGreaterThan(0);
  }, 30_000);

  it('moves its cart along the rails', () => {
    view.update(1, new THREE.Vector3(0, 1.6, -5));
    const before = view.cart.group.position.clone();
    view.update(5, new THREE.Vector3(0, 1.6, -5));
    expect(view.cart.group.position.distanceTo(before)).toBeGreaterThan(2);
  });

  it('lights the lamps nearest to whoever looks', () => {
    const near = (s: number) => {
      view.update(1, new THREE.Vector3(0, 1.6, -s));
      return MINE_AIR.uLampP.value.some((p) => Math.abs(p.z + s) < 6);
    };
    expect(near(LAMPS[0].s)).toBe(true);
    expect(near(LAMPS[9].s)).toBe(true);
  });

  it('gives its shapes back when it closes', () => {
    const one = mineInside({ phone: true });
    const freed = meshes(one.group).map((m) => vi.spyOn(m.geometry, 'dispose'));
    one.dispose();
    expect(freed.every((f) => f.mock.calls.length > 0)).toBe(true);
  }, 60_000);

  it('has rougher rock on a phone', () => {
    expect(triangles(view.group)).toBeLessThan(triangles(mineInside().group));
  }, 60_000);
});

describe('before the mouth', () => {
  it('builds the masonry over the opening, whole', () => {
    const { group } = mineYard();
    whole(group);
    expect(new THREE.Box3().setFromObject(group).max.y).toBeGreaterThan(OPENING.high);
  }, 60_000);

  it('keeps the way in worn flat', () => {
    for (let z = 0; z < 20; z++) expect(Math.abs(yardAt(0, z))).toBeLessThan(0.15);
  });

  it('stands on Mars without its own ground or a light of its own, and only near you', () => {
    const { group, update } = mineMouth();
    group.traverse((o) => expect(o instanceof THREE.Light).toBe(false));
    expect(triangles(group)).toBeLessThan(triangles(mineYard().group) * 0.75);
    const camera = new THREE.PerspectiveCamera();
    camera.position.copy(group.position).add(new THREE.Vector3(0, 0, 100));
    update(camera);
    expect(group.visible).toBe(true);
    camera.position.x += 2000;
    update(camera);
    expect(group.visible).toBe(false);
  }, 60_000);
});
