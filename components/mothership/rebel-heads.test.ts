import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CREST_KINDS, HEAD_KINDS, type HeadKind, rebelHead } from './rebel-heads';
import { stuffs } from './tailor';

const mats = stuffs(null);
const head = (kind: HeadKind) => {
  const g = rebelHead(kind, mats);
  g.updateMatrixWorld(true);
  const part = (name: string) =>
    g.children.find((o) => o.userData.part === `head ${name}`) as THREE.Mesh;
  return { g, part, box: new THREE.Box3().setFromObject(g) };
};

describe('the robot heads', () => {
  it('all show a line of light across a dark visor to someone in front of them', () => {
    for (const kind of HEAD_KINDS) {
      const { g, part } = head(kind);
      for (const x of [-0.05, 0.05]) {
        const met = new Set<THREE.Object3D>();
        for (let y = -0.03; y < 0.1; y += 0.001) {
          const ray = new THREE.Raycaster(new THREE.Vector3(x, y, 2), new THREE.Vector3(0, 0, -1));
          met.add(ray.intersectObject(g, true)[0].object);
        }
        expect(met, kind).toContain(part('glow'));
        expect(met, kind).toContain(part('glass'));
      }
    }
  });

  it('are closed on top, with no hat to hide them', () => {
    for (const kind of HEAD_KINDS) {
      const { g } = head(kind);
      for (const [x, z] of [
        [0, 0],
        [0.05, 0.03],
        [-0.05, -0.04],
        [0, -0.08],
      ]) {
        const down = new THREE.Raycaster(new THREE.Vector3(x, 2, z), new THREE.Vector3(0, -1, 0));
        expect(down.intersectObject(g, true)[0].point.y, kind).toBeGreaterThan(0.1);
      }
    }
  });

  it('carry antennas that go up and back from the ears, except the plain one', () => {
    const back = (kind: HeadKind) => head(kind).box.min.z;
    for (const kind of ['swept', 'fin', 'tall', 'lone'] as const)
      expect(back(kind), kind).toBeLessThan(back('plain') - 0.04);
    expect(head('lone').box.max.y).toBeGreaterThan(head('swept').box.max.y);
  });

  it('go dark without their line of light, and are the same otherwise', () => {
    for (const kind of HEAD_KINDS) {
      const lit = (line: boolean) => {
        const g = rebelHead(kind, mats, { line });
        const glow = g.children.find((o) => o.userData.part === 'head glow');
        const at = new THREE.Vector3(0, 0, 0);
        const box = glow && new THREE.Box3().setFromObject(glow);
        return { front: box ? box.max.z : at.z, size: new THREE.Box3().setFromObject(g) };
      };
      const [on, off] = [lit(true), lit(false)];
      expect(on.front, kind).toBeGreaterThan(0.1);
      expect(off.front, kind).toBeLessThan(0.05);
      expect(off.size.max.y, kind).toBeCloseTo(on.size.max.y, 4);
    }
  });

  it('wears a crest that stands well above its helmet', () => {
    const bare = new THREE.Box3().setFromObject(rebelHead('plain', mats)).max.y;
    for (const crest of CREST_KINDS) {
      const top = new THREE.Box3().setFromObject(rebelHead('fin', mats, { crest })).max.y;
      expect(top - bare, crest).toBeGreaterThan(0.1);
    }
  });
});
