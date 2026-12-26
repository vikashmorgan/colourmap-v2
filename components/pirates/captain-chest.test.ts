import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { stuffs } from '@/components/mothership/tailor';
import { CHESTS, captainChest } from './captain-chest';

const TONE = { plate: '#7d746c', second: '#4a423c' };
const count = (g: THREE.Group) => {
  let n = 0;
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) n += o.geometry.index?.count ?? 0;
  });
  return n / 3;
};

describe.each(CHESTS)('the %s chest', (kind) => {
  const mats = stuffs(null);
  const g = captainChest(kind, TONE, mats, false);
  const box = new THREE.Box3().setFromObject(g, true);

  it('fits between the waist and the head, the same on both sides', () => {
    expect(box.min.y).toBeGreaterThan(-0.03);
    expect(box.max.y).toBeLessThan(0.75);
    expect(box.min.x + box.max.x).toBeCloseTo(0, 1);
  });

  it('is lighter on a phone', () => {
    expect(count(g)).toBeLessThan(count(captainChest(kind, TONE, mats)));
  });
});
