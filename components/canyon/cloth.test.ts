import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { stuffs } from '@/components/mothership/tailor';
import { blowing, hood, wound } from './cloth';

const mats = stuffs(null);
const wear = { base: '#888888' };

describe('cloth of the canyon', () => {
  it('a hood goes round the head and leaves the face free', () => {
    const head = new THREE.Group();
    hood(head, mats, { wear, open: 1.2, size: [0.18, 0.2, 0.2], peak: 0.03, rim: '#222222' });
    head.updateMatrixWorld(true);
    const from = (way: THREE.Vector3) =>
      new THREE.Raycaster(new THREE.Vector3(), way).intersectObject(head, true).length;
    expect(from(new THREE.Vector3(0, 0, 1))).toBe(0);
    expect(from(new THREE.Vector3(0, 0.4, -1).normalize())).toBeGreaterThan(0);
    expect(from(new THREE.Vector3(1, 0.1, -0.2).normalize())).toBeGreaterThan(0);
  });

  it('a wound cloth stays round the neck', () => {
    const chest = new THREE.Group();
    wound(chest, mats, [[0.6, 0.15, 0.04, 0.05]], wear);
    const { min, max } = new THREE.Box3().setFromObject(chest);
    expect(min.y).toBeGreaterThan(0.45);
    expect(max.y).toBeLessThan(0.7);
  });

  it('moves with the time, in the same number of points', () => {
    const on = new THREE.Group();
    const at = (u: number, v: number, t: number) => new THREE.Vector3(u, v, Math.sin(t) * v);
    const blow = blowing(on, mats, 'flag', at, [4, 4], wear);
    const p = (on.children[0] as THREE.Mesh).geometry.attributes.position;
    expect(p.getZ(p.count - 1)).toBeCloseTo(0);
    blow(1, 0);
    expect(p.count).toBe(25);
    expect(p.getZ(p.count - 1)).toBeCloseTo(Math.sin(1));
  });
});
