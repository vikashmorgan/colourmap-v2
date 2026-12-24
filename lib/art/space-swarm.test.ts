import { describe, expect, it } from 'vitest';
import { add, type Battle, dist, newBattle, playerOf, scale, sub } from './space';
import {
  DRONE_RADIUS,
  DRONES,
  dronesLeft,
  FUSE,
  MEET_RANGE,
  newSwarm,
  PER_RING,
  REWAKE,
  RING_RADIUS,
  type Swarm,
  stepSwarm,
  TURNING,
  tunnelSlot,
} from './space-swarm';

/** A battle with only you, the pirates far off and quiet. */
function quiet(): Battle {
  const b = newBattle();
  for (const c of b.crafts) {
    if (c.player) continue;
    c.pos = [5000 + c.id * 50, 0, 5000];
    c.cool = 99;
  }
  return b;
}

const run = (b: Battle, s: Swarm, secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) {
    b.time += 1 / 30;
    b.events = [];
    stepSwarm(b, s, 1 / 30);
  }
};

describe('the alien swarm', () => {
  it('holds a turning tunnel of light rings that opens toward the field', () => {
    const s = newSwarm();
    expect(s.drones).toHaveLength(DRONES);
    expect(s.mood).toBe('calm');
    // The first ring circles the axis at its radius, nearer the field than the ball.
    const centre = scale(
      s.drones
        .slice(0, PER_RING)
        .reduce((a, d) => [a[0] + d.pos[0], a[1] + d.pos[1], a[2] + d.pos[2]], [0, 0, 0]),
      1 / PER_RING,
    );
    expect(dist(s.drones[0].pos, centre)).toBeCloseTo(RING_RADIUS, 0);
    expect(dist(centre, [0, 0, 0])).toBeLessThan(dist(s.core, [0, 0, 0]));
    expect(dist(tunnelSlot(s, 0, 1), tunnelSlot(s, 0, 0))).toBeGreaterThan(1);
  });

  it('is calm when you meet it, then turns on its own, warning first', () => {
    const b = quiet();
    const s = newSwarm();
    playerOf(b).pos = [...s.core];
    run(b, s, 0.1);
    expect(s.met).toBe(true);
    playerOf(b).pos = sub(s.core, [0, 0, MEET_RANGE * 2]);
    run(b, s, FUSE - 1);
    expect(s.mood).toBe('calm');
    run(b, s, 1.5);
    expect(s.mood).toBe('turning');
    run(b, s, TURNING + 0.1);
    expect(s.mood).toBe('hostile');
  });

  it('turns at once when you shoot a drone, and one hit downs each', () => {
    const b = quiet();
    const s = newSwarm();
    const d = s.drones[3];
    b.bolts.push({
      pos: [d.pos[0], d.pos[1], d.pos[2] + DRONE_RADIUS * 0.5],
      vel: [0, 0, 420],
      side: 'ember',
      life: 1,
      dmg: 14,
      heavy: false,
      mine: true,
    });
    b.events = [];
    stepSwarm(b, s, 1 / 60);
    expect(d.alive).toBe(false);
    expect(s.downed).toBe(1);
    expect(s.mood).toBe('turning');
    expect(b.bolts).toHaveLength(0);
    expect(b.events.some((e) => e.type === 'boom')).toBe(true);
    expect(b.events.some((e) => e.type === 'radio')).toBe(true);
  });

  it('lets a Lance through every drone in its line, and a Nova shell take the pack round it', () => {
    for (const look of ['lance', 'nova'] as const) {
      const b = quiet();
      const s = newSwarm();
      // Two drones across the swarm from each other, and a shot along the line through both.
      stepSwarm(b, s, 1 / 60);
      const [p, q] = [s.drones[0].pos, s.drones[PER_RING / 2].pos];
      const line = sub(q, p);
      b.bolts.push({
        pos: add(q, scale(line, 0.2)),
        vel: scale(line, 1.4 * 60),
        side: 'ember',
        life: 1,
        dmg: 60,
        heavy: false,
        mine: true,
        look,
        ...(look === 'lance' ? { struck: [] } : { blast: 60 }),
      });
      b.events = [];
      stepSwarm(b, s, 1 / 60);
      expect(s.downed).toBeGreaterThan(1);
      expect(b.bolts).toHaveLength(look === 'lance' ? 1 : 0);
      expect(b.events.some((e) => e.type === 'blast')).toBe(look === 'nova');
    }
  });

  it('hunts you when hostile, weaving close and firing, then goes quiet when cleared and wakes again', () => {
    const b = quiet();
    const s = newSwarm();
    s.mood = 'hostile';
    const you = playerOf(b);
    you.pos = sub(s.core, [0, 0, 150]);
    const before = dist(s.drones[40].pos, you.pos);
    run(b, s, 3);
    expect(dist(s.drones[40].pos, you.pos)).toBeLessThan(before);
    expect(b.bolts.some((x) => x.side === 'raider')).toBe(true);
    for (const d of s.drones) d.alive = false;
    run(b, s, 0.1);
    expect(dronesLeft(s)).toBe(0);
    expect(s.mood).toBe('gone');
    run(b, s, REWAKE + 0.5);
    expect(s.mood).toBe('calm');
    expect(dronesLeft(s)).toBe(DRONES);
  });
});
