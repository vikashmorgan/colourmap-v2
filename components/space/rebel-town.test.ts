import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { hallFloor, MARKET, REBEL_DEEDS, REBEL_TOWN, SHIP_HALL } from '@/lib/art/faction-towns';
import { inPlace, PRAYER_PLACES } from '@/lib/art/monks';
import { deckAt, SEATS, STAIRS, STERN_DOOR, sternAt } from '@/lib/art/rebel-decks';
import { BIKER_BAR, drift, RING, ringAt } from '@/lib/art/rebel-plan';
import { TownMap } from '@/lib/art/town-walk';
import { rebelTown } from './rebel-town';

const town = rebelTown(() => 0);
const ground = (x: number, z: number) => Math.max(hallFloor(x, z), deckAt(x, z), drift(x, z));
const map = new TownMap(REBEL_TOWN.r + 80, ground);
let high = 0;
town.traverse((o) => {
  if (!(o instanceof THREE.Mesh) || !o.castShadow || o.userData.cloth) return;
  const { index, attributes } = o.geometry as THREE.BufferGeometry;
  if (!index) return;
  const p = attributes.position;
  for (let i = 0; i < p.count; i++) high = Math.max(high, p.getY(i));
  map.read(p.array, index.array);
});

/** Every whole metre of the town you can walk to from the sand before the gate, never up a step you
 * could not take. */
const reached = new Set(['-130,0']);
const next: [number, number][] = [[-130, 0]];
while (next.length) {
  const [x, z] = next.pop() as [number, number];
  for (const [a, b] of [
    [x + 1, z],
    [x - 1, z],
    [x, z + 1],
    [x, z - 1],
  ]) {
    const key = `${a},${b}`;
    if (Math.hypot(a, b) > 230 || reached.has(key) || !map.free(a, b, 0.5)) continue;
    if (Math.abs(ground(a, b) - ground(x, z)) > 1.2) continue;
    reached.add(key);
    next.push([a, b]);
  }
}
/** Whether you can get to within `far` metres of a place. */
const comes = ([x, z]: readonly [number, number], far = 1) => {
  for (let a = -far; a <= far; a++)
    for (let b = -far; b <= far; b++)
      if (reached.has(`${Math.round(x) + a},${Math.round(z) + b}`)) return true;
  return false;
};
const inStern = (x: number, z: number): [number, number] => {
  const p = sternAt([x, 0, z]);
  return [p[0], p[2]];
};

describe('the Rebel town', () => {
  it('stands on Mars where its plan says, on one beat', () => {
    expect([town.position.x, town.position.z]).toEqual([REBEL_TOWN.x, REBEL_TOWN.z]);
    expect(town.rotation.y).toBe(REBEL_TOWN.yaw);
    expect(town.userData.tick).toBeTypeOf('function');
  });

  it('has one tall wing in its middle and a tail over its arena, and nothing much higher', () => {
    expect(high).toBeGreaterThan(100);
    expect(high).toBeLessThan(125);
  });

  it('lets you walk to both halves of the square, round the lane, and to the wall', () => {
    for (const deg of [90, 120, 240, 270, 300]) expect(comes(ringAt(30, deg)), `${deg}`).toBe(true);
    for (const deg of [134, 200, 236, 270, 300])
      expect(comes(ringAt(66, deg), 2), `${deg}`).toBe(true);
    for (const deg of [150, 250, 290])
      expect(comes(ringAt(RING.wall - 9, deg), 2), `${deg}`).toBe(true);
  });

  it('lets you into the arena, up to the last seats, and out at the far end', () => {
    for (const x of [0, -35, -60, -90]) expect(comes(inStern(x, 0)), `at ${x}`).toBe(true);
    for (const s of [-1, 1]) expect(comes(inStern(-40, s * (SEATS.out - 2))), `${s}`).toBe(true);
  });

  it('lets you up the wing in the sand, through the door, to the seats', () => {
    for (let z = -66; z <= -SEATS.out + 3; z += 0.5)
      expect(map.nearest(...inStern(STERN_DOOR.x, z), 0.8), `at ${z}`).not.toBeNull();
  });

  it('has two stairs over the pipes that go all the way', () => {
    for (const deg of STAIRS)
      for (let r = 50; r <= 74; r += 0.5)
        expect(map.nearest(...ringAt(r, deg), 0.8), `${deg} at ${r}`).not.toBeNull();
  });

  it('lets you climb the sand to the dome on the wall', () => {
    expect(comes(ringAt(80, 226), 2)).toBe(true);
  });

  it('lets you walk from the market into the hall of the ship', () => {
    for (let x = MARKET.x; x <= SHIP_HALL.x; x += 1)
      expect(map.nearest(x, SHIP_HALL.z, 2), `at ${x}`).not.toBeNull();
  });

  it('lets you walk up to the hole of the bikers’ bar, off the sand', () => {
    const hole = ringAt(BIKER_BAR.rad, BIKER_BAR.deg);
    expect(comes(hole)).toBe(true);
    expect(drift(...hole)).toBe(0);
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

  it('hangs its flags in one red and its tents in beige and brown, and no other colour', () => {
    const hues = new Set<string>();
    town.traverse((o) => {
      const c = (o as THREE.Mesh).geometry?.attributes.color;
      if (!o.userData.cloth || !c) return;
      for (let i = 0; i < c.count; i++)
        hues.add([c.getY(i), c.getZ(i)].map((v) => (v / c.getX(i)).toFixed(1)).join());
      // The same hue however much the sun has faded it.
    });
    expect(hues.size).toBe(4);
  });

  it('is open from the gate down the street, and on both sides of the tall wing to the market', () => {
    for (let x = -130; x <= -32; x += 1) expect(map.nearest(x, 0, 3), `at ${x}`).not.toBeNull();
    for (const deg of [200, 230, 270, 310, 340, 160, 130, 90, 50, 20])
      expect(map.nearest(...ringAt(28, deg), 2.5), `at ${deg}`).not.toBeNull();
    for (let x = 48; x <= 70; x += 1) expect(map.nearest(x, 0, 3), `at ${x}`).not.toBeNull();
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

  it('lets you walk up to every place of prayer', () => {
    for (const p of PRAYER_PLACES) expect(comes(inPlace(p, [0, 4])), `${p.x}`).toBe(true);
  });

  it('burns in its market, at its gate and out on the sand, all in one drawing', () => {
    const burning: number[] = [];
    town.traverse((o) => {
      if (o.userData.fires) burning.push(o.userData.fires as number);
    });
    expect(burning).toEqual([16]);
  });

  it('turns its wind wheels, and each works a rod', () => {
    const named = (name: string) => {
      const all: THREE.Object3D[] = [];
      town.traverse((o) => {
        if (o.name === name) all.push(o);
      });
      return all;
    };
    const [wheels, rods] = [named('wheel'), named('wind-rod')];
    expect([wheels.length, rods.length]).toEqual([2, 2]);
    town.userData.tick(1);
    const before = [wheels[0].rotation.x, rods[0].position.y];
    town.userData.tick(2.4);
    expect(wheels[0].rotation.x).toBeGreaterThan(before[0] + 0.5);
    expect(rods[0].position.y).not.toBeCloseTo(before[1], 1);
  });

  it('has its red liquid, its tanks and the dust under its great lamps in one drawing each', () => {
    for (const name of ['liquid', 'tanks', 'beams']) {
      let n = 0;
      town.traverse((o) => {
        if (o.name === name) n++;
      });
      expect(n, name).toBe(1);
    }
  });
});
