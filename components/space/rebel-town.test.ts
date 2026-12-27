import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARKET, REBEL_DEEDS, REBEL_TOWN, SHIP_HALL } from '@/lib/art/faction-towns';
import { TownMap } from '@/lib/art/town-walk';
import { rebelTown } from './rebel-town';

const town = rebelTown(() => 0);
const map = new TownMap(REBEL_TOWN.r + 80, () => 0);
let high = 0;
town.traverse((o) => {
  if (!(o instanceof THREE.Mesh) || !o.castShadow || o.userData.cloth) return;
  const { index, attributes } = o.geometry as THREE.BufferGeometry;
  if (!index) return;
  const p = attributes.position;
  for (let i = 0; i < p.count; i++) high = Math.max(high, p.getY(i));
  map.read(p.array, index.array);
});

describe('the Rebel town', () => {
  it('stands on Mars where its plan says, on one beat', () => {
    expect([town.position.x, town.position.z]).toEqual([REBEL_TOWN.x, REBEL_TOWN.z]);
    expect(town.rotation.y).toBe(REBEL_TOWN.yaw);
    expect(town.userData.tick).toBeTypeOf('function');
  });

  it('raises the arms of its ship over the roofs, and nothing leans across the sky', () => {
    expect(high).toBeGreaterThan(35);
    expect(high).toBeLessThan(60);
  });

  it('lets you walk from the market into the hall of the ship', () => {
    for (let x = MARKET.x; x <= SHIP_HALL.x; x += 1)
      expect(map.nearest(x, SHIP_HALL.z, 2), `at ${x}`).not.toBeNull();
  });

  it('keeps every spot where somebody is busy clear to stand on', () => {
    for (const d of REBEL_DEEDS)
      expect(map.nearest(d.x, d.z, 0.6), `${d.does} at ${d.x}`).not.toBeNull();
  });

  it('pumps: two rods go up and down', () => {
    const rods: THREE.Object3D[] = [];
    town.traverse((o) => {
      if (o.name === 'rod') rods.push(o);
    });
    expect(rods).toHaveLength(2);
    const heights = Array.from({ length: 24 }, (_, i) => {
      town.userData.tick(i * 0.1);
      return rods[0].position.y;
    });
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(1);
  });

  it('hangs all of its cloth in one red', () => {
    const hues = new Set<string>();
    town.traverse((o) => {
      const c = (o as THREE.Mesh).geometry?.attributes.color;
      if (!o.userData.cloth || !c) return;
      for (let i = 0; i < c.count; i++)
        hues.add([c.getY(i), c.getZ(i)].map((v) => (v / c.getX(i)).toFixed(2)).join());
      // One red, some of it more faded by the sun than the rest.
    });
    expect(hues.size).toBe(1);
  });

  it('is open from the gate all the way down the street to the market', () => {
    for (let x = -130; x <= 70; x += 1) expect(map.nearest(x, 0, 3), `at ${x}`).not.toBeNull();
  });

  it('keeps the market’s floor clear for a duel', () => {
    for (let a = 0; a < Math.PI * 2; a += 0.2)
      for (const r of [0, 4, 8, MARKET.floor - 1])
        expect(map.free(MARKET.x + Math.cos(a) * r, MARKET.z + Math.sin(a) * r)).toBe(true);
  });

  it('is hung with cloth, in one drawing', () => {
    const cloths: number[] = [];
    town.traverse((o) => {
      if (o.userData.cloth) cloths.push(o.userData.cloth as number);
    });
    expect(cloths).toHaveLength(1);
    expect(cloths[0]).toBeGreaterThan(40);
  });

  it('burns in its market, at its gate and out on the sand, all in one drawing', () => {
    const burning: number[] = [];
    town.traverse((o) => {
      if (o.userData.fires) burning.push(o.userData.fires as number);
    });
    expect(burning).toEqual([12]);
  });
});
