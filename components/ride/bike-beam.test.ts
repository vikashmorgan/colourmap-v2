import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { setHour } from '@/components/space/mars-air';
import { bikeBeam } from './bike-beam';

afterEach(() => setHour(0));

describe('the light a bike throws', () => {
  it('hangs on the bike in its own colour: one down the road, one under it', () => {
    const group = new THREE.Group();
    bikeBeam({ group, eye: new THREE.Vector3(0, 1.1, 0.9), light: '#ff3a20' });
    const lights = group.children.filter((o): o is THREE.Light => o instanceof THREE.Light);
    expect(lights).toHaveLength(2);
    for (const l of lights) expect(l.color.getHexString()).toBe('ff3a20');
    const beam = lights.find((l) => l instanceof THREE.SpotLight) as THREE.SpotLight;
    expect(beam.target.position.z).toBeGreaterThan(beam.position.z + 5);
    expect(beam.target.position.y).toBeLessThan(beam.position.y);
  });

  it('lights the road at night, more under the jets when they push, and is a trace by day', () => {
    const group = new THREE.Group();
    const beam = bikeBeam({ group, eye: new THREE.Vector3(0, 1, 1), light: '#ff7426' });
    const power = (burn: number) => {
      beam.update(burn);
      return group.children
        .filter((o): o is THREE.Light => o instanceof THREE.Light)
        .map((l) => l.intensity);
    };
    const day = power(0);
    setHour(1);
    const night = power(0);
    night.forEach((n, i) => {
      expect(n).toBeGreaterThan(day[i] * 10);
    });
    expect(power(1)[1]).toBeGreaterThan(night[1]);
  });
});
