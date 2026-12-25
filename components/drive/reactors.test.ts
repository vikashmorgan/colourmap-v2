import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type ReactorShape, reactorFlames, reactorPod } from './reactors';

const mats = {
  paint: new THREE.MeshStandardMaterial(),
  dark: new THREE.MeshStandardMaterial(),
  trim: new THREE.MeshStandardMaterial(),
  light: new THREE.MeshBasicMaterial(),
};
const SHAPES: ReactorShape[] = ['ring', 'slit', 'cluster'];

describe('the space reactors', () => {
  it('ends every shape at the same mouth, so only fire is behind it', () => {
    for (const shape of SHAPES) {
      const pod = new THREE.Group();
      reactorPod(pod, shape, mats);
      const box = new THREE.Box3().setFromObject(pod);
      expect(box.min.z).toBeLessThanOrEqual(-1.19);
      expect(box.min.z).toBeGreaterThan(-1.3);
      expect(box.max.z).toBeLessThan(1.2);
    }
  });

  it('wears the ship’s paint and its neon', () => {
    for (const shape of SHAPES) {
      const pod = new THREE.Group();
      reactorPod(pod, shape, mats);
      const used = new Set<THREE.Material>();
      pod.traverse((o) => {
        if (o instanceof THREE.Mesh) used.add(o.material);
      });
      expect(used.has(mats.paint)).toBe(true);
      expect(used.has(mats.light)).toBe(true);
    }
  });

  it('cuts the fire to the mouth: round, wide and flat, or three small ones', () => {
    expect(reactorFlames()).toHaveLength(2);
    for (const f of reactorFlames('ring')) expect(f.w).toBe(f.h);
    for (const f of reactorFlames('slit')) expect(f.w).toBeGreaterThan(f.h * 3);
    expect(reactorFlames('cluster')).toHaveLength(6);
    expect(new Set(reactorFlames('cluster').map((f) => `${f.x},${f.y}`)).size).toBe(3);
  });
});
