import { beforeAll, describe, expect, it } from 'vitest';
import { newBike, stepBike } from '@/lib/art/bike-ride';
import { ROAM_RIDES, ROAM_SPOTS, type RoamRide } from '@/lib/art/free-roam';
import { newGlider, STILL, stepGlider } from '@/lib/art/glide';
import type { Begin } from '@/lib/art/lizard-land';
import { type Land, newRide, startOn, stepRide, type Vec2 } from '@/lib/art/lizard-ride';
import { ROAM } from '@/lib/art/roam-land';
import { newVelo, stepVelo } from '@/lib/art/velo-ride';
import { roamWorld } from './roam-world';
import type { RideWorld } from './world';

let world: RideWorld;
beforeAll(() => {
  world = roamWorld(true);
}, 120000);

const STEP = 1 / 30;
type Trip = { pos: () => Vec2; y: () => number; step: () => void };

/** The rules of each ride by themselves, going straight ahead. */
function trip(on: RoamRide, land: Land, { at, yaw }: Begin): Trip {
  const ahead = { x: 0, y: 1 };
  if (on === 'bike') {
    const b = newBike(land, at, yaw);
    return { pos: () => b.pos, y: () => b.y, step: () => stepBike(b, land, ahead, STEP) };
  }
  if (on === 'velo') {
    const v = newVelo(land, at, yaw, () => 0.5);
    v.wait = 999;
    return { pos: () => v.pos, y: () => v.y, step: () => stepVelo(v, land, ahead, STEP) };
  }
  if (on === 'megalodon' || on === 'seahorse' || on === 'ship') {
    const g = newGlider(land, at, yaw, on);
    const pad = { ...STILL, ...ahead };
    return { pos: () => g.pos, y: () => g.y, step: () => stepGlider(g, land, pad, STEP) };
  }
  const r = newRide(land, at, yaw, () => 0.5);
  startOn(r, on, at, yaw, land);
  r.wait = 999;
  const own = () => (r.riding ? r.lizard : r.on === null ? r.you : r.wild[0].snail);
  const pad = { ...ahead, fire: false };
  return { pos: () => own().pos, y: () => own().y, step: () => stepRide(r, land, pad, STEP) };
}

describe('all of Mars, to ride on', () => {
  it.each(ROAM_SPOTS)('$name: you start on open ground, inside the land', ({ begin }) => {
    const { land } = world;
    const [x, z] = begin.at;
    expect(Math.hypot(x - ROAM.x, z - ROAM.z)).toBeLessThan(ROAM.r - 100);
    // Nothing solid within reach of the widest ride.
    const [hx, hz] = land.hold(begin.at, 6, land.floor(x, z));
    expect(Math.hypot(hx - x, hz - z)).toBeLessThan(0.01);
  });

  const pairs = ROAM_RIDES.flatMap((r) => ROAM_SPOTS.map((s) => [r.id, s.id, s.begin] as const));
  it.each(pairs)('%s from %s: goes, and stays on top of the ground', (on, _spot, begin) => {
    const { land } = world;
    const t = trip(on, land, begin);
    let far = 0;
    let low = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 8 / STEP; i++) {
      t.step();
      const [x, z] = t.pos();
      far = Math.max(far, Math.hypot(x - begin.at[0], z - begin.at[1]));
      low = Math.min(low, t.y() - land.floor(x, z));
    }
    expect(far).toBeGreaterThan(on === 'foot' ? 12 : 30);
    expect(low).toBeGreaterThan(-0.6);
  });

  it('is one land with an edge: nobody rides out of it', () => {
    const [x, z] = world.land.hold([ROAM.x + ROAM.r + 500, ROAM.z], 2);
    expect(Math.hypot(x - ROAM.x, z - ROAM.z)).toBeLessThanOrEqual(ROAM.r + 0.01);
  });
});
