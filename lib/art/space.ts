/**
 * Space: the fleet battle's rules (docs/specs/drive-space.md). Asked 2026-12-19: "a sky in the
 * night with like asteroid fields, maybe 2 big motherships and different ships doing a battle".
 *
 * Plain numbers only, no three.js: the scene (components/space/scene.ts) draws what this moves.
 * World axes: x right, y up, z forward from the Ember carrier toward the Raider dreadnought.
 */

export type Vec3 = [number, number, number];
export type Side = 'ember' | 'raider';

/** The fighters: Ember (yours) in chrome, the pirates' gunships and Sputnik balls. */
export type CraftKind =
  | 'manta'
  | 'dart'
  | 'talon'
  | 'bracket'
  | 'cross'
  | 'saucer'
  | 'gunship'
  | 'sputnik';

/** Your side's ships: the racing frames and the winged ones. */
export type EmberKind = Exclude<CraftKind, 'gunship' | 'sputnik'>;
export const EMBER_KINDS: EmberKind[] = ['manta', 'dart', 'talon', 'bracket', 'cross', 'saucer'];

export interface Craft {
  id: number;
  side: Side;
  kind: CraftKind;
  player: boolean;
  pos: Vec3;
  /** Heading round the up axis (0 = +z) and nose pitch (positive up), radians. */
  yaw: number;
  pitch: number;
  /** Bank into turns, for the look only. */
  roll: number;
  speed: number;
  hp: number;
  maxHp: number;
  /** Seconds until the guns can fire again. */
  cool: number;
  /** Whom it is chasing (a craft id), or null. */
  target: number | null;
  alive: boolean;
  /** Seconds until a fallen AI fighter launches again from its mothership. */
  respawn: number;
  /** Seconds left of the red flash after a hit. */
  hurt: number;
  /** Seconds since the last hit (your hull mends after REGEN_AFTER). */
  calm: number;
}

export interface Bolt {
  pos: Vec3;
  vel: Vec3;
  side: Side;
  life: number;
  dmg: number;
  /** A mothership's heavy bolt (bigger, slower). */
  heavy: boolean;
  /** Fired by you (it counts toward your kills). */
  mine: boolean;
}

export interface Rock {
  pos: Vec3;
  r: number;
  /** Which of the rock shapes, and its slow tumble (radians a second round x and y). */
  shape: number;
  spin: [number, number];
}

export interface Mothership {
  side: Side;
  pos: Vec3;
  /** Which way its prow points (yaw only). */
  yaw: number;
  hp: number;
  maxHp: number;
  cool: number;
}

export type BattleEvent =
  | { type: 'hit'; pos: Vec3; side: Side }
  | { type: 'boom'; pos: Vec3; big: boolean; kind: CraftKind | 'mothership' }
  | { type: 'shot'; pos: Vec3; side: Side; player: boolean }
  | { type: 'bump'; pos: Vec3 };

export type Phase = 'fight' | 'down' | 'won';

export interface Battle {
  crafts: Craft[];
  bolts: Bolt[];
  rocks: Rock[];
  motherships: [Mothership, Mothership];
  time: number;
  /** Pirates you downed yourself. */
  kills: number;
  phase: Phase;
  /** Lock-on switched on (asked 2026-12-19: "the ability to lock on the target or not"). */
  lockOn: boolean;
  /** The pirate your lock is on, or null. */
  lock: number | null;
  events: BattleEvent[];
}

export interface Pad {
  /** -1..1: right is +1 (turn right), up is +1 (nose up). */
  turn: number;
  climb: number;
  fire: boolean;
  boost: boolean;
}

export const IDLE_PAD: Pad = { turn: 0, climb: 0, fire: false, boost: false };

/* ── Numbers ───────────────────────────────────────────────── */

export const CRUISE = 70;
export const BOOST = 135;
export const BOLT_SPEED = 420;
export const BOLT_LIFE = 1.6;
export const PLAYER_HP = 100;
/** Your hull mends REGEN a second once REGEN_AFTER seconds pass without a hit. */
export const REGEN = 4;
export const REGEN_AFTER = 3;
/** Yaw and pitch rates at full stick (radians a second). */
export const TURN_RATE = 1.5;
export const CLIMB_RATE = 1.2;
/** Pitch stops short of straight up or down. */
export const MAX_PITCH = 1.25;
export const LOCK_CONE = (35 * Math.PI) / 180;
export const LOCK_RANGE = 900;
/** Bolts bend toward a locked target this close to the nose. */
export const ASSIST_CONE = (10 * Math.PI) / 180;
export const FIGHTER_RADIUS = 4;
export const SPUTNIK_RADIUS = 2.4;
/** The battle stays inside this distance of the middle. */
export const ARENA = 1500;
export const RESPAWN = 6;
export const MOTHERSHIP_HP = 2400;
/** The motherships' hulls, as a capsule along the prow's line: half length and radius. */
export const HULL_HALF = 190;
export const HULL_RADIUS = 34;
export const EMBER_AT: Vec3 = [0, 0, -900];
export const RAIDER_AT: Vec3 = [0, 60, 900];
export const ALLIES = 6;
export const GUNSHIPS = 7;
export const SPUTNIKS = 6;
/** How many pirates may chase you at once. */
export const CHASERS = 3;

const STATS: Record<CraftKind, { hp: number; speed: number; cool: number; dmg: number }> = {
  manta: { hp: 40, speed: 72, cool: 0.5, dmg: 10 },
  dart: { hp: 34, speed: 80, cool: 0.45, dmg: 9 },
  talon: { hp: 38, speed: 78, cool: 0.45, dmg: 10 },
  bracket: { hp: 46, speed: 70, cool: 0.5, dmg: 11 },
  cross: { hp: 42, speed: 74, cool: 0.35, dmg: 8 },
  saucer: { hp: 50, speed: 66, cool: 0.55, dmg: 11 },
  gunship: { hp: 48, speed: 64, cool: 0.7, dmg: 6 },
  sputnik: { hp: 14, speed: 42, cool: 2.2, dmg: 4 },
};

export const PLAYER_DMG = 14;
export const PLAYER_COOL = 0.16;

/** The pirates' names, for the lock marker. */
export function craftName(kind: CraftKind): string {
  if (kind === 'gunship') return 'Raider gunship';
  if (kind === 'sputnik') return 'Sputnik';
  return kind[0].toUpperCase() + kind.slice(1);
}

/* ── Vectors ───────────────────────────────────────────────── */

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
export const dist = (a: Vec3, b: Vec3) => len(sub(a, b));
export function norm(a: Vec3): Vec3 {
  const l = len(a);
  return l > 1e-9 ? scale(a, 1 / l) : [0, 0, 1];
}

/** The nose's direction. */
export function forwardOf(yaw: number, pitch: number): Vec3 {
  const c = Math.cos(pitch);
  return [Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c];
}

/** The yaw and pitch that point along a direction. */
export function aimOf(d: Vec3): { yaw: number; pitch: number } {
  const n = norm(d);
  return { yaw: Math.atan2(n[0], n[2]), pitch: Math.asin(Math.max(-1, Math.min(1, n[1]))) };
}

/** The angle between a craft's nose and a point. */
export function offNose(c: Pick<Craft, 'pos' | 'yaw' | 'pitch'>, p: Vec3): number {
  const f = forwardOf(c.yaw, c.pitch);
  const d = norm(sub(p, c.pos));
  return Math.acos(Math.max(-1, Math.min(1, dot(f, d))));
}

/** -π..π, the short way round. */
export function wrapAngle(a: number): number {
  let x = (a + Math.PI) % (Math.PI * 2);
  if (x < 0) x += Math.PI * 2;
  return x - Math.PI;
}

/** Where to aim to meet a target moving at vel, with bolts at speed s. */
export function leadPoint(from: Vec3, at: Vec3, vel: Vec3, s = BOLT_SPEED): Vec3 {
  const t = dist(from, at) / s;
  return add(at, scale(vel, t));
}

export const velocityOf = (c: Craft): Vec3 => scale(forwardOf(c.yaw, c.pitch), c.speed);

/* ── The seeded dice ───────────────────────────────────────── */

export function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* ── Setting up ────────────────────────────────────────────── */

/** The asteroid field across the middle, with a clear lane round each mothership. */
export function makeRocks(seed = 11, n = 150): Rock[] {
  const r = rng(seed);
  const rocks: Rock[] = [];
  while (rocks.length < n) {
    const big = rocks.length < 8;
    const pos: Vec3 = [(r() - 0.5) * 2200, (r() - 0.5) * 500, (r() - 0.5) * 700];
    const rad = big ? 45 + r() * 45 : 3 + r() ** 2 * 22;
    if (Math.abs(pos[0]) < 60 && Math.abs(pos[1]) < 60) continue;
    rocks.push({
      pos,
      r: rad,
      shape: Math.floor(r() * 4),
      spin: [(r() - 0.5) * (big ? 0.04 : 0.5), (r() - 0.5) * (big ? 0.04 : 0.5)],
    });
  }
  return rocks;
}

function craft(id: number, side: Side, kind: CraftKind, pos: Vec3, yaw: number): Craft {
  const s = STATS[kind];
  return {
    id,
    side,
    kind,
    player: false,
    pos,
    yaw,
    pitch: 0,
    roll: 0,
    speed: s.speed,
    hp: s.hp,
    maxHp: s.hp,
    cool: 1 + (id % 5) * 0.3,
    target: null,
    alive: true,
    respawn: 0,
    hurt: 0,
    calm: 0,
  };
}

/** Where a mothership launches its fighters: just off its prow, spread by the fighter's number. */
export function launchPoint(m: Mothership, k: number): Vec3 {
  const f = forwardOf(m.yaw, 0);
  const across: Vec3 = [f[2], 0, -f[0]];
  const side = (k % 2 === 0 ? 1 : -1) * (20 + (k >> 1) * 18);
  return add(add(m.pos, scale(f, HULL_HALF + 40)), add(scale(across, side), [0, (k % 3) * 12, 0]));
}

/** What the design space changes in the battle (lib/art/space-design.ts). */
export interface BattleSetup {
  /** Your ship's kind (the Garage ship flies as a Manta). */
  ship: EmberKind;
  wingmen: 'mixed' | EmberKind;
  pirates: 'mixed' | 'gunships' | 'sputniks';
  rocks: 'field' | 'dense' | 'sparse';
}

export const DEFAULT_SETUP: BattleSetup = {
  ship: 'manta',
  wingmen: 'mixed',
  pirates: 'mixed',
  rocks: 'field',
};

/** How many rocks each asteroid choice lays. */
export const ROCK_COUNTS: Record<BattleSetup['rocks'], number> = {
  field: 150,
  dense: 260,
  sparse: 70,
};

/** How many gunships and Sputniks each pirate choice brings. */
export function pirateCounts(p: BattleSetup['pirates']): { gunships: number; sputniks: number } {
  if (p === 'gunships') return { gunships: 10, sputniks: 0 };
  if (p === 'sputniks') return { gunships: 2, sputniks: 14 };
  return { gunships: GUNSHIPS, sputniks: SPUTNIKS };
}

export function newBattle(seed = 11, setup: Partial<BattleSetup> = {}): Battle {
  const s = { ...DEFAULT_SETUP, ...setup };
  const counts = pirateCounts(s.pirates);
  const ember: Mothership = {
    side: 'ember',
    pos: [...EMBER_AT],
    yaw: 0,
    hp: MOTHERSHIP_HP,
    maxHp: MOTHERSHIP_HP,
    cool: 2,
  };
  const raider: Mothership = {
    side: 'raider',
    pos: [...RAIDER_AT],
    yaw: Math.PI,
    hp: MOTHERSHIP_HP,
    maxHp: MOTHERSHIP_HP,
    cool: 2.5,
  };
  const crafts: Craft[] = [];
  const you = craft(0, 'ember', s.ship, launchPoint(ember, 0), 0);
  you.player = true;
  you.hp = PLAYER_HP;
  you.maxHp = PLAYER_HP;
  you.speed = CRUISE;
  crafts.push(you);
  for (let k = 0; k < ALLIES; k++) {
    crafts.push(
      craft(
        crafts.length,
        'ember',
        s.wingmen === 'mixed' ? EMBER_KINDS[k % EMBER_KINDS.length] : s.wingmen,
        launchPoint(ember, k + 1),
        0,
      ),
    );
  }
  for (let k = 0; k < counts.gunships; k++) {
    crafts.push(craft(crafts.length, 'raider', 'gunship', launchPoint(raider, k), Math.PI));
  }
  const r = rng(seed + 7);
  for (let k = 0; k < counts.sputniks; k++) {
    // In loose packs near the field's middle, one each side.
    const pack = k % 2 === 0 ? -1 : 1;
    const pos: Vec3 = [
      pack * 140 + (r() - 0.5) * 60,
      30 + (r() - 0.5) * 60,
      -120 + (r() - 0.5) * 80,
    ];
    crafts.push(craft(crafts.length, 'raider', 'sputnik', pos, Math.PI));
  }
  return {
    crafts,
    bolts: [],
    rocks: makeRocks(seed, ROCK_COUNTS[s.rocks]),
    motherships: [ember, raider],
    time: 0,
    kills: 0,
    phase: 'fight',
    lockOn: true,
    lock: null,
    events: [],
  };
}

export const playerOf = (b: Battle): Craft => b.crafts[0];
export const enemyOf = (s: Side): Side => (s === 'ember' ? 'raider' : 'ember');
const shipOf = (b: Battle, s: Side) => (s === 'ember' ? b.motherships[0] : b.motherships[1]);

/* ── Lock-on ───────────────────────────────────────────────── */

/** Enemies ahead of a craft, inside the lock cone and range, nearest-to-the-nose first. */
export function lockable(b: Battle, c: Craft): Craft[] {
  return b.crafts
    .filter(
      (o) =>
        o.alive &&
        o.side !== c.side &&
        dist(o.pos, c.pos) < LOCK_RANGE &&
        offNose(c, o.pos) < LOCK_CONE,
    )
    .sort((a, b2) => offNose(c, a.pos) - offNose(c, b2.pos));
}

/** Keeps the lock while its target stays lockable, else takes the best one ahead. */
export function updateLock(b: Battle) {
  const you = playerOf(b);
  if (!b.lockOn || !you.alive) {
    b.lock = null;
    return;
  }
  const ahead = lockable(b, you);
  if (b.lock !== null && ahead.some((o) => o.id === b.lock)) return;
  b.lock = ahead[0]?.id ?? null;
}

/** The next pirate ahead after the one locked (Tab). */
export function nextLock(b: Battle) {
  if (!b.lockOn) return;
  const ahead = lockable(b, playerOf(b));
  if (ahead.length === 0) {
    b.lock = null;
    return;
  }
  const i = ahead.findIndex((o) => o.id === b.lock);
  b.lock = ahead[(i + 1) % ahead.length].id;
}

export function setLockOn(b: Battle, on: boolean) {
  b.lockOn = on;
  if (!on) b.lock = null;
  else updateLock(b);
}

/* ── Moving ────────────────────────────────────────────────── */

/** Turns a craft by the stick (the player) and moves it forward. */
export function flyByPad(c: Craft, pad: Pad, dt: number) {
  // Seen from behind, +x is on the left: turning right lowers the yaw.
  c.yaw = wrapAngle(c.yaw - pad.turn * TURN_RATE * dt);
  c.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, c.pitch + pad.climb * CLIMB_RATE * dt));
  const want = pad.boost ? BOOST : CRUISE;
  c.speed += (want - c.speed) * Math.min(1, dt * 2);
  c.roll += (pad.turn * 0.7 - c.roll) * Math.min(1, dt * 5);
  c.pos = add(c.pos, scale(forwardOf(c.yaw, c.pitch), c.speed * dt));
}

/** Turns a craft toward a point at its own rate (the AI), and moves it forward. */
export function flyToward(c: Craft, p: Vec3, dt: number, rate = 1.1) {
  const aim = aimOf(sub(p, c.pos));
  const dy = wrapAngle(aim.yaw - c.yaw);
  const dp = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, aim.pitch)) - c.pitch;
  const step = rate * dt;
  const turn = Math.max(-step, Math.min(step, dy));
  c.yaw = wrapAngle(c.yaw + turn);
  c.pitch += Math.max(-step, Math.min(step, dp));
  c.roll += (-(turn / Math.max(step, 1e-6)) * 0.6 - c.roll) * Math.min(1, dt * 4);
  c.pos = add(c.pos, scale(forwardOf(c.yaw, c.pitch), c.speed * dt));
}

/** A rock in the way within `ahead` metres, if any. */
export function rockAhead(b: Battle, c: Craft, ahead = 120): Rock | null {
  const f = forwardOf(c.yaw, c.pitch);
  for (const r of b.rocks) {
    const d = sub(r.pos, c.pos);
    const along = dot(d, f);
    if (along < 0 || along > ahead + r.r) continue;
    const off = len(sub(d, scale(f, along)));
    if (off < r.r + 12) return r;
  }
  return null;
}

/** Picks the nearest living enemy fighter (pirates like to pick you, a few at a time). */
export function pickTarget(b: Battle, c: Craft): number | null {
  let best: Craft | null = null;
  let bestD = Number.POSITIVE_INFINITY;
  // At most CHASERS pirates on you at once, so the fight stays fun on a phone.
  const onYou = b.crafts.filter((o) => o.alive && o.id !== c.id && o.target === 0).length;
  for (const o of b.crafts) {
    if (!o.alive || o.side === c.side) continue;
    if (o.player && onYou >= CHASERS && c.target !== 0) continue;
    const d = dist(o.pos, c.pos) * (o.player ? 0.8 : 1);
    if (d < bestD) {
      bestD = d;
      best = o;
    }
  }
  return best?.id ?? null;
}

function fire(b: Battle, c: Craft, aim: Vec3 | null) {
  const f = forwardOf(c.yaw, c.pitch);
  const dir = aim ? norm(sub(aim, c.pos)) : f;
  const s = STATS[c.kind];
  const dmg = c.player ? PLAYER_DMG : s.dmg;
  const across: Vec3 = norm([f[2], 0, -f[0]]);
  const twin = c.kind === 'sputnik' ? [0] : [-1.6, 1.6];
  for (const k of twin) {
    b.bolts.push({
      pos: add(add(c.pos, scale(f, 4)), scale(across, k)),
      vel: add(scale(dir, c.kind === 'sputnik' ? 220 : BOLT_SPEED), scale(f, c.speed)),
      side: c.side,
      life: BOLT_LIFE,
      dmg: dmg / twin.length,
      heavy: false,
      mine: c.player,
    });
  }
  c.cool = c.player ? PLAYER_COOL : s.cool;
  b.events.push({ type: 'shot', pos: [...c.pos], side: c.side, player: c.player });
}

/** The player's aim: the locked target's lead point when it is nearly lined up, else the nose. */
export function playerAim(b: Battle): Vec3 | null {
  const you = playerOf(b);
  if (b.lock === null) return null;
  const t = b.crafts[b.lock];
  if (!t?.alive) return null;
  const p = leadPoint(you.pos, t.pos, velocityOf(t));
  return offNose(you, p) < ASSIST_CONE ? p : null;
}

function think(b: Battle, c: Craft, dt: number) {
  if (c.target === null || !b.crafts[c.target]?.alive || Math.floor(b.time * 2 + c.id) % 10 === 0) {
    c.target = pickTarget(b, c);
  }
  const t = c.target === null ? null : b.crafts[c.target];
  let goal: Vec3;
  if (dist(c.pos, [0, 0, 0]) > ARENA) goal = [0, 0, 0];
  else if (t) goal = leadPoint(c.pos, t.pos, velocityOf(t));
  else goal = shipOf(b, enemyOf(c.side)).pos;
  // Too close behind its target: peel off to one side and come round again.
  if (t && dist(t.pos, c.pos) < 35 && c.kind !== 'sputnik') {
    goal = add(c.pos, add(scale(forwardOf(c.yaw + 1.2, c.pitch), 100), [0, 40, 0]));
  }
  const rock = rockAhead(b, c);
  if (rock) {
    const away = norm(sub(c.pos, rock.pos));
    goal = add(c.pos, add(scale(forwardOf(c.yaw, c.pitch), 60), scale(away, rock.r + 80)));
  }
  flyToward(c, goal, dt, c.kind === 'sputnik' ? 0.7 : 1.1);
  if (t && c.cool <= 0 && dist(t.pos, c.pos) < 420 && offNose(c, t.pos) < 0.14) {
    fire(b, c, leadPoint(c.pos, t.pos, velocityOf(t)));
  }
}

/** A point's distance to a mothership's hull (negative inside). */
export function hullDistance(m: Mothership, p: Vec3): number {
  const f = forwardOf(m.yaw, 0);
  const d = sub(p, m.pos);
  const along = Math.max(-HULL_HALF, Math.min(HULL_HALF, dot(d, f)));
  return dist(p, add(m.pos, scale(f, along))) - HULL_RADIUS;
}

function hurt(b: Battle, c: Craft, dmg: number, byPlayer: boolean) {
  c.hp -= dmg;
  c.hurt = 0.25;
  c.calm = 0;
  if (c.hp > 0) return;
  c.alive = false;
  c.respawn = RESPAWN;
  b.events.push({ type: 'boom', pos: [...c.pos], big: false, kind: c.kind });
  if (byPlayer && c.side === 'raider') b.kills++;
  if (c.player) b.phase = 'down';
  if (b.lock === c.id) b.lock = null;
}

function relaunch(b: Battle, c: Craft) {
  const m = shipOf(b, c.side);
  if (m.hp <= 0) return;
  const k = b.crafts.filter((o) => o.side === c.side).indexOf(c);
  const fresh = craft(c.id, c.side, c.kind, launchPoint(m, k), m.yaw);
  if (c.kind === 'sputnik') fresh.pos = add(launchPoint(m, k), [0, -30, 0]);
  Object.assign(c, fresh);
}

/** One step of the battle: everyone flies, guns fire, bolts land, fallen fighters relaunch. */
export function step(b: Battle, pad: Pad, dt: number) {
  b.events = [];
  if (b.phase !== 'fight') dt *= 0.3;
  b.time += dt;
  const you = playerOf(b);

  for (const c of b.crafts) {
    c.hurt = Math.max(0, c.hurt - dt);
    if (!c.alive) {
      if (!c.player) {
        c.respawn -= dt;
        if (c.respawn <= 0) relaunch(b, c);
      }
      continue;
    }
    c.cool -= dt;
    c.calm += dt;
    if (c.player && c.calm > REGEN_AFTER) c.hp = Math.min(c.maxHp, c.hp + REGEN * dt);
    if (c.player) {
      flyByPad(c, b.phase === 'fight' ? pad : IDLE_PAD, dt);
      if (b.phase === 'fight' && pad.fire && c.cool <= 0) fire(b, c, playerAim(b));
    } else {
      think(b, c, dt);
    }
    // Rocks: a bump that pushes you out and costs hull.
    for (const r of b.rocks) {
      const d = sub(c.pos, r.pos);
      const l = len(d);
      const rad = r.r + (c.kind === 'sputnik' ? SPUTNIK_RADIUS : FIGHTER_RADIUS);
      if (l < rad) {
        c.pos = add(r.pos, scale(norm(d), rad + 0.5));
        if (c.player) {
          const a = aimOf(norm(d));
          c.yaw = wrapAngle(c.yaw + wrapAngle(a.yaw - c.yaw) * 0.5);
          c.speed *= 0.5;
          b.events.push({ type: 'bump', pos: [...c.pos] });
          hurt(b, c, 8, false);
        }
      }
    }
    // Motherships' hulls push fighters out too.
    for (const m of b.motherships) {
      const h = hullDistance(m, c.pos);
      if (h < FIGHTER_RADIUS) {
        const f = forwardOf(m.yaw, 0);
        const along = Math.max(-HULL_HALF, Math.min(HULL_HALF, dot(sub(c.pos, m.pos), f)));
        const off = sub(c.pos, add(m.pos, scale(f, along)));
        // Right on the hull's line: out over the top.
        const out: Vec3 = len(off) > 1e-6 ? norm(off) : [0, 1, 0];
        c.pos = add(c.pos, scale(out, FIGHTER_RADIUS - h + 0.5));
        if (c.player) hurt(b, c, 5, false);
      }
    }
  }

  // The motherships' heavy guns: the nearest enemy fighter within 650 m.
  for (const m of b.motherships) {
    if (m.hp <= 0) continue;
    m.cool -= dt;
    if (m.cool > 0) continue;
    const near = b.crafts
      .filter((o) => o.alive && o.side !== m.side && hullDistance(m, o.pos) < 650)
      .sort((a, c) => hullDistance(m, a.pos) - hullDistance(m, c.pos))[0];
    if (!near) continue;
    const from = add(m.pos, [0, HULL_RADIUS, 0]);
    const aim = leadPoint(from, near.pos, velocityOf(near), 260);
    b.bolts.push({
      pos: from,
      vel: scale(norm(sub(aim, from)), 260),
      side: m.side,
      life: 3,
      dmg: 18,
      heavy: true,
      mine: false,
    });
    m.cool = 1.6;
  }

  // Bolts.
  const keep: Bolt[] = [];
  for (const bolt of b.bolts) {
    bolt.life -= dt;
    const from = bolt.pos;
    bolt.pos = add(bolt.pos, scale(bolt.vel, dt));
    let spent = bolt.life <= 0;
    if (!spent) {
      for (const c of b.crafts) {
        if (!c.alive || c.side === bolt.side) continue;
        const rad = (c.kind === 'sputnik' ? SPUTNIK_RADIUS : FIGHTER_RADIUS) + (bolt.heavy ? 3 : 0);
        if (segmentHits(from, bolt.pos, c.pos, rad)) {
          b.events.push({ type: 'hit', pos: [...bolt.pos], side: bolt.side });
          hurt(b, c, bolt.dmg, bolt.mine);
          spent = true;
          break;
        }
      }
    }
    if (!spent) {
      for (const m of b.motherships) {
        if (m.side === bolt.side || m.hp <= 0) continue;
        if (hullDistance(m, bolt.pos) < 0) {
          m.hp = Math.max(0, m.hp - bolt.dmg);
          b.events.push({ type: 'hit', pos: [...bolt.pos], side: bolt.side });
          if (m.hp === 0) {
            b.events.push({ type: 'boom', pos: [...m.pos], big: true, kind: 'mothership' });
            if (m.side === 'raider' && b.phase === 'fight') b.phase = 'won';
            if (m.side === 'ember' && b.phase === 'fight') b.phase = 'down';
          }
          spent = true;
          break;
        }
      }
    }
    if (!spent) {
      for (const r of b.rocks) {
        if (dist(bolt.pos, r.pos) < r.r) {
          spent = true;
          break;
        }
      }
    }
    if (!spent) keep.push(bolt);
  }
  b.bolts = keep;
  if (you.alive) updateLock(b);
  else b.lock = null;
}

/** Whether a segment passes within r of a point. */
export function segmentHits(a: Vec3, b: Vec3, p: Vec3, r: number): boolean {
  const ab = sub(b, a);
  const l2 = dot(ab, ab);
  const t = l2 > 0 ? Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2)) : 0;
  return dist(add(a, scale(ab, t)), p) < r;
}
