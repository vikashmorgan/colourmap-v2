import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Glass } from './glass';

const make = (door?: { half: number; high: number }) => {
  const g = new Glass(
    { value: 0 },
    { wide: 7, rise: 4, spike: 2, rows: 6, sun: new THREE.Vector3(0, 1, 0), door },
    0.2,
  );
  const mat = g.mesh.material as THREE.ShaderMaterial;
  return { g, mat, heard: mat.uniforms.uHeard.value as THREE.Vector3[] };
};

describe('the dome of magnetic liquid', () => {
  it('takes what it hears at the top, and lets it run down', () => {
    const { g, heard } = make();
    for (let i = 0; i < 8; i++) g.hear([1, 0.5, 0], 1 / 16);
    expect(heard[0].x).toBeCloseTo(1);
    for (let i = 0; i < 8; i++) g.hear([0, 0, 0], 1 / 16);
    expect(heard[0].x).toBe(0);
    expect(heard[10].x).toBeCloseTo(1);
  });
  it('keeps the loudest of a moment, however fast the pictures are', () => {
    const { g, heard } = make();
    g.hear([0.9, 0, 0], 0.01);
    for (let i = 0; i < 6; i++) g.hear([0, 0, 0], 0.01);
    expect(Math.max(...heard.slice(0, 2).map((h) => h.x))).toBeCloseTo(0.9);
  });
  it('breathes while there is no music', () => {
    const { g, heard } = make();
    for (let i = 0; i < 40; i++) g.hear(null, 1 / 16);
    expect(heard[0].x).toBeGreaterThan(0.02);
    expect(heard[0].x).toBeLessThan(0.3);
  });
  it('has a door only where it is asked for', () => {
    expect(make().mat.fragmentShader).toContain('return 0.0;');
    expect(make({ half: 1.7, high: 4.6 }).mat.fragmentShader).toContain('1.700');
  });
});
