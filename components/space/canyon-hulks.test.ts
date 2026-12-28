import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { canyonHalf, canyonProfile, GRAVES, onCanyon } from '@/lib/art/space-canyon-land';
import { CRAWLER, FIELD, GREAT, hulksView, ORANGE, TOWERS, tornHull } from './canyon-hulks';
import { copperSkin, Forge } from './copper';

const each = (g: THREE.Object3D, see: (x: number, y: number, z: number) => void) =>
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 5) see(p.getX(i), p.getY(i), p.getZ(i));
  });

describe('the great things in the canyon', () => {
  const v = hulksView();
  const part = (name: string) => v.children.filter((o) => o.userData.canyon === name);

  it('has two great hulls, a field of small ones, a wheel, domes, a machine and towers', () => {
    expect(part('great')).toHaveLength(2);
    for (const n of ['field', 'wheel', 'domes', 'crawler', 'haze']) expect(part(n)).toHaveLength(1);
  });

  it('leaves the way free: nothing stands where they race', () => {
    for (const o of v.children.filter((c) => c.userData.canyon))
      each(o, (x, y, z) => {
        const { s, off } = onCanyon(x, z);
        const up = y - canyonProfile(s, off);
        if (up > 0 && up < 14) expect(Math.abs(off)).toBeGreaterThan(canyonHalf(s) - 1);
      });
  });

  it('strews the small ships through the graveyard, on both sides, clear of the great ones', () => {
    expect(FIELD.length).toBeGreaterThan(6);
    expect(new Set(FIELD.map((h) => h.side)).size).toBe(2);
    for (const h of FIELD) {
      expect(h.s).toBeGreaterThan(GRAVES.from);
      expect(h.s).toBeLessThan(GRAVES.to + 30);
      for (const g of Object.values(GREAT))
        expect(g.side !== h.side || Math.abs(g.s - h.s) > 40).toBe(true);
    }
  });

  it('keeps the towers far out, behind the walls, on both sides', () => {
    for (const [, off] of TOWERS) expect(Math.abs(off)).toBeGreaterThan(140);
    expect(new Set(TOWERS.map(([, off]) => Math.sign(off))).size).toBe(2);
  });

  it('puts the machine across from the shack', () => {
    expect(CRAWLER.side).toBe(-1);
  });

  it('tears a hull open and gives it a fin only when it has a tail', () => {
    const size = (tail: boolean) => {
      const f = new Forge(false, ORANGE);
      tornHull(f, { long: 40, r: 6, seed: 2, tail });
      const g = f.finish(new THREE.Vector3(0, 1, 0), [], f.spills, copperSkin());
      return new THREE.Box3().setFromObject(g);
    };
    expect(size(true).max.y).toBeGreaterThan(size(false).max.y + 4);
  });
});
