import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { CREATURES } from '@/lib/art/creatures';

import { buildCreature, markTip } from './creatures';

const heightOf = (o: THREE.Object3D) => {
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o);
  return box;
};

describe('buildCreature', () => {
  it.each(
    CREATURES.map((c) => [c.id, c] as const),
  )('builds %s standing on the ground', (_, spec) => {
    const c = buildCreature(spec);
    c.update(0, 0, 0);
    const box = heightOf(c.group);
    expect(box.min.y).toBeGreaterThan(-0.15);
    expect(box.max.y).toBeGreaterThan(spec.height * 0.8);
    c.dispose();
  });

  it('gives lizardmen a tail and goblins none', () => {
    for (const spec of CREATURES) {
      const c = buildCreature(spec);
      expect(c.joints.tail.length > 0).toBe(spec.kind === 'lizard');
      c.dispose();
    }
  });

  it('keeps the lizardmen chest plain scaled skin, with no belly plates', () => {
    const spec = CREATURES.find((c) => c.kind === 'lizard');
    if (!spec) throw new Error('no lizard');
    const c = buildCreature(spec);
    const bellyOnChest = c.joints.spine.children.filter((o) => {
      const mat = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
      return (
        (o as THREE.Mesh).isMesh && mat?.color?.getHexString() === spec.belly.slice(1).toLowerCase()
      );
    });
    expect(bellyOnChest).toHaveLength(0);
    c.dispose();
  });

  it('moves the legs when walking and the weapon arm when striking', () => {
    const c = buildCreature(CREATURES[0]);
    c.update(0.3, 0, 0);
    const rest = c.joints.shoulderR.rotation.x;
    const standHip = c.joints.hipL.rotation.x;
    c.update(0.3, 1, 0);
    expect(c.joints.hipL.rotation.x).not.toBeCloseTo(standHip);
    c.update(0.3, 0, 0.4);
    expect(c.joints.shoulderR.rotation.x).not.toBeCloseTo(rest);
    c.dispose();
  });

  it('holds the butcher knife and other blades edge-first, the flat upright, not lying flat', () => {
    for (const id of ['grenna', 'skiv', 'kesh']) {
      const spec = CREATURES.find((c) => c.id === id);
      if (!spec) throw new Error(id);
      const c = buildCreature(spec);
      const tip = c.group.getObjectByName('tip');
      const w = tip?.parent;
      if (!w) throw new Error(`no weapon tip on ${id}`);
      // The weapon as the hand holds it, measured in the hand's own frame.
      const held = w.clone();
      held.position.set(0, 0, 0);
      held.updateMatrixWorld(true);
      const size = new THREE.Box3().setFromObject(held).getSize(new THREE.Vector3());
      expect(size.z).toBeGreaterThan(size.y);
      expect(size.y).toBeGreaterThan(size.x * 1.5);
      c.dispose();
    }
  });
});

describe('markTip', () => {
  it('marks the far end of a weapon and a point a third of the way along', () => {
    const w = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1, 0.1));
    m.position.y = 0.5;
    w.add(m);
    markTip(w);
    expect(w.getObjectByName('tip')?.position.y).toBeCloseTo(1);
    expect(w.getObjectByName('tipBase')?.position.y).toBeCloseTo(0.35);
  });
});
