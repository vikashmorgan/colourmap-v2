import { describe, expect, it } from 'vitest';
import {
  CEILING,
  dash,
  GLIDERS,
  type Glider,
  newGlider,
  STILL,
  stepGlider,
  takeGlideEvents,
} from './glide';
import { glideCue, glideTone } from './glide-sound';
import type { Land, Vec2 } from './lizard-ride';

const flat: Land = { floor: () => 0, hold: (p) => p, sand: () => true };
/** A hill 60 m high across the way, from z 200 to z 400. */
const hill: Land = {
  ...flat,
  floor: (_x, z) => (z > 200 && z < 400 ? 60 * Math.sin(((z - 200) / 200) * Math.PI) : 0),
};
const wall: Land = { ...flat, hold: ([x, z], r) => [x, Math.min(z, 100 - r)] };
const run = (g: Glider, land: Land, secs: number, pad = {}, each = () => {}) => {
  for (let t = 0; t < secs; t += 1 / 60) {
    stepGlider(g, land, { ...STILL, ...pad }, 1 / 60);
    each();
  }
};

describe('flying low', () => {
  it.each([
    'megalodon',
    'seahorse',
    'ship',
  ] as const)('%s keeps its height, and its speed', (id) => {
    const g = newGlider(flat, [0, 0], 0, id);
    run(g, flat, 8, { y: 1 });
    expect(g.speed).toBeCloseTo(GLIDERS[id].cruise, 0);
    expect(g.y).toBeCloseTo(GLIDERS[id].float, 1);
    expect(g.pos[1]).toBeGreaterThan(100);
  });

  it('is over a hill in time, at every speed', () => {
    for (const id of ['megalodon', 'seahorse', 'ship'] as const) {
      const g = newGlider(hill, [0, 0], 0, id);
      let least = 99;
      run(g, hill, 20, { y: 1 }, () => {
        least = Math.min(least, g.y - hill.floor(...g.pos));
      });
      expect(g.pos[1]).toBeGreaterThan(400);
      expect(least).toBeGreaterThan(g.feel.float * 0.59);
    }
  });

  it('climbs while you hold it, to a ceiling, and comes down again', () => {
    const g = newGlider(flat, [0, 0], 0, 'seahorse');
    run(g, flat, 10, { climb: true });
    expect(g.y).toBeCloseTo(CEILING + g.feel.float, 0);
    run(g, flat, 12);
    expect(g.y).toBeCloseTo(g.feel.float, 0);
  });

  it('turns left and right, and backs up slowly', () => {
    const g = newGlider(flat, [0, 0], 0, 'ship');
    run(g, flat, 1, { x: -1 });
    expect(g.yaw).toBeGreaterThan(0.4);
    run(g, flat, 3, { x: 1 });
    expect(g.yaw).toBeLessThan(0);
    run(g, flat, 3, { y: -1 });
    expect(g.speed).toBeLessThan(-5);
  });

  it('dashes, then rests before the next', () => {
    const g = newGlider(flat, [0, 0], 0, 'megalodon');
    expect(dash(g)).toBe(true);
    expect(dash(g)).toBe(false);
    run(g, flat, 2.4);
    expect(g.speed).toBeGreaterThan(g.feel.cruise * 1.5);
    run(g, flat, 1);
    expect(dash(g)).toBe(false);
    run(g, flat, 3);
    expect(dash(g)).toBe(true);
    expect(takeGlideEvents(g).map((e) => e.type)).toEqual(['dash', 'dash']);
  });

  it('is stopped by a wall, and says so once it is hard', () => {
    const g = newGlider(wall, [0, 0], 0, 'ship');
    run(g, wall, 6, { y: 1 });
    expect(g.pos[1]).toBeLessThanOrEqual(100 - g.feel.wide);
    expect(takeGlideEvents(g).some((e) => e.type === 'bump')).toBe(true);
    expect(Math.abs(g.speed)).toBeLessThan(g.feel.cruise * 0.5);
  });
});

describe('what it sounds like', () => {
  it('bumps harder when hit harder, and the engine rises with the speed', () => {
    const hard = (n: number) => glideCue({ type: 'bump', hard: n }).gain;
    expect(hard(1)).toBeGreaterThan(hard(0.4));
    expect(glideCue({ type: 'dash' }).kind).toBe('sonic');
    const tone = (speed: number, d = 0) => glideTone({ speed, dash: d, feel: GLIDERS.ship });
    expect(tone(70).freq).toBeGreaterThan(tone(0).freq);
    expect(tone(70, 1).rumble).toBeGreaterThan(tone(70).rumble);
  });
});

describe('between walls and under rock', () => {
  /** A straight cutting along z, its walls 100 m high past x = ±30, under a roof from z = 400 on. */
  const cutting = {
    floor: (x: number) => (Math.abs(x) > 30 ? 100 : 0),
    hold: ([x, z]: Vec2, r: number): Vec2 => [Math.max(r - 30, Math.min(30 - r, x)), z],
    roof: (_x: number, z: number) => (z > 400 ? 40 : Number.POSITIVE_INFINITY),
  };

  it('does not rise over a wall it cannot pass, nor climb through the rock overhead', () => {
    const g = newGlider(cutting, [0, 0], 0.3, 'ship');
    for (let i = 0; i < 90; i++) stepGlider(g, cutting, { x: 0, y: 1, climb: false }, 1 / 30);
    expect(g.y).toBeLessThan(12);
    g.yaw = 0;
    for (let i = 0; i < 400; i++) {
      stepGlider(g, cutting, { x: 0, y: 1, climb: true }, 1 / 30);
      if (g.pos[1] > 400) expect(g.y).toBeLessThan(40);
    }
    expect(g.pos[1]).toBeGreaterThan(400);
  });
});
