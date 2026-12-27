import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DECKS, deckAt } from '@/lib/art/rebel-decks';
import { TownForge, V } from './town-kit';
import { dish, satellite, wires } from './town-wires';

const build = (make: (f: TownForge) => void) => {
  const f = new TownForge(
    { sand: '#cfc6b8', copper: '#9c5a34', burnt: '#5d3a28', iron: '#2c1d15' },
    { neon: ['#ffb765', 1.7], window: ['#f09a3e', 1.05], deep: ['#8a4517', 0.9] },
  );
  make(f);
  const g = f.finish(V(0, 1, 0), [], [], new THREE.MeshBasicMaterial());
  g.updateMatrixWorld(true);
  return g;
};

describe('what the Rebels bolted on', () => {
  it('has planks under your feet on every stair and deck', () => {
    const all = build(wires);
    for (const { a, b, bare } of DECKS) {
      if (bare) continue;
      for (const u of [0.25, 0.5, 0.75]) {
        const [x, z] = [a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u];
        // A foot is wider than the gap between two planks.
        const far = [-0.3, 0, 0.3].flatMap((d) => {
          const from = V(x + d, deckAt(x, z) + 1, z + d);
          return new THREE.Raycaster(from, V(0, -1, 0)).intersectObject(all).map((h) => h.distance);
        });
        expect(Math.min(...far), `at ${x.toFixed()}, ${z.toFixed()}`).toBeLessThan(1.35);
        expect(Math.min(...far), `at ${x.toFixed()}, ${z.toFixed()}`).toBeGreaterThan(0.65);
      }
    }
  });

  it('puts a dish on its mast, and gives a satellite two long wings', () => {
    const high = new THREE.Box3().setFromObject(build((f) => dish(f, 4, 10)));
    expect(high.max.y).toBeGreaterThan(11);
    const wide = new THREE.Box3().setFromObject(build((f) => satellite(f, 1)));
    expect(wide.max.z - wide.min.z).toBeGreaterThan(20);
    expect(wide.max.x - wide.min.x).toBeLessThan(4);
  });
});
