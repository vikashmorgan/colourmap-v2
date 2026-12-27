import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GATE, RING, ringAt } from '@/lib/art/rebel-plan';
import { TownForge, V } from './town-kit';
import { walls } from './town-walls';

const f = new TownForge(
  { sand: '#cfc6b8', copper: '#9c5a34', burnt: '#5d3a28', iron: '#2c1d15' },
  { neon: ['#ffb765', 1.7], window: ['#f09a3e', 1.05], deep: ['#8a4517', 0.9] },
);
walls(f);
const all = f.finish(V(0, 1, 0), [], [], new THREE.MeshBasicMaterial());
all.updateMatrixWorld(true);
const hits = (a: THREE.Vector3, b: THREE.Vector3) => {
  const way = b.clone().sub(a);
  return new THREE.Raycaster(a, way.clone().normalize(), 0, way.length()).intersectObject(all);
};
const out = (r: number, deg: number, y: number) => {
  const [x, z] = ringAt(r, deg);
  return V(x, y, z);
};

describe('the Rebels’ wall', () => {
  it('stands between the town and the desert, higher than anybody', () => {
    for (let deg = 85; deg < 336; deg += 5) {
      if (Math.abs(deg - 180) < 12) continue;
      expect(
        hits(out(RING.wall - 12, deg, 5.5), out(RING.wall + 14, deg, 5.5)).length,
        `at ${deg}`,
      ).toBeGreaterThan(0);
    }
  });

  it('is open at the gate, right through', () => {
    for (const z of [-GATE.half + 1.5, 0, GATE.half - 1.5])
      expect(hits(V(GATE.x - 8, 2, z), V(GATE.x + 20, 2, z)), `at ${z}`).toHaveLength(0);
  });

  it('has towers over it', () => {
    expect(new THREE.Box3().setFromObject(all).max.y).toBeGreaterThan(18);
  });
});
