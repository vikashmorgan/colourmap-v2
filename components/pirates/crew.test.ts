import * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { PIRATES, type PirateId } from '@/lib/art/pirates';
import { buildPirate, type PirateView } from './crew';

/** Built once each, as on a phone. */
const made = new Map<PirateId, PirateView>();
const pirate = (id: PirateId) => {
  const v = made.get(id) ?? buildPirate(id, null, false);
  made.set(id, v);
  return v;
};
afterAll(() => {
  for (const v of made.values()) v.dispose();
});
const meshes = (v: PirateView) => {
  const all: THREE.Mesh[] = [];
  v.group.traverse((o) => {
    if (o instanceof THREE.Mesh) all.push(o);
  });
  return all;
};
const triangles = (v: PirateView) =>
  meshes(v).reduce((n, m) => {
    const { index, drawRange } = m.geometry;
    return n + Math.min(index?.count ?? 0, drawRange.count) / 3;
  }, 0);

/** What turns: the captain's is on his bones, the others' is by itself on the body. */
const headOf = (v: PirateView) => {
  if (v.kind !== 'hask')
    return v.group.children[1].children.find((o) => o.userData.moving && !('geometry' in o));
  let head: THREE.Object3D | null = null;
  v.group.traverse((o) => {
    if (o.userData.head) head = o;
  });
  return (head as THREE.Object3D | null)?.parent;
};

describe.each(PIRATES.map((p) => p.id))('%s', (id) => {
  it('stands on the floor, a head taller or less than a man, light enough for a phone', () => {
    const v = pirate(id);
    v.update(0);
    v.update(0.05);
    v.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(v.group);
    expect(box.min.y).toBeGreaterThan(-0.2);
    expect(box.min.y).toBeLessThan(0.05);
    expect(box.max.y).toBeGreaterThan(1.6);
    // Hask's crest stands over that.
    expect(box.max.y).toBeLessThan(id === 'hask' ? 2.55 : 2.4);
    expect(meshes(v).length).toBeLessThanOrEqual(id === 'hask' ? 52 : 25);
    expect(triangles(v)).toBeLessThan(125_000);
    expect(v.kind).toBe(id);
  });

  it('has no broken corner anywhere', () => {
    for (const m of meshes(pirate(id))) {
      const at = m.geometry.attributes.position.array;
      expect(at.every((n) => Number.isFinite(n))).toBe(true);
    }
  });

  it('turns its head to you, but never right round', () => {
    const v = pirate(id);
    const head = headOf(v);
    for (let t = 1; t < 5; t += 0.05) v.update(t, 3);
    expect(head?.rotation.y).toBeGreaterThan(0.05);
    expect(head?.rotation.y).toBeLessThan(0.8);
    for (let t = 5; t < 9; t += 0.05) v.update(t, -3);
    expect(head?.rotation.y).toBeLessThan(-0.05);
  });
});

describe('fur and hair', () => {
  it('thins on Hask, Dray and Skarn, and there is none on the others', () => {
    for (const { id } of PIRATES) {
      const v = pirate(id);
      const all = triangles(v);
      v.thin(0);
      const bare = triangles(v);
      v.thin(1);
      expect(triangles(v)).toBe(all);
      if (['hask', 'dray', 'skarn'].includes(id)) expect(bare).toBeLessThan(all * 0.97);
      else expect(bare).toBe(all);
    }
  });
});

it('wears more hair on a computer than on a phone', () => {
  const fine = buildPirate('skarn', null, true);
  expect(triangles(fine)).toBeGreaterThan(triangles(pirate('skarn')) * 1.5);
  fine.dispose();
});
