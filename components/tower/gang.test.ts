import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BELL_MOVES, BOXER_MOVES, GANG, GANG_POSES, type GangKind, gangster } from './gang';

const KINDS = Object.keys(GANG) as GangKind[];

describe('the Robot Mafia', () => {
  it('builds each of them light enough for a phone, and whole', () => {
    for (const kind of KINDS) {
      const r = gangster(kind, null, 0.4);
      expect(r.triangles, kind).toBeGreaterThan(8000);
      expect(r.triangles, kind).toBeLessThan(45000);
      const mesh = r.group.children[0] as THREE.SkinnedMesh;
      const p = mesh.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i += 97)
        expect(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i)), kind).toBe(true);
      r.dispose();
    }
  });

  it('is finer for a portrait than in the fight', () => {
    const [near, far] = [gangster('hose', null, 1), gangster('hose', null, 0.5)];
    expect(far.triangles).toBeLessThan(near.triangles / 3);
    near.dispose();
    far.dispose();
  });

  it('lets the Glass One be seen through', () => {
    const r = gangster('valve', null, 0.4);
    let clear = 0;
    r.group.traverse((o) => {
      if (o instanceof THREE.Mesh && (o.material as THREE.Material).transparent) clear++;
    });
    expect(clear).toBeGreaterThan(0);
    r.dispose();
  });

  it('has the Boss both stand and sit', () => {
    const [up, down] = GANG_POSES.don;
    expect(down.hips.y).toBeLessThan(up.hips.y - 0.2);
  });

  it('gives every pose two hands and two feet', () => {
    const all = [
      ...Object.values(GANG_POSES).flat(),
      ...Object.values(BELL_MOVES),
      ...Object.values(BOXER_MOVES),
    ];
    for (const p of all) {
      expect(p.hands).toHaveLength(2);
      expect(p.feet).toHaveLength(2);
    }
  });
});
