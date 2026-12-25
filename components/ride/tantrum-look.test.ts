import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bareLeg, sleeve, tantrumHead, tantrumMats, tantrumSuit } from './tantrum-look';

const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);

describe('how Emperor Tantrum looks', () => {
  const m = tantrumMats(null);

  it('has hair bigger than his head, and swirls for eyes when he is knocked silly', () => {
    const { head, hair, silly } = tantrumHead(m, null);
    head.updateMatrixWorld(true);
    const [all, wig] = [box(head), box(hair)];
    expect(wig.max.y).toBeCloseTo(all.max.y, 1);
    expect(wig.max.x - wig.min.x).toBeGreaterThan(1.8);
    silly(true);
    expect(hair.visible).toBe(false);
    silly(false);
    expect(hair.visible).toBe(true);
  });

  it('wears a tie down past the jacket that swings', () => {
    const { group, lay } = tantrumSuit(m);
    const tie = group.children.at(-1) as THREE.Mesh;
    const low = () => {
      tie.geometry.computeBoundingBox();
      return (tie.geometry.boundingBox as THREE.Box3).clone();
    };
    const jacket = box(group.children[0]);
    expect(low().min.y).toBeLessThan(jacket.min.y - 0.1);
    const was = low().max.x;
    lay(0.8, 0);
    expect(low().max.x).toBeGreaterThan(was + 0.1);
  });

  it('makes each limb of an upper part, a joint, a lower part and an end', () => {
    for (const { parts } of [sleeve(m, 0.33, 0.32), bareLeg(m, 0.46, 0.46)]) {
      expect(parts).toHaveLength(4);
      for (const p of parts) expect(box(p).isEmpty()).toBe(false);
    }
  });
});
