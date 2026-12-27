import * as THREE from 'three';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { buildMonk } from './monk';

vi.setConfig({ testTimeout: 60_000 });

const praying = buildMonk(null, { how: 'pray' }, false);
const resting = buildMonk(null, { how: 'rest', robe: 'amber' }, false);
const meshes = (o: THREE.Object3D) => {
  const all: THREE.Mesh[] = [];
  o.traverse((m) => m instanceof THREE.Mesh && all.push(m));
  return all;
};
/** Everything that stands in the still pose, in one box. */
const boxOf = (o: THREE.Object3D) => {
  o.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(o, true);
};
/** The highest point of it, which is the crown of the head. */
const crown = (o: THREE.Object3D) => {
  o.updateMatrixWorld(true);
  const [v, best] = [new THREE.Vector3(), new THREE.Vector3(0, -1, 0)];
  for (const m of meshes(o)) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      if (v.y > best.y) best.copy(v);
    }
  }
  return best;
};

describe('a praying robot', () => {
  afterAll(() => {
    praying.dispose();
    resting.dispose();
  });

  it('sits on the ground: wider at the knees than it could stand, and not much over a metre high', () => {
    for (const { group } of [praying, resting]) {
      const { min, max } = boxOf(group);
      expect(Math.abs(min.y)).toBeLessThan(0.12);
      expect(max.y).toBeGreaterThan(1);
      expect(max.y).toBeLessThan(1.9);
      expect(max.x - min.x).toBeGreaterThan(1);
    }
  });

  it('wears a robe over its shoulder and one over its legs, in the colour asked for', () => {
    const robe = (o: THREE.Object3D) => meshes(o).filter((m) => m.userData.part === 'robe weave');
    expect(robe(praying.group)).toHaveLength(2);
    const mean = (o: THREE.Object3D) => {
      const c = robe(o)[0].geometry.attributes.color;
      const sum = [0, 0, 0];
      for (let i = 0; i < c.count; i++) for (const k of [0, 1, 2]) sum[k] += c.getComponent(i, k);
      return sum.map((s) => s / c.count);
    };
    const [saffron, amber] = [mean(praying.group), mean(resting.group)];
    // Orange: more red than green, and hardly any blue.
    for (const [r, g, b] of [saffron, amber]) {
      expect(r).toBeGreaterThan(g * 1.3);
      expect(g).toBeGreaterThan(b * 1.3);
    }
    expect(amber).not.toEqual(saffron);
  });

  it('bows slowly while it prays, and only breathes while it rests', () => {
    const goes = (v: typeof praying) => {
      const on = [0, 8.3].map((t) => {
        v.update(t);
        return crown(v.group);
      });
      return on[1].z - on[0].z;
    };
    expect(goes(praying)).toBeGreaterThan(0.1);
    expect(Math.abs(goes(resting))).toBeLessThan(0.03);
  });

  it('is light enough for a town full of others', () => {
    const n = meshes(praying.group).reduce(
      (s, { geometry: g }) => s + (g.index?.count ?? g.attributes.position.count) / 3,
      0,
    );
    expect(n).toBeLessThan(95_000);
  });

  it('leaves nothing on the graphics card behind', () => {
    const v = buildMonk(null, {}, false);
    let gone = 0;
    for (const m of meshes(v.group)) m.geometry.addEventListener('dispose', () => gone++);
    v.dispose();
    expect(gone).toBe(meshes(v.group).length);
  });
});
