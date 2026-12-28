import { describe, expect, it } from 'vitest';
import {
  HANGAR,
  LAUNCH_TUNNEL,
  padAt,
  pirateShip,
  rebelShip,
  type Ship,
  YOUR_SHIP,
} from './mothership';
import {
  armed,
  BACK_TIME,
  CRABS,
  type Crab,
  type CrabEvent,
  type CrabKind,
  crabsLeft,
  FIRST_WAIT,
  findTarget,
  GUNS,
  type Invasion,
  lineHits,
  MAX_OUT,
  muzzleOf,
  NEXT_WAIT,
  newInvasion,
  otherGun,
  POP_TIME,
  RANGE,
  stepInvasion,
  wallAt,
  waveOf,
} from './space-crabs';

const seeded = () => {
  let s = 7;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};

function play(inv: Invasion, ship: Ship, secs: number, pad = { fire: false, steer: 0 }) {
  const all: CrabEvent[] = [];
  for (let t = 0; t < secs; t += 1 / 60) {
    stepInvasion(inv, ship, pad, 1 / 60);
    all.push(...inv.events);
  }
  return all;
}

const crab = (x: number, z: number, kind: CrabKind = 'scuttler', id = 1): Crab => ({
  id,
  kind,
  pos: [x, z],
  y: 0,
  hp: CRABS[kind].hp,
  yaw: 0,
  state: 'run',
  since: 1,
  side: 1,
  turnAt: 9,
  push: [0, 0],
  hurt: 0,
});

/** An invasion already under way with just these crabs. */
const withCrabs = (...crabs: Crab[]): Invasion => ({
  ...newInvasion(seeded()),
  wave: 1,
  wait: -1,
  nextId: 100,
  crabs,
});

describe('waves', () => {
  it('starts with a few small crabs and grows slowly, a brute from the third', () => {
    expect(waveOf(1)).toEqual(['scuttler', 'scuttler', 'scuttler']);
    expect(waveOf(2)).not.toContain('brute');
    expect(waveOf(3).filter((k) => k === 'brute')).toHaveLength(1);
    expect(waveOf(50)).toHaveLength(8);
  });

  it('has one rare golden crab in the second wave, and every fourth after', () => {
    const gold = (n: number) => waveOf(n).filter((k) => k === 'golden').length;
    expect([1, 2, 3, 4, 5, 6, 7].map(gold)).toEqual([0, 1, 0, 0, 0, 1, 0]);
  });

  it('brings the golden crab at you side-on, in darts, and turns it to face you to snap', () => {
    const inv = newInvasion(seeded());
    const ship = rebelShip();
    play(inv, ship, FIRST_WAIT + 0.2);
    inv.queue = ['golden'];
    inv.crabs = [];
    let moved = 0;
    let stood = 0;
    let snapped = false;
    for (let i = 0; i < 900 && !snapped; i++) {
      const c = inv.crabs[0];
      const was = c && ([...c.pos] as const);
      play(inv, ship, 1 / 60);
      if (!c || c.state === 'drop' || !was) continue;
      const face = Math.atan2(ship.you.pos[0] - c.pos[0], ship.you.pos[1] - c.pos[1]);
      const off = Math.abs(Math.atan2(Math.sin(c.yaw - face), Math.cos(c.yaw - face)));
      if (c.state === 'snap') {
        snapped = c.since > 0.4;
        if (snapped) expect(off).toBeLessThan(0.3);
      } else if (c.since > 0.8) {
        expect(off).toBeGreaterThan(0.8);
        if (Math.hypot(c.pos[0] - was[0], c.pos[1] - was[1]) > 0.05) moved++;
        else stood++;
      }
    }
    expect(snapped).toBe(true);
    expect(moved).toBeGreaterThan(10);
    expect(stood).toBeGreaterThan(5);
  });

  it('comes after a quiet start, and never crowds the hall', () => {
    const inv = newInvasion(seeded());
    const ship = rebelShip();
    expect(play(inv, ship, FIRST_WAIT - 0.5)).toEqual([]);
    const first = play(inv, ship, 1);
    expect(first).toContainEqual({ type: 'wave', wave: 1, count: 3 });
    inv.queue = Array(8).fill('scuttler');
    let most = 0;
    for (let i = 0; i < 100; i++) {
      play(inv, ship, 0.1);
      most = Math.max(most, inv.crabs.length);
    }
    expect(most).toBe(MAX_OUT);
  });

  it('waits while you are at your ship, in another room, or on the pirates', () => {
    const atPod = rebelShip();
    atPod.you.pos = [YOUR_SHIP[0] + 8, YOUR_SHIP[1]];
    const away = rebelShip();
    away.you.pos = [0, -48];
    const atGate = rebelShip();
    atGate.you.pos = [0, HANGAR.z1 + 8];
    for (const ship of [atPod, atGate, away, pirateShip()]) {
      const inv = newInvasion(seeded());
      play(inv, ship, FIRST_WAIT + 2);
      expect(inv.wave).toBe(0);
    }
    expect(armed(away)).toBe(false);
  });

  it('lands crabs in front of you, inside the hall', () => {
    const inv = newInvasion(seeded());
    const ship = rebelShip();
    const lands = play(inv, ship, FIRST_WAIT + 4).filter((e) => e.type === 'land');
    expect(lands).toHaveLength(3);
    for (const e of lands) {
      if (e.type !== 'land') continue;
      expect(e.pos[2]).toBeGreaterThan(ship.you.pos[1] + 10);
      expect(Math.abs(e.pos[0])).toBeLessThan(HANGAR.x);
    }
  });
});

describe('the guns', () => {
  it('bursts a small crab with one ray, then calls the hall clear and rests', () => {
    const inv = withCrabs(crab(0, 80));
    const seen = play(inv, rebelShip(), POP_TIME + 0.1, { fire: true, steer: 0 });
    const types = seen.map((e) => e.type);
    expect(types).toContain('shot');
    expect(types).toContain('pop');
    expect(types).toContain('clear');
    expect(inv.popped).toBe(1);
    expect(inv.wait).toBeGreaterThan(NEXT_WAIT - 1);
  });

  it('sends the ray through every crab in line', () => {
    const inv = withCrabs(crab(0, 75, 'brute', 1), crab(0, 82, 'brute', 2));
    stepInvasion(inv, rebelShip(), { fire: true, steer: 0 }, 1 / 60);
    expect(inv.events.filter((e) => e.type === 'hit')).toHaveLength(2);
  });

  it('pours bolts from the machine gun, each stopping at the first crab', () => {
    const inv = withCrabs(crab(0, 75, 'brute', 1), crab(0, 82, 'brute', 2));
    inv.gun = 'machine';
    const seen = play(inv, rebelShip(), 1, { fire: true, steer: 0 });
    expect(seen.filter((e) => e.type === 'shot').length).toBeGreaterThan(9);
    const hits = seen.filter((e) => e.type === 'hit');
    expect(hits.length).toBeGreaterThan(5);
    expect(hits.every((e) => e.type === 'hit' && e.id === 1)).toBe(true);
  });

  it('marks the floor or wall where a shot misses', () => {
    const inv = withCrabs();
    inv.queue = ['scuttler'];
    inv.dropIn = 99;
    const ship = rebelShip();
    ship.you.yaw = Math.PI / 2;
    stepInvasion(inv, ship, { fire: true, steer: 0 }, 1 / 60);
    const wall = inv.events.find((e) => e.type === 'wall');
    expect(wall?.type === 'wall' && wall.pos[0]).toBeCloseTo(HANGAR.x);
    inv.gun = 'machine';
    expect(play(inv, ship, 2, { fire: true, steer: 0 }).some((e) => e.type === 'wall')).toBe(true);
  });

  it('meets no wall down the launch tunnel, and hits a crab up on the steps', () => {
    expect(wallAt([0, 6, HANGAR.z1 - 30], [0, 0, 1])).toBeCloseTo(30);
    expect(wallAt([0, 6, HANGAR.z1], [0, 0, 1])).toBeGreaterThan(
      Math.min(RANGE, LAUNCH_TUNNEL.long) - 1,
    );
    const at = crab(YOUR_SHIP[0], YOUR_SHIP[1]);
    const lift = padAt(at.pos);
    expect(lift).toBeGreaterThan(1);
    const y = lift + CRABS.scuttler.mid;
    expect(lineHits([0, y, at.pos[1]], [-1, 0, 0], 40, at)).not.toBeNull();
  });

  it('does not fire outside the hall', () => {
    const inv = withCrabs(crab(0, 80));
    const ship = rebelShip();
    ship.you.pos = [0, -48];
    expect(play(inv, ship, 1, { fire: true, steer: 0 }).some((e) => e.type === 'shot')).toBe(false);
  });

  it('finds crabs in front of you, not behind unless they are on you', () => {
    const ship = rebelShip();
    expect(findTarget(withCrabs(crab(0, 40)), ship)).toBeNull();
    expect(findTarget(withCrabs(crab(0, 57)), ship)?.id).toBe(1);
    expect(findTarget(withCrabs({ ...crab(0, 80), y: 25 }), ship)).toBeNull();
    expect(findTarget(withCrabs({ ...crab(0, 80), y: 8 }), ship)?.id).toBe(1);
    const near = findTarget(withCrabs(crab(0, 110, 'scuttler', 1), crab(3, 75, 'brute', 2)), ship);
    expect(near?.id).toBe(2);
  });

  it('turns you toward the crab as you fire, unless you steer', () => {
    const free = rebelShip();
    play(withCrabs(crab(12, 80, 'brute')), free, 0.3, { fire: true, steer: 0 });
    expect(free.you.yaw).toBeGreaterThan(0.2);
    const held = rebelShip();
    play(withCrabs(crab(12, 80, 'brute')), held, 0.3, { fire: true, steer: 1 });
    expect(held.you.yaw).toBe(0);
  });

  it('keeps the muzzle on your right and knows both guns', () => {
    const m = muzzleOf(rebelShip());
    expect(m[0]).toBeLessThan(0);
    expect(m[2]).toBeGreaterThan(60);
    expect(otherGun('ray')).toBe('machine');
    expect(otherGun('machine')).toBe('ray');
    expect(GUNS.ray.damage).toBeGreaterThanOrEqual(CRABS.scuttler.hp);
  });

  it('measures lines to walls and crabs', () => {
    expect(wallAt([0, 2, 100], [0, -1, 0])).toBeCloseTo(2);
    expect(wallAt([0, 2, 10], [0, 0, 1])).toBe(RANGE);
    expect(lineHits([0, 1, 60], [0, 0, 1], 50, crab(0, 80))).toBeGreaterThan(18);
    expect(lineHits([0, 1, 60], [0, 0, 1], 50, crab(6, 80))).toBeNull();
  });
});

describe('the crabs', () => {
  it('snap where you were when you roll out of the way', () => {
    const inv = withCrabs(crab(0, 78));
    const ship = rebelShip();
    for (let i = 0; i < 600 && inv.crabs[0].state !== 'snap'; i++)
      stepInvasion(inv, ship, { fire: false, steer: 0 }, 1 / 60);
    // As if he rolled on the spot: it is still in reach.
    ship.you.roll = { way: 'left', t: 0.4 };
    const at = [...ship.you.pos];
    const seen = play(inv, ship, 1, { fire: true, steer: 0 });
    expect(seen.map((e) => e.type)).not.toContain('nip');
    expect(seen.map((e) => e.type)).not.toContain('shot');
    expect(ship.you.pos).toEqual(at);
  });

  it('scuttle to you, snap, and only shove you back', () => {
    const inv = withCrabs(crab(0, 78));
    const ship = rebelShip();
    const seen: CrabEvent[] = [];
    for (let i = 0; i < 600 && !seen.some((e) => e.type === 'nip'); i++) {
      stepInvasion(inv, ship, { fire: false, steer: 0 }, 1 / 60);
      seen.push(...inv.events);
    }
    expect(seen.some((e) => e.type === 'nip')).toBe(true);
    expect(ship.you.pos[1]).toBeLessThan(60);
    play(inv, ship, 0.5);
    expect(inv.crabs[0].state).toBe('back');
    play(inv, ship, BACK_TIME);
    expect(['run', 'snap']).toContain(inv.crabs[0].state);
  });

  it('never shove you out of the hall', () => {
    const inv = withCrabs({ ...crab(0, 5, 'brute'), state: 'snap', since: 0.4 });
    const ship = rebelShip();
    ship.you.pos = [10, 1];
    inv.crabs[0].pos = [10, 4];
    play(inv, ship, 0.3);
    expect(ship.you.pos[1]).toBeGreaterThanOrEqual(0);
  });

  it('keep apart and stay in the hall while you are away', () => {
    const inv = withCrabs(crab(0, 8, 'scuttler', 1), crab(0.5, 8, 'scuttler', 2));
    const ship = rebelShip();
    ship.you.pos = [0, -48];
    play(inv, ship, 6);
    const [a, b] = inv.crabs;
    expect(Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1])).toBeGreaterThan(1.5);
    for (const c of inv.crabs) expect(c.pos[1]).toBeGreaterThanOrEqual(HANGAR.z0);
    expect(crabsLeft(inv)).toBe(2);
  });

  it('hold still during a launch', () => {
    const inv = withCrabs(crab(0, 80));
    const ship = rebelShip();
    ship.launch = 1;
    play(inv, ship, 1, { fire: true, steer: 0 });
    expect(inv.crabs[0].pos).toEqual([0, 80]);
  });
});
