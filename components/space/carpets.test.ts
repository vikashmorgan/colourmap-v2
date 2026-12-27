import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { carpet, carpetShape, carpetSkin, DESIGNS, KNOTS, knot, knots, WOOLS } from './carpets';
import { TownForge } from './town-kit';

const forge = () =>
  new TownForge(
    { sand: '#fff', copper: '#fff', burnt: '#fff', iron: '#fff' },
    {
      neon: ['#fff', 1],
      window: ['#fff', 1],
      deep: ['#fff', 1],
    },
  );
const boxOf = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox();
  return g.boundingBox as THREE.Box3;
};

describe('the patterns', () => {
  it('are of a few wools, more than one in each carpet, and no two alike', () => {
    const drawn = DESIGNS.map((d) => {
      const seen: number[] = [];
      for (let i = 0; i < 40; i++)
        for (let j = 0; j < 60; j++) seen.push(knot(d, (i + 0.5) / 40, (j + 0.5) / 60));
      for (const k of seen) expect(WOOLS[k], d).toBeDefined();
      expect(new Set(seen).size, d).toBeGreaterThan(1);
      return seen.join('');
    });
    expect(new Set(drawn).size).toBe(DESIGNS.length);
  });

  it('are one picture, side by side', () => {
    expect(knots()).toHaveLength(KNOTS[0] * DESIGNS.length * KNOTS[1] * 4);
  });
});

describe('a carpet', () => {
  it('lies flat, its long side along z', () => {
    const b = boxOf(carpetShape(2, 3.5, { seed: 2 }));
    expect(b.max.x - b.min.x).toBeCloseTo(2, 0);
    expect(b.max.z - b.min.z).toBeGreaterThan(3.4);
    expect(b.max.y).toBeLessThan(0.3);
  });

  it('hangs down from its rail', () => {
    const b = boxOf(carpetShape(2, 3, { hung: true }));
    expect(b.max.y).toBeLessThan(0.3);
    expect(b.min.y).toBeLessThan(-2.7);
    expect(b.max.x - b.min.x).toBeLessThan(0.8);
  });

  it('is laid where the forge stands, and all of a town’s are one drawing', () => {
    const f = forge();
    f.at(20, 0, 5, Math.PI / 2, () => carpet(f, 2, 4));
    f.at(-20, 1, 0, 0, () => carpet(f, 2, 4, { design: 'kilim' }));
    expect(f.alive).toHaveLength(1);
    const mesh = f.alive[0] as THREE.Mesh;
    expect(mesh.userData.carpets).toBe(2);
    const b = boxOf(mesh.geometry);
    expect(b.max.x).toBeGreaterThan(21.8);
    expect(b.min.x).toBeLessThan(-20.8);
    // Another town has its own.
    const g = forge();
    carpet(g, 1, 2);
    expect(g.alive[0]).not.toBe(mesh);
  });

  it('gives its picture back with its skin', () => {
    const mat = carpetSkin();
    let gone = false;
    (mat.userData.knots as THREE.Texture).addEventListener('dispose', () => {
      gone = true;
    });
    mat.dispose();
    expect(gone).toBe(true);
  });
});
