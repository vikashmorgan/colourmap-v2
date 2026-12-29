import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LOOKOUT, SHOPS } from '@/lib/art/space-canyon-start';
import { CampForge, settleCamp } from './canyon-camp';
import { lookout, roundHouse, waterTank } from './canyon-landmarks';
import { COPPER } from './copper';

const made = (build: (f: CampForge) => void) => {
  const f = new CampForge(COPPER);
  build(f);
  const group = new THREE.Group();
  const lamps = settleCamp(group, f, 'shops');
  return { lamps, box: new THREE.Box3().setFromObject(group) };
};
const outOf = (kind: string) => SHOPS.find((s) => s.kind === kind)?.out ?? 0;

describe('the crooked landmarks at the start', () => {
  it.each([
    ['the lookout', lookout, LOOKOUT.out, 30],
    ['the round house', (f: CampForge) => roundHouse(f, 'ДЕТАЛИ'), outOf('round'), 16],
    ['the water tank', (f: CampForge) => waterTank(f, 'ЧАЙ'), outOf('tank'), 22],
  ] as const)('%s stands high, foot in the sand, short of the way, with its lamps lit', (_, build, out, high) => {
    const { lamps, box } = made(build);
    expect(box.max.y).toBeGreaterThan(high);
    expect(box.min.y).toBeLessThan(-1);
    expect(-box.min.x).toBeLessThan(out);
    expect(lamps.length).toBeGreaterThan(1);
  });
});
