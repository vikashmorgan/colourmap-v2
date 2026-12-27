import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { shop } from './kit';
import { NECK_KINDS, NECKS } from './necks';
import { TONES } from './tones';

describe('the necks', () => {
  it.each(NECK_KINDS)('%s goes from inside the skull to where the body begins', (kind) => {
    const g = new THREE.Group();
    NECKS[kind]({ p: shop(null, false), g, t: TONES.rebel }, g);
    const box = new THREE.Box3().setFromObject(g, true);
    expect(box.max.y).toBeGreaterThan(-0.1);
    expect(box.min.y).toBeGreaterThan(-0.23);
    expect(box.min.y).toBeLessThan(-0.2);
  });
});
