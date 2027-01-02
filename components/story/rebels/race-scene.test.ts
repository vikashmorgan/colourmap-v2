import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('three', async (original) => (await import('./three.fake')).fakeThree(original as never));
// It lays all of the desert: many seconds on a busy CI machine.
vi.setConfig({ testTimeout: 60_000 });

import { rideWorld } from '@/components/ride/world';
import { MARKS, onLine, POND, START_S, wayOn } from '@/lib/art/gang-race';
import { inChannel } from '@/lib/art/race-channel';
import { IRON_RINGS } from '@/lib/art/race-wrecks';
import { RaceScene, type RaceStatus } from './race-scene';
import { phoneCanvas } from './three.fake';

let s: RaceScene;
let dry = 0;
const events: string[] = [];
const told: RaceStatus[] = [];
const run = (secs: number, y = 1) => {
  for (let t = 0; t < secs; t += 1 / 30) {
    const { side } = wayOn(s.race, s.bike.pos, s.bike.yaw);
    s.pad = { x: Math.max(-1, Math.min(1, side * 2.4)), y };
    s.step(1 / 30);
  }
};
/** On, `s` metres along the line. */
const jump = (to: number) => {
  const p = onLine(to);
  s.race.you.s = to;
  s.bike.pos = [...p.at];
  s.bike.yaw = s.bike.heading = p.yaw;
  s.bike.y = s.world.land.floor(...p.at) + 0.6;
};

describe('the bikers’ race, drawn', () => {
  beforeAll(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const world = rideWorld({ hours: false, open: inChannel });
    dry = world.ground.floor(POND.x, POND.z);
    s = new RaceScene(phoneCanvas(), { world, tune: 'fast', autoplay: false });
    s.onRace = (x) => told.push(x);
    s.onTale = (e) => events.push(e.type === 'mark' ? e.id : e.type);
  }, 120_000);
  afterAll(() => {
    s.dispose();
    vi.unstubAllGlobals();
  });

  it('has dug the lake, and a bike rides over its water', () => {
    expect(s.world.ground.floor(POND.x, POND.z)).toBeLessThan(dry - 1);
    const water = s.world.land.floor(POND.x + 20, POND.z);
    expect(water).toBeGreaterThan(s.world.ground.floor(POND.x + 20, POND.z));
    expect(s.world.land.floor(POND.x, POND.z - 25)).toBeCloseTo(water);
  });

  it('begins with a film that you may skip, then counts, and nobody jumps the start', () => {
    s.step(1 / 30);
    expect(s.phase).toBe('film');
    s.skip();
    s.step(1 / 30);
    expect(s.phase).toBe('count');
    const from = [...s.bike.pos];
    expect(s.fire()).toBe(false);
    expect(s.leap()).toBe(false);
    run(2);
    expect(Math.hypot(s.bike.pos[0] - from[0], s.bike.pos[1] - from[1])).toBeLessThan(2);
    run(1.4);
    expect(events).toContain('go');
    expect(s.phase).toBe('ride');
  });

  it('rides: you and three of the gang come away from the arch', () => {
    run(6);
    expect(s.race.you.s).toBeGreaterThan(START_S + 60);
    for (const r of s.race.rivals) expect(r.s).toBeGreaterThan(START_S + 60);
    const { riders, speed, back } = s.now();
    expect(riders).toBe(4);
    expect(speed).toBeGreaterThan(60);
    expect(back).toBeNull();
  });

  it('gives the boost back to whoever rides through an iron ring, and leaves tracks behind', () => {
    jump(IRON_RINGS[0].s - 30);
    s.bike.rest = 9;
    const ruts = s.scene.getObjectByName('ruts');
    expect(ruts).toBeDefined();
    run(1.6);
    expect(events).toContain('ring');
    expect(s.now().ready).toBe(true);
  });

  it('passes the places in their order, and comes home', () => {
    for (const m of MARKS) {
      jump(m.s - 40);
      run(3);
    }
    expect(events.filter((e) => MARKS.some((m) => m.id === e))).toEqual(
      MARKS.map((m) => m.id).filter((id) => events.includes(id)),
    );
    expect(events).toContain('station');
    expect(events).toContain('lake');
    run(4);
    expect(s.phase).toBe('home');
    run(4);
    expect(events.filter((e) => e === 'over')).toHaveLength(1);
    expect(told.at(-1)?.phase).toBe('home');
  });
});
