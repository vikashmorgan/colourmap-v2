import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { hallFloor, SHIP_HALL } from '@/lib/art/faction-towns';
import { deckAt, SEATS, STERN, STERN_FLOOR, sternAt } from '@/lib/art/rebel-decks';
import { MIDDLE, RING } from '@/lib/art/rebel-plan';
import { rebelShip, SHIP } from './rebel-ship';
import { TownForge, V } from './town-kit';

const f = new TownForge(
  { sand: '#cfc6b8', copper: '#9c5a34', burnt: '#5d3a28', iron: '#2c1d15' },
  { neon: ['#ffb765', 1.7], window: ['#f09a3e', 1.05], deep: ['#8a4517', 0.9] },
);
rebelShip(f);
const ship = f.finish(V(0, 1, 0), [], [], new THREE.MeshBasicMaterial());
ship.updateMatrixWorld(true);
const hits = (from: THREE.Vector3, to: THREE.Vector3) => {
  const way = to.clone().sub(from);
  return new THREE.Raycaster(from, way.clone().normalize(), 0, way.length()).intersectObject(ship);
};
const stern = (x: number, y: number, z: number) => V(...sternAt([x, y, z]));

describe('the Rebels’ mothership', () => {
  it('closes the ring of the town: its nose begins where the wall runs', () => {
    expect(Math.abs(SHIP.bow.nose - MIDDLE.x - RING.wall)).toBeLessThan(12);
    expect(Math.hypot(STERN.x - MIDDLE.x, STERN.z - MIDDLE.z)).toBeLessThan(RING.wall);
  });

  it('stands its lost wing in the middle of the square, edge on to the gate', () => {
    const y = 20;
    expect(hits(V(MIDDLE.x, y, -30), V(MIDDLE.x, y, 30)).length).toBeGreaterThan(0);
    expect(hits(V(-40, y, MIDDLE.z + 5), V(60, y, MIDDLE.z + 5))).toHaveLength(0);
  });

  it('lets you see from the square through the hold to the control room', () => {
    const inside = hits(V(60, 5, 2), V(SHIP.hall.end - 14, 5, 2));
    expect(inside).toHaveLength(0);
    expect(hits(V(SHIP.hall.end - 14, 5, 2), V(SHIP.hall.end + 8, 5, 2)).length).toBeGreaterThan(0);
  });

  it('lets you see through the arena, out into the desert', () => {
    for (const y of [2, 5, 10])
      expect(hits(stern(20, y, 0), stern(-190, y, 0)), `${y}`).toHaveLength(0);
  });

  it('has broken its bare ribs open at the top, and stands them in the sand on both sides', () => {
    const x = STERN.long * 0.09;
    const over = (z: number, from: number, to: number) => {
      let n = 0;
      for (let d = -1.2; d <= 1.2; d += 0.2)
        n += hits(stern(x + d, from, z), stern(x + d, to, z)).length;
      return n;
    };
    expect(over(0, 80, 30)).toBe(0);
    let sides = 0;
    for (const s of [-1, 1])
      for (let d = -1.2; d <= 1.2; d += 0.2)
        sides += hits(stern(x + d, 12, s * 20), stern(x + d, 12, s * 50)).length ? 1 : 0;
    expect(sides).toBeGreaterThan(2);
  });

  it('has its floors and its seats where your feet are', () => {
    const under = (p: THREE.Vector3) => p.y - hits(p, p.clone().setY(-3))[0].distance;
    for (const [x, z] of [
      [140, 3],
      [148, -4],
      [154, 5],
    ])
      expect(under(V(x, 1.2, z)), `at ${x}`).toBeCloseTo(hallFloor(x, z), 1);
    const mid = stern(-30, 1.2, 0);
    expect(under(mid)).toBeCloseTo(deckAt(mid.x, mid.z), 1);
    for (const s of [-1, 1])
      for (let z = STERN_FLOOR.half + 1; z < SEATS.out - 1; z += 1.3) {
        const p = stern(-40, 12, s * z);
        expect(Math.abs(under(p) - deckAt(p.x, p.z)), `row at ${s * z}`).toBeLessThan(0.55);
      }
    expect(hallFloor(100, 2)).toBe(0);
    expect(hallFloor(140, 30)).toBe(0);
  });

  it('hangs one great lamp in each of its halves', () => {
    expect(f.beams).toHaveLength(2);
    for (const { at } of f.beams) expect(at.y).toBeGreaterThan(18);
  });

  it('lies where the plan keeps the sand level for it', () => {
    for (const x of [SHIP.hall.mouth, SHIP.hall.end])
      expect(Math.hypot(x - SHIP_HALL.x, SHIP.hall.z - SHIP_HALL.z)).toBeLessThan(SHIP_HALL.r);
  });
});
