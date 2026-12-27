import { describe, expect, it } from 'vitest';
import {
  ARENA_IDS,
  ARENAS,
  BELL_WAVE,
  CAMERA_ROOM,
  FIRE_RING,
  FLOOR_R,
  FORCE,
  fireHigh,
  forceTouches,
  HALO,
  holdOnFloor,
  INNER_TURN,
  intoWall,
  lookingAlong,
  RINGS,
  ringAxle,
  ringShadow,
  ringTurn,
  SAND_WALL,
  STARTS,
  VISTAS,
  wallSpot,
  wallYaw,
  waveAt,
  wildfire,
} from './duel-arenas';
import { FALLEN_RING, MARS_MOON } from './mars-ring';
import { MARS_GROUND } from './space';

const YOU: [number, number] = [0, 5];
const FOE: [number, number] = [0, -3];

describe('the arenas', () => {
  it('are a temple, a stone, a dome, a mine, a piece of the ring, a throne room, the red halo and the ring of fire, each with its own place, name and Force', () => {
    expect(ARENA_IDS).toEqual(['temple', 'mesa', 'dome', 'mine', 'ring', 'throne', 'halo', 'fire']);
    expect(new Set(ARENA_IDS.map((id) => ARENAS[id].name)).size).toBe(ARENA_IDS.length);
    expect(new Set(ARENA_IDS.map((id) => FORCE[id].name)).size).toBe(ARENA_IDS.length);
    for (const id of ARENA_IDS) expect(ARENAS[id].at.every(Number.isFinite)).toBe(true);
  });

  it('start both fighters on the floor, facing each other', () => {
    for (const at of [STARTS.you, STARTS.rival]) expect(holdOnFloor(at)).toEqual(at);
    expect(STARTS.you[1]).toBe(-STARTS.rival[1]);
  });

  it('keep a fighter on the floor, body and all', () => {
    const [x, z] = holdOnFloor([30, 40], 0.5);
    expect(Math.hypot(x, z)).toBeCloseTo(FLOOR_R - 0.5);
    expect(x / z).toBeCloseTo(30 / 40);
  });

  it('turn their best view to where they are told to look', () => {
    const a = lookingAlong(0.6, 0.8);
    expect([-Math.sin(a), -Math.cos(a)]).toEqual([expect.closeTo(0.6), expect.closeTo(0.8)]);
  });
});

describe('the piece that broke off the ring', () => {
  const { at, yaw } = ARENAS.ring;
  // Where something stands in the view from the floor: how far aside, how far up, how wide (radians).
  const seen = ([x, y, z]: readonly number[], r: number) => {
    const [dx, dy, dz] = [x - at[0], y - at[1], z - at[2]];
    const ahead = -dx * Math.sin(yaw) - dz * Math.cos(yaw);
    const aside = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    return { x: Math.atan2(aside, ahead), y: Math.atan2(dy, ahead), r: Math.atan2(r, ahead) };
  };
  const { x, y, z, r, thick } = FALLEN_RING;
  const ring = seen([x, MARS_GROUND + y, z], r - thick);
  const moon = seen(MARS_MOON.at, MARS_MOON.r);

  it('looks straight at the ring, the whole moon inside it', () => {
    expect(Math.abs(ring.x)).toBeLessThan(0.08);
    expect(Math.hypot(moon.x - ring.x, moon.y - ring.y) + moon.r).toBeLessThan(ring.r);
  });

  it('sees the moon stand clear of the sand, filling a good half of the ring', () => {
    expect(moon.y - moon.r).toBeGreaterThan(0);
    expect(moon.r / ring.r).toBeGreaterThan(0.45);
  });
});

describe('the Force', () => {
  it.each(ARENA_IDS)('in the %s warns for half a second or more, lands, then goes back', (id) => {
    const f = FORCE[id];
    expect(f.wind).toBeGreaterThanOrEqual(0.5);
    expect(f.wind).toBeLessThanOrEqual(0.9);
    expect(f.land).toBeGreaterThan(f.wind);
    expect(f.over).toBeGreaterThan(f.land);
    for (let r = 0; r <= FLOOR_R; r += 0.5) {
      expect(forceTouches(id, [0, 0], f.wind - 0.01, [r, 0])).toBe(false);
      expect(forceTouches(id, [0, 0], f.land + 0.01, [r, 0])).toBe(false);
    }
    expect(forceTouches(id, [0, 0], -1, [0, 0])).toBe(false);
  });

  it.each([
    'temple',
    'mine',
    'ring',
    'throne',
  ] as const)('of the %s catches who stands on the spot', (id) => {
    const age = FORCE[id].wind + 0.1;
    expect(forceTouches(id, FOE, age, FOE)).toBe(true);
    expect(forceTouches(id, FOE, age, [FOE[0] + FORCE[id].r + 0.1, FOE[1]])).toBe(false);
  });

  it('runs the bell’s wave over the whole floor, and a jump clears it', () => {
    const age = FORCE.dome.wind + 8 / BELL_WAVE.speed;
    expect(waveAt(FORCE.dome.wind - 0.1)).toBe(-1);
    expect(waveAt(age)).toBeCloseTo(8);
    expect(waveAt(FORCE.dome.land)).toBeGreaterThan(24);
    expect(forceTouches('dome', YOU, age, FOE)).toBe(true);
    expect(forceTouches('dome', YOU, age, FOE, { y: BELL_WAVE.high + 0.1 })).toBe(false);
    expect(forceTouches('dome', YOU, age, YOU)).toBe(false);
  });

  it('makes it dark over the whole floor once the halo is out, wherever it was called', () => {
    for (const p of [YOU, FOE, [12, 0]] as [number, number][])
      expect(forceTouches('halo', FOE, FORCE.halo.wind + 0.1, p)).toBe(true);
  });

  it('raises the sand between the two, close to the rival, its ends toward the caller', () => {
    const spot = wallSpot(FOE, YOU);
    expect(spot[0]).toBeCloseTo(0);
    expect(spot[1]).toBeCloseTo(FOE[1] + SAND_WALL.before);
    const at = (p: [number, number]) => forceTouches('mesa', FOE, 1, p, { from: YOU });
    expect(at([spot[0], spot[1]])).toBe(true);
    expect([at(FOE), at(YOU)]).toEqual([false, false]);
    expect(at([3, spot[1] + SAND_WALL.bend - Math.sqrt(SAND_WALL.bend ** 2 - 9)])).toBe(true);
    expect(intoWall(FOE, YOU, YOU).z).toBeGreaterThan(0);
  });

  it('puts the wall halfway when they stand close, and on the spot when nobody called', () => {
    expect(wallSpot([0, 0], [0, 2])).toEqual([0, 1]);
    expect(wallSpot([1, 2], [1, 2])).toEqual([1, 2]);
    expect(wallYaw([1, 2], [1, 2])).toBe(0);
  });
});

describe('the ring of fire', () => {
  it('burns outside the camera’s room, never evenly, the highest behind your rival', () => {
    expect(FIRE_RING.r).toBeGreaterThan(CAMERA_ROOM.r);
    const all = Array.from({ length: 72 }, (_, i) => fireHigh((i / 72) * Math.PI * 2));
    expect(Math.min(...all)).toBeGreaterThan(1);
    expect(Math.max(...all)).toBeCloseTo(fireHigh(Math.PI), 0);
    expect(fireHigh(-0.4)).toBeCloseTo(fireHigh(Math.PI * 2 - 0.4));
  });

  it('sends its wildfire low along the ground, then stands all of it up, and it burns down', () => {
    const { wind, land, over } = FORCE.fire;
    expect(wildfire(-1)).toEqual({ got: 0, up: 0 });
    expect(wildfire(wind / 2).got).toBeCloseTo(0.5);
    expect(wildfire(wind / 2).up).toBeLessThan(0.3);
    expect(wildfire(land)).toEqual({ got: 1, up: 1 });
    expect(wildfire((land + over) / 2).up).toBeLessThan(0.5);
    expect(wildfire(over)).toEqual({ got: 0, up: 0 });
  });

  it('catches whoever stands on its line, and nobody beside it or behind you', () => {
    const at = (p: [number, number]) =>
      forceTouches('fire', FOE, FORCE.fire.wind + 0.1, p, { from: YOU });
    expect([at(FOE), at([0, 1])]).toEqual([true, true]);
    expect([at([1.5, 1]), at([0, YOU[1] + 1.5])]).toEqual([false, false]);
  });
});

describe('the red halo', () => {
  it('stands on the horizon, cut a little by the sand, whole in the width of a phone', () => {
    expect(HALO.up).toBeGreaterThan(0);
    expect(HALO.up - HALO.r).toBeLessThan(0);
    // An upright phone sees about 31 degrees across.
    expect(2 * HALO.r).toBeLessThan((31 * Math.PI) / 180);
    expect(HALO.planet).toBeLessThan(1);
  });
});

describe('the rings over the temple', () => {
  it('turn twice as slowly each one further out, and lie flat on the hour', () => {
    const last = RINGS.length - 1;
    expect(ringTurn(last, INNER_TURN / 4)).toBeCloseTo(Math.PI / 2);
    expect(ringTurn(last - 1, INNER_TURN / 4)).toBeCloseTo(Math.PI / 4);
    for (let i = 0; i <= last; i++) expect(ringTurn(i, 3600 * 7)).toBeCloseTo(0);
  });

  it('lay their shadows over the floor as hands: in the middle upright, far off lying flat', () => {
    const last = RINGS.length - 1;
    expect(ringShadow(last, INNER_TURN / 4)).toBeCloseTo(0);
    expect(Math.abs(ringShadow(last, 0))).toBeGreaterThan(1000);
    expect(new Set(RINGS.map((_, i) => ringAxle(i))).size).toBe(RINGS.length);
  });
});

describe('where the land is at its best', () => {
  it.each(ARENA_IDS)('knows a view from the %s', (id) => {
    expect(VISTAS[id].length).toBeGreaterThan(0);
    for (const v of VISTAS[id]) expect(v).toBeGreaterThanOrEqual(0);
  });
});
