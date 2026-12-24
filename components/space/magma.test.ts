import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  MAGMA_FIELDS,
  MAGMA_LEVEL,
  MAGMA_POURS,
  MAGMA_RIVERS,
  MAGMA_WELLS,
} from '@/lib/art/mars-magma';
import { magma, magmaGround, sparks } from './magma';

describe('drawing the magma', () => {
  it('lays every field, river and pour in one sheet, molten parts at one level', () => {
    const g = magmaGround();
    const p = g.attributes.position;
    const mag = g.attributes.aMag;
    const flow = g.attributes.aFlow;
    const box = new THREE.Box3().setFromBufferAttribute(p as THREE.BufferAttribute);
    // From the canyon in the cliff to the canal through the towers.
    expect(box.min.x).toBeLessThan(-2700);
    expect(box.max.x).toBeGreaterThan(2100);
    expect(box.max.y).toBeCloseTo(Math.max(...MAGMA_POURS.map((q) => q.lip[1])), -1);
    let molten = 0;
    for (let i = 0; i < p.count; i++) {
      if (flow.getY(i) || mag.getX(i) >= 0) continue;
      molten++;
      expect(p.getY(i)).toBeLessThan(MAGMA_LEVEL + 1);
    }
    expect(molten).toBeGreaterThan(1000);
    expect((g.index?.count ?? 0) / 3).toBeLessThan(90000);
  });

  it('throws sparks from every well and off the molten ground', () => {
    const s = sparks();
    const at = s.geometry.attributes.aAt;
    const go = s.geometry.attributes.aGo;
    const wells = new Set<string>();
    let drift = 0;
    for (let i = 0; i < at.count; i++)
      if (go.getY(i) > 0) wells.add(`${at.getX(i)},${at.getZ(i)}`);
      else drift++;
    expect(wells.size).toBe(MAGMA_WELLS.length);
    expect(drift).toBeGreaterThan(200);
  });

  it('is all in the Mars air, and costs a phone few draws', () => {
    const group = magma();
    let draws = 0;
    let tris = 0;
    let ground: THREE.Mesh | null = null;
    group.traverse((o) => {
      if (o.userData.magma) ground = o as THREE.Mesh;
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
      draws++;
      if (o instanceof THREE.Mesh && o.geometry.index)
        tris += (o.geometry.index.count / 3) * (o instanceof THREE.InstancedMesh ? o.count : 1);
      if (o instanceof THREE.Mesh && !o.userData.halos)
        expect((o.material as THREE.Material).userData.air).toBe(true);
    });
    expect((ground as unknown as THREE.Mesh).userData.magma).toBe(
      MAGMA_FIELDS.length + MAGMA_RIVERS.length,
    );
    expect(draws).toBeLessThan(10);
    expect(tris).toBeLessThan(260000);
  });
});
