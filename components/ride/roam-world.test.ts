import { beforeAll, describe, expect, it } from 'vitest';
import { newBike, stepBike } from '@/lib/art/bike-ride';
import { ROAM_RIDES, ROAM_SPOTS, type RoamRide } from '@/lib/art/free-roam';
import { newGlider, STILL, stepGlider } from '@/lib/art/glide';
import type { Begin } from '@/lib/art/lizard-land';
import { type Land, newRide, startOn, stepRide, type Vec2 } from '@/lib/art/lizard-ride';
import { ROAM } from '@/lib/art/roam-land';
import { MARS_GROUND } from '@/lib/art/space';
import {
  besideCanyon,
  CANYON_LENGTH,
  canyonEdge,
  canyonLine,
  canyonRoof,
  MOUTH,
  MOUTH_S,
  onCanyon,
  wallHigh,
} from '@/lib/art/space-canyon-land';
import { COURSE_LENGTH, courseAt } from '@/lib/art/space-rally-land';
import { newVelo, stepVelo } from '@/lib/art/velo-ride';
import { roamWorld } from './roam-world';
import type { RideWorld } from './world';

let world: RideWorld;
beforeAll(() => {
  world = roamWorld(true);
}, 120000);

const STEP = 1 / 30;
type Trip = {
  pos: () => Vec2;
  yaw: () => number;
  y: () => number;
  /** One step ahead, steering from -1 (left) to 1 (right). */
  step: (x?: number) => void;
};

/** The rules of each ride by themselves, always going ahead. */
function trip(on: RoamRide, land: Land, { at, yaw }: Begin): Trip {
  const ahead = (x = 0) => ({ x, y: 1 });
  if (on === 'bike') {
    const b = newBike(land, at, yaw);
    return {
      pos: () => b.pos,
      yaw: () => b.yaw,
      y: () => b.y,
      step: (x) => stepBike(b, land, ahead(x), STEP),
    };
  }
  if (on === 'velo') {
    const v = newVelo(land, at, yaw, () => 0.5);
    v.wait = 999;
    return {
      pos: () => v.pos,
      yaw: () => v.yaw,
      y: () => v.y,
      step: (x) => stepVelo(v, land, ahead(x), STEP),
    };
  }
  if (on === 'megalodon' || on === 'seahorse' || on === 'ship') {
    const g = newGlider(land, at, yaw, on);
    return {
      pos: () => g.pos,
      yaw: () => g.yaw,
      y: () => g.y,
      step: (x) => stepGlider(g, land, { ...STILL, ...ahead(x) }, STEP),
    };
  }
  const r = newRide(land, at, yaw, () => 0.5);
  startOn(r, on, at, yaw, land);
  r.wait = 999;
  const own = () => (r.riding ? r.lizard : r.on === null ? r.you : r.wild[0].snail);
  return {
    pos: () => own().pos,
    yaw: () => own().yaw,
    y: () => own().y,
    step: (x) => stepRide(r, land, { ...ahead(x), fire: false }, STEP),
  };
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

/** Steers a trip along `way`, whose places are a few metres apart, looking a little ahead; calls
 * `seen` at every step. True when it came to the end. */
function follow(t: Trip, way: Vec2[], seen: () => void): boolean {
  let k = 0;
  for (let i = 0; i < 900 / STEP; i++) {
    const [x, z] = t.pos();
    const to = (j: number) => Math.hypot(way[j][0] - x, way[j][1] - z);
    // Swept wide of a place, it makes for the next one.
    while (k < way.length - 1 && (to(k) < 28 || to(k + 1) < to(k))) k++;
    if (k === way.length - 1 && to(k) < 40) return true;
    const want = Math.atan2(way[k][0] - x, way[k][1] - z) - t.yaw();
    const turn = Math.atan2(Math.sin(want), Math.cos(want));
    t.step(Math.max(-1, Math.min(1, -turn * 2.5)));
    seen();
  }
  return false;
}
const heading = (way: Vec2[]): Begin => ({
  at: way[0],
  yaw: Math.atan2(way[1][0] - way[0][0], way[1][1] - way[0][1]),
});

describe('the two races, on any ride', () => {
  /** In by the passage under the capsule wall, and once round. */
  const canyon: Vec2[] = [
    [MOUTH.x + 380, MOUTH.z],
    [MOUTH.x + 270, MOUTH.z],
    [MOUTH.x + 160, MOUTH.z],
    [MOUTH.x + 60, MOUTH.z],
    [MOUTH.x - 60, MOUTH.z],
    [MOUTH.x - 130, MOUTH.z],
  ];
  for (let d = 70; d < CANYON_LENGTH - 60; d += 12) {
    const s = MOUTH_S + d;
    canyon.push(besideCanyon(s, canyonLine(s, 0)));
  }
  const rally: Vec2[] = [];
  for (let s = 0; s < COURSE_LENGTH; s += 12) {
    const { x, z } = courseAt(s);
    rally.push([x, z]);
  }

  it.each([
    'bike',
    'velo',
    'lizard',
    'megalodon',
    'ship',
  ] as const)('%s: in by the passage and all round the canyon, between its walls and under its roof', (on) => {
    const { land } = world;
    const t = trip(on, land, heading(canyon));
    let [low, high, out, head] = [99, 0, 0, 99];
    const done = follow(t, canyon, () => {
      const [x, z] = t.pos();
      const { s, off } = onCanyon(x, z);
      low = Math.min(low, t.y() - land.floor(x, z));
      high = Math.max(high, t.y() - land.floor(x, z));
      head = Math.min(head, canyonRoof(x, z) + MARS_GROUND - t.y());
      if (wallHigh(s, off < 0 ? -1 : 1) > 40) out = Math.max(out, Math.abs(off) - canyonEdge(s));
    });
    expect(done).toBe(true);
    expect(low).toBeGreaterThan(-0.6);
    expect(high).toBeLessThan(45);
    expect(out).toBeLessThan(0.01);
    expect(head).toBeGreaterThan(1);
  }, 60000);

  it.each([
    'bike',
    'velo',
    'lizard',
    'megalodon',
    'ship',
  ] as const)('%s: over the hills of the rally, all round', (on) => {
    const { land } = world;
    const t = trip(on, land, heading(rally));
    let [low, least, most] = [99, 999, -999];
    const done = follow(t, rally, () => {
      const y = land.floor(...t.pos());
      low = Math.min(low, t.y() - y);
      least = Math.min(least, y);
      most = Math.max(most, y);
    });
    expect(done).toBe(true);
    expect(low).toBeGreaterThan(-0.6);
    expect(most - least).toBeGreaterThan(20);
  }, 60000);

  it("lets nobody through the canyon's rock from the desert behind it", () => {
    const { land } = world;
    for (let s = 0; s < CANYON_LENGTH; s += 120)
      for (const side of [-1, 1] as const) {
        if (wallHigh(s, side) < 40) continue;
        const [x, z] = besideCanyon(s, side * (canyonEdge(s) + 30));
        const [hx, hz] = land.hold([x, z], 3, land.floor(x, z) + 200);
        const at = onCanyon(hx, hz);
        expect(Math.abs(Math.abs(at.off) - canyonEdge(at.s))).toBeGreaterThan(2.9);
      }
  });
});
