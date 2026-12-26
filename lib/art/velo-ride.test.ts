import { describe, expect, it } from 'vitest';
import type { Land } from './lizard-ride';
import {
  BELL,
  crabsLeft,
  FIRST_WAIT,
  FREEWHEEL,
  fireRockets,
  hop,
  NEXT_WAIT,
  newVelo,
  PEDAL,
  ROCKETS,
  ringBell,
  STILL,
  stepVelo,
  takeEvents,
  type Velo,
  type VeloEvent,
  type VeloPad,
} from './velo-ride';

const flat: Land = { floor: () => 0, hold: (p) => p };
const start = (land = flat) => newVelo(land, [0, 0], 0, () => 0.5);
const DT = 1 / 60;
function run(v: Velo, secs: number, pad: Partial<VeloPad> = {}, land = flat): VeloEvent[] {
  const all: VeloEvent[] = [];
  for (let t = 0; t < secs; t += DT) {
    stepVelo(v, land, { ...STILL, ...pad }, DT);
    all.push(...takeEvents(v));
  }
  return all;
}
const types = (e: VeloEvent[]) => e.map((x) => x.type);

describe('riding the bicycle', () => {
  it('pedals up to its pace, and the wheels and pedals go round', () => {
    const v = start();
    run(v, 4, { y: 1 });
    expect(v.speed).toBeCloseTo(PEDAL, 1);
    expect(v.pos[1]).toBeGreaterThan(30);
    expect(v.rolled).toBeCloseTo(v.pos[1], 1);
    expect(v.pedals).toBeGreaterThan(6);
    expect(v.whee).toBeLessThan(0.05);
  });

  it('rolls on when let go, brakes when pulled back, then backs up slowly', () => {
    const a = start();
    run(a, 4, { y: 1 });
    run(a, 0.5);
    expect(a.speed).toBeGreaterThan(14);
    run(a, 0.5, { y: -1 });
    expect(a.speed).toBeLessThan(6);
    run(a, 3, { y: -1 });
    expect(a.speed).toBeCloseTo(-3, 1);
  });

  it('only turns while it rolls, right to the right', () => {
    const v = start();
    run(v, 1, { x: 1 });
    expect(v.yaw).toBeCloseTo(0, 5);
    run(v, 1, { x: 1, y: 1 });
    expect(v.yaw).toBeLessThan(-0.2);
    expect(v.pos[0]).toBeLessThan(0);
  });

  it('runs away down a dune with his legs out, and labours up it', () => {
    const slope = (k: number): Land => ({ floor: (_x, z) => k * z, hold: (p) => p });
    const down = start(slope(-0.35));
    run(down, 6, { y: 1 }, slope(-0.35));
    expect(down.speed).toBeGreaterThan(PEDAL + 3);
    expect(down.speed).toBeLessThanOrEqual(FREEWHEEL + 0.1);
    expect(down.whee).toBeGreaterThan(0.9);
    const up = start(slope(0.35));
    run(up, 6, { y: 1 }, slope(0.35));
    expect(up.speed).toBeGreaterThan(3);
    expect(up.speed).toBeLessThan(PEDAL - 1);
  });

  it('stays where he stops on a slope', () => {
    const land: Land = { floor: (_x, z) => 0.3 * z, hold: (p) => p };
    const v = start(land);
    run(v, 3, {}, land);
    expect(v.pos).toEqual([0, 0]);
  });

  it('hops once and lands, and not again in the air', () => {
    const v = start();
    expect(hop(v)).toBe(true);
    expect(hop(v)).toBe(false);
    run(v, 0.3);
    expect(v.y).toBeGreaterThan(1);
    expect(types(run(v, 1))).toContain('touch');
    expect(v.air).toBe(false);
    expect(v.y).toBe(0);
  });

  it('flies off a brink', () => {
    const land: Land = { floor: (_x, z) => (z > 10 ? -6 : 0), hold: (p) => p };
    const v = start(land);
    let flew = false;
    for (let t = 0; t < 4; t += DT) {
      stepVelo(v, land, { x: 0, y: 1 }, DT);
      flew ||= v.air;
    }
    expect(flew).toBe(true);
    expect(v.y).toBe(-6);
  });

  it('goes along the foot of a steep rock, not up it, and slides off one he landed on', () => {
    // A rock face rising 2 m for each metre past z 20.
    const land: Land = { floor: (_x, z) => Math.max(0, z - 20) * 2, hold: (p) => p };
    const v = start(land);
    v.yaw = 0.7;
    run(v, 5, { y: 1 }, land);
    expect(v.y).toBeLessThan(2);
    // Still rolling, sideways.
    expect(v.pos[0]).toBeGreaterThan(12);
    v.pos = [0, 30];
    v.y = 20;
    v.speed = 0;
    run(v, 3, {}, land);
    expect(v.y).toBeLessThan(2);
  });

  it('loses speed against a rock', () => {
    const land: Land = { floor: () => 0, hold: ([x, z]) => [x, Math.min(z, 12)] };
    const v = start(land);
    run(v, 4, { y: 1 }, land);
    expect(v.pos[1]).toBe(12);
    expect(v.speed).toBeLessThan(5);
  });
});

describe('the bottle rockets', () => {
  it('burn hard, then rest before they go again', () => {
    const v = start();
    expect(fireRockets(v)).toBe(true);
    expect(fireRockets(v)).toBe(false);
    run(v, 1.5);
    expect(v.speed).toBe(ROCKETS.speed);
    run(v, ROCKETS.time - 1.4);
    expect(v.rockets).toBe(0);
    expect(fireRockets(v)).toBe(false);
    run(v, ROCKETS.rest);
    expect(v.speed).toBeLessThan(FREEWHEEL);
    expect(fireRockets(v)).toBe(true);
  });
});

describe('the crabs and the bell', () => {
  const meet = () => {
    const v = start();
    const events = run(v, FIRST_WAIT + 1.2);
    return { v, events };
  };

  it('dig out of the sand ahead of him, a wave at a time', () => {
    const { v, events } = meet();
    expect(types(events)).toContain('wave');
    expect(types(events)).toContain('dig');
    expect(crabsLeft(v)).toBe(3);
    expect(v.crabs[0].pos[1]).toBeGreaterThan(20);
  });

  it('nip him if he lets them: he wobbles and slows, and nothing is lost', () => {
    const { v } = meet();
    const events = run(v, 8);
    expect(types(events)).toContain('nip');
    let worst = 0;
    for (let i = 0; i < 300; i++) {
      run(v, DT);
      worst = Math.max(worst, v.wobble);
    }
    expect(worst).toBeGreaterThan(0.5);
  });

  it('cannot nip him over their heads', () => {
    const { v } = meet();
    v.y = 20;
    v.air = true;
    v.vy = 40;
    expect(types(run(v, 4))).not.toContain('nip');
  });

  it('go flying when the bell reaches them, and burst where they land', () => {
    const { v } = meet();
    run(v, 5);
    expect(ringBell(v)).toBe(true);
    expect(ringBell(v)).toBe(false);
    const events = run(v, 4);
    expect(types(events)).toEqual(expect.arrayContaining(['bell', 'fling', 'pop', 'clear']));
    expect(v.flown).toBe(3);
    expect(v.rings).toEqual([]);
    expect(crabsLeft(v)).toBe(0);
    expect(types(run(v, NEXT_WAIT + 0.1))).toContain('wave');
    expect(v.wave).toBe(2);
  });

  it('walk side-on when they are golden, still get to him, and fly like the rest', () => {
    const { v } = meet();
    v.crabs.length = 1;
    const [c] = v.crabs;
    c.kind = 'golden';
    run(v, 0.8);
    const to = Math.atan2(v.pos[0] - c.pos[0], v.pos[1] - c.pos[1]);
    expect(Math.abs(Math.sin(c.yaw - to))).toBeGreaterThan(0.6);
    expect(types(run(v, 8))).toContain('nip');
    ringBell(v);
    expect(types(run(v, 1))).toContain('fling');
  });

  it('are safe out of its reach', () => {
    const { v } = meet();
    for (const c of v.crabs) c.pos = [0, BELL.reach + 30];
    ringBell(v);
    expect(types(run(v, 0.5))).not.toContain('fling');
  });

  it('left far behind, come up ahead of him again', () => {
    const { v } = meet();
    v.pos = [0, 600];
    run(v, 0.6);
    for (const c of v.crabs)
      expect(Math.hypot(c.pos[0] - v.pos[0], c.pos[1] - v.pos[1])).toBeLessThan(70);
  });
});
