import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { TownForge, V } from './town-kit';
import { chandelier, dustBeams } from './town-lights';

const forge = () =>
  new TownForge(
    { sand: '#cfc6b8', copper: '#9c5a34', burnt: '#5d3a28', iron: '#2c1d15' },
    { neon: ['#ffb765', 1.7], window: ['#f09a3e', 1.05], deep: ['#8a4517', 0.9] },
  );

describe('the great lamps', () => {
  it('hang on a chain from the roof to where they are put, and light what is under them', () => {
    const f = forge();
    f.at(3, 20, 4, 0, () => chandelier(f, 6, 10));
    const box = new THREE.Box3().setFromObject(
      f.finish(V(0, 1, 0), [], [], new THREE.MeshBasicMaterial()),
    );
    expect(box.max.y).toBeCloseTo(30, 0);
    expect(box.min.y).toBeGreaterThan(17);
    expect(box.max.x - box.min.x).toBeGreaterThan(11.9);
    expect(f.beams[0].at.x).toBeCloseTo(3);
    expect(f.spills).toHaveLength(1);
  });

  it('stand their light in the dust down to the floor, all in one drawing', () => {
    const m = dustBeams([
      { at: V(0, 20, 0), rad: 5 },
      { at: V(40, 8, 0), rad: 2 },
    ]);
    m.geometry.computeBoundingBox();
    const { min, max } = m.geometry.boundingBox as THREE.Box3;
    expect([min.y, max.y]).toEqual([0, 20]);
    expect(max.x).toBeGreaterThan(40);
    expect((m.material as THREE.ShaderMaterial).depthWrite).toBe(false);
  });
});
