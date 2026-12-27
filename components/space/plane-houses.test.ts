import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { hangar, jetHouse, jetTower, planeHouse, wingHouse } from './plane-houses';
import { type Smoke, TownForge, V } from './town-kit';

/** How far a porch may reach into the street. */
const PORCH = 3.9;

function made(build: (f: TownForge, smoke: Smoke[]) => void) {
  const f = new TownForge(
    { sand: '#cfc6b8', copper: '#9c5a34', burnt: '#5d3a28', iron: '#2c1d15' },
    { neon: ['#ffb765', 1.7], window: ['#f09a3e', 1.05], deep: ['#8a4517', 0.9] },
  );
  const smoke: Smoke[] = [];
  build(f, smoke);
  const all = f.finish(V(0, 1, 0), [], [], new THREE.MeshBasicMaterial());
  return { box: new THREE.Box3().setFromObject(all), smoke };
}
const mean = () => 0.5;

describe('the houses made of planes', () => {
  const houses: Record<string, (f: TownForge, smoke: Smoke[]) => void> = {
    'a hangar with a fin': (f, s) => hangar(f, 13, 13, 'fin', mean, s),
    'a hangar with a wing': (f, s) => hangar(f, 13, 13, 'wing', mean, s),
    'a jet engine': (f, s) => jetHouse(f, 12, mean, s),
    'an engine on end': (f) => jetTower(f, 11, mean),
    'a wing for a roof': (f, s) => wingHouse(f, 14, 10, mean, s),
    'a small plane': (f, s) => planeHouse(f, 24, s),
  };
  for (const [name, build] of Object.entries(houses))
    it(`${name} stands behind its front, and leaves the street free`, () => {
      const { box } = made(build);
      expect(box.max.x).toBeLessThan(PORCH);
      expect(box.min.x).toBeLessThan(-7);
      expect(box.max.y).toBeGreaterThan(5);
      expect(box.max.y).toBeLessThan(20);
    });

  it('raises a fin over a hangar, or lays a wing across it', () => {
    const size = (top: 'fin' | 'wing' | 'bare') =>
      made((f, s) => hangar(f, 13, 13, top, () => 0.9, s)).box.getSize(V(0, 0, 0));
    expect(size('fin').y).toBeGreaterThan(size('bare').y + 6);
    expect(size('wing').z).toBeGreaterThan(size('bare').z + 6);
  });

  it('smokes from the top of every chimney', () => {
    for (const build of [houses['a jet engine'], houses['a small plane']]) {
      const { box, smoke } = made(build);
      expect(smoke).toHaveLength(1);
      expect(box.clone().expandByScalar(0.5).containsPoint(smoke[0].at)).toBe(true);
    }
  });
});
