import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PARKED } from '@/components/ride/bike-kit';
import { RACER_IDS, rideOf } from '@/lib/art/racers';
import { racerBody } from './cast';
import { buildMount } from './machines';

const mount = (id: (typeof RACER_IDS)[number], over: object = {}) => {
  const view = buildMount(id, rideOf(id), null, false);
  const body = racerBody(id, null, false);
  view.seat(body);
  for (let i = 0; i < 20; i++) view.update({ ...PARKED, t: i / 20, lean: 0.3, ...over });
  view.group.updateMatrixWorld(true);
  return { view, body };
};
/** The points of what somebody is made of, bent as they sit. */
const points = (o: THREE.Object3D) => {
  const out: THREE.Vector3[] = [];
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    if (m instanceof THREE.SkinnedMesh) m.skeleton.update();
    const n = m.geometry.attributes.position.count;
    for (let i = 0; i < n; i += 5)
      out.push(m.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.matrixWorld));
  });
  return out;
};

/** As Mars does once the card has a shape: whatever is still keeps no copy (components/space/spare.ts). */
const forget = (o: THREE.Object3D) =>
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    for (const a of Object.values(m.geometry.attributes) as THREE.BufferAttribute[])
      if (a.usage === THREE.StaticDrawUsage) a.array = a.array.slice(0, 0);
  });

describe('the riders', () => {
  it.each(RACER_IDS)('%s still moves whole when the page has dropped its copies', (id) => {
    const { view, body } = mount(id);
    forget(body.root);
    view.update({ ...PARKED, t: 2, lean: 0.3, bank: 0.3 });
    body.root.traverse((m) => {
      if (!(m instanceof THREE.Mesh)) return;
      const at = m.geometry.attributes.position as THREE.BufferAttribute;
      if (at.usage === THREE.DynamicDrawUsage) expect(Number.isFinite(at.getX(0))).toBe(true);
      if (m instanceof THREE.SkinnedMesh) expect(m.boundingSphere?.radius).toBeGreaterThan(0.1);
    });
  });

  it.each(RACER_IDS)('%s sits whole on their bike, light enough for a phone', (id) => {
    const { body } = mount(id);
    const all = points(body.root);
    expect(all.every((p) => Number.isFinite(p.x + p.y + p.z))).toBe(true);
    const box = new THREE.Box3().setFromPoints(all);
    expect(box.max.y).toBeGreaterThan(1.5);
    expect(box.max.y).toBeLessThan(3.4);
    // The Comrade's coat flies out behind him, wider than any body.
    expect(box.max.x - box.min.x).toBeLessThan(2.4);
    let faces = 0;
    body.root.traverse((o) => {
      if (o instanceof THREE.Mesh)
        faces += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
    });
    expect(faces).toBeLessThan(150_000);
  });

  it('the lizard has a tail that streams out behind, away from the bend', () => {
    const tip = (bank: number) => {
      const { body } = mount('skink', { bank });
      return points(body.root).reduce((a, p) => (p.z < a.z ? p : a));
    };
    const [left, straight, right] = [0.5, 0, -0.5].map(tip);
    expect(straight.z).toBeLessThan(-1);
    expect(left.x - right.x).not.toBeCloseTo(0, 1);
    expect(Math.sign(left.x - straight.x)).toBe(-Math.sign(right.x - straight.x));
  });

  it('the lizard wears its fur hat, and nobody else does', () => {
    const furry = (id: (typeof RACER_IDS)[number]) => {
      let found = false;
      mount(id).body.root.traverse((o) => {
        if (o.userData.part === 'hat fur') found = true;
      });
      return found;
    };
    expect(furry('skink')).toBe(true);
    expect(furry('buzzard')).toBe(false);
  });

  it.each([
    'skink',
    'comrade',
    'hound',
    'nine',
    'fathom',
    'velvet',
  ] as const)('%s holds on', (id) => {
    const { body } = mount(id);
    const at = body.arms.map((a) => a.tip.getWorldPosition(new THREE.Vector3()));
    expect(at[0].x).toBeGreaterThan(0.1);
    expect(at[1].x).toBeLessThan(-0.1);
    for (const p of at) expect(p.z).toBeGreaterThan(0);
  });
});
