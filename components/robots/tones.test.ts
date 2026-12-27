import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { TONES } from './tones';

describe('the tones', () => {
  it('has no yellow light: every lamp is orange or red', () => {
    for (const t of Object.values(TONES)) {
      if (!t.light) continue;
      const { h } = new THREE.Color(t.light).getHSL({ h: 0, s: 0, l: 0 });
      expect(h * 360).toBeLessThan(25);
    }
  });

  it('keeps the pirates dark', () => {
    for (const k of ['pirate', 'pirateIron', 'pirateGreen'] as const)
      expect(TONES[k].light).toBeNull();
  });
});
