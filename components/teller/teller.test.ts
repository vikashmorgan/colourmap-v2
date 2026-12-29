import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { GLASS, reading, SEAT_Z, TELLER_SIZE, TENT } from '@/lib/art/fortune';
import { HEAD_AT, outside } from './body';
import { tresses } from './hair';
import { TENT_LIGHT } from './light';
import { buildTeller, type TellerView } from './teller';
import { tentAt } from './tent';

vi.setConfig({ testTimeout: 60_000 });

describe('the fortune teller', () => {
  let v: TellerView;
  const head = () => v.group.getObjectByName('head') as THREE.Object3D;
  const run = (
    from: number,
    secs: number,
    ...how: [THREE.Vector3 | null, Parameters<TellerView['update']>[2]]
  ) => {
    for (let t = 0; t < secs; t += 0.05) v.update(from + t, ...how);
  };
  beforeAll(() => {
    v = buildTeller(null, false);
  }, 60_000);
  afterAll(() => v.dispose());

  it('is made of whole shapes, few enough for a phone', () => {
    let tris = 0;
    v.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const { index, attributes } = o.geometry as THREE.BufferGeometry;
      for (const n of attributes.position.array) if (!Number.isFinite(n)) throw new Error(o.name);
      tris += (index?.count ?? attributes.position.count) / 3;
    });
    expect(tris).toBeLessThan(200_000);
  });

  it('sits behind the glass', () => {
    const at = new THREE.Vector3();
    const mid = new THREE.Vector3(0, GLASS.y, GLASS.z);
    v.group.updateWorldMatrix(true, true);
    expect(head().getWorldPosition(at).z).toBeLessThan(GLASS.z);
    expect(at.y).toBeCloseTo(HEAD_AT.y * TELLER_SIZE, 3);
    const glass = v.group.getObjectByName('glass') as THREE.Object3D;
    expect(glass.getWorldPosition(at).distanceTo(mid)).toBeLessThan(0.001);
  });

  it('looks into the glass, up at you when you come, and up again for her last line', () => {
    run(0, 4, null, null);
    const down = head().rotation.x;
    run(4, 4, new THREE.Vector3(1, 2.9, 1.5), null);
    const up = head().rotation.x;
    expect(up).toBeLessThan(down - 0.15);
    // Toward where you stand.
    expect(head().rotation.y).toBeGreaterThan(0.05);
    const you = new THREE.Vector3(0, 2.5, SEAT_Z + 4);
    run(8, 4, you, { shows: 'horn', now: reading(6) });
    expect(head().rotation.x).toBeGreaterThan(up + 0.15);
    run(12, 4, you, { shows: 'horn', now: reading(14.5) });
    expect(head().rotation.x).toBeLessThan(down - 0.15);
  });

  it('is lit more by the glass while a picture stands in it', () => {
    v.update(20, null, null);
    const dim = TENT_LIGHT.uShine.value;
    v.update(20.05, null, { shows: 'ship', now: reading(6) });
    expect(TENT_LIGHT.uShine.value).toBeGreaterThan(dim + 0.5);
  });
});

describe('what hangs', () => {
  it('her hair falls over her shoulders and not into them', () => {
    for (const lock of tresses(24, HEAD_AT)) {
      expect(lock[lock.length - 1].y).toBeLessThan(HEAD_AT.y - 0.2);
      for (const { x, y, z } of lock) expect(outside(x, y, z)).toBeGreaterThan(-0.012);
    }
  });

  it('the cloth of the tent runs from the mast over the eaves to the ground', () => {
    expect(tentAt(1, 0).y).toBeCloseTo(TENT.top);
    expect(tentAt(1, 0.5).y).toBeGreaterThan(TENT.eaves - 0.4);
    expect(tentAt(1, 1).y).toBeCloseTo(0);
    const foot = tentAt(1, 1);
    expect(Math.hypot(foot.x, foot.z)).toBeGreaterThan(TENT.r - 0.4);
  });
});
