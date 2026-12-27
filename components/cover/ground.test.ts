import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GROUND } from '@/lib/art/cover-ground';
import { barricades, rocks, shacks, sunAt } from './ground';

const whole = (o: THREE.Object3D) =>
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    const p = m.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i += 13)
      expect(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))).toBe(true);
  });

describe('the ground on the way up, drawn', () => {
  it('stands every rock where the rules have it, high enough to hide you', () => {
    const g = rocks();
    whole(g);
    GROUND.rocks
      .filter((r) => r.was === 'rock')
      .forEach((r, i) => {
        const m = g.children[i] as THREE.Mesh;
        expect([m.position.x, m.position.z]).toEqual([r.at[0], r.at[1]]);
        m.geometry.computeBoundingBox();
        expect(m.geometry.boundingBox?.max.y).toBeGreaterThan(r.high - 0.15);
      });
  });

  it('builds the shacks and the barricades whole', () => {
    for (const g of [shacks(), barricades()]) {
      whole(g);
      expect(g.children.length).toBeGreaterThan(0);
    }
  });

  it('gives light and shade between none and all', () => {
    for (const s of GROUND.spots) {
      const l = sunAt(s.at[0], s.y + 1, s.at[1]);
      expect(l).toBeGreaterThanOrEqual(0);
      expect(l).toBeLessThanOrEqual(1);
    }
  });
});
