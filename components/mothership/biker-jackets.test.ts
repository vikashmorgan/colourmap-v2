import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  armsShow,
  BIKERS,
  type BikerKind,
  type BikerWear,
  bikerBoot,
  bikerJacket,
  cutOf,
} from './biker-jackets';
import { bones } from './cowboy';
import { SHOULDER } from './lantern-suit';
import { stuffs } from './tailor';

const KINDS = Object.keys(BIKERS) as BikerKind[];

function worn(kind: BikerKind, how: Omit<BikerWear, 'kind'> = {}, fine = false) {
  const b = bones();
  bikerJacket(b.chest, b.arms, stuffs(null), { kind, ...how }, fine);
  b.root.updateMatrixWorld(true);
  const waist = b.chest.getWorldPosition(new THREE.Vector3()).y;
  let triangles = 0;
  let whole = true;
  b.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    triangles += o.geometry.index.count / 3;
    whole &&= Array.from(o.geometry.attributes.position.array as Float32Array).every(
      Number.isFinite,
    );
  });
  const hits = (from: [number, number, number], way: [number, number, number], far = 9) =>
    new THREE.Raycaster(
      new THREE.Vector3(from[0], waist + from[1], from[2]),
      new THREE.Vector3(...way),
      0,
      far,
    ).intersectObject(b.chest, true).length;
  return { b, triangles, whole, hits };
}

describe('the biker jackets', () => {
  it('come in black leather and in denim, with sleeves and without', () => {
    const made = new Set(
      KINDS.map((k) => `${cutOf(k).hide} ${armsShow({ kind: k }) ? 'bare' : 'sleeved'}`),
    );
    expect(made.size).toBe(4);
  });

  it.each(KINDS)('%s covers the back and hangs open in front', (kind) => {
    const { whole, hits } = worn(kind);
    expect(whole).toBe(true);
    for (const y of [0, 0.2, 0.45]) {
      expect(hits([0.05, y, -3], [0, 0, 1], 3), `back at ${y}`).toBeGreaterThan(0);
      expect(hits([0, y, 3], [0, 0, -1], 3), `front at ${y}`).toBe(0);
    }
  });

  it.each(KINDS)('%s leaves a hole for the arm only when it has no sleeve', (kind) => {
    const { b, hits } = worn(kind);
    const through = hits([3, 0.41, 0], [-1, 0, 0], 3);
    if (cutOf(kind).sleeves) expect(through).toBeGreaterThan(0);
    else expect(through).toBe(0);
    const sleeves = b.arms.map((a) => a.group.getObjectsByProperty('type', 'Mesh').length);
    expect(sleeves.every((n) => n > 0)).toBe(cutOf(kind).sleeves);
  });

  it.each(KINDS)('%s is sewn with less than half the triangles for a phone', (kind) => {
    expect(worn(kind, { sign: true }).triangles).toBeLessThan(
      worn(kind, { sign: true }, true).triangles / 2,
    );
  });

  it.each(KINDS)('%s runs in one straight line from the collar out to the arm', (kind) => {
    const { b } = worn(kind, {}, true);
    const top = (x: number) => {
      const from = b.chest.localToWorld(new THREE.Vector3(x, 1, 0));
      const down = new THREE.Vector3(0, -1, 0);
      // The steel points stand on it, they are not it.
      const cloth = [b.chest, ...b.arms.map((a) => a.group)].flatMap((g) =>
        g.children.filter((o) => String(o.userData.part).endsWith('soft')),
      );
      const [hit] = new THREE.Raycaster(from, down).intersectObjects(cloth, false);
      return b.chest.worldToLocal(hit.point).y;
    };
    for (const side of [1, -1]) {
      const [near, mid, far] = [0.225, 0.25, 0.275].map((x) => top(x * side));
      expect(Math.abs((near + far) / 2 - mid)).toBeLessThan(0.006);
      expect(near).toBeGreaterThan(far);
      // Hardly falling, and padded well over the shoulder itself.
      expect(near - far).toBeLessThan(0.02);
      expect(far).toBeGreaterThan(SHOULDER[1] + 0.09);
    }
  });

  it.each(KINDS.filter((k) => cutOf(k).sleeves))('%s can be rolled up over the elbows', (kind) => {
    const sleeves = (rolled: boolean) =>
      worn(kind, { rolled }).b.arms.map((a) => a.low.getObjectsByProperty('type', 'Mesh').length);
    expect(sleeves(false).every((n) => n > 0)).toBe(true);
    expect(sleeves(true)).toEqual([0, 0]);
    expect(armsShow({ kind, rolled: true })).toBe(true);
  });

  it('has no yellow seam on the front of a denim one', () => {
    for (const kind of KINDS.filter((k) => cutOf(k).hide === 'denim')) {
      const { b } = worn(kind, {}, true);
      const soft = b.chest.children.find((o) => o.userData.part === 'biker soft') as THREE.Mesh;
      const { position: at, color } = soft.geometry.attributes;
      let yellow = 0;
      for (let i = 0; i < at.count; i++)
        if (at.getZ(i) > 0.12 && at.getY(i) > 0.12 && color.getX(i) > color.getZ(i) * 1.3) yellow++;
      expect(yellow, kind).toBe(0);
    }
  });

  it.each(KINDS)('%s has the sign in the middle of its back', (kind) => {
    const { b } = worn(kind, { sign: true });
    const cloth = b.chest.children.find((o) => o.userData.part === 'biker weave');
    const box = new THREE.Box3().setFromObject(cloth as THREE.Object3D, true);
    expect(box.max.z).toBeLessThan(0);
    expect(Math.abs(box.min.x + box.max.x)).toBeLessThan(0.02);
    expect(worn(kind).b.chest.children.some((o) => o.userData.part === 'biker weave')).toBe(false);
  });

  it('reads the sign from left to right for whoever stands behind', () => {
    const { b } = worn('gilet', { sign: true });
    const cloth = b.chest.children.find((o) => o.userData.part === 'biker weave') as THREE.Mesh;
    const { position: at } = cloth.geometry.attributes;
    // The ring is lower on the left, and from behind left is +x.
    const ends = [1, -1].map((way) => {
      let [far, y] = [0, 0];
      for (let i = 0; i < at.count; i++)
        if (Math.abs(at.getY(i) - 0.29) < 0.08 && at.getX(i) * way > far)
          [far, y] = [at.getX(i) * way, at.getY(i)];
      return y;
    });
    expect(ends[0]).toBeLessThan(ends[1] - 0.04);
  });

  it('stands a boot from the ankle to under the knee', () => {
    const b = bones();
    bikerBoot(b.legs[0], 1, stuffs(null), false);
    b.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(b.legs[0].low, true);
    expect(box.min.y).toBeLessThan(0.03);
    expect(box.max.y).toBeGreaterThan(0.38);
    expect(box.max.y).toBeLessThan(0.5);
  });
});
