import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { THEMES } from '@/lib/art/sky-lab';
import { HEAT, labLight, themeColours, towardTheme } from './colour';

describe('the light of the lab', () => {
  it('runs over to the chosen theme, a little each time', () => {
    const light = labLight();
    const to = new THREE.Color(THEMES[7].colours[0]);
    const off = () =>
      Math.hypot(light.uA.value.r - to.r, light.uA.value.g - to.g, light.uA.value.b - to.b);
    const before = off();
    towardTheme(light, 7, 0.5);
    expect(off()).toBeCloseTo(before / 2);
    towardTheme(light, 7, 1);
    expect(off()).toBeCloseTo(0);
    expect(light.uB.value.getHexString()).toBe(THEMES[7].colours[1].slice(1));
  });
  it('tells its shaders both colours of all eight', () => {
    expect(themeColours()).toHaveLength(16);
    expect(HEAT.match(/vec3\(\d/g)).toHaveLength(6);
  });
});
