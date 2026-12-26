import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FACTORIES, LINES, PUMPS } from '@/lib/art/space-rally-works';
import { STACKS, worksView } from './rally-works';

const find = (g: THREE.Object3D, key: string) => {
  const out: THREE.Object3D[] = [];
  g.traverse((o) => {
    if (o.userData[key] !== undefined) out.push(o);
  });
  return out;
};

describe('the works, drawn', () => {
  const v = worksView();

  it('has a pulse of light along every line, and a mouth for every stack', () => {
    expect(find(v.group, 'flow')).toHaveLength(LINES.length);
    expect(v.stacks).toHaveLength(FACTORIES.length * STACKS.length);
    for (const s of v.stacks)
      expect(
        Math.min(...FACTORIES.map((f) => Math.hypot(f.x - s.at.x, f.z - s.at.z))),
      ).toBeLessThan(30);
  });

  it('nods every pump', () => {
    const [beams] = find(v.group, 'beams') as THREE.InstancedMesh[];
    expect(beams.count).toBe(PUMPS.length);
    const at = (t: number) => {
      v.update(t);
      return PUMPS.map((_, i) => {
        const m = new THREE.Matrix4();
        beams.getMatrixAt(i, m);
        return m.elements[1];
      });
    };
    const [a, b] = [at(0), at(1.5)];
    for (let i = 0; i < PUMPS.length; i++) expect(Math.abs(a[i] - b[i])).toBeGreaterThan(0.01);
  });

  it('stays light enough for a phone', () => {
    let tris = 0;
    v.group.traverse((o) => {
      const m = o as THREE.InstancedMesh;
      if (!m.geometry) return;
      const n = (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
      tris += n * (m.isInstancedMesh ? m.count : 1);
    });
    expect(tris).toBeLessThan(150_000);
  });
});
