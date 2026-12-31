import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { velvet } from './velvet';

describe('Velvet', () => {
  it('scowls under his moustache, his eyes open behind the goggles', () => {
    const { root } = velvet(null, false);
    expect(root.getObjectByName('moustache')).toBeDefined();
    const faces: number[][] = [];
    const lids: number[] = [];
    root.traverse((o) => {
      if (o instanceof THREE.SkinnedMesh && o.morphTargetInfluences?.length)
        faces.push(o.morphTargetInfluences);
      if (o.name === 'lid') lids.push(o.rotation.x);
    });
    expect(faces).toHaveLength(1);
    const [scowl, , howl] = faces[0];
    expect(scowl).toBeGreaterThan(0.5);
    expect(howl).toBe(0);
    expect(lids).toHaveLength(2);
    for (const x of lids) expect(x).toBeLessThan(0);
  }, 60_000);
});
