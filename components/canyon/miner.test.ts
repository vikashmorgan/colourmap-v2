import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRebel } from '@/components/mothership/rebels';
import { cinder } from './miner';

describe('Cinder', () => {
  it('has a hood, and a hose that starts at the mask wherever he looks', () => {
    const v = buildRebel('robot-lone', null, cinder, false);
    const parts = new Map<string, THREE.Object3D>();
    v.group.traverse((o) => {
      if (o.userData.part) parts.set(o.userData.part, o);
    });
    expect(parts.has('hood weave')).toBe(true);
    const hose = parts.get('hose') as THREE.SkinnedMesh;
    const end = (turn: number, i: number) => {
      v.update(0, 0);
      for (let k = 0; k < 80; k++) v.look(turn);
      v.group.updateMatrixWorld(true);
      return hose.localToWorld(hose.getVertexPosition(i, new THREE.Vector3()));
    };
    const last = hose.geometry.attributes.position.count - 1;
    const [near, far] = [end(0, 0), end(0, last)];
    expect(end(0.7, 0).distanceTo(near)).toBeGreaterThan(0.02);
    expect(end(0.7, last).distanceTo(far)).toBeLessThan(0.01);
    v.dispose();
  });
});
