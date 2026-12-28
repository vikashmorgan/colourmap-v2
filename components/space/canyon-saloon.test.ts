import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SALOON } from '@/lib/art/space-canyon-start';
import { CampForge, settleCamp } from './canyon-camp';
import { helmet, saloon } from './canyon-saloon';
import { COPPER } from './copper';

const made = (build: (f: CampForge) => void) => {
  const f = new CampForge(COPPER);
  build(f);
  const group = new THREE.Group();
  const lamps = settleCamp(group, f, 'saloon');
  return { lamps, box: new THREE.Box3().setFromObject(group) };
};

describe('the old racers saloon', () => {
  const { lamps, box } = made(saloon);

  it('keeps to the room it is given along the way and in front of it', () => {
    expect(box.max.z).toBeLessThan(SALOON.long / 2 + 1);
    expect(box.min.z).toBeGreaterThan(-SALOON.long / 2 - 1);
    expect(-box.min.x).toBeLessThan(SALOON.out);
  });

  it('has a tower high over its deck, and its foot under the sand', () => {
    expect(box.max.y).toBeGreaterThan((SALOON.floor + SALOON.up) * 3);
    expect(box.min.y).toBeLessThan(-SALOON.lift - 1);
  });

  it('has lamps on the porch, on the deck and up on the tower', () => {
    const deck = SALOON.floor + SALOON.up;
    expect(lamps.some((l) => l.at.y < deck)).toBe(true);
    expect(lamps.some((l) => l.at.y > deck && l.at.y < deck * 2)).toBe(true);
    expect(lamps.some((l) => l.at.y > deck * 2)).toBe(true);
  });
});

it('makes a helmet as big as it is asked to', () => {
  const wide = (r: number) => made((f) => helmet(f, r, 1)).box.getSize(new THREE.Vector3()).z;
  expect(wide(1)).toBeGreaterThan(1.9);
  expect(wide(3) / wide(1)).toBeCloseTo(3, 1);
});
