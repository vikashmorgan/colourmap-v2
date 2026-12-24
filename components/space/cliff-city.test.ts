import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CLIFF_GAP, MARS_CLIFF } from '@/lib/art/mars-towns';
import { cliffCity } from './cliff-city';

describe('the copper cliff city', () => {
  const group = cliffCity();
  const meshes: THREE.Mesh[] = [];
  group.traverse((o) => {
    if (o instanceof THREE.Mesh) meshes.push(o);
  });

  it('is a handful of pieces: copper, light, glass, two walls of rock and the halos, and a far copy of the copper', () => {
    expect(meshes.length).toBeLessThanOrEqual(11);
    expect(meshes.filter((m) => m.userData.rock)).toHaveLength(2);
    expect(meshes.some((m) => m.userData.light)).toBe(true);
    expect(meshes.some((m) => m.userData.halos > 20)).toBe(true);
    const corners = meshes.reduce((n, m) => n + (m.geometry.index?.count ?? 0), 0);
    expect(corners / 3).toBeLessThan(350000);
  });

  it('leaves the canyon open between the walls, glowing on both sides', () => {
    for (const m of meshes.filter((q) => q.userData.rock)) {
      const [p, b] = [m.geometry.attributes.position, m.geometry.attributes.aBake];
      let glow = 0;
      for (let i = 0; i < p.count; i++) {
        if (b.getW(i) > 0.6) glow++;
        const inside = p.getX(i) < MARS_CLIFF.x && p.getY(i) > 90;
        if (inside) expect(Math.abs(p.getZ(i) - CLIFF_GAP.z)).toBeGreaterThan(CLIFF_GAP.half - 40);
      }
      expect(glow).toBeGreaterThan(100);
    }
  });

  it('wears the Mars air, so it fades into the dust like the land', () => {
    for (const m of meshes.filter((q) => !q.userData.halos))
      expect((m.material as THREE.Material).userData.air).toBe(true);
  });
});
