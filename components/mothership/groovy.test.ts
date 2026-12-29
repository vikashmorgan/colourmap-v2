import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bones } from './cowboy';
import { forearmsShow, GROOVY, type GroovyKind, groovyClothes, groovyCut, measure } from './groovy';
import { rebelRobot } from './rebel-robot';
import { stuffs } from './tailor';

const KINDS = Object.keys(GROOVY) as GroovyKind[];

function meshes(o: THREE.Object3D) {
  const all: THREE.Mesh[] = [];
  o.traverse((m) => m instanceof THREE.Mesh && all.push(m));
  return all;
}
const triangles = (o: THREE.Object3D) =>
  meshes(o).reduce((s, m) => s + (m.geometry.index?.count ?? 0) / 3, 0);

function worn(kind: GroovyKind, fine = false, plate = 0) {
  const b = bones();
  if (plate) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, plate * 2));
    box.position.y = 0.2;
    b.chest.add(box);
  }
  groovyClothes(b.chest, b.arms, b.legs, stuffs(null), kind, fine);
  b.root.updateMatrixWorld(true);
  const waist = b.chest.getWorldPosition(new THREE.Vector3()).y;
  const hits = (from: [number, number, number], way: [number, number, number]) =>
    new THREE.Raycaster(
      new THREE.Vector3(from[0], waist + from[1], from[2]),
      new THREE.Vector3(...way),
      0,
      3,
    ).intersectObjects(
      meshes(b.chest).filter((m) => m.userData.part),
      false,
    );
  return { b, hits };
}

describe('the clothes of the jazz bar guests', () => {
  it.each(KINDS)('%s is whole, and covers the back', (kind) => {
    const { b, hits } = worn(kind);
    for (const m of meshes(b.root))
      expect((m.geometry.attributes.position.array as Float32Array).every(Number.isFinite)).toBe(
        true,
      );
    for (const y of [0, 0.2, 0.45])
      expect(hits([0.05, y, -3], [0, 0, 1]).length).toBeGreaterThan(0);
  });

  it.each(KINDS)('%s shows the chest, and only a shirt is buttoned under it', (kind) => {
    const { hits } = worn(kind);
    expect(hits([0, 0.42, 3], [0, 0, -1]).filter((h) => h.point.z > 0)).toHaveLength(0);
    const low = hits([0, 0.05, 3], [0, 0, -1]).filter((h) => h.point.z > 0);
    expect(low.length > 0).toBe(!!groovyCut(kind).buttoned);
  });

  it('lies over whatever chest is there', () => {
    for (const plate of [0.1, 0.24]) {
      const [front] = worn('waves', true, plate).hits([0.02, 0.15, 3], [0, 0, -1]);
      expect(front.point.z).toBeGreaterThan(plate);
    }
  });

  it('measures the middle of a flat plate, which has no points of its own', () => {
    const chest = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.3));
    box.position.y = 0.2;
    chest.add(box);
    expect(measure(chest)(0, 0.2)).toBeGreaterThanOrEqual(0.15);
    expect(measure(new THREE.Group())(0, 0.2)).toBe(0);
  });

  it('gives its tails to the thigh, so a leg left behind stays under them', () => {
    const { b } = worn('waves');
    const cloth = meshes(b.chest).find((m) => m instanceof THREE.SkinnedMesh) as THREE.SkinnedMesh;
    const at = cloth.geometry.attributes.position;
    let tail = 0;
    for (let i = 0; i < at.count; i++)
      if (at.getX(i) > 0.08 && at.getZ(i) < -0.1 && at.getY(i) < at.getY(tail)) tail = i;
    let neck = 0;
    for (let i = 0; i < at.count; i++) if (at.getY(i) > at.getY(neck)) neck = i;
    const where = (i: number) => cloth.getVertexPosition(i, new THREE.Vector3());
    const [tail0, neck0] = [where(tail), where(neck)];
    b.legs[0].group.rotation.x = 0.4;
    b.root.updateMatrixWorld(true);
    cloth.skeleton.update();
    expect(where(tail).distanceTo(tail0)).toBeGreaterThan(0.02);
    expect(where(neck).distanceTo(neck0)).toBeLessThan(1e-4);
  });

  it('has long fringes on the suede jacket alone', () => {
    for (const kind of KINDS) {
      const { b } = worn(kind);
      const n = meshes(b.root).filter((m) => m.userData.part === 'fringe').length;
      // Each arm over and under the elbow, and the chest.
      expect(n, kind).toBe(kind === 'suede' ? 5 : 0);
    }
  });

  it.each(KINDS)('%s is sewn with less than half the triangles for a phone', (kind) => {
    expect(triangles(worn(kind).b.root)).toBeLessThan(triangles(worn(kind, true).b.root) / 2);
  });

  it('shows the forearms where a sleeve is short or wide', () => {
    expect(KINDS.filter(forearmsShow)).toEqual(['swirl', 'waves', 'vine', 'sheepskin']);
    const shin = (kind: GroovyKind) =>
      triangles(rebelRobot('plain', null, { groovy: kind, cut: 'flared' }, false).arms[0].low);
    expect(shin('swirl')).toBeGreaterThan(0);
  });
});
