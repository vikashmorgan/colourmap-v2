import { describe, expect, it } from 'vitest';
import { MINE } from './jungle-land';
import { insideSolid, MARS_ARCH, MARS_TOWERS } from './mars-city';
import {
  ALLIES,
  ARENA,
  ASSIST_CONE,
  add,
  aimOf,
  arriveAtGate,
  type Battle,
  type BattleEvent,
  BIG_SPUTNIKS,
  BOOST,
  broken,
  CHASERS,
  CRUISE,
  type Craft,
  callWing,
  craftName,
  DOCK_RANGE,
  DOOR_MARS,
  DRIVE_CLEAR,
  DRIVE_SPOOL,
  damage,
  dist,
  dot,
  driveBlocked,
  EMBER_KINDS,
  eventNote,
  faceOf,
  formWing,
  forwardOf,
  GATE_MARS,
  GATE_NAMES,
  GATE_SPACE,
  GATES_AT,
  GROUND_CLEAR,
  GROUND_HIT,
  GUNSHIPS,
  HOOP_MEND,
  HOOP_RADIUS,
  HULL_HALF,
  HULL_RADIUS,
  holdOff,
  hullDistance,
  IDLE_PAD,
  inGround,
  inWave,
  isSputnik,
  LAUNCH_CLEAR,
  LOCK_RANGE,
  launchPoint,
  leadPoint,
  lockable,
  MARS_FIELDS,
  MARS_GROUND,
  MAX_PITCH,
  MINE_DMG,
  MINE_FUSE,
  MINE_SENSE,
  makeHoops,
  makeMines,
  makeRocks,
  marsDishSpots,
  marsFloor,
  marsGateHoops,
  newBattle,
  nextLock,
  nextMod,
  nextWeapon,
  OVERCHARGE,
  offNose,
  onTail,
  PLAYER_DMG,
  PLAYER_HP,
  PORTAL_A,
  PORTAL_B,
  PORTAL_OPENING,
  PORTAL_STATIONS,
  type Portal,
  passesThrough,
  pickTarget,
  pirateCounts,
  playerAim,
  playerOf,
  RAIDER_HALF,
  RAIDER_RADIUS,
  REAVERS,
  REGEN_AFTER,
  REPAIR_AT,
  REPAIR_RADIUS,
  RESPAWN,
  ROCK_COUNTS,
  ROLL_COOL,
  ROLL_TIME,
  radiusOf,
  rightOf,
  rng,
  rockAhead,
  rollTurn,
  SCATTER_PELLETS,
  SHIP_TRAITS,
  SPUTNIKS,
  SQUAD,
  STATION_CLEAR,
  STREAK_GAP,
  scale,
  segmentHits,
  setLockOn,
  shockwave,
  startRoll,
  step,
  sub,
  TRAVEL,
  traitsOf,
  type Vec3,
  WARP_COOL,
  WARP_OUT,
  WEAPONS,
  WING_COOL,
  WORLD,
  weaponName,
  wingSlot,
  wrapAngle,
} from './space';
import {
  CHAIN_HOPS,
  ECHO_DMG,
  FREEZE_TIME,
  JAM_TIME,
  LANCE_DMG,
  NOVA_SHELL_BLAST,
  SHIELD_MAX,
  SHIELD_WAIT,
  SHOCK_ECHO_DELAY,
  SHOCK_ECHOES,
  SHOCK_EVERY,
  SHOCK_RAY_COOL,
  SHOCK_RAY_DMG,
  SHOCK_SPUTTER,
  SHOCK_TIME,
  WAVE_KILLS,
  WAVE_NEAR,
  WAVE_REACH,
  WRECK_TIME,
} from './space-arms';
import { JUMPS } from './space-rally-land';
import { fromHull, inTrench, VENT_X, ventOf } from './space-trench';

/** A battle with no rocks, everyone far away except what a test places. */
function clear(): Battle {
  const b = newBattle();
  b.rocks = [];
  b.mines = [];
  b.hoops = [];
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
    expect(b.crafts.filter((c) => c.side === 'ember' && !c.player && c.wing < 0)).toHaveLength(
      ALLIES,
    );
    // The squadron flies with you from the start, formed up in its V round you.
    expect(b.crafts.filter((c) => c.wing >= 0)).toHaveLength(SQUAD);
    for (const w of b.crafts.filter((c) => c.wing >= 0)) {
      expect(w.alive).toBe(true);
      expect(dist(w.pos, wingSlot(b, w.wing))).toBeLessThan(1);
    }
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
      b.crafts
        .filter((c) => c.side === 'ember' && !c.player && c.wing < 0)
        .every((c) => c.kind === 'cross'),
    ).toBe(true);
    const counts = pirateCounts('sputniks');
    expect(b.crafts.filter((c) => c.kind === 'sputnik')).toHaveLength(counts.sputniks);
    expect(b.crafts.filter((c) => c.kind === 'gunship')).toHaveLength(counts.gunships);
    expect(b.rocks.length).toBeLessThanOrEqual(ROCK_COUNTS.sparse);
    expect(b.rocks.length).toBeGreaterThan(ROCK_COUNTS.sparse - 10);
    expect(b.crafts.filter((c) => c.kind === 'reaver')).toHaveLength(counts.reavers);
    expect(b.crafts.filter((c) => c.kind === 'bigsputnik')).toHaveLength(counts.bigSputniks);
    expect(pirateCounts('gunships').sputniks).toBe(0);
    expect(newBattle(11, { rocks: 'dense' }).rocks.length).toBeGreaterThan(ROCK_COUNTS.field);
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
    const wrecks: number[] = [];
    for (let i = 0; i < 120 && p.alive; i++) {
      step(b, { ...IDLE_PAD, fire: true }, 1 / 60);
      for (const e of b.events) if (e.type === 'wreck') wrecks.push(e.id);
    }
    expect(p.alive).toBe(false);
    expect(b.kills).toBe(1);
    expect(wrecks).toEqual([p.id]);
    expect(b.lock).not.toBe(p.id);
    // It spins down, burning, and explodes WRECK_TIME later.
    for (let i = 0; i < Math.ceil(WRECK_TIME * 60) + 2; i++) {
      step(b, IDLE_PAD, 1 / 60);
      for (const e of b.events) if (e.type === 'boom') booms.push(e.kind);
    }
    expect(booms).toContain('sputnik');
    expect(p.wreck).toBe(0);
  });

  it('relaunches a fallen fighter from its mothership', () => {
    const b = clear();
    const p = pirate(b);
    p.alive = false;
    p.respawn = 0.01;
    step(b, IDLE_PAD, 1 / 30);
    expect(p.alive).toBe(true);
    const m = b.motherships[1];
    expect(dist(p.pos, m.pos)).toBeLessThan(m.half + m.radius + LAUNCH_CLEAR + 60);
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
    // Your squadron away, so you are the nearest Rebel.
    for (const w of b.crafts.filter((c) => c.wing >= 0)) w.alive = false;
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

describe('portals, hoops and mines', () => {
  /** Puts you just before a ring, flying straight through it. */
  const lineUp = (b: Battle, at: Vec3, yaw: number) => {
    const you = playerOf(b);
    you.yaw = yaw;
    you.pitch = 0;
    you.speed = 70;
    you.pos = [at[0] - faceOf(yaw)[0] * 2, at[1], at[2] - faceOf(yaw)[2] * 2];
    return you;
  };

  it('counts a crossing only inside the ring and only across its face', () => {
    const c: Vec3 = [0, 0, 0];
    expect(passesThrough([0, 0, -1], [0, 0, 1], c, 0, 10)).toBe(true);
    expect(passesThrough([0, 0, 1], [0, 0, -1], c, 0, 10)).toBe(true);
    expect(passesThrough([20, 0, -1], [20, 0, 1], c, 0, 10)).toBe(false);
    expect(passesThrough([0, 0, -3], [0, 0, -1], c, 0, 10)).toBe(false);
  });

  it('stands a sky station beside each warp portal, clear of its mouth and of the rocks', () => {
    const b = newBattle();
    PORTAL_STATIONS.forEach((st, i) => {
      const off = dist(st.pos, [PORTAL_A, PORTAL_B][i].pos);
      expect(off).toBeGreaterThan(STATION_CLEAR + 100);
      expect(off).toBeLessThan(600);
      for (const r of b.rocks) expect(dist(r.pos, st.pos)).toBeGreaterThan(r.r + STATION_CLEAR);
    });
  });

  it('starts with two linked portals, nine hoops and a dozen mines, rocks kept off the portals', () => {
    const b = newBattle();
    expect(b.portals).toEqual([PORTAL_A, PORTAL_B]);
    expect(b.hoops).toHaveLength(9);
    expect(b.mines).toHaveLength(12);
    for (const p of b.portals)
      for (const r of b.rocks) expect(dist(r.pos, p.pos)).toBeGreaterThan(r.r + 100);
    expect(makeHoops(4)).toHaveLength(4);
    expect(makeMines(3, 5)).toEqual(makeMines(3, 5));
  });

  it('flying through a portal brings you out of its twin, facing away from it', () => {
    const b = clear();
    const you = lineUp(b, PORTAL_A.pos, PORTAL_A.yaw);
    step(b, IDLE_PAD, 0.05);
    expect(b.events.some((e) => e.type === 'warp')).toBe(true);
    expect(dist(you.pos, PORTAL_B.pos)).toBeLessThan(WARP_OUT + 10);
    expect(you.yaw).toBeCloseTo(PORTAL_B.yaw);
    expect(b.warpCool).toBeCloseTo(WARP_COOL - 0.05);
  });

  it('does not warp you back while the portal cools, nor outside its opening', () => {
    const b = clear();
    lineUp(b, PORTAL_A.pos, PORTAL_A.yaw);
    b.warpCool = 1;
    step(b, IDLE_PAD, 0.05);
    expect(b.events.some((e) => e.type === 'warp')).toBe(false);
    const c = clear();
    const off = PORTAL_A.pos.map((v, i) => (i === 1 ? v + PORTAL_OPENING + 20 : v)) as Vec3;
    lineUp(c, off, PORTAL_A.yaw);
    step(c, IDLE_PAD, 0.05);
    expect(c.events.some((e) => e.type === 'warp')).toBe(false);
  });

  it('a hoop mends your hull, lights up and gives you a burst of speed', () => {
    const b = clear();
    b.hoops = makeHoops();
    const h = b.hoops[2];
    const you = lineUp(b, h.pos, h.yaw);
    you.hp = 50;
    step(b, IDLE_PAD, 0.05);
    expect(you.hp).toBeGreaterThanOrEqual(50 + HOOP_MEND);
    expect(b.hoopsPassed).toBe(1);
    expect(h.lit).toBeLessThan(1);
    expect(b.burst).toBeGreaterThan(0);
    const before = you.speed;
    step(b, IDLE_PAD, 0.2);
    expect(you.speed).toBeGreaterThan(before);
    // Off to the side of the ring counts for nothing.
    const c = clear();
    c.hoops = makeHoops();
    const g = c.hoops[2];
    lineUp(c, [g.pos[0], g.pos[1] + HOOP_RADIUS + 5, g.pos[2]], g.yaw);
    step(c, IDLE_PAD, 0.05);
    expect(c.hoopsPassed).toBe(0);
  });

  it('a mine drifts toward you when near, then goes off and hurts', () => {
    const b = clear();
    const you = playerOf(b);
    you.speed = 0;
    b.mines = [{ home: [0, 0, 100], pos: [0, 0, 100], alive: true, respawn: 0 }];
    step(b, IDLE_PAD, 0.1);
    expect(b.mines[0].pos[2]).toBeLessThan(100);
    const far = clear();
    far.mines = [
      { home: [0, 0, MINE_SENSE + 50], pos: [0, 0, MINE_SENSE + 50], alive: true, respawn: 0 },
    ];
    step(far, IDLE_PAD, 0.1);
    expect(far.mines[0].pos[2]).toBe(MINE_SENSE + 50);

    b.mines[0].pos = [...you.pos].map((v, i) => (i === 2 ? v + MINE_FUSE - 2 : v)) as Vec3;
    const hp = you.hp;
    step(b, IDLE_PAD, 0.02);
    expect(b.mines[0].alive).toBe(false);
    expect(you.hp).toBeLessThanOrEqual(hp - MINE_DMG + 1);
    expect(b.events).toContainEqual(expect.objectContaining({ type: 'mine', you: true }));
  });

  it('a spent mine comes back home after a while', () => {
    const b = clear();
    b.mines = [{ home: [0, 0, 900], pos: [1, 1, 1], alive: false, respawn: 0.05 }];
    step(b, IDLE_PAD, 0.1);
    expect(b.mines[0].alive).toBe(true);
    expect(b.mines[0].pos).toEqual([0, 0, 900]);
  });

  it('names what just happened to you, and nothing else', () => {
    expect(eventNote({ type: 'warp', from: [0, 0, 0], to: [1, 1, 1] })).toBe('Through the portal');
    expect(eventNote({ type: 'hoop', pos: [0, 0, 0], index: 0 })).toContain('Hoop 1');
    expect(eventNote({ type: 'mine', pos: [0, 0, 0], you: true })).toContain(`${MINE_DMG}`);
    expect(eventNote({ type: 'mine', pos: [0, 0, 0], you: false })).toBe('Mine cleared');
    expect(eventNote({ type: 'boarders', what: 'on', count: 2, roll: true })).toContain('roll');
    expect(eventNote({ type: 'boarders', what: 'on', count: 2, roll: false })).toContain('boost');
    expect(eventNote({ type: 'boarders', what: 'off', count: 2, roll: true })).toBe('Hull clear');
    expect(eventNote({ type: 'bump', pos: [0, 0, 0] })).toBeNull();
  });
});

describe('barrel roll', () => {
  it('slides you to the side you roll, spins you a full turn, then cools down', () => {
    const b = clear();
    const you = playerOf(b);
    expect(rightOf(0)).toEqual([-1, 0, 0]);
    expect(startRoll(b, 1)).toBe(true);
    expect(rollTurn(b)).toBe(0);
    step(b, IDLE_PAD, ROLL_TIME / 2);
    expect(you.pos[0]).toBeLessThan(-5);
    expect(Math.abs(rollTurn(b))).toBeCloseTo(Math.PI, 0);
    expect(startRoll(b, -1)).toBe(false);
    step(b, IDLE_PAD, ROLL_TIME / 2 + 0.01);
    expect(rollTurn(b)).toBe(0);
    step(b, IDLE_PAD, ROLL_COOL);
    expect(startRoll(b, -1)).toBe(true);
    step(b, IDLE_PAD, 0.1);
    expect(you.pos[0]).toBeGreaterThan(-30);
  });

  it('lets bolts slip past you mid-roll', () => {
    const b = clear();
    const you = playerOf(b);
    const bolt = () =>
      b.bolts.push({
        pos: [0, 0, 30],
        vel: [0, 0, -400],
        side: 'raider',
        life: 1,
        dmg: 10,
        heavy: false,
        mine: false,
      });
    startRoll(b, 1);
    bolt();
    you.pos = [0, 0, 0];
    step(b, IDLE_PAD, 0.001);
    you.pos = [0, 0, 0];
    step(b, IDLE_PAD, 0.1);
    expect(you.hp).toBe(PLAYER_HP);
    const c = clear();
    c.bolts.push({
      pos: [0, 0, 30],
      vel: [0, 0, -400],
      side: 'raider',
      life: 1,
      dmg: 10,
      heavy: false,
      mine: false,
    });
    c.shield = 0;
    step(c, IDLE_PAD, 0.1);
    expect(playerOf(c).hp).toBeLessThan(PLAYER_HP);
  });

  it('will not roll when you are down', () => {
    const b = clear();
    playerOf(b).alive = false;
    expect(startRoll(b, 1)).toBe(false);
  });
});

describe('guns', () => {
  it('starts on lasers and cycles lasers, rays, stasis', () => {
    const b = clear();
    expect(b.weapon).toBe('lasers');
    expect(WEAPONS.map((w) => w.id)).toEqual(['lasers', 'rays', 'stasis']);
    expect(nextWeapon(b)).toBe('rays');
    expect(nextWeapon(b)).toBe('stasis');
    expect(nextWeapon(b)).toBe('lasers');
    expect(weaponName('stasis')).toBe('Stasis');
  });

  it('flows an Echo ray to whatever your lock holds, at the far edge of the lock', () => {
    const b = clear();
    b.weapon = 'rays';
    playerOf(b).cool = 0;
    const p = pirate(b);
    p.pos = [400, 0, LOCK_RANGE - 150];
    p.speed = 0;
    p.cool = 99;
    b.lock = p.id;
    const hp = p.hp;
    let beats = 0;
    for (let i = 0; i < 60; i++) {
      step(b, { ...IDLE_PAD, fire: true }, 1 / 60);
      beats += b.events.filter((e) => e.type === 'hit' && e.look === 'echo').length;
    }
    expect(beats).toBeGreaterThan(3);
    expect(hp - p.hp).toBeGreaterThan(ECHO_DMG * 3);
  });

  it('sends rays straight ahead with lock-on off', () => {
    const b = clear();
    b.weapon = 'rays';
    playerOf(b).cool = 0;
    b.lockOn = false;
    pirate(b).pos = [60, 0, 200];
    step(b, { ...IDLE_PAD, fire: true }, 1 / 60);
    expect(b.bolts[0].seek).toBeNull();
    expect(b.bolts[0].vel[0]).toBeCloseTo(0);
  });

  it('strikes with a Lance through every pirate in its line, each once', () => {
    const b = clear();
    b.weapon = 'rays';
    b.mods.rays = 'lance';
    playerOf(b).cool = 0;
    b.lockOn = false;
    const line = b.crafts.filter((c) => c.kind === 'gunship').slice(0, 3);
    line.forEach((c, i) => {
      c.pos = [0, 0, 150 + i * 120];
      c.speed = 0;
      c.cool = 99;
      c.hp = c.maxHp = 500;
    });
    step(b, { ...IDLE_PAD, fire: true }, 1 / 60);
    for (let i = 0; i < 40; i++) step(b, IDLE_PAD, 1 / 60);
    const lost = line.map((c) => c.maxHp - c.hp);
    expect(lost[0]).toBeGreaterThanOrEqual(LANCE_DMG * 0.9);
    expect(lost[1]).toBeCloseTo(lost[0]);
    expect(lost[2]).toBeCloseTo(lost[0]);
  });

  it('fires a short fan of pellets with the Spread choice', () => {
    const b = clear();
    b.mods.lasers = 'spread';
    playerOf(b).cool = 0;
    b.lock = null;
    b.lockOn = false;
    step(b, { ...IDLE_PAD, fire: true }, 1 / 60);
    const pellets = b.bolts.filter((x) => x.look === 'spread');
    expect(pellets).toHaveLength(SCATTER_PELLETS);
    const xs = pellets.map((x) => x.vel[0]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(40);
    expect(Math.max(...pellets.map((x) => x.life))).toBeLessThan(1);
  });
});

describe('streaks, chases and repairs', () => {
  const down = (b: Battle, kind: Craft['kind'] = 'sputnik') => {
    const p = b.crafts.find((c) => c.side === 'raider' && c.kind === kind && c.alive) as Craft;
    p.pos = [0, 0, 60];
    p.hp = 1;
    b.bolts.push({
      pos: [0, 0, 50],
      vel: [0, 0, 300],
      side: 'ember',
      life: 1,
      dmg: 5,
      heavy: false,
      mine: true,
    });
    step(b, IDLE_PAD, 1 / 30);
    return b.events;
  };

  it('counts kills in a row and calls out the streak', () => {
    const b = clear();
    down(b);
    expect(b.streak).toBe(1);
    const ev = down(b);
    expect(ev).toContainEqual({ type: 'streak', count: 2 });
    step(b, IDLE_PAD, STREAK_GAP + 0.1);
    expect(b.streak).toBe(0);
    down(b);
    expect(b.streak).toBe(1);
    expect(eventNote({ type: 'streak', count: 4 })).toBe('4 in a row');
  });

  it('warns once when a pack gets on your tail', () => {
    const b = clear();
    const you = playerOf(b);
    const pack = b.crafts.filter((c) => c.side === 'raider' && c.kind === 'gunship').slice(0, 3);
    pack.forEach((c, i) => {
      c.pos = [i * 10, 0, -60];
      c.yaw = 0;
      c.target = you.id;
    });
    let warned = 0;
    for (let i = 0; i < 30; i++) {
      step(b, IDLE_PAD, 1 / 30);
      warned += b.events.filter((e) => e.type === 'chased').length;
    }
    expect(b.chasers).toBeGreaterThanOrEqual(2);
    expect(warned).toBe(1);
    expect(eventNote({ type: 'chased', count: 3 })).toBe('3 on your tail');
  });

  it('mends you fast inside the station’s repair field, and says so once', () => {
    const b = clear();
    const you = playerOf(b);
    you.pos = [...REPAIR_AT];
    you.speed = 0;
    you.hp = 40;
    step(b, IDLE_PAD, 0.5);
    expect(you.hp).toBeGreaterThan(50);
    expect(b.events).toContainEqual({ type: 'repair' });
    you.pos = [...REPAIR_AT];
    step(b, IDLE_PAD, 0.1);
    expect(b.events.some((e) => e.type === 'repair')).toBe(false);
    you.pos = [REPAIR_AT[0] + REPAIR_RADIUS + 50, REPAIR_AT[1], REPAIR_AT[2]];
    step(b, IDLE_PAD, 0.1);
    expect(b.repairing).toBe(false);
    expect(eventNote({ type: 'repair' })).toContain('Repairing');
  });
});

describe('the pirate guard', () => {
  const at = (b: Battle, pos: Vec3) => {
    b.bolts = [{ pos, vel: [0, 0, 1], side: 'ember', life: 1, dmg: 50, heavy: false, mine: true }];
  };

  it('makes the pirate mothership much bigger than yours', () => {
    const b = clear();
    expect(b.motherships[1].half).toBeGreaterThan(b.motherships[0].half * 2);
    expect(b.motherships[0].half).toBe(HULL_HALF);
    expect(b.motherships[0].radius).toBe(HULL_RADIUS);
  });

  it('holds its armour until the turrets fall, then takes damage', () => {
    const b = clear();
    const m = b.motherships[1];
    const hp = m.hp;
    b.raiderGuard = 'armour';
    at(b, [...m.pos]);
    step(b, IDLE_PAD, 1 / 60);
    expect(m.hp).toBe(hp);
    b.raiderGuard = null;
    at(b, [...m.pos]);
    step(b, IDLE_PAD, 1 / 60);
    expect(m.hp).toBeLessThan(hp);
  });

  it('sends a raider at your carrier when it is on a raid', () => {
    const b = clear();
    const p = pirate(b);
    const carrier = b.motherships[0];
    p.pos = [carrier.pos[0] + 600, carrier.pos[1], carrier.pos[2]];
    p.raid = true;
    const before = hullDistance(carrier, p.pos);
    for (let i = 0; i < 60; i++) step(b, IDLE_PAD, 1 / 30);
    expect(hullDistance(carrier, p.pos)).toBeLessThan(before);
  });
});

describe('ship traits, parts that break, and the carrier crew', () => {
  const hitYou = (b: Battle, dmg: number) => {
    const you = playerOf(b);
    b.bolts = [
      {
        pos: [...you.pos],
        vel: [0, 0, 1],
        side: 'raider',
        life: 1,
        dmg,
        heavy: false,
        mine: false,
      },
    ];
    step(b, IDLE_PAD, 1 / 60);
  };

  it('gives every ship its own line, and the Manta the plain one', () => {
    expect(Object.keys(SHIP_TRAITS).sort()).toEqual([...EMBER_KINDS].sort());
    expect(traitsOf('manta')).toEqual({ ...SHIP_TRAITS.manta });
    expect(traitsOf('gunship')).toBe(SHIP_TRAITS.manta);
    expect(SHIP_TRAITS.dart.speed).toBeGreaterThan(1);
    expect(SHIP_TRAITS.bracket.hull).toBeGreaterThan(1);
    expect(SHIP_TRAITS.cross.fire).toBeLessThan(1);
    expect(SHIP_TRAITS.saucer.roll).toBeLessThan(1);
    for (const t of Object.values(SHIP_TRAITS)) expect(t.power.length).toBeGreaterThan(3);
  });

  it('builds your hull from your ship: the Bracket has more, the Dart less', () => {
    expect(playerOf(newBattle(1, { ship: 'bracket' })).maxHp).toBeGreaterThan(PLAYER_HP);
    expect(playerOf(newBattle(1, { ship: 'dart' })).maxHp).toBeLessThan(PLAYER_HP);
  });

  it('flies the Dart faster than the Manta', () => {
    const fast = newBattle(1, { ship: 'dart' });
    const plain = newBattle(1, { ship: 'manta' });
    for (const b of [fast, plain]) for (let i = 0; i < 120; i++) step(b, IDLE_PAD, 1 / 30);
    expect(playerOf(fast).speed).toBeGreaterThan(playerOf(plain).speed);
  });

  it('lets the Saucer roll again sooner', () => {
    const b = clear();
    playerOf(b).kind = 'saucer';
    expect(startRoll(b, 1)).toBe(true);
    expect(b.rollCool).toBeLessThan(ROLL_COOL);
  });

  it('wears a part with each hit and says which one breaks', () => {
    const b = clear();
    playerOf(b).hp = 1000;
    playerOf(b).maxHp = 1000;
    const events: string[] = [];
    for (let i = 0; i < 9; i++) {
      hitYou(b, 30);
      for (const e of b.events) if (e.type === 'part') events.push(e.part);
    }
    expect(events.sort()).toEqual(['engine', 'guns', 'wings']);
    expect(broken(b, 'engine')).toBe(true);
    // No roll on a broken wing.
    b.rollCool = 0;
    expect(startRoll(b, 1)).toBe(false);
  });

  it('mends your parts by your carrier and says so', () => {
    const b = clear();
    for (const p of ['engine', 'wings', 'guns'] as const) b.parts[p] = 0;
    const home = b.motherships[0];
    playerOf(b).pos = [home.pos[0], home.pos[1] + home.radius + DOCK_RANGE / 2, home.pos[2]];
    let fixed = false;
    for (let i = 0; i < 180 && !fixed; i++) {
      step(b, IDLE_PAD, 1 / 30);
      playerOf(b).pos = [home.pos[0], home.pos[1] + home.radius + DOCK_RANGE / 2, home.pos[2]];
      fixed = b.events.some((e) => e.type === 'fixed');
    }
    expect(b.docked).toBe(true);
    expect(fixed).toBe(true);
    expect(broken(b, 'engine')).toBe(false);
  });

  it('makes your bolts hit harder while overcharged', () => {
    const b = clear();
    b.weapon = 'lasers';
    step(b, { ...IDLE_PAD, fire: true }, 1 / 60);
    const plain = b.bolts.find((x) => x.mine)?.dmg ?? 0;
    const c = clear();
    c.weapon = 'lasers';
    c.overcharge = 5;
    step(c, { ...IDLE_PAD, fire: true }, 1 / 60);
    const hot = c.bolts.find((x) => x.mine)?.dmg ?? 0;
    expect(hot).toBeCloseTo(plain * OVERCHARGE);
    expect(c.overcharge).toBeLessThan(5);
  });
});

describe('the fight over Mars', () => {
  const marsClear = () => {
    const b = newBattle(11, { place: 'mars' });
    b.mines = [];
    b.hoops = [];
    for (const c of b.crafts) {
      if (c.player) continue;
      c.pos = [5000 + c.id * 50, 0, 5000];
      c.cool = 99;
    }
    return b;
  };

  it('has the Mars gate in space, and over Mars no rocks but the dish fields as solids', () => {
    const space = newBattle();
    expect(space.place).toBe('space');
    expect(space.gate).toEqual(GATE_SPACE);
    expect(space.dishes).toEqual([]);
    for (const r of space.rocks) expect(dist(r.pos, GATE_SPACE.pos)).toBeGreaterThan(r.r + 100);
    const mars = newBattle(11, { place: 'mars' });
    expect(mars.gate).toEqual(GATE_MARS);
    expect(mars.rocks).toEqual([]);
    const spots = marsDishSpots();
    expect(spots.length).toBe(MARS_FIELDS.reduce((n, f) => n + f.rows * f.cols, 0));
    expect(mars.dishes.length).toBe(spots.length);
    for (const d of mars.dishes) expect(d.pos[1]).toBeGreaterThan(MARS_GROUND);
  });

  it('flying through the gate asks to travel to the other place', () => {
    const b = clear();
    const you = playerOf(b);
    you.yaw = GATE_SPACE.yaw;
    you.speed = 70;
    const f = faceOf(GATE_SPACE.yaw);
    you.pos = [GATE_SPACE.pos[0] - f[0] * 2, GATE_SPACE.pos[1], GATE_SPACE.pos[2] - f[2] * 2];
    step(b, IDLE_PAD, 0.05);
    const travel = b.events.find((e) => e.type === 'travel');
    expect(travel).toEqual({ type: 'travel', to: 'mars' });
    expect(eventNote(travel as BattleEvent)).toBe('Through the gate: over Mars');
    expect(eventNote({ type: 'travel', to: 'space' })).toBe('Back to space');
  });

  it('brings you out of the gate you arrived by, facing the fight', () => {
    const b = newBattle(11, { place: 'mars' });
    arriveAtGate(b);
    const you = playerOf(b);
    expect(dist(you.pos, GATE_MARS.pos)).toBeCloseTo(WARP_OUT);
    expect(you.yaw).toBe(GATE_MARS.yaw);
    expect(b.warpCool).toBe(WARP_COOL);
  });

  it('has a door over Mars to the jungle side, and the jungle a door home', () => {
    expect(newBattle().door).toBeNull();
    const through = (b: Battle, g: Portal) => {
      const you = playerOf(b);
      const f = faceOf(g.yaw);
      you.yaw = g.yaw;
      you.pitch = 0;
      you.speed = 70;
      you.pos = [g.pos[0] - f[0] * 2, g.pos[1], g.pos[2] - f[2] * 2];
      b.warpCool = 0;
      step(b, IDLE_PAD, 0.05);
      return b.events.find((e) => e.type === 'travel');
    };
    const mars = newBattle(11, { place: 'mars' });
    expect(mars.door).toEqual(DOOR_MARS);
    const there = through(mars, DOOR_MARS);
    expect(there).toEqual({ type: 'travel', to: 'jungle' });
    expect(eventNote(there as BattleEvent)).toBe('Hyperspeed: the other side of Mars');
    const jungle = newBattle(11, { place: 'jungle' });
    expect(jungle.door).toBeNull();
    expect(jungle.gate).toEqual(GATES_AT.jungle);
    expect(through(jungle, jungle.gate)).toEqual({ type: 'travel', to: 'mars' });
  });

  it('brings you back out of the desert door when you come from the jungle', () => {
    const b = newBattle(11, { place: 'mars' });
    arriveAtGate(b, 'jungle');
    expect(dist(playerOf(b).pos, DOOR_MARS.pos)).toBeCloseTo(WARP_OUT);
    arriveAtGate(b, 'space');
    expect(dist(playerOf(b).pos, GATE_MARS.pos)).toBeCloseTo(WARP_OUT);
  });

  it('fills the jungle with what its picture brings, and floats no mine inside it', () => {
    const plain = newBattle(11, { place: 'jungle' });
    expect(plain.rocks).toEqual([]);
    expect(plain.dishes).toEqual([]);
    const home = plain.mines[0].home;
    const ball = { kind: 'ball' as const, pos: home, r: 30, tag: 'jungle' };
    const b = newBattle(11, { place: 'jungle', jungle: [ball] });
    expect(b.city).toContain(ball);
    expect(b.mines).toHaveLength(plain.mines.length - 1);
  });

  it('lets you fly down into the jungle mine, knocks you off its wall, and stops shots there', () => {
    const b = newBattle(11, { place: 'jungle' });
    for (const c of b.crafts) if (!c.player) c.alive = false;
    const you = playerOf(b);
    const y = MARS_GROUND - 300;
    you.pos = [MINE.x, y, MINE.z];
    you.yaw = 0;
    you.pitch = 0;
    const hp = you.hp + b.shield;
    step(b, IDLE_PAD, 0.05);
    expect(you.pos[1]).toBeCloseTo(y, 0);
    expect(you.hp + b.shield).toBe(hp);
    you.pos = [MINE.x, y, MINE.z + 570];
    step(b, IDLE_PAD, 0.05);
    expect(you.pos[2] - MINE.z).toBeLessThan(540);
    expect(you.hp + b.shield).toBeLessThan(hp);
    expect(inGround('jungle', [MINE.x, y, MINE.z + 570])).toBe(true);
    expect(inGround('mars', [0, MARS_GROUND - 1, 0])).toBe(true);
    expect(inGround('space', [0, -9999, 0])).toBe(false);
    expect(holdOff('space', [0, -9999, 0], 6)).toEqual([0, -9999, 0]);
  });

  it('keeps the pirates above the trees when you hide in the mine', () => {
    const b = newBattle(11, { place: 'jungle' });
    playerOf(b).pos = [MINE.x, MARS_GROUND - 400, MINE.z];
    for (let i = 0; i < 400; i++) {
      playerOf(b).pos = [MINE.x, MARS_GROUND - 400, MINE.z];
      step(b, IDLE_PAD, 0.05);
    }
    for (const c of b.crafts)
      if (c.side === 'raider' && c.alive) expect(c.pos[1]).toBeGreaterThan(MARS_GROUND - 20);
  });

  it('keeps you above the sand: skimming is free, a steep dive into it costs hull', () => {
    const b = marsClear();
    const you = playerOf(b);
    you.pos = [2000, MARS_GROUND + GROUND_CLEAR + 0.5, 2000];
    you.pitch = -0.1;
    const hp = you.hp;
    step(b, IDLE_PAD, 0.05);
    expect(you.pos[1]).toBeGreaterThanOrEqual(MARS_GROUND + GROUND_CLEAR);
    expect(you.hp).toBe(hp);
    you.pos = [2000, MARS_GROUND + GROUND_CLEAR + 1, 2000];
    you.pitch = -1;
    step(b, IDLE_PAD, 0.05);
    expect(you.pos[1]).toBeGreaterThanOrEqual(MARS_GROUND + GROUND_CLEAR);
    expect(you.pitch).toBeGreaterThan(0);
    expect(you.hp).toBe(hp - GROUND_HIT);
    expect(b.events.some((e) => e.type === 'bump')).toBe(true);
  });

  it('bumps you off a dish like a rock', () => {
    const b = marsClear();
    const you = playerOf(b);
    const dish = b.dishes[0];
    you.pos = [dish.pos[0], dish.pos[1], dish.pos[2] - 2];
    you.pitch = 0;
    step(b, IDLE_PAD, 0.02);
    expect(dist(you.pos, dish.pos)).toBeGreaterThan(dish.r);
    expect(b.events.some((e) => e.type === 'bump')).toBe(true);
  });

  it('starts nothing inside the city: no ship, hoop, mine, portal or gun', () => {
    const b = newBattle(11, { place: 'mars' });
    const all: Vec3[] = [
      ...b.crafts.map((c) => c.pos),
      ...b.hoops.map((h) => h.pos),
      ...b.mines.map((m) => m.pos),
      ...b.portals.map((p) => p.pos),
      ...b.motherships.map((m) => m.pos),
      b.gate.pos,
    ];
    for (const p of all) expect(b.city.some((s) => insideSolid(s, p, 6))).toBe(false);
  });

  it('raises the Rebel city over Mars only: towers, works and domes bump you, the arch lets you through', () => {
    expect(newBattle(11, { place: 'space' }).city).toEqual([]);
    const b = marsClear();
    expect(b.city.length).toBeGreaterThan(20);
    const you = playerOf(b);
    const tower = MARS_TOWERS[0];
    you.pos = [tower.x, MARS_GROUND + 100, tower.z - tower.hz + 1];
    you.yaw = 0;
    you.pitch = 0;
    const hp = you.hp;
    step(b, IDLE_PAD, 0.02);
    expect(b.city.some((s) => insideSolid(s, you.pos))).toBe(false);
    expect(you.hp).toBeLessThan(hp);
    expect(b.events.some((e) => e.type === 'bump')).toBe(true);
    // Straight through the arch's gap: no bump.
    const c = marsClear();
    const me = playerOf(c);
    me.pos = [MARS_ARCH.x - MARS_ARCH.depth, MARS_GROUND + MARS_ARCH.high / 2, MARS_ARCH.z];
    me.yaw = Math.PI / 2;
    me.pitch = 0;
    const full = me.hp;
    for (let i = 0; i < 120; i++) step(c, IDLE_PAD, 1 / 30);
    expect(me.pos[0]).toBeGreaterThan(MARS_ARCH.x + MARS_ARCH.depth / 2);
    expect(me.hp).toBe(full);
  });

  it('stands three great gates over Mars, stone, forged and steel, flown like hoops', () => {
    expect(newBattle().hoops.some((h) => h.gate)).toBe(false);
    const gates = newBattle(11, { place: 'mars' }).hoops.filter((h) => h.gate);
    expect(gates.map((h) => h.gate)).toEqual(['stone', 'forged', 'metal']);
    for (const kind of ['stone', 'forged', 'metal'] as const) {
      const b = marsClear();
      b.hoops = marsGateHoops().filter((h) => h.gate === kind);
      const h = b.hoops[0];
      const you = playerOf(b);
      you.pos = [h.pos[0] - faceOf(h.yaw)[0] * 2, h.pos[1], h.pos[2] - faceOf(h.yaw)[2] * 2];
      you.yaw = h.yaw;
      you.pitch = 0;
      you.speed = 70;
      you.hp = 50;
      step(b, IDLE_PAD, 0.05);
      expect(b.hoopsPassed).toBe(1);
      expect(b.burst).toBeGreaterThan(0);
      expect(you.hp).toBeGreaterThanOrEqual(50 + HOOP_MEND);
      const e = b.events.find((x) => x.type === 'hoop');
      expect(e && eventNote(e)).toBe(`${GATE_NAMES[kind]}: +${HOOP_MEND} hull, burst`);
      expect(b.events.some((x) => x.type === 'bump')).toBe(false);
    }
    // The gate's ring is stone or steel: fly into it and you bump.
    const b = marsClear();
    const g = marsGateHoops()[0];
    const you = playerOf(b);
    const top: Vec3 = [g.pos[0], g.pos[1] + (g.r ?? 0) + 11, g.pos[2]];
    you.pos = [top[0] - faceOf(g.yaw)[0] * 20, top[1], top[2] - faceOf(g.yaw)[2] * 20];
    you.yaw = g.yaw;
    you.pitch = 0;
    you.speed = 120;
    let bumped = false;
    for (let i = 0; i < 10; i++) {
      step(b, IDLE_PAD, 1 / 30);
      bumped ||= b.events.some((x) => x.type === 'bump');
    }
    expect(bumped).toBe(true);
  });

  it("stops bolts on the city's walls", () => {
    const b = marsClear();
    const t = MARS_TOWERS[1];
    b.bolts.push({
      pos: [t.x - t.hx - 3, MARS_GROUND + 100, t.z],
      vel: [400, 0, 0],
      side: 'ember',
      life: 2,
      dmg: 5,
      heavy: false,
      mine: true,
      look: 'lasers',
    });
    step(b, IDLE_PAD, 0.05);
    expect(b.bolts).toHaveLength(0);
  });

  it('keeps the pirates above the dishes when they dive after you', () => {
    const b = marsClear();
    const pirate = b.crafts.find((c) => c.side === 'raider' && c.kind === 'gunship');
    if (!pirate) throw new Error('no gunship');
    pirate.raid = false;
    pirate.pos = [3000, MARS_GROUND + 40, 3000];
    pirate.pitch = 0;
    for (let i = 0; i < 60; i++) step(b, IDLE_PAD, 1 / 30);
    expect(pirate.pos[1]).toBeGreaterThan(MARS_GROUND + 40);
  });
});

describe('tougher pirates', () => {
  it('a gunship takes several laser hits, a Sputnik two', () => {
    const b = newBattle();
    const gun = b.crafts.find((c) => c.kind === 'gunship');
    const sput = b.crafts.find((c) => c.kind === 'sputnik');
    expect(Math.ceil((gun?.hp ?? 0) / PLAYER_DMG)).toBeGreaterThanOrEqual(6);
    expect(Math.ceil((sput?.hp ?? 0) / PLAYER_DMG)).toBe(2);
  });

  it('knows when you are on a pirate tail, and the chased gunship weaves away', () => {
    const b = clear();
    const you = playerOf(b);
    const gun = b.crafts.find((c) => c.kind === 'gunship');
    if (!gun) throw new Error('no gunship');
    gun.raid = false;
    gun.target = 0;
    gun.pos = [0, 0, 200];
    gun.yaw = 0;
    gun.pitch = 0;
    you.pos = [0, 0, 0];
    you.yaw = 0;
    expect(onTail(b, gun)).toBe(true);
    you.yaw = Math.PI;
    expect(onTail(b, gun)).toBe(false);
    you.yaw = 0;
    you.pos = [0, 0, 400];
    expect(onTail(b, gun)).toBe(false);
    // Chased from behind for a while, it leaves the straight line.
    you.pos = [0, 0, 0];
    b.time = 1;
    for (let i = 0; i < 30; i++) {
      step(b, IDLE_PAD, 1 / 30);
      you.pos = [gun.pos[0], gun.pos[1], gun.pos[2] - 150];
      you.yaw = gun.yaw;
      you.pitch = gun.pitch;
    }
    expect(Math.hypot(gun.pos[0], gun.pos[1])).toBeGreaterThan(5);
  });
});

describe("the Reaver, the pirates' angular dogfighter", () => {
  it('launches a pack of Reavers with the gunships, quicker and lighter than a gunship', () => {
    const b = newBattle();
    const reavers = b.crafts.filter((c) => c.kind === 'reaver');
    expect(reavers).toHaveLength(REAVERS);
    expect(reavers.every((c) => c.side === 'raider' && c.alive)).toBe(true);
    const gun = b.crafts.find((c) => c.kind === 'gunship');
    const sput = b.crafts.find((c) => c.kind === 'sputnik');
    const r = reavers[0];
    expect(r.hp).toBeLessThan(gun?.hp ?? 0);
    expect(r.hp).toBeGreaterThan(sput?.hp ?? 0);
    expect(craftName('reaver')).toBe('Reaver');
    expect(pirateCounts('gunships').reavers).toBeGreaterThan(0);
    expect(pirateCounts('sputniks').reavers).toBe(0);
  });

  it('weaves away when you sit on its tail', () => {
    const b = clear();
    const you = playerOf(b);
    const r = b.crafts.find((c) => c.kind === 'reaver');
    if (!r) throw new Error('no reaver');
    r.alive = true;
    r.raid = false;
    r.target = 0;
    r.pos = [0, 0, 200];
    r.yaw = 0;
    r.pitch = 0;
    b.time = 1;
    for (let i = 0; i < 30; i++) {
      you.pos = [r.pos[0], r.pos[1], r.pos[2] - 150];
      you.yaw = r.yaw;
      you.pitch = r.pitch;
      step(b, IDLE_PAD, 1 / 30);
    }
    expect(Math.hypot(r.pos[0], r.pos[1])).toBeGreaterThan(5);
  });
});

describe('the big Sputniks', () => {
  it('fly with the small ones: bigger, tougher, one heavier gun', () => {
    const b = newBattle();
    const big = b.crafts.filter((c) => c.kind === 'bigsputnik');
    expect(big).toHaveLength(BIG_SPUTNIKS);
    expect(b.crafts.filter((c) => c.kind === 'sputnik')).toHaveLength(SPUTNIKS);
    const small = b.crafts.find((c) => c.kind === 'sputnik');
    expect(big[0].hp).toBeGreaterThan((small?.hp ?? 0) * 2);
    expect(radiusOf('bigsputnik')).toBeGreaterThan(radiusOf('sputnik') * 2);
    expect(isSputnik('bigsputnik')).toBe(true);
    expect(isSputnik('reaver')).toBe(false);
    expect(craftName('bigsputnik')).toBe('Big Sputnik');
    expect(pirateCounts('sputniks').bigSputniks).toBeGreaterThan(BIG_SPUTNIKS);
    expect(pirateCounts('gunships').bigSputniks).toBe(0);
  });
});

describe('round 11: dogfights that flow', () => {
  const chase = () => {
    const b = clear();
    const you = playerOf(b);
    const r = b.crafts.find((c) => c.kind === 'gunship');
    if (!r) throw new Error('no gunship');
    r.raid = false;
    r.target = 0;
    r.pos = [0, 0, 200];
    r.yaw = 0;
    r.pitch = 0;
    return { b, you, r };
  };

  it('throws a manoeuvre when you hold its tail, with a note, then rests', () => {
    const { b, you, r } = chase();
    let evade: BattleEvent | undefined;
    for (let i = 0; i < 90 && !evade; i++) {
      you.pos = add(r.pos, scale(forwardOf(r.yaw, r.pitch), -150));
      you.yaw = r.yaw;
      you.pitch = r.pitch;
      step(b, IDLE_PAD, 1 / 30);
      evade = b.events.find((e) => e.type === 'evade');
    }
    expect(evade).toBeDefined();
    expect(r.move).not.toBeNull();
    expect(eventNote(evade as BattleEvent)).toMatch(/Bandit|Scissors/);
    // It runs its course and rests.
    for (let i = 0; i < 120; i++) step(b, IDLE_PAD, 1 / 30);
    expect(r.move).toBeNull();
  });

  it('leaves its old heading during the manoeuvre', () => {
    const { b, you, r } = chase();
    for (let i = 0; i < 45; i++) {
      you.pos = add(r.pos, scale(forwardOf(r.yaw, r.pitch), -150));
      you.yaw = r.yaw;
      you.pitch = r.pitch;
      step(b, IDLE_PAD, 1 / 30);
    }
    const start = r.moveYaw;
    for (let i = 0; i < 40; i++) step(b, IDLE_PAD, 1 / 30);
    expect(Math.abs(r.yaw - start) + Math.abs(r.pitch)).toBeGreaterThan(0.4);
  });

  it('banks smoothly: its roll never jumps between frames', () => {
    const { b, r } = chase();
    r.target = null;
    let last = r.roll;
    let jump = 0;
    for (let i = 0; i < 90; i++) {
      step(b, IDLE_PAD, 1 / 30);
      jump = Math.max(jump, Math.abs(r.roll - last));
      last = r.roll;
    }
    expect(jump).toBeLessThan(0.15);
  });
});

describe('round 8: gun choices, stasis, wrecks, sound barrier and squadron', () => {
  /** A still pirate right ahead of you, guns cold. */
  const ahead = (b: Battle, kind: Craft['kind'] = 'gunship', z = 120) => {
    const p = pirate(b, kind);
    p.pos = [0, 0, z];
    p.yaw = 0;
    p.speed = 0;
    p.cool = 99;
    return p;
  };
  const fireOnce = (b: Battle) => {
    playerOf(b).cool = 0;
    step(b, { ...IDLE_PAD, fire: true }, 1 / 60);
  };

  it('changes the choice inside the gun in hand, round and round', () => {
    const b = clear();
    expect(b.mods).toEqual({ lasers: 'rapid', rays: 'echo', stasis: 'freeze' });
    expect(nextMod(b)).toBe('twin');
    expect(nextMod(b)).toBe('spread');
    expect(nextMod(b)).toBe('rapid');
    b.weapon = 'stasis';
    expect(nextMod(b)).toBe('shock');
    expect(b.mods.lasers).toBe('rapid');
    expect(newBattle(11, { mods: { rays: 'nova' } }).mods.rays).toBe('nova');
  });

  it('fires two heavier bolts side by side with Twin', () => {
    const b = clear();
    b.mods.lasers = 'twin';
    b.lockOn = false;
    fireOnce(b);
    const twins = b.bolts.filter((x) => x.look === 'twin');
    expect(twins).toHaveLength(2);
    expect(Math.abs(twins[0].pos[0] - twins[1].pos[0])).toBeGreaterThan(3);
    expect(twins[0].dmg).toBeGreaterThan(14);
  });

  it('flies a Nova shell to your lock and bursts over the pack round it', () => {
    const b = clear();
    b.weapon = 'rays';
    b.mods.rays = 'nova';
    const p = ahead(b);
    const q = pirate(b, 'sputnik');
    q.pos = [p.pos[0] + 25, 0, p.pos[2]];
    q.speed = 0;
    q.cool = 99;
    b.lock = p.id;
    fireOnce(b);
    expect(b.bolts.find((x) => x.look === 'nova')?.seek).toBe(p.id);
    const bursts: number[] = [];
    for (let i = 0; i < 120 && p.hp === p.maxHp; i++) {
      step(b, IDLE_PAD, 1 / 60);
      for (const e of b.events) if (e.type === 'blast') bursts.push(e.size);
    }
    expect(p.hp).toBeLessThan(p.maxHp);
    expect(q.hp).toBeLessThan(q.maxHp);
    expect(bursts).toEqual([NOVA_SHELL_BLAST]);
  });

  it('curves a stasis pulse to your lock, off to the side', () => {
    const b = clear();
    b.weapon = 'stasis';
    const p = ahead(b, 'gunship', 300);
    p.pos = [150, 0, 300];
    p.speed = 0;
    b.lock = p.id;
    fireOnce(b);
    for (let i = 0; i < 150 && p.stun === 0; i++) step(b, IDLE_PAD, 1 / 60);
    expect(p.stunKind).toBe('freeze');
  });

  it('freezes a pirate: it flies straight and holds fire, then is free again', () => {
    const b = clear();
    b.weapon = 'stasis';
    b.lockOn = false;
    const p = ahead(b, 'gunship', 80);
    p.speed = 40;
    const stuns: string[] = [];
    fireOnce(b);
    for (let i = 0; i < 60 && p.stun === 0; i++) {
      step(b, IDLE_PAD, 1 / 60);
      for (const e of b.events) if (e.type === 'stun') stuns.push(e.kind);
    }
    expect(stuns).toEqual(['freeze']);
    expect(p.stunKind).toBe('freeze');
    expect(p.stun).toBeGreaterThan(FREEZE_TIME - 0.5);
    const yaw = p.yaw;
    p.cool = 0;
    p.target = 0;
    const bolts = b.bolts.length;
    for (let i = 0; i < 60; i++) step(b, IDLE_PAD, 1 / 60);
    expect(p.yaw).toBe(yaw);
    expect(b.bolts.filter((x) => x.side === 'raider').length).toBeLessThanOrEqual(bolts);
    for (let i = 0; i < FREEZE_TIME * 60; i++) step(b, IDLE_PAD, 1 / 60);
    expect(p.stun).toBe(0);
    expect(p.stunKind).toBeNull();
  });

  it('shocks a pirate: it burns while it tumbles; Chain jumps to the pirates near it', () => {
    const b = clear();
    b.weapon = 'stasis';
    b.mods.stasis = 'chain';
    b.lockOn = false;
    const p = ahead(b, 'gunship', 80);
    const near = b.crafts.filter((c) => c.kind === 'gunship' && c !== p).slice(0, 3);
    near.forEach((c, i) => {
      c.pos = [30 + i * 40, 0, 90];
      c.speed = 0;
      c.cool = 99;
    });
    const arcs: number[] = [];
    fireOnce(b);
    for (let i = 0; i < 60 && p.stun === 0; i++) {
      step(b, IDLE_PAD, 1 / 60);
      for (const e of b.events) if (e.type === 'arc') arcs.push(1);
    }
    expect(p.stunKind).toBe('shock');
    expect(p.stun).toBeGreaterThan(SHOCK_TIME - 0.5);
    expect(arcs).toHaveLength(CHAIN_HOPS);
    expect(near.filter((c) => c.stunKind === 'shock')).toHaveLength(CHAIN_HOPS);
    const hp = p.hp;
    for (let i = 0; i < 30; i++) step(b, IDLE_PAD, 1 / 60);
    expect(p.hp).toBeLessThan(hp);
  });

  it('gives pirate bolts their colours, and a Sputnik’s electric bolt jams your guns', () => {
    const b = clear();
    const g = pirate(b, 'gunship');
    const s = pirate(b, 'sputnik');
    const you = playerOf(b);
    for (const c of [g, s]) {
      c.pos = [0, 0, 100];
      c.yaw = Math.PI;
      c.target = 0;
    }
    g.cool = 0;
    s.cool = 99;
    step(b, IDLE_PAD, 1 / 60);
    expect(b.bolts.some((x) => x.side === 'raider' && x.look === 'green')).toBe(true);
    b.bolts = [];
    g.cool = 99;
    s.shots = SHOCK_EVERY - 1;
    s.cool = 0;
    step(b, IDLE_PAD, 1 / 60);
    const zap = b.bolts.find((x) => x.look === 'shock');
    expect(zap?.effect).toBe('jam');
    // With your shield down (a shield stops the jam, below).
    b.shield = 0;
    const events: string[] = [];
    for (let i = 0; i < 90 && b.jam === 0; i++) {
      step(b, IDLE_PAD, 1 / 60);
      for (const e of b.events) events.push(e.type);
      s.cool = 99;
    }
    expect(events).toContain('jammed');
    expect(b.jam).toBeGreaterThan(JAM_TIME - 0.1);
    // Jammed: your guns hold.
    you.cool = 0;
    const before = b.bolts.filter((x) => x.mine).length;
    step(b, { ...IDLE_PAD, fire: true }, 1 / 60);
    expect(b.bolts.filter((x) => x.mine).length).toBe(before);
    expect(eventNote({ type: 'jammed' })).toMatch(/jammed/);
  });

  it('wrecks you: you spin down and the boom comes after', () => {
    const b = clear();
    const you = playerOf(b);
    const events: BattleEvent[] = [];
    damage(b, you, you.hp + 5);
    events.push(...b.events);
    expect(you.alive).toBe(false);
    expect(you.wreck).toBe(WRECK_TIME);
    expect(b.phase).toBe('down');
    expect(events.some((e) => e.type === 'wreck' && e.player)).toBe(true);
    const roll = you.roll;
    for (let i = 0; i < 400 && you.wreck > 0; i++) {
      step(b, IDLE_PAD, 1 / 30);
      events.push(...b.events);
    }
    expect(you.roll - roll).toBeGreaterThan(4 * Math.PI);
    expect(events.some((e) => e.type === 'boom' && e.kind === you.kind)).toBe(true);
  });

  it('breaks the sound barrier once a boost, again after slowing near cruise', () => {
    const b = clear();
    // Across the field, clear of the giant hulls.
    playerOf(b).yaw = Math.PI / 2;
    const sonics = () => b.events.filter((e) => e.type === 'sonic').length;
    let n = 0;
    for (let i = 0; i < 240; i++) {
      step(b, { ...IDLE_PAD, boost: true }, 1 / 60);
      n += sonics();
    }
    expect(n).toBe(1);
    expect(playerOf(b).speed).toBeGreaterThan(BOOST * 0.95);
    for (let i = 0; i < 300; i++) step(b, IDLE_PAD, 1 / 60);
    expect(b.sonicArmed).toBe(true);
    for (let i = 0; i < 240; i++) {
      step(b, { ...IDLE_PAD, boost: true }, 1 / 60);
      n += sonics();
    }
    expect(n).toBe(2);
  });

  it('flies your squadron with you: three ahead in a V, a fresh one only long after the last falls', () => {
    const b = clear();
    const wings = b.crafts.filter((c) => c.wing >= 0);
    // Fly off across the field, clear of the motherships.
    playerOf(b).yaw = Math.PI / 2;
    formWing(b);
    expect(wings.every((c) => c.alive)).toBe(true);
    // Already flying: no second squadron.
    expect(callWing(b)).toBe(false);
    // Fly a while: they hold their slots ahead of you.
    for (let i = 0; i < 60 * 40; i++) step(b, IDLE_PAD, 1 / 30);
    for (const w of wings) {
      expect(dist(w.pos, wingSlot(b, w.wing))).toBeLessThan(30);
      const f = forwardOf(playerOf(b).yaw, 0);
      expect(dot(sub(w.pos, playerOf(b).pos), f)).toBeGreaterThan(15);
    }
    // All down: a fresh squadron launches to you once the wait is over, by itself.
    for (const w of wings) damage(b, w, 999);
    expect(b.wingCool).toBe(WING_COOL);
    expect(WING_COOL).toBe(90);
    expect(callWing(b)).toBe(false);
    for (const w of wings) expect(w.respawn).toBe(Number.POSITIVE_INFINITY);
    let launched = 0;
    for (let i = 0; i < 30 * (WING_COOL + 1); i++) {
      step(b, IDLE_PAD, 1 / 30);
      launched += b.events.filter((e) => e.type === 'wing' && e.count === SQUAD).length;
    }
    expect(wings.every((c) => c.alive)).toBe(true);
    expect(launched).toBe(1);
  });
});

describe('round 9: a bigger battlefield and the travel drive', () => {
  const boost = { ...IDLE_PAD, boost: true };

  it('spreads the fleets WORLD times further apart, ships the same size', () => {
    const b = newBattle();
    const [ember, raider] = b.motherships;
    expect(dist(ember.pos, raider.pos)).toBeGreaterThan(1800 * WORLD - 100);
    expect(ember.half).toBe(HULL_HALF);
    expect(ARENA).toBe(1800 * WORLD);
  });

  it('cuts in after a clear boost, carries you at travel speed, drops out when you let go', () => {
    const b = clear();
    const you = playerOf(b);
    // Across the field, clear of both hulls.
    you.yaw = Math.PI / 2;
    let t = 0;
    while (t < DRIVE_SPOOL - 0.1) {
      step(b, boost, 1 / 30);
      t += 1 / 30;
    }
    expect(b.drive).toBe(false);
    for (let i = 0; i < 6; i++) step(b, boost, 1 / 30);
    expect(b.drive).toBe(true);
    for (let i = 0; i < 30 * 6; i++) step(b, boost, 1 / 30);
    expect(you.speed).toBeGreaterThan(TRAVEL * 0.9);
    step(b, IDLE_PAD, 1 / 30);
    expect(b.drive).toBe(false);
    expect(b.events.some((e) => e.type === 'drive' && !e.on)).toBe(true);
    for (let i = 0; i < 30 * 3; i++) step(b, IDLE_PAD, 1 / 30);
    expect(you.speed).toBeLessThan(CRUISE * 1.2);
  });

  it('will not cut in with a pirate near, and drops out when one comes close', () => {
    const b = clear();
    playerOf(b).yaw = Math.PI / 2;
    const p = pirate(b);
    p.pos = [DRIVE_CLEAR - 50, 0, 0];
    p.speed = 0;
    for (let i = 0; i < 30 * 3; i++) step(b, boost, 1 / 30);
    expect(b.drive).toBe(false);
    expect(driveBlocked(b, playerOf(b))).toBe(true);
    p.pos = [5000, 0, 5000];
    for (let i = 0; i < 30 * 2; i++) step(b, boost, 1 / 30);
    expect(b.drive).toBe(true);
    p.pos = add(playerOf(b).pos, [200, 0, 0]);
    step(b, boost, 1 / 30);
    expect(b.drive).toBe(false);
  });

  it('never runs over Mars', () => {
    const b = newBattle(11, { place: 'mars' });
    expect(driveBlocked(b, playerOf(b))).toBe(true);
  });

  it('notes the drive cutting in, not dropping out', () => {
    expect(eventNote({ type: 'drive', on: true })).toBe('Travel drive');
    expect(eventNote({ type: 'drive', on: false })).toBeNull();
  });
});

describe('round 10: giant ships and the trench run', () => {
  const down = (b: Battle) => {
    const m = b.motherships[1];
    const you = playerOf(b);
    you.pos = fromHull(m, -0.2 * m.half, 0, 0.12 * m.half);
    you.yaw = m.yaw + Math.PI;
    you.pitch = 0;
    return m;
  };

  it('grows the ships: the dreadnought a kilometre each way, the carrier 400 m', () => {
    const [ember, raider] = newBattle().motherships;
    expect(raider.half).toBe(1000);
    expect(ember.half).toBe(400);
    expect(RAIDER_HALF / RAIDER_RADIUS).toBeGreaterThan(5);
  });

  it('lets you fly down the trench without the hull pushing you out, and says so', () => {
    const b = clear();
    const m = down(b);
    const events: BattleEvent[] = [];
    for (let i = 0; i < 30; i++) {
      step(b, IDLE_PAD, 1 / 30);
      events.push(...b.events);
    }
    expect(inTrench(m, playerOf(b).pos)).toBe(true);
    expect(b.trench).toBe(true);
    expect(events.some((e) => e.type === 'trench' && e.on)).toBe(true);
    expect(playerOf(b).alive).toBe(true);
  });

  it('hides you from the big guns down there', () => {
    const b = clear();
    const m = down(b);
    m.cool = 0;
    step(b, IDLE_PAD, 1 / 30);
    expect(b.bolts.some((x) => x.heavy && x.side === 'raider')).toBe(false);
  });

  it('flies bolts down the trench to the vents, which take triple damage once the armour is down', () => {
    const b = clear();
    const m = down(b);
    b.raiderGuard = null;
    const v = ventOf(m);
    const hp = m.hp;
    // A bolt in the channel, far from the vents: it flies on.
    b.bolts.push({
      pos: fromHull(m, -0.3 * m.half, 0, 0.12 * m.half),
      vel: [0, 0, 0],
      side: 'ember',
      life: 1,
      dmg: 10,
      heavy: false,
      mine: false,
    });
    step(b, IDLE_PAD, 1 / 60);
    expect(m.hp).toBe(hp);
    b.bolts = [
      { pos: [...v], vel: [0, 0, 0], side: 'ember', life: 1, dmg: 10, heavy: false, mine: false },
    ];
    step(b, IDLE_PAD, 1 / 60);
    expect(hp - m.hp).toBe(10 * VENT_X);
    expect(b.events.some((e) => e.type === 'vent')).toBe(true);
    expect(eventNote({ type: 'vent', pos: v })).toMatch(/triple/);
  });
});

describe('the Shockwave', () => {
  const at = (c: Craft, x: number) => {
    c.pos = [x, 0, 0];
    c.speed = 0;
    c.cool = 99;
  };

  it('fills with four pirates down, then waits for you to be close', () => {
    const b = clear();
    const heard: string[] = [];
    const foes = b.crafts.filter((c) => c.side === 'raider').slice(0, WAVE_KILLS);
    foes.forEach((p, i) => {
      expect(shockwave(b)).toBe(false);
      expect(b.charge).toBe(i);
      p.pos = [0, 0, 60];
      p.hp = 1;
      b.bolts = [
        {
          pos: [0, 0, 50],
          vel: [0, 0, 300],
          side: 'ember',
          life: 1,
          dmg: 5,
          heavy: false,
          mine: true,
        },
      ];
      step(b, IDLE_PAD, 1 / 30);
      for (const e of b.events) if (e.type === 'charged') heard.push(e.type);
    });
    expect(b.charge).toBe(WAVE_KILLS);
    expect(heard).toHaveLength(1);
    expect(eventNote({ type: 'charged' })).toMatch(/Shockwave ready/);
    // No pirate in reach: nothing goes off, nothing is spent.
    expect(inWave(b)).toHaveLength(0);
    expect(shockwave(b)).toBe(false);
    expect(b.charge).toBe(WAVE_KILLS);
  });

  it('destroys pirates right round you, shocks those further out, spares the rest', () => {
    const b = clear();
    b.charge = WAVE_KILLS;
    const [near, mid, far] = b.crafts.filter((c) => c.kind === 'gunship');
    at(near, WAVE_NEAR - 20);
    at(mid, WAVE_REACH - 20);
    at(far, WAVE_REACH + 60);
    playerOf(b).pos = [0, 0, 0];
    expect(shockwave(b)).toBe(true);
    step(b, IDLE_PAD, 1 / 60);
    expect(near.alive).toBe(false);
    expect(mid.alive).toBe(true);
    expect(mid.stunKind).toBe('shock');
    expect(far.stunKind).toBeNull();
    const wave = b.events.find((e) => e.type === 'shockwave');
    expect(wave).toMatchObject({ struck: [near.id, mid.id] });
    // Spent, and its own kills do not fill the next.
    expect(b.charge).toBe(0);
    expect(shockwave(b)).toBe(false);
  });
});

describe('the Shock ray and your shield', () => {
  const still = (c: Craft, pos: [number, number, number]) => {
    c.pos = pos;
    c.yaw = 0;
    c.speed = 0;
    c.cool = 99;
  };
  const shockAt = (b: Battle) => {
    b.weapon = 'stasis';
    b.mods.stasis = 'shock';
    b.lockOn = false;
    playerOf(b).cool = 0;
    step(b, { ...IDLE_PAD, fire: true }, 1 / 60);
  };

  it('strikes the pirate off your nose at once, then echoes on to others one beat at a time', () => {
    const b = clear();
    const gunships = b.crafts.filter((c) => c.kind === 'gunship').slice(0, 4);
    const sputnik = pirate(b, 'sputnik');
    still(gunships[0], [0, 0, 200]);
    still(gunships[1], [80, 0, 260]);
    still(gunships[2], [160, 0, 300]);
    still(gunships[3], [240, 0, 320]);
    still(sputnik, [320, 0, 330]);
    shockAt(b);
    const ray = b.events.find((e) => e.type === 'ray');
    expect(ray).toMatchObject({ type: 'ray', hit: true });
    expect(gunships[0].stunKind).toBe('shock');
    expect(gunships[0].hp).toBeLessThanOrEqual(gunships[0].maxHp - SHOCK_RAY_DMG + 0.5);
    expect(playerOf(b).cool).toBeCloseTo(SHOCK_RAY_COOL, 1);
    // The echo waits a beat, then jumps.
    expect(gunships[1].stunKind).toBeNull();
    const arcs: number[] = [];
    for (let i = 0; i < 60; i++) {
      step(b, IDLE_PAD, 1 / 60);
      for (const e of b.events) if (e.type === 'arc') arcs.push(b.time);
    }
    expect(arcs).toHaveLength(SHOCK_ECHOES);
    expect(arcs[1] - arcs[0]).toBeGreaterThan(SHOCK_ECHO_DELAY - 0.02);
    for (const c of [...gunships.slice(1), sputnik]) expect(c.stunKind).toBe('shock');
    // Each jump is a little weaker than the one before.
    expect(gunships[1].maxHp - gunships[1].hp).toBeGreaterThan(gunships[3].maxHp - gunships[3].hp);
  });

  it('always strikes the pirate your lock holds, at the edge of the lock (2026-12-24)', () => {
    const b = clear();
    const p = pirate(b);
    // Far beyond the old 420 m, and well off the nose, but inside the red diamond.
    still(p, [380, 0, 700]);
    b.weapon = 'stasis';
    b.mods.stasis = 'shock';
    b.lock = p.id;
    playerOf(b).cool = 0;
    step(b, { ...IDLE_PAD, fire: true }, 1 / 60);
    expect(b.events.find((e) => e.type === 'ray')).toMatchObject({ hit: true, id: p.id });
    expect(p.stunKind).toBe('shock');
  });

  it('only sputters at your nose when there is no pirate to strike', () => {
    const b = clear();
    shockAt(b);
    const ray = b.events.find((e) => e.type === 'ray');
    expect(ray).toMatchObject({ hit: false });
    if (ray?.type === 'ray') expect(ray.to[2] - ray.from[2]).toBeCloseTo(SHOCK_SPUTTER);
    expect(b.echoes).toHaveLength(0);
  });

  it('stops pirate fire on your shield before your hull, and fills again when left alone', () => {
    const b = clear();
    const you = playerOf(b);
    expect(b.shield).toBe(SHIELD_MAX);
    const shoot = (dmg: number) => {
      b.bolts.push({
        pos: [0, 0, 30],
        vel: [0, 0, -400],
        side: 'raider',
        life: 1,
        dmg,
        heavy: false,
        mine: false,
        effect: 'jam',
      });
      you.pos = [0, 0, 0];
      step(b, IDLE_PAD, 0.1);
    };
    shoot(40);
    expect(b.shield).toBe(SHIELD_MAX - 40);
    expect(you.hp).toBe(PLAYER_HP);
    // A shield stops the electric bolt's jam too.
    expect(b.jam).toBe(0);
    shoot(SHIELD_MAX);
    expect(b.shield).toBe(0);
    expect(you.hp).toBe(PLAYER_HP - 40);
    expect(b.jam).toBeGreaterThan(0);
    for (let i = 0; i < (SHIELD_WAIT + 3) * 10; i++) step(b, IDLE_PAD, 0.1);
    expect(b.shield).toBeGreaterThan(0);
  });

  it('lets rocks hit the hull through the shield', () => {
    const b = clear();
    damage(b, playerOf(b), 10);
    expect(b.shield).toBe(SHIELD_MAX);
    expect(playerOf(b).hp).toBe(PLAYER_HP - 10);
  });
});

describe('the rally ground under the fight', () => {
  const dune = JUMPS[0];
  const sand = marsFloor([dune.x, 0, dune.z]);

  it('is higher than the old desert floor, which stays where it was elsewhere', () => {
    expect(sand).toBeGreaterThan(MARS_GROUND + 10);
    expect(marsFloor([0, 0, 0])).toBe(MARS_GROUND);
  });

  it('keeps your ship over the sand and stops bolts in it', () => {
    const b = newBattle(3, { place: 'mars' });
    const you = playerOf(b);
    you.pos = [dune.x, sand - 5, dune.z];
    b.bolts = [
      {
        pos: [dune.x, sand - 3, dune.z],
        vel: [0, 0, 0],
        side: 'ember',
        life: 5,
        dmg: 1,
        heavy: false,
        mine: false,
      },
    ];
    step(b, IDLE_PAD, 0.02);
    expect(you.pos[1]).toBeGreaterThan(marsFloor(you.pos) - 0.01);
    expect(b.bolts.filter((x) => x.life > 4)).toHaveLength(0);
  });

  it('says what the race says', () => {
    expect(eventNote({ type: 'rally', what: 'go', text: 'Go' })).toBe('Go');
    expect(eventNote({ type: 'rally', what: 'land', text: null })).toBeNull();
  });
});
