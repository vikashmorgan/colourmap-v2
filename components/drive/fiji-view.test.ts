import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import type { TrackDef } from '@/lib/art/track';
import { FIJI_DECK, fijiChunk, fijiMaterials, KERB, railU } from './fiji-view';

const def = { half: () => 8 } as unknown as TrackDef;
const L = (s: number, u: number, h = 0): [number, number, number] => [s, h, -u];

function chunk(land: boolean) {
  const mats = fijiMaterials();
  const g = fijiChunk(def, 0, 24, 6, L, () => -6, mats, { sunAz: 0, land });
  const meshes = g.children as THREE.Mesh[];
  return { mats, meshes };
}

describe("Fiji's rails", () => {
  it('stand out past the road edge', () => {
    expect(railU(def, 10)).toBe(8 + FIJI_DECK.OUT);
  });

  it('are glass with a lit top rail out over the sea', () => {
    const { mats, meshes } = chunk(false);
    expect(meshes.some((m) => m.material === mats.glow)).toBe(true);
  });

  it('give way on the island to a low dark stone kerb for the fire barrier (2026-12-18)', () => {
    const { mats, meshes } = chunk(true);
    expect(meshes.some((m) => m.material === mats.glow)).toBe(false);
    const solid = meshes.find((m) => m.material === mats.solid);
    const y = solid?.geometry.getAttribute('position');
    let top = 0;
    for (let i = 0; i < (y?.count ?? 0); i++) top = Math.max(top, y?.getY(i) ?? 0);
    expect(top).toBeCloseTo(KERB.H);
    expect(top).toBeLessThan(FIJI_DECK.RAIL);
    expect(Math.max(...KERB.COLOUR)).toBeLessThan(0.1);
  });
});
