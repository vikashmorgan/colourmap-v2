import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { deck, evening, leather, plates } from './skins';

describe('what the bikers’ bar is made of', () => {
  it('draws the hull, the deck and the leather in the shader, each its own', () => {
    const all = [plates(), deck(), leather()];
    expect(new Set(all.map((m) => m.customProgramCacheKey())).size).toBe(3);
  });

  it('puts the evening round everything, seen from inside', () => {
    const sky = evening();
    expect((sky.material as THREE.Material).side).toBe(THREE.BackSide);
    expect(sky.userData.air).toBe(true);
  });
});
