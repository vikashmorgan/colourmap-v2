import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { stuffedBear } from './bear';

describe('the stuffed bears', () => {
  it.each(['tray', 'paws'] as const)('%s stands on its feet, taller than a man', (kind) => {
    const box = new THREE.Box3().setFromObject(stuffedBear(kind, null, false));
    expect(box.min.y).toBeGreaterThan(-0.1);
    expect(box.max.y).toBeGreaterThan(2);
    expect(box.max.y).toBeLessThan(4);
  });
});
