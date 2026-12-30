import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { WOMEN } from '@/lib/art/jack-float';
import { SPORTY, Stretcher } from './stretch';

const skin = new THREE.MeshStandardMaterial();
const mesh = (s: Stretcher) => s.group.children[0] as THREE.SkinnedMesh;
/** Where she reaches, as she stands now. */
const reach = (s: Stretcher) => {
  s.group.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(s.group, true);
};

describe('the women who stretch', () => {
  it('stand on their mats, grown, and light enough for a phone', () => {
    for (const w of WOMEN) {
      const s = new Stretcher(w.who, w.pose, skin, false);
      const b = reach(s);
      expect(Math.abs(b.min.y), `${w.who}`).toBeLessThan(0.06);
      expect(b.max.y).toBeGreaterThan(1.4);
      const g = mesh(s).geometry;
      expect((g.index?.count ?? 0) / 3).toBeLessThan(45_000);
      s.dispose();
    }
  }, 60_000);

  it('each hold their own pose: hands together high, wide apart, one arm over', () => {
    const [tree, lunge, bend] = (['tree', 'lunge', 'bend'] as const).map((p) =>
      reach(new Stretcher(0, p, skin, false)),
    );
    expect(tree.max.y).toBeGreaterThan(lunge.max.y + 0.3);
    expect(lunge.max.x - lunge.min.x).toBeGreaterThan(tree.max.x - tree.min.x + 0.6);
    expect(bend.max.y).toBeGreaterThan(lunge.max.y);
  }, 60_000);

  it('never stand quite still, and can be turned round as in a mirror', () => {
    const s = new Stretcher(SPORTY.length + 1, 'bend', skin, false);
    const { bones } = mesh(s).skeleton;
    const was = bones[1].rotation.z;
    s.update(2);
    expect(Math.abs(bones[1].rotation.z - was)).toBeGreaterThan(0.05);
    const b = reach(s);
    s.mirror();
    expect(reach(s).max.x).toBeCloseTo(-b.min.x, 3);
  }, 60_000);
});
