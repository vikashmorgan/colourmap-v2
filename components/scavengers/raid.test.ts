import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Gesture } from '@/lib/art/toll-talk';
import { TOLL_TALK } from '@/lib/art/toll-talk';
import { buildRaider, type Doing, gesture, RAIDER_LOOKS, type RaiderBody, through } from './raid';

const settle = (b: RaiderBody, doing: Doing = {}, walk = 0) => {
  for (let i = 0; i < 60; i++) b.update(1 + i / 60, walk, doing);
  b.group.updateMatrixWorld(true);
};
const part = (g: THREE.Object3D, name: string) => {
  let found: THREE.Object3D | undefined;
  g.traverse((o) => {
    if (o.userData.part === name) found = o;
  });
  return found as THREE.Object3D;
};
const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o, true);

describe('the Scavengers who fight', () => {
  it.each(RAIDER_LOOKS)('%s stands on the floor, light enough for a phone', (look) => {
    const b = buildRaider(look, null, false);
    settle(b);
    expect(b.head().y).toBeGreaterThan(1.6);
    let n = 0;
    let feet = Number.POSITIVE_INFINITY;
    b.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      n += (o.geometry.index ?? o.geometry.attributes.position).count / 3;
      if (o.parent?.userData.part !== 'weapon') feet = Math.min(feet, box(o).min.y);
    });
    expect(n).toBeLessThan(160_000);
    expect(Math.abs(feet)).toBeLessThan(0.3);
    b.dispose();
  });

  it('holds his bat up before him, and brings it down in front', () => {
    const b = buildRaider('wrench', null, false);
    settle(b);
    const w = part(b.group, 'weapon');
    expect(box(w).max.y).toBeGreaterThan(1.3);
    settle(b, { blow: 0.5 });
    const high = box(w).max.y;
    settle(b, { blow: 0.68 });
    expect(box(w).max.y).toBeLessThan(high - 0.7);
    expect(box(w).max.z).toBeGreaterThan(0.7);
    b.dispose();
  });

  it.each(['gunner', 'treads'] as const)('%s points his gun straight ahead', (look) => {
    const b = buildRaider(look, null, false);
    settle(b, { aims: true });
    const tip = b.muzzle() as THREE.Vector3;
    const hand = part(b.group, 'gun').getWorldPosition(new THREE.Vector3());
    const way = tip.clone().sub(hand).normalize();
    expect(way.z).toBeGreaterThan(0.9);
    b.dispose();
  });

  it('has a gesture of its own for every line of the talk', () => {
    const all = new Set(TOLL_TALK.flatMap((b) => (b.gesture ? [b.gesture] : [])));
    for (const g of all as Set<Gesture>)
      for (const t of [0, 0.9, 3])
        for (const v of [...gesture(g, t).right, ...gesture(g, t).left])
          expect(Number.isFinite(v)).toBe(true);
  });

  it('goes through its poses in order', () => {
    const line: Parameters<typeof through>[0] = [
      [0, { bow: 0 }],
      [0.5, { bow: 1 }],
      [1, { bow: 0 }],
    ];
    expect(through(line, 0.25).bow).toBeCloseTo(0.5);
    expect(through(line, 0.5).bow).toBeCloseTo(1);
    expect(through(line, 1).bow).toBeCloseTo(0);
  });
});
