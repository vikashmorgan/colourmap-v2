import { describe, expect, it } from 'vitest';
import {
  ALLIES,
  ARENA,
  ASSIST_CONE,
  aimOf,
  type Battle,
  BOOST,
  CHASERS,
  CRUISE,
  type Craft,
  craftName,
  dist,
  forwardOf,
  GUNSHIPS,
  HULL_HALF,
  HULL_RADIUS,
  hullDistance,
  IDLE_PAD,
  LOCK_RANGE,
  launchPoint,
  leadPoint,
  lockable,
  MAX_PITCH,
  makeRocks,
  newBattle,
  nextLock,
  offNose,
  PLAYER_HP,
  pickTarget,
  pirateCounts,
  playerAim,
  playerOf,
  REGEN_AFTER,
  RESPAWN,
  ROCK_COUNTS,
  rng,
  rockAhead,
  SPUTNIKS,
  segmentHits,
  setLockOn,
  step,
  type Vec3,
  wrapAngle,
} from './space';

/** A battle with no rocks, everyone far away except what a test places. */
function clear(): Battle {
  const b = newBattle();
  b.rocks = [];
  for (const c of b.crafts) {
    if (c.player) continue;
    c.pos = [5000 + c.id * 50, 0, 5000];
    c.cool = 99;
  }
  playerOf(b).pos = [0, 0, 0];
  playerOf(b).yaw = 0;
  playerOf(b).pitch = 0;
  return b;
}

const pirate = (b: Battle, kind: Craft['kind'] = 'gunship') =>
  b.crafts.find((c) => c.side === 'raider' && c.kind === kind) as Craft;

describe('vectors and angles', () => {
  it('points the nose along +z at rest, +x at a quarter turn and up with pitch', () => {
    expect(forwardOf(0, 0)[2]).toBeCloseTo(1);
    expect(forwardOf(Math.PI / 2, 0)[0]).toBeCloseTo(1);
    expect(forwardOf(0, Math.PI / 2)[1]).toBeCloseTo(1);
    const a = aimOf([1, 1, 0]);
    expect(a.yaw).toBeCloseTo(Math.PI / 2);
    expect(a.pitch).toBeCloseTo(Math.PI / 4);
  });

  it('wraps angles the short way round', () => {
    expect(wrapAngle(Math.PI * 1.5)).toBeCloseTo(-Math.PI / 2);
    expect(wrapAngle(-Math.PI * 1.5)).toBeCloseTo(Math.PI / 2);
  });

  it('measures how far off the nose a point is', () => {
    const c = { pos: [0, 0, 0] as Vec3, yaw: 0, pitch: 0 };
    expect(offNose(c, [0, 0, 10])).toBeCloseTo(0);
    expect(offNose(c, [10, 0, 0])).toBeCloseTo(Math.PI / 2);
  });

  it('leads a moving target by its flight time', () => {
    const p = leadPoint([0, 0, 0], [0, 0, 420], [10, 0, 0], 420);
    expect(p[0]).toBeCloseTo(10);
  });

  it('finds whether a segment passes near a point', () => {
    expect(segmentHits([0, 0, 0], [0, 0, 10], [1, 0, 5], 2)).toBe(true);
    expect(segmentHits([0, 0, 0], [0, 0, 10], [5, 0, 5], 2)).toBe(false);
    expect(segmentHits([0, 0, 0], [0, 0, 0], [1, 0, 0], 2)).toBe(true);
  });

  it('rolls the same dice for the same seed', () => {
    const a = rng(5);
    const b = rng(5);
    expect([a(), a()]).toEqual([b(), b()]);
  });
});

describe('a new battle', () => {
  it('puts you, six allies, seven gunships and six Sputniks between two motherships', () => {
    const b = newBattle();
    const you = playerOf(b);
    expect(you.player).toBe(true);
    expect(you.hp).toBe(PLAYER_HP);
    expect(b.crafts.filter((c) => c.side === 'ember' && !c.player)).toHaveLength(ALLIES);
    expect(b.crafts.filter((c) => c.kind === 'gunship')).toHaveLength(GUNSHIPS);
    expect(b.crafts.filter((c) => c.kind === 'sputnik')).toHaveLength(SPUTNIKS);
    expect(new Set(b.crafts.filter((c) => c.side === 'ember').map((c) => c.kind)).size).toBe(6);
    expect(b.motherships.map((m) => m.side)).toEqual(['ember', 'raider']);
    expect(b.lockOn).toBe(true);
    expect(b.phase).toBe('fight');
  });

  it('takes the design space’s ships, pirates and asteroids', () => {
    const b = newBattle(11, {
      ship: 'saucer',
      wingmen: 'cross',
      pirates: 'sputniks',
      rocks: 'sparse',
    });
    expect(playerOf(b).kind).toBe('saucer');
    expect(
      b.crafts.filter((c) => c.side === 'ember' && !c.player).every((c) => c.kind === 'cross'),
    ).toBe(true);
    const counts = pirateCounts('sputniks');
    expect(b.crafts.filter((c) => c.kind === 'sputnik')).toHaveLength(counts.sputniks);
    expect(b.crafts.filter((c) => c.kind === 'gunship')).toHaveLength(counts.gunships);
    expect(b.rocks).toHaveLength(ROCK_COUNTS.sparse);
    expect(pirateCounts('gunships').sputniks).toBe(0);
    expect(newBattle(11, { rocks: 'dense' }).rocks).toHaveLength(ROCK_COUNTS.dense);
  });

  it('launches fighters off the prow, clear of the hull', () => {
    const m = newBattle().motherships[0];
    for (let k = 0; k < 6; k++) expect(hullDistance(m, launchPoint(m, k))).toBeGreaterThan(0);
  });

  it('lays an asteroid field with a few big rocks and a clear lane through the middle', () => {
    const rocks = makeRocks(11, 60);
    expect(rocks).toHaveLength(60);
    expect(rocks.slice(0, 8).every((r) => r.r >= 45)).toBe(true);
    expect(rocks.every((r) => Math.abs(r.pos[0]) >= 60 || Math.abs(r.pos[1]) >= 60)).toBe(true);
    expect(makeRocks(11, 10)).toEqual(makeRocks(11, 10));
  });

  it('names the pirates for the marker', () => {
    expect(craftName('gunship')).toBe('Raider gunship');
    expect(craftName('sputnik')).toBe('Sputnik');
    expect(craftName('talon')).toBe('Talon');
    expect(craftName('saucer')).toBe('Saucer');
  });
});

describe('flying', () => {
  it('flies forward at cruise and speeds up on boost', () => {
    const b = clear();
    const you = playerOf(b);
    for (let i = 0; i < 60; i++) step(b, IDLE_PAD, 1 / 60);
    expect(you.pos[2]).toBeGreaterThan(CRUISE * 0.9);
    for (let i = 0; i < 180; i++) step(b, { ...IDLE_PAD, boost: true }, 1 / 60);
    expect(you.speed).toBeGreaterThan(BOOST * 0.9);
  });

  it('turns right (toward -x seen from behind) and banks with the stick', () => {
    const b = clear();
    const you = playerOf(b);
    for (let i = 0; i < 30; i++) step(b, { ...IDLE_PAD, turn: 1 }, 1 / 60);
    expect(you.yaw).toBeLessThan(0);
    expect(you.roll).toBeGreaterThan(0);
    expect(you.pos[0]).toBeLessThan(0);
  });

  it('climbs with the stick up but never past straight up', () => {
    const b = clear();
    for (let i = 0; i < 300; i++) step(b, { ...IDLE_PAD, climb: 1 }, 1 / 60);
    expect(playerOf(b).pitch).toBeCloseTo(MAX_PITCH);
  });

  it('bounces off a rock and costs hull', () => {
    const b = clear();
    b.rocks = [{ pos: [0, 0, 20], r: 10, shape: 0, spin: [0, 0] }];
    for (let i = 0; i < 30; i++) step(b, IDLE_PAD, 1 / 60);
    const you = playerOf(b);
    expect(you.hp).toBeLessThan(PLAYER_HP);
    expect(dist(you.pos, [0, 0, 20])).toBeGreaterThanOrEqual(10);
  });

  it('is pushed out of a mothership hull', () => {
    const b = clear();
    const m = b.motherships[0];
    const you = playerOf(b);
    you.pos = [...m.pos];
    step(b, IDLE_PAD, 1 / 60);
    expect(hullDistance(m, you.pos)).toBeGreaterThan(0);
    expect(you.hp).toBeLessThan(PLAYER_HP);
  });

  it('mends your hull after a few calm seconds', () => {
    const b = clear();
    const you = playerOf(b);
    you.hp = 50;
    you.calm = 0;
    for (let i = 0; i < 60 * (REGEN_AFTER - 0.5); i++) step(b, IDLE_PAD, 1 / 60);
    expect(you.hp).toBe(50);
    for (let i = 0; i < 60 * 2; i++) step(b, IDLE_PAD, 1 / 60);
    expect(you.hp).toBeGreaterThan(50);
  });
});

describe('lock-on', () => {
  it('locks the pirate ahead by itself, nearest the nose first', () => {
    const b = clear();
    const a = pirate(b);
    const c = b.crafts.filter((x) => x.kind === 'gunship')[1];
    a.pos = [40, 0, 300];
    c.pos = [0, 0, 400];
    step(b, IDLE_PAD, 1 / 60);
    expect(b.lock).toBe(c.id);
    expect(lockable(b, playerOf(b)).map((x) => x.id)).toEqual([c.id, a.id]);
  });

  it('keeps its target while it stays ahead, and Tab moves to the next', () => {
    const b = clear();
    const [a, c] = b.crafts.filter((x) => x.kind === 'gunship');
    a.pos = [60, 0, 400];
    c.pos = [0, 0, 400];
    step(b, IDLE_PAD, 1 / 60);
    expect(b.lock).toBe(c.id);
    nextLock(b);
    expect(b.lock).toBe(a.id);
    step(b, IDLE_PAD, 1 / 60);
    expect(b.lock).toBe(a.id);
    nextLock(b);
    expect(b.lock).toBe(c.id);
  });

  it('locks nothing behind you or out of range', () => {
    const b = clear();
    pirate(b).pos = [0, 0, -100];
    b.crafts.filter((x) => x.kind === 'gunship')[1].pos = [0, 0, LOCK_RANGE + 100];
    step(b, IDLE_PAD, 1 / 60);
    expect(b.lock).toBeNull();
    nextLock(b);
    expect(b.lock).toBeNull();
  });

  it('can be switched off, and then nothing is locked or helped', () => {
    const b = clear();
    pirate(b).pos = [0, 0, 300];
    setLockOn(b, false);
    step(b, IDLE_PAD, 1 / 60);
    expect(b.lock).toBeNull();
    nextLock(b);
    expect(b.lock).toBeNull();
    expect(playerAim(b)).toBeNull();
    setLockOn(b, true);
    expect(b.lock).toBe(pirate(b).id);
  });

  it('bends your bolts toward a locked target that is nearly lined up', () => {
    const b = clear();
    const p = pirate(b);
    p.pos = [5, 0, 300];
    p.speed = 0;
    step(b, IDLE_PAD, 1 / 60);
    const aim = playerAim(b);
    expect(aim).not.toBeNull();
    p.pos = [300, 0, 300];
    expect(offNose(playerOf(b), p.pos)).toBeGreaterThan(ASSIST_CONE);
    expect(playerAim(b)).toBeNull();
  });
});

describe('shooting', () => {
  it('downs a pirate with your bolts and counts it', () => {
    const b = clear();
    const p = pirate(b, 'sputnik');
    p.pos = [0, 0, 120];
    p.yaw = 0;
    p.speed = 0;
    p.cool = 99;
    const booms: string[] = [];
    for (let i = 0; i < 120 && p.alive; i++) {
      step(b, { ...IDLE_PAD, fire: true }, 1 / 60);
      for (const e of b.events) if (e.type === 'boom') booms.push(e.kind);
    }
    expect(p.alive).toBe(false);
    expect(b.kills).toBe(1);
    expect(booms).toContain('sputnik');
    expect(b.lock).not.toBe(p.id);
  });

  it('relaunches a fallen fighter from its mothership', () => {
    const b = clear();
    const p = pirate(b);
    p.alive = false;
    p.respawn = 0.01;
    step(b, IDLE_PAD, 1 / 30);
    expect(p.alive).toBe(true);
    expect(dist(p.pos, b.motherships[1].pos)).toBeLessThan(HULL_HALF + 200);
  });

  it('does not relaunch from a lost mothership', () => {
    const b = clear();
    const p = pirate(b);
    b.motherships[1].hp = 0;
    p.alive = false;
    p.respawn = 0;
    step(b, IDLE_PAD, 1 / 60);
    expect(p.alive).toBe(false);
    expect(RESPAWN).toBeGreaterThan(0);
  });

  it('is down when your hull is gone', () => {
    const b = clear();
    const you = playerOf(b);
    you.hp = 1;
    b.rocks = [{ pos: [0, 0, 8], r: 6, shape: 0, spin: [0, 0] }];
    step(b, IDLE_PAD, 1 / 60);
    expect(b.phase).toBe('down');
    expect(b.lock).toBeNull();
  });

  it('wins when the Raider dreadnought falls, and loses with the Ember carrier', () => {
    const b = clear();
    const m = b.motherships[1];
    m.hp = 1;
    b.bolts.push({
      pos: [m.pos[0], m.pos[1], m.pos[2] - 1],
      vel: [0, 0, 10],
      side: 'ember',
      life: 1,
      dmg: 5,
      heavy: false,
      mine: true,
    });
    step(b, IDLE_PAD, 1 / 60);
    expect(b.phase).toBe('won');
    expect(m.hp).toBe(0);

    const c = clear();
    const e = c.motherships[0];
    e.hp = 1;
    c.bolts.push({
      pos: [...e.pos],
      vel: [0, 0, 1],
      side: 'raider',
      life: 1,
      dmg: 5,
      heavy: true,
      mine: false,
    });
    step(c, IDLE_PAD, 1 / 60);
    expect(c.phase).toBe('down');
  });

  it('stops bolts on rocks and lets them run out', () => {
    const b = clear();
    b.rocks = [{ pos: [500, 0, 0], r: 20, shape: 0, spin: [0, 0] }];
    b.bolts.push({
      pos: [490, 0, 0],
      vel: [1, 0, 0],
      side: 'ember',
      life: 1,
      dmg: 1,
      heavy: false,
      mine: true,
    });
    b.bolts.push({
      pos: [-500, 0, 0],
      vel: [1, 0, 0],
      side: 'ember',
      life: 0.001,
      dmg: 1,
      heavy: false,
      mine: true,
    });
    step(b, IDLE_PAD, 1 / 60);
    expect(b.bolts).toHaveLength(0);
  });

  it('has the motherships fire heavy bolts at enemy fighters that come close', () => {
    const b = clear();
    const m = b.motherships[1];
    m.cool = 0;
    playerOf(b).pos = [m.pos[0] + 200, m.pos[1], m.pos[2]];
    step(b, IDLE_PAD, 1 / 60);
    expect(b.bolts.some((x) => x.heavy && x.side === 'raider')).toBe(true);
  });
});

describe('the other pilots', () => {
  it('chase the nearest enemy, at most three of them on you', () => {
    const b = newBattle();
    const you = playerOf(b);
    for (const c of b.crafts) {
      if (c.side === 'raider') {
        c.target = null;
        c.pos = [you.pos[0] + 10 + c.id, you.pos[1], you.pos[2] + 30];
      }
    }
    for (const c of b.crafts.filter((x) => x.side === 'raider')) c.target = pickTarget(b, c);
    const onYou = b.crafts.filter((c) => c.side === 'raider' && c.target === 0);
    expect(onYou.length).toBe(CHASERS);
  });

  it('fight on their own: shots fly and fighters fall over time', () => {
    const b = newBattle();
    let shots = 0;
    let booms = 0;
    for (let i = 0; i < 60 * 40; i++) {
      step(b, IDLE_PAD, 1 / 30);
      for (const e of b.events) {
        if (e.type === 'shot' && !e.player) shots++;
        if (e.type === 'boom') booms++;
      }
    }
    expect(shots).toBeGreaterThan(20);
    expect(booms).toBeGreaterThan(0);
  });

  it('steer round a rock in their way and come back toward the middle', () => {
    const b = clear();
    const p = pirate(b);
    p.pos = [0, 300, 0];
    p.yaw = 0;
    p.pitch = 0;
    b.rocks = [{ pos: [0, 300, 60], r: 20, shape: 0, spin: [0, 0] }];
    expect(rockAhead(b, p)).not.toBeNull();
    for (let i = 0; i < 90; i++) step(b, IDLE_PAD, 1 / 60);
    expect(dist(p.pos, [0, 300, 60])).toBeGreaterThan(20);

    const far = b.crafts.filter((x) => x.kind === 'gunship')[1];
    far.pos = [ARENA + 300, 0, 0];
    far.yaw = Math.PI / 2;
    const before = dist(far.pos, [0, 0, 0]);
    for (let i = 0; i < 600; i++) step(b, IDLE_PAD, 1 / 60);
    expect(dist(far.pos, [0, 0, 0])).toBeLessThan(before);
  });

  it('slows the world after the battle ends', () => {
    const b = clear();
    b.phase = 'won';
    step(b, IDLE_PAD, 1);
    expect(b.time).toBeCloseTo(0.3);
    expect(HULL_RADIUS).toBeGreaterThan(0);
  });
});
