import * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { DESERT_LIZARDS, type DesertLizard } from '@/lib/art/desert-lizards';
import { buildDesertLizard, type DesertLizardView } from './crew';

const made = new Map<DesertLizard, DesertLizardView>();
const lizard = (who: DesertLizard) => {
  const v = made.get(who) ?? buildDesertLizard(who, null, false);
  made.set(who, v);
  return v;
};
afterAll(() => {
  for (const v of made.values()) v.dispose();
});
const meshes = (v: DesertLizardView) => {
  const all: THREE.Mesh[] = [];
  v.group.traverse((o) => {
    if (o instanceof THREE.Mesh) all.push(o);
  });
  return all;
};
/** Where it really is: skinned corners, moved by their bones. */
const bounds = (v: DesertLizardView) => {
  v.group.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const p = new THREE.Vector3();
  for (const m of meshes(v)) {
    const n = m.geometry.attributes.position.count;
    for (let i = 0; i < n; i += 7)
      box.expandByPoint(m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld));
  }
  return box;
};

describe.each(DESERT_LIZARDS)('%s', (who) => {
  it('is at most four pieces to draw, light enough for a phone', () => {
    const all = meshes(lizard(who));
    expect(all.length).toBeLessThanOrEqual(4);
    const corners = all.reduce(
      (n, m) => n + (m.geometry.index ?? m.geometry.attributes.position).count,
      0,
    );
    expect(corners / 3).toBeLessThan(135_000);
  });

  it('stands on the ground, as tall as asked, with no broken corner', () => {
    const v = lizard(who);
    v.update(0);
    v.update(0.05);
    const b = bounds(v);
    expect(b.min.y).toBeGreaterThan(-0.15);
    // The bare one is folded low over his front leg.
    expect(b.max.y).toBeGreaterThan({ chief: 3, bare: 1.7 }[who as string] ?? 2);
    for (const m of meshes(v))
      expect(m.geometry.attributes.position.array.every((n) => Number.isFinite(n))).toBe(true);
  });

  it('has bones that hold every corner', () => {
    for (const m of meshes(lizard(who))) {
      if (!(m instanceof THREE.SkinnedMesh)) continue;
      const w = m.geometry.attributes.skinWeight;
      for (let i = 0; i < w.count; i += 97)
        expect(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i)).toBeCloseTo(1);
    }
  });
});

describe('the lizard men of the desert', () => {
  it('wear cloth, all but the bare one', () => {
    for (const who of DESERT_LIZARDS)
      expect(meshes(lizard(who)).some((m) => m.geometry.attributes.aFree)).toBe(who !== 'bare');
  });

  it('move as they run', () => {
    const v = lizard('scarf');
    v.update(10, 1);
    const was = bounds(v);
    v.update(10.1, 1);
    expect(bounds(v).equals(was)).toBe(false);
  });
});
