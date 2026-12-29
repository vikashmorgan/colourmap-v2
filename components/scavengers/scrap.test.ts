import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { stuffs } from '@/components/mothership/tailor';
import { type Site, shop } from '@/components/robots/kit';
import { PAINT } from './heads';
import { chain, hatch, saw, tyre, WEAPONS, type Weapon } from './scrap';

const site = (): Site => ({ p: shop(null, false), g: new THREE.Group(), t: PAINT.treads });
const size = (g: THREE.Object3D) =>
  new THREE.Box3().setFromObject(g, true).getSize(new THREE.Vector3());

describe('scrap', () => {
  it('makes a whole tyre round, and part of one shorter', () => {
    const [a, b] = [site(), site()];
    tyre(a, stuffs(null), a.g, 0.2, 0.06);
    tyre(b, stuffs(null), b.g, 0.2, 0.06, Math.PI);
    expect(size(a.g).x).toBeCloseTo(size(a.g).y, 1);
    expect(size(b.g).y).toBeLessThan(size(a.g).y * 0.65);
  });

  it('makes half a saw for a crest', () => {
    const [a, b] = [site(), site()];
    saw(a, a.g, 0.19);
    saw(b, b.g, 0.19, Math.PI);
    expect(size(a.g).y).toBeGreaterThan(0.36);
    expect(size(b.g).y).toBeLessThan(0.21);
  });

  it('hangs a chain along its line', () => {
    const s = site();
    chain(s, s.g, [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.5, 0)], 0.04);
    expect(size(s.g).y).toBeGreaterThan(0.5);
    expect(s.g.children.length).toBeGreaterThan(10);
  });

  it('makes a hatch as wide as asked', () => {
    const s = site();
    hatch(s, s.g, 0.3);
    expect(size(s.g).x).toBeCloseTo(0.6, 1);
  });

  it.each(Object.keys(WEAPONS) as Weapon[])('%s goes up from its foot', (kind) => {
    const s = site();
    WEAPONS[kind](s, s.g);
    const { min, max } = new THREE.Box3().setFromObject(s.g, true);
    expect(min.z).toBeGreaterThan(-0.03);
    expect(max.z).toBeGreaterThan(0.7);
  });
});
