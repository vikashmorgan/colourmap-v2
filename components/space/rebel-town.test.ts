import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARKET, REBEL_TOWN } from '@/lib/art/faction-towns';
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

  it('leans its crashed ship high over the roofs', () => {
    expect(high).toBeGreaterThan(70);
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
    expect(burning).toEqual([11]);
  });
});
