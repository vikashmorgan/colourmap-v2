import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildMegalodon, type MegalodonView, type Swim } from './megalodon';

const STILL: Swim = { t: 0, pace: 0, bend: 0, jaw: 0 };
let v: MegalodonView;
beforeAll(() => {
  v = buildMegalodon();
});

const box = () => {
  v.group.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(v.group);
};
const seatAt = () => {
  v.group.updateMatrixWorld(true);
  return v.seat.getWorldPosition(new THREE.Vector3());
};
const rays = () =>
  v.rays.children.map((m) => ((m as THREE.Mesh).material as THREE.ShaderMaterial).uniforms);

describe('the golden megalodon', () => {
  it('is far longer than it is tall, with no broken corner', () => {
    v.update(STILL);
    const size = box().getSize(new THREE.Vector3());
    expect(size.z).toBeGreaterThan(20);
    expect(size.z).toBeGreaterThan(size.y * 1.8);
  });

  it('carries its saddle on top of its back', () => {
    v.update(STILL);
    expect(seatAt().y).toBeGreaterThan(2.5);
    expect(v.grip.y).toBeGreaterThan(0);
  });

  it('has far fewer triangles for a phone, in the same size', () => {
    const count = (o: THREE.Object3D) => {
      let n = 0;
      o.traverse((m) => {
        if (m instanceof THREE.Mesh)
          n += (m.geometry.index ?? m.geometry.attributes.position).count / 3;
      });
      return n;
    };
    v.update(STILL);
    const small = buildMegalodon(null, true);
    expect(count(small.group)).toBeLessThan(count(v.group) * 0.45);
    const size = new THREE.Box3().setFromObject(small.group).getSize(new THREE.Vector3());
    expect(size.z).toBeCloseTo(box().getSize(new THREE.Vector3()).z, 0);
    small.dispose();
  });

  it('opens its mouth downward', () => {
    v.look(new THREE.Vector3(0, 0, 60), 0);
    const chin = () => {
      const b = new THREE.Box3();
      v.group.updateMatrixWorld(true);
      const p = new THREE.Vector3();
      v.group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const at = o.geometry.attributes.position;
        for (let i = 0; i < at.count; i += 7) {
          p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
          if (p.z > 7) b.expandByPoint(p);
        }
      });
      return b.min.y;
    };
    v.update(STILL);
    const shut = chin();
    v.update({ ...STILL, jaw: 1 });
    expect(chin()).toBeLessThan(shut - 0.5);
  });

  it('beats its tail as it swims, and hardly moves its saddle', () => {
    const tails: number[] = [];
    const seats: number[] = [];
    for (let t = 0; t < 2; t += 0.1) {
      v.update({ ...STILL, pace: 1, t });
      seats.push(seatAt().x);
      tails.push(v.group.children[v.group.children.length - 1].position.x);
    }
    const swing = (a: number[]) => Math.max(...a) - Math.min(...a);
    expect(swing(tails)).toBeGreaterThan(1);
    expect(swing(seats)).toBeLessThan(0.5);
  });

  it('fires a ray from each eye to the place it looks at, and stops', () => {
    v.update(STILL);
    const goal = new THREE.Vector3(3, -2, 60);
    v.look(goal, 1);
    const [left, right] = rays();
    for (const u of [left, right]) {
      expect(u.uAmount.value).toBe(1);
      expect(u.uTo.value.distanceTo(goal)).toBeLessThan(1e-6);
    }
    expect(left.uFrom.value.x).toBeGreaterThan(1);
    expect(right.uFrom.value.x).toBeLessThan(-1);
    v.look(goal, 0);
    for (const u of rays()) expect(u.uAmount.value).toBe(0);
  });
});
