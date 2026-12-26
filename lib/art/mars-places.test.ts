import { describe, expect, it } from 'vitest';
import { HARVEST, MINE } from './deep-mine';
import { DUNES, START } from './lizard-land';
import { MARS_GATES, MARS_TOWERS } from './mars-city';
import {
  FOUND_KEY,
  loadFound,
  MARS_PLACES,
  type MarsPlace,
  newPlaces,
  saveFound,
  sayWay,
  wayTo,
} from './mars-places';
import { MARS_MESAS } from './mars-towns';
import { MOUND_FIELD } from './mound-hunt';
import { ARENA, GATE_MARS } from './space';
import { COURSE } from './space-rally-land';

const get = (id: string) => MARS_PLACES.find((p) => p.id === id) as MarsPlace;

describe('the places on the map of Mars', () => {
  it('has each place once, on Mars, lighting at least as far as you find it from', () => {
    expect(new Set(MARS_PLACES.map((p) => p.id)).size).toBe(MARS_PLACES.length);
    expect(new Set(MARS_PLACES.map((p) => p.name)).size).toBe(MARS_PLACES.length);
    for (const p of MARS_PLACES) {
      expect(Math.hypot(p.x, p.z), p.id).toBeLessThan(ARENA);
      expect(p.lit, p.id).toBeGreaterThan(p.reach);
      expect(p.line.length, p.id).toBeGreaterThan(0);
    }
  });

  it('stands where the game has built them', () => {
    expect([get('gate').x, get('gate').z]).toEqual([GATE_MARS.pos[0], GATE_MARS.pos[2]]);
    expect([get('mounds').x, get('mounds').z]).toEqual([MOUND_FIELD.x, MOUND_FIELD.z]);
    expect([get('mine').x, get('mine').z]).toEqual([MINE.x, MINE.z]);
    expect([get('terraces').x, get('terraces').z]).toEqual([HARVEST.x, HARVEST.z]);
    for (const m of MARS_MESAS) expect(wayTo(get('mesas'), m)).toBeLessThan(get('mesas').reach);
    for (const t of MARS_TOWERS) expect(wayTo(get('towers'), t)).toBeLessThan(get('towers').lit);
    expect(COURSE.some(([x, z]) => wayTo(get('race'), { x, z }) < get('race').reach)).toBe(true);
    expect(MARS_GATES.length).toBeGreaterThan(0);
  });

  it('is nearly dark at the start: one place on the lizard, one through the gate', () => {
    const [x, z] = START.at;
    expect(newPlaces({ x, z }, []).map((p) => p.id)).toEqual(['dunes']);
    const home = { x: GATE_MARS.pos[0], z: GATE_MARS.pos[2] };
    expect(newPlaces(home, []).map((p) => p.id)).toEqual(['gate']);
  });

  it('lets the lizard find the fallen ring inside its dunes', () => {
    const ring = get('ring');
    expect(wayTo(ring, DUNES)).toBeLessThan(DUNES.r + ring.reach);
  });
});

describe('finding a place', () => {
  it('finds it once, as you come near', () => {
    const p = get('oasis');
    const near = { x: p.x + p.reach - 1, z: p.z };
    expect(newPlaces({ x: p.x + p.reach + 1, z: p.z }, []).map((q) => q.id)).not.toContain('oasis');
    expect(newPlaces(near, []).map((q) => q.id)).toContain('oasis');
    expect(newPlaces(near, ['oasis']).map((q) => q.id)).not.toContain('oasis');
  });

  it('measures the wall to its nearest point, and past its ends to the end', () => {
    const wall = get('wall');
    expect(wayTo(wall, { x: wall.x + 300, z: -1400 })).toBeCloseTo(300);
    expect(wayTo(wall, { x: wall.x, z: -2700 })).toBeCloseTo(200);
    expect(wayTo(wall, { x: wall.x, z: 0 })).toBeCloseTo(300);
  });

  it('says how far in metres, then in kilometres', () => {
    expect(sayWay(83)).toBe('80 m');
    expect(sayWay(994)).toBe('990 m');
    expect(sayWay(996)).toBe('1.0 km');
    expect(sayWay(2204)).toBe('2.2 km');
  });
});

describe('keeping what you found', () => {
  const shelf = (value: string | null) => {
    const kept = { value };
    return {
      kept,
      getItem: (k: string) => (k === FOUND_KEY ? kept.value : null),
      setItem: (_: string, v: string) => {
        kept.value = v;
      },
    };
  };

  it('keeps it on the device', () => {
    const s = shelf(null);
    expect(loadFound(s)).toEqual([]);
    saveFound(s, ['oasis', 'gate']);
    expect(loadFound(s).sort()).toEqual(['gate', 'oasis']);
  });

  it('starts dark when what is kept is broken, unknown or blocked', () => {
    expect(loadFound(shelf('{nope'))).toEqual([]);
    expect(loadFound(shelf('7'))).toEqual([]);
    expect(loadFound(shelf('["atlantis","mine"]'))).toEqual(['mine']);
    expect(loadFound(null)).toEqual([]);
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(() => saveFound(full, ['mine'])).not.toThrow();
  });
});
