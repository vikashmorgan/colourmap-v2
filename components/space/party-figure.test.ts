import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { gesture } from '@/lib/art/race-party';
import { stand } from './party-body';
import { PARTY_CAST } from './party-cast';
import { partyFigure } from './party-figure';
import { shapeOf } from './party-shape';

const top = (f: ReturnType<typeof partyFigure>) => {
  const p = new THREE.Vector3();
  const { position } = f.mesh.geometry.attributes;
  let high = 0;
  for (let i = 0; i < position.count; i += 7)
    high = Math.max(high, f.mesh.localToWorld(f.mesh.getVertexPosition(i, p)).y);
  return high;
};

describe('somebody at the party', () => {
  const shape = shapeOf(PARTY_CAST.officer(), 'far');

  it('stands as he was made, and moves every limb', () => {
    const f = partyFigure(shape);
    f.root.updateMatrixWorld(true);
    const p = new THREE.Vector3();
    const { position } = f.mesh.geometry.attributes;
    for (let i = 0; i < position.count; i += 101) {
      f.mesh.getVertexPosition(i, p);
      expect(p.distanceTo(new THREE.Vector3().fromBufferAttribute(position, i))).toBeLessThan(1e-3);
    }
    const was = top(f);
    // Both arms up in the air.
    stand(f, gesture('stomp', 0).pose);
    f.sway();
    f.root.updateMatrixWorld(true);
    expect(top(f)).toBeGreaterThan(was + 0.1);
  });

  it('has a shadow with the same bones, and is as big as he is', () => {
    const f = partyFigure({ ...shape, size: 1.1 });
    const shadow = f.root.getObjectByName('party shadow') as THREE.SkinnedMesh;
    expect(shadow.skeleton).toBe(f.mesh.skeleton);
    expect(f.root.scale.x).toBeCloseTo(1.1);
  });
});
