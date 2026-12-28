import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { MARS_SUN } from '@/lib/art/mars-light';
import { AIR, setHour, skyToward, stepAir } from './mars-air';
import { lightMars } from './mars-night';
import { MARS_SUNLIGHT } from './mars-props';

const lit = (night: number, green = 0) => {
  setHour(night, green);
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight();
  const fill = new THREE.HemisphereLight();
  lightMars(scene, sun, fill);
  return { scene, sun, fill };
};
const low = (night: number, green = 0) => {
  setHour(night, green);
  const to = new THREE.Vector3(...MARS_SUN).negate();
  return skyToward(to, new THREE.Vector3(), new THREE.Color());
};

afterEach(() => setHour(0));

describe('the light of each hour on Mars', () => {
  it('leaves the day just as it was', () => {
    const { scene, sun, fill } = lit(0);
    expect(sun.intensity).toBe(MARS_SUNLIGHT.power);
    expect(sun.color.getHexString()).toBe(new THREE.Color(MARS_SUNLIGHT.sun).getHexString());
    expect(fill.intensity).toBe(MARS_SUNLIGHT.fill);
    expect(scene.environmentIntensity).toBe(1);
    expect(AIR.uSun.value.distanceTo(new THREE.Vector3(...MARS_SUN))).toBeLessThan(1e-6);
  });

  it('is dim and blue at night, but never black', () => {
    const { scene, sun, fill } = lit(1);
    expect(sun.intensity).toBeLessThan(MARS_SUNLIGHT.power / 3);
    expect(sun.intensity + fill.intensity).toBeGreaterThan(1.5);
    expect(sun.color.b).toBeGreaterThan(sun.color.r);
    expect(scene.environmentIntensity).toBeLessThan(0.2);
    expect(low(1).b).toBeGreaterThan(low(1).r);
  });

  it('turns the sky and the light green in the green moment, by day or at night', () => {
    for (const night of [0, 1]) {
      const sky = low(night, 1);
      expect(sky.g).toBeGreaterThan(sky.r);
      expect(sky.g).toBeGreaterThan(sky.b);
      const { fill } = lit(night, 1);
      expect(fill.color.g).toBeGreaterThan(fill.color.r);
      expect(fill.color.g).toBeGreaterThan(fill.color.b);
    }
  });

  it('stays in the day for a place that does not ask for the night', () => {
    setHour(1, 1);
    stepAir(3);
    expect(AIR.uNight.value).toBe(0);
    expect(AIR.uGreen.value).toBe(0);
  });

  it('needs no scene, for a place that lights itself', () => {
    setHour(1);
    const sun = new THREE.DirectionalLight();
    expect(() => lightMars(null, sun, new THREE.HemisphereLight())).not.toThrow();
    expect(sun.intensity).toBeGreaterThan(0);
  });
});
