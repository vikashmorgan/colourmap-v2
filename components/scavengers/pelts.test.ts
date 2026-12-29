import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BEASTS, hoodOf, mantleOf, type PeltName, rosette } from './pelts';

const NAMES = Object.keys(BEASTS) as PeltName[];

describe('beasts worn on the head', () => {
  it.each(NAMES)('%s leaves the face under it free', (name) => {
    const g = hoodOf(name, null, false);
    g.updateMatrixWorld(true);
    // Straight ahead of where the robot pack has its eyes, only hair may hang.
    const hide = g.getObjectByName('hide') as THREE.Mesh;
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 0.016, 0), new THREE.Vector3(0, 0, 1));
    expect(ray.intersectObject(hide)).toHaveLength(0);
    // And its own face is above, and in front of, the wearer's.
    const b = new THREE.Box3().setFromObject(g, true);
    expect(b.max.y).toBeGreaterThan(0.2);
    expect(b.max.z).toBeGreaterThan(0.18);
  });

  it.each(NAMES)('%s falls on both shoulders and down the back', (name) => {
    const b = new THREE.Box3().setFromObject(mantleOf(name, null, false), true);
    expect(b.min.x).toBeLessThan(-0.3);
    expect(b.max.x).toBeGreaterThan(0.3);
    expect(b.min.z).toBeLessThan(-0.2);
    expect(b.min.y).toBeGreaterThan(-0.2);
  });

  it('draws spots that are neither everywhere nor nowhere', () => {
    let sum = 0;
    for (let i = 0; i < 2000; i++) {
      const k = rosette(new THREE.Vector3(i * 0.0137, (i % 37) * 0.011, 0.02), 0.05, 0);
      expect(k).toBeGreaterThanOrEqual(0);
      expect(k).toBeLessThanOrEqual(1);
      sum += k;
    }
    expect(sum / 2000).toBeGreaterThan(0.1);
    expect(sum / 2000).toBeLessThan(0.6);
  });
});
