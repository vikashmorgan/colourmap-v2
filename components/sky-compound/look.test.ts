import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type Shine, Shining } from './look';

const one: Shine = {
  at: [1, 2, 3],
  yaw: 0,
  w: 1,
  h: 1,
  round: 1,
  u: 1.25,
  lit: 0.9,
  seen: 1,
};

describe('what shines', () => {
  it('has glow, body and mirror where it stands, and never more than there are places for', () => {
    const s = new Shining(3);
    s.draw([one, one]);
    expect(s.count).toBe(2);
    expect(s.group.children).toHaveLength(4);
    const m = new THREE.Matrix4();
    for (const mesh of s.group.children as THREE.InstancedMesh[]) {
      mesh.getMatrixAt(1, m);
      expect(new THREE.Vector3().setFromMatrixPosition(m).toArray()).toEqual([1, 2, 3]);
    }
    s.draw(Array.from({ length: 9 }, () => one));
    expect(s.count).toBe(3);
    expect(new Shining(3, null, false).group.children).toHaveLength(2);
  });
});
