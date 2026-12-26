import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRebel } from './rebels';

const parts = (g: THREE.Object3D) => {
  const all = new Map<string, THREE.Mesh>();
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) all.set(o.userData.part, o);
  });
  return all;
};

describe('the Hunter', () => {
  it('wears the hat, the plated mask with its light, the coat, and boots', () => {
    const r = buildRebel('hunter');
    const names = [...parts(r.group).keys()];
    expect(names).toEqual(
      expect.arrayContaining([
        'hat soft',
        'mask metal',
        'mask glass',
        'mask glow',
        'coat soft',
        'skirt soft',
        'boot soft',
      ]),
    );
    r.dispose();
  });

  it('shows his line of light under the brim to someone standing in front of him', () => {
    const r = buildRebel('hunter');
    r.update(0, 0);
    r.group.updateMatrixWorld(true);
    const glow = parts(r.group).get('mask glow') as THREE.Mesh;
    const line = new THREE.Box3().setFromObject(glow);
    const at = new THREE.Vector3(0, 0, line.max.z);
    at.y = glow.getWorldPosition(new THREE.Vector3()).y + 0.034 * 1.2;
    const eye = new THREE.Vector3(0, 2.1, 4);
    const ray = new THREE.Raycaster(eye, at.sub(eye).normalize());
    expect(ray.intersectObject(r.group, true)[0].object).toBe(glow);
    r.dispose();
  });

  it('keeps his boots on the floor, and lets the coat follow his stride', () => {
    const r = buildRebel('hunter');
    const coat = parts(r.group).get('skirt soft')?.parent as THREE.Object3D;
    const swing: number[] = [];
    for (let t = 0; t < 1; t += 0.1) {
      r.update(t, 1);
      r.group.updateMatrixWorld(true);
      expect(Math.abs(new THREE.Box3().setFromObject(r.group, true).min.y)).toBeLessThan(0.1);
      // How far a point a metre down the skirt has swung back, and that its top stays shut.
      swing.push(new THREE.Vector3(0, -1, 0).applyMatrix4(coat.matrix).z);
      expect(new THREE.Vector3(0, 0, -0.2).applyMatrix4(coat.matrix).y).toBeCloseTo(0.06, 5);
    }
    expect(Math.max(...swing) - Math.min(...swing)).toBeGreaterThan(0.2);
    r.dispose();
  });

  it('is light enough to draw: few pieces, fewer triangles than you', () => {
    const count = (kind: 'hunter' | 'nomad' | 'lanternBall') => {
      const r = buildRebel(kind);
      let [draws, triangles] = [0, 0];
      r.group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        draws++;
        triangles += (o.geometry.index ?? o.geometry.attributes.position).count / 3;
      });
      r.dispose();
      return { draws, triangles };
    };
    const you = count('lanternBall');
    for (const kind of ['hunter', 'nomad'] as const) {
      expect(count(kind).draws).toBeLessThan(55);
      expect(count(kind).triangles).toBeLessThan(you.triangles);
    }
  });
});
