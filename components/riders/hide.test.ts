import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { flesh, type Lump } from '@/lib/art/flesh';
import { garment, under } from './hide';

const ARM: Lump[] = [{ bone: 3, a: [0, 0, 0], b: [0, 1, 0], r0: 0.1, r1: 0.1 }];
const sleeve = () =>
  garment({
    over: ARM,
    off: 0.02,
    keep: ([, y]) => 0.5 - y,
    base: '#553322',
    worn: '#aa8866',
    hem: '#ccaa88',
    fine: 0.03,
  });

describe('leather', () => {
  it('lies over the muscle, ends where it is cut, and is as thick as leather there', () => {
    const p = sleeve().attributes.position;
    let [top, least] = [-1, 1];
    for (let i = 0; i < p.count; i++) {
      top = Math.max(top, p.getY(i));
      if (p.getY(i) > 0.1) least = Math.min(least, Math.hypot(p.getX(i), p.getZ(i)));
    }
    expect(top).toBeCloseTo(0.5, 2);
    // The edge is turned in.
    expect(least).toBeGreaterThan(0.1);
    expect(least).toBeLessThan(0.115);
  });

  it('goes with the bone under it', () => {
    const { skinIndex, skinWeight } = sleeve().attributes;
    for (let i = 0; i < skinIndex.count; i += 7) {
      expect(skinIndex.getX(i)).toBe(3);
      expect(skinWeight.getX(i)).toBeCloseTo(1);
    }
  });

  it('hides the skin it covers, and only that', () => {
    const f = flesh(ARM, 0.03);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(f.position, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(f.bones, 4));
    g.setIndex(new THREE.BufferAttribute(f.index, 1));
    const seen = under(g, ([, y]) => y < 0.4);
    expect(seen.count).toBeGreaterThan(0);
    expect(seen.count).toBeLessThan(f.index.length * 0.75);
    expect(() => under(new THREE.BufferGeometry().copy(g).setIndex(null), () => true)).toThrow();
  });
});
