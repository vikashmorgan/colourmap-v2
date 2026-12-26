import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HEAD_KINDS, type HeadKind, rebelHead } from './rebel-heads';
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

  it('carry antennas or blades that go up and back from the ears, except the plain one', () => {
    const back = (kind: HeadKind) => head(kind).box.min.z;
    for (const kind of ['swept', 'fin', 'tall', 'lone', 'blade'] as const)
      expect(back(kind), kind).toBeLessThan(back('plain') - 0.04);
    expect(head('lone').box.max.y).toBeGreaterThan(head('swept').box.max.y);
  });
});
