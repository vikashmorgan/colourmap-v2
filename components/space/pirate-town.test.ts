import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PIRATE_SPOTS, PIRATE_TOWN, PIT } from '@/lib/art/faction-towns';
import { TownMap } from '@/lib/art/town-walk';
import { pirateTown } from './pirate-town';

const town = pirateTown(() => 0);
const map = new TownMap(PIRATE_TOWN.r + 80, () => 0);
let high = 0;
town.traverse((o) => {
  if (!(o instanceof THREE.Mesh) || !o.castShadow || o.userData.cloth) return;
  const { index, attributes } = o.geometry as THREE.BufferGeometry;
  if (!index) return;
  const p = attributes.position;
  for (let i = 0; i < p.count; i++) high = Math.max(high, p.getY(i));
  map.read(p.array, index.array);
});

describe('the Pirate town', () => {
  it('stands on Mars where its plan says, on one beat', () => {
    expect([town.position.x, town.position.z]).toEqual([PIRATE_TOWN.x, PIRATE_TOWN.z]);
    expect(town.userData.tick).toBeTypeOf('function');
  });

  it('raises its towers high', () => {
    expect(high).toBeGreaterThan(45);
  });

  it('is open through the gate and down the street into the pit', () => {
    for (let x = -130; x <= PIT.x; x += 1) expect(map.nearest(x, 0, 3), `at ${x}`).not.toBeNull();
    expect(map.free(PIT.x, PIT.z)).toBe(true);
  });

  it('keeps room for the pirates who have names', () => {
    for (const [name, k] of Object.entries(PIRATE_SPOTS))
      expect(map.free(k.x, k.z, 1.4), name).toBe(true);
  });

  it('runs red in its pipes, never the cities’ gold', () => {
    const keys: string[] = [];
    const glows: string[] = [];
    town.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.MeshStandardMaterial;
      keys.push(m.customProgramCacheKey());
      if (m.emissive) glows.push(m.emissive.getHexString());
    });
    expect(glows).toContain('5a0c05');
    expect(keys).not.toContain('conduit');
  });

  it('burns on its chimneys, along its pipes and round the pit, all in one drawing', () => {
    const burning: number[] = [];
    town.traverse((o) => {
      if (o.userData.fires) burning.push(o.userData.fires as number);
    });
    expect(burning).toEqual([18]);
  });
});
