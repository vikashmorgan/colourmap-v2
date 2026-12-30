/**
 * Space crab invasions in the Rebel hangar (docs/specs/drive-mothership.md, "Space crabs"). Pure
 * rules: no three.js.
 *
 * Asked 2026-12-22: "when I'm in the main house of my motherships, I want to have like space crab
 * invasions … make the space crabs cool from the arena game … And then we have to like shoot them
 * with lasers with our main guy. It doesn't have too many crabs at the start … a cool way to shoot
 * them and to blast them with a cool like ray gun or ray machine gun".
 *
 * Crabs drop from the hangar roof ahead of you, scuttle at you sideways and snap. A snap only
 * shoves you back: there is no life to lose, the fun is in the shooting.
 */

import { crabYaw, goldGo } from './crab-gait';
import {
  groundAt,
  HANGAR,
  LAUNCH_TUNNEL,
  nearThing,
  padAt,
  roomOf,
  type Ship,
  type Vec2,
} from './mothership';

export type Vec3 = [number, number, number];
/** The golden crab is rare, and a real animal: quick, tough, and side-on until it strikes. */
export type CrabKind = 'scuttler' | 'brute' | 'golden';
export type GunId = 'ray' | 'machine';

export interface CrabSpec {
  hp: number;
  /** Metres a second. */
  speed: number;
  /** How wide a shot can miss its middle by and still hit. */
  r: number;
  /** Height of its middle, where you aim. */
  mid: number;
  /** How close it comes before it snaps. */
  reach: number;
  /** How far its snap shoves you (m). */
  shove: number;
}

export const CRABS: Record<CrabKind, CrabSpec> = {
  scuttler: { hp: 4, speed: 6.5, r: 1.3, mid: 1.1, reach: 3, shove: 2.5 },
  brute: { hp: 18, speed: 3.6, r: 1.7, mid: 2.2, reach: 4.2, shove: 5 },
  golden: { hp: 10, speed: 8.5, r: 1.5, mid: 1.1, reach: 3.6, shove: 3.5 },
};

export interface GunSpec {
  name: string;
  damage: number;
  /** Seconds between shots while you hold fire. */
  every: number;
  /** Bolt speed in m/s; 0 is a beam that lands at once and goes through every crab in line. */
  speed: number;
  /** How far a shot can stray (radians). */
  spread: number;
  /** How hard a hit pushes a crab back (m/s). */
  kick: number;
}

export const GUNS: Record<GunId, GunSpec> = {
  ray: { name: 'Ray gun', damage: 4, every: 0.42, speed: 0, spread: 0, kick: 9 },
  machine: { name: 'Ray machine gun', damage: 1, every: 0.085, speed: 95, spread: 0.02, kick: 2.5 },
};
export const GUN_IDS: GunId[] = ['ray', 'machine'];

export const otherGun = (g: GunId): GunId => (g === 'ray' ? 'machine' : 'ray');

/** The gun's tip from your feet: ahead, to your right, and up. */
export const MUZZLE = { ahead: 1.9, right: 0.47, up: 2 };
/** How far a shot carries, and how wide in front of you the gun finds a crab by itself. */
export const RANGE = 80;
export const AIM_CONE = 0.75;
/** A dropping crab can be shot out of the air once it is this low, down where you can see it. */
export const AIM_HIGH = 12;
/** While you fire without steering you turn toward the crab you are shooting (rad/s). */
export const AIM_TURN = 1.8;

/** Quiet before the first invasion, and between one and the next (seconds in the hangar). */
export const FIRST_WAIT = 6;
export const NEXT_WAIT = 14;
/** At most this many crabs out at once; the rest of a wave drops in as they fall. */
export const MAX_OUT = 5;
export const DROP_GAP = 0.7;
export const DROP_FROM = 32;
export const DROP_SPEED = 30;
/** A crab hit for the last time glows and swells this long, then bursts. */
export const POP_TIME = 0.2;
/** A snap: the claw rears, then shuts at SNAP_AT of the way through. */
export const SNAP_TIME = 0.8;
export const SNAP_AT = 0.6;
/** After a snap it backs off this long. */
export const BACK_TIME = 1.1;

export type CrabState = 'drop' | 'run' | 'snap' | 'back' | 'pop';

export interface Crab {
  id: number;
  kind: CrabKind;
  pos: Vec2;
  /** Height above the floor (only while it drops). */
  y: number;
  hp: number;
  yaw: number;
  state: CrabState;
  /** Seconds in this state. */
  since: number;
  /** Which way it sidles (+1 or -1) and when it next changes its mind. */
  side: number;
  turnAt: number;
  /** Speed from being hit, dying away. */
  push: Vec2;
  /** 1 as a shot lands, fading: the shell flares. */
  hurt: number;
}

export interface GunBolt {
  id: number;
  pos: Vec3;
  dir: Vec3;
  left: number;
}

export type CrabEvent =
  | { type: 'wave'; wave: number; count: number }
  | { type: 'clear'; wave: number }
  | { type: 'land'; pos: Vec3; kind: CrabKind }
  /** `big`: the ray you gathered by holding Fire, on foot (combat.ts). */
  | { type: 'shot'; gun: GunId; from: Vec3; to: Vec3; big?: true }
  | { type: 'hit'; pos: Vec3; gun: GunId; id: number; big?: true }
  | { type: 'wall'; pos: Vec3; gun: GunId }
  | { type: 'pop'; pos: Vec3; kind: CrabKind; id: number }
  | { type: 'nip'; kind: CrabKind };

export interface Invasion {
  wave: number;
  /** Seconds until the next wave, or -1 while one is on. */
  wait: number;
  /** Crabs of this wave still to drop. */
  queue: CrabKind[];
  dropIn: number;
  crabs: Crab[];
  bolts: GunBolt[];
  gun: GunId;
  cool: number;
  /** The crab the gun is on now. */
  target: number | null;
  nextId: number;
  popped: number;
  events: CrabEvent[];
  rand: () => number;
}

export function newInvasion(rand: () => number = Math.random): Invasion {
  return {
    wave: 0,
    wait: FIRST_WAIT,
    queue: [],
    dropIn: 0,
    crabs: [],
    bolts: [],
    gun: 'ray',
    cool: 0,
    target: null,
    nextId: 1,
    popped: 0,
    events: [],
    rand,
  };
}

/** Every this many waves one small crab is a golden one instead, first in the second wave. */
export const GOLD_EVERY = 4;

/** Who comes in a wave: three small ones first, a brute from the third, never a crowd. */
export function waveOf(n: number): CrabKind[] {
  const small = Math.min(6, 3 + Math.floor(n / 2));
  const big = Math.min(2, Math.floor(n / 3));
  const gold = n % GOLD_EVERY === 2 ? 1 : 0;
  return [
    ...Array<CrabKind>(small - gold).fill('scuttler'),
    ...Array<CrabKind>(gold).fill('golden'),
    ...Array<CrabKind>(big).fill('brute'),
  ];
}

/** Crabs of this wave not yet burst. */
export const crabsLeft = (inv: Invasion) =>
  inv.queue.length + inv.crabs.filter((c) => c.state !== 'pop').length;

/** The gun is out in the Rebel hangar only, and never during a launch. */
export const armed = (ship: Ship) =>
  ship.side === 'rebels' && ship.launch < 0 && roomOf(ship) === 'hangar';

const middle = (c: Crab): Vec3 => [c.pos[0], padAt(c.pos) + c.y + CRABS[c.kind].mid, c.pos[1]];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** An angle brought into -π..π. */
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function muzzleOf(ship: Ship): Vec3 {
  const { pos, y, yaw } = ship.you;
  const s = Math.sin(yaw);
  const c = Math.cos(yaw);
  return [
    pos[0] + s * MUZZLE.ahead - c * MUZZLE.right,
    y + MUZZLE.up,
    pos[1] + c * MUZZLE.ahead + s * MUZZLE.right,
  ];
}

/** The crab the gun would shoot: in front of you, the one nearest your line, near ones first. */
export function findTarget(inv: Invasion, ship: Ship): Crab | null {
  let best: Crab | null = null;
  let score = Number.POSITIVE_INFINITY;
  for (const c of inv.crabs) {
    if (c.state === 'pop' || c.y > AIM_HIGH) continue;
    const dx = c.pos[0] - ship.you.pos[0];
    const dz = c.pos[1] - ship.you.pos[1];
    const d = Math.hypot(dx, dz);
    const off = Math.abs(wrap(Math.atan2(dx, dz) - ship.you.yaw));
    // One right on top of you is found wherever it stands.
    if (d > RANGE || (off > AIM_CONE && d > 5)) continue;
    const s = d * (1 + off * 1.5);
    if (s < score) {
      best = c;
      score = s;
    }
  }
  return best;
}

/** How far a line runs before it meets the hangar's floor, roof or walls. */
export function wallAt(from: Vec3, dir: Vec3): number {
  const lo = [-HANGAR.x, 0, HANGAR.z0];
  // In the launch tunnel there is only space ahead of you.
  const end = from[2] > HANGAR.z1 - 3 ? HANGAR.z1 + LAUNCH_TUNNEL.long : HANGAR.z1;
  const hi = [HANGAR.x, HANGAR.height, end];
  let t = RANGE;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(dir[i]) < 1e-6) continue;
    t = Math.min(t, Math.max(0, ((dir[i] > 0 ? hi[i] : lo[i]) - from[i]) / dir[i]));
  }
  return t;
}

const along = (p: Vec3, d: Vec3, t: number): Vec3 => [
  p[0] + d[0] * t,
  p[1] + d[1] * t,
  p[2] + d[2] * t,
];

/** Where a line first comes close enough to a crab to hit it (metres along), or null. */
export function lineHits(from: Vec3, dir: Vec3, len: number, c: Crab): number | null {
  const m = middle(c);
  const rel = [m[0] - from[0], m[1] - from[1], m[2] - from[2]];
  const t = clamp(rel[0] * dir[0] + rel[1] * dir[1] + rel[2] * dir[2], 0, len);
  const p = along(from, dir, t);
  const r = CRABS[c.kind].r;
  if (Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]) > r) return null;
  return Math.max(0, t - r * 0.6);
}

function hurt(inv: Invasion, c: Crab, gun: GunId, dir: Vec3, at: Vec3) {
  const g = GUNS[gun];
  c.hp -= g.damage;
  c.hurt = 1;
  const heavy = c.kind === 'brute' ? 0.25 : 1;
  c.push = [c.push[0] + dir[0] * g.kick * heavy, c.push[1] + dir[2] * g.kick * heavy];
  inv.events.push({ type: 'hit', pos: at, gun, id: c.id });
  if (c.hp <= 0) {
    c.state = 'pop';
    c.since = 0;
  }
}

function shoot(inv: Invasion, ship: Ship, target: Crab | null) {
  const g = GUNS[inv.gun];
  const from = muzzleOf(ship);
  let dir: Vec3 = [Math.sin(ship.you.yaw), 0, Math.cos(ship.you.yaw)];
  if (target) {
    const m = middle(target);
    const d = Math.hypot(m[0] - from[0], m[1] - from[1], m[2] - from[2]) || 1;
    dir = [(m[0] - from[0]) / d, (m[1] - from[1]) / d, (m[2] - from[2]) / d];
  }
  if (g.spread > 0) {
    const a = (inv.rand() - 0.5) * 2 * g.spread;
    dir = [dir[0] + dir[2] * a, dir[1] + (inv.rand() - 0.5) * g.spread, dir[2] - dir[0] * a];
    const l = Math.hypot(...dir);
    dir = [dir[0] / l, dir[1] / l, dir[2] / l];
  }
  const len = wallAt(from, dir);
  inv.events.push({ type: 'shot', gun: inv.gun, from, to: along(from, dir, len) });
  if (g.speed > 0) {
    inv.bolts.push({ id: inv.nextId++, pos: from, dir, left: len });
    return;
  }
  for (const c of inv.crabs) {
    if (c.state === 'pop') continue;
    const t = lineHits(from, dir, len, c);
    if (t !== null) hurt(inv, c, inv.gun, dir, along(from, dir, t));
  }
  if (len < RANGE) inv.events.push({ type: 'wall', pos: along(from, dir, len), gun: inv.gun });
}

function flyBolts(inv: Invasion, dt: number) {
  const speed = GUNS.machine.speed;
  inv.bolts = inv.bolts.filter((b) => {
    const step = Math.min(b.left, speed * dt);
    let first: { c: Crab; t: number } | null = null;
    for (const c of inv.crabs) {
      if (c.state === 'pop') continue;
      const t = lineHits(b.pos, b.dir, step, c);
      if (t !== null && (!first || t < first.t)) first = { c, t };
    }
    if (first) {
      hurt(inv, first.c, 'machine', b.dir, along(b.pos, b.dir, first.t));
      return false;
    }
    b.pos = along(b.pos, b.dir, step);
    b.left -= step;
    if (b.left > 0) return true;
    inv.events.push({ type: 'wall', pos: b.pos, gun: 'machine' });
    return false;
  });
}

/** Lets a crab in through the roof, ahead of you where you can see it come. */
function drop(inv: Invasion, ship: Ship, kind: CrabKind) {
  const { pos, yaw } = ship.you;
  // Toward the longer side of the hall when you stand with your nose to a wall.
  const ahead = Math.abs(Math.cos(yaw)) > 0.3 ? yaw : pos[1] < HANGAR.z1 / 2 ? 0 : Math.PI;
  const a = ahead + (inv.rand() - 0.5) * 0.7;
  const d = 20 + inv.rand() * 14;
  const at: Vec2 = [
    clamp(pos[0] + Math.sin(a) * d, -HANGAR.x + 4, HANGAR.x - 4),
    clamp(pos[1] + Math.cos(a) * d, HANGAR.z0 + 4, HANGAR.z1 - 10),
  ];
  inv.crabs.push({
    id: inv.nextId++,
    kind,
    pos: at,
    y: DROP_FROM,
    hp: CRABS[kind].hp,
    yaw: Math.atan2(pos[0] - at[0], pos[1] - at[1]),
    state: 'drop',
    since: 0,
    side: inv.rand() < 0.5 ? -1 : 1,
    turnAt: 0.5 + inv.rand(),
    push: [0, 0],
    hurt: 0,
  });
}

/** Moves you back from a snap, stopping at walls. */
function shoveYou(ship: Ship, from: Vec2, far: number) {
  const you = ship.you;
  const dx = you.pos[0] - from[0];
  const dz = you.pos[1] - from[1];
  const d = Math.hypot(dx, dz) || 1;
  for (let left = far; left > 0; left -= 0.5) {
    const to: Vec2 = [you.pos[0] + (dx / d) * 0.5, you.pos[1] + (dz / d) * 0.5];
    if (groundAt(ship, to, you.y)?.room !== 'hangar') return;
    you.pos = to;
  }
}

function stepCrab(inv: Invasion, ship: Ship, c: Crab, dt: number) {
  const spec = CRABS[c.kind];
  c.since += dt;
  c.hurt = Math.max(0, c.hurt - dt * 6);
  if (c.state === 'pop') return;
  if (c.state === 'drop') {
    c.y = Math.max(0, c.y - DROP_SPEED * dt);
    if (c.y === 0) {
      c.state = 'run';
      c.since = 0;
      inv.events.push({ type: 'land', pos: [c.pos[0], padAt(c.pos), c.pos[1]], kind: c.kind });
    }
    return;
  }
  const here = armed(ship);
  const dx = ship.you.pos[0] - c.pos[0];
  const dz = ship.you.pos[1] - c.pos[1];
  const d = Math.hypot(dx, dz) || 1;
  const to: Vec2 = [dx / d, dz / d];
  const gold = c.kind === 'golden';
  const face = Math.atan2(dx, dz);
  c.yaw += wrap((gold ? crabYaw(face, c.side, c.state) : face) - c.yaw) * Math.min(1, dt * 6);
  let ahead = 0;
  let side = 0;
  if (c.state === 'snap') {
    const was = c.since - dt;
    const shuts = was < SNAP_TIME * SNAP_AT && c.since >= SNAP_TIME * SNAP_AT;
    // In a roll you slip past its claws.
    if (shuts && here && !ship.you.roll && d < spec.reach + 1) {
      shoveYou(ship, c.pos, spec.shove);
      inv.events.push({ type: 'nip', kind: c.kind });
    }
    if (c.since >= SNAP_TIME) {
      c.state = 'back';
      c.since = 0;
    }
  } else if (c.state === 'back') {
    ahead = -0.6;
    side = c.side * 0.8;
    if (c.since >= BACK_TIME) {
      c.state = 'run';
      c.since = 0;
    }
  } else if (here && d < spec.reach) {
    c.state = 'snap';
    c.since = 0;
  } else {
    c.turnAt -= dt;
    if (c.turnAt <= 0 && !gold) {
      c.side = -c.side;
      c.turnAt = 0.7 + inv.rand() * 1.1;
    }
    // Sideways as crabs go, straighter as they close in; pacing about while you are away.
    side = c.side * (here ? Math.min(0.85, d / 18) : 0.6);
    ahead = here ? Math.sqrt(1 - side * side) : 0;
    if (gold) [ahead, side] = goldGo(c, d, here);
  }
  // Crabs keep out of each other's shells.
  let ax = 0;
  let az = 0;
  for (const o of inv.crabs) {
    if (o === c || o.state === 'pop' || o.state === 'drop') continue;
    const ox = c.pos[0] - o.pos[0];
    const oz = c.pos[1] - o.pos[1];
    const od = Math.hypot(ox, oz);
    const min = spec.r + CRABS[o.kind].r + 0.4;
    if (od > 0.01 && od < min) {
      ax += (ox / od) * (min - od) * 4;
      az += (oz / od) * (min - od) * 4;
    }
  }
  const vx = (to[0] * ahead + to[1] * side) * spec.speed + c.push[0] + ax;
  const vz = (to[1] * ahead - to[0] * side) * spec.speed + c.push[1] + az;
  c.pos = [
    clamp(c.pos[0] + vx * dt, -HANGAR.x + 2, HANGAR.x - 2),
    clamp(c.pos[1] + vz * dt, HANGAR.z0 + 2, HANGAR.z1 - 6),
  ];
  const fade = Math.exp(-6 * dt);
  c.push = [c.push[0] * fade, c.push[1] * fade];
}

/** One step of the invasion: the waves, your gun (`fire` held, `steer` your turn), the crabs. */
export function stepInvasion(
  inv: Invasion,
  ship: Ship,
  pad: { fire: boolean; steer: number },
  dt: number,
) {
  inv.events = [];
  if (ship.side !== 'rebels' || ship.launch >= 0) {
    inv.bolts = [];
    inv.target = null;
    return;
  }
  const out = armed(ship);
  if (inv.wait >= 0) {
    // The clock only runs in the hangar, and holds while you choose a ship or stand at the gate.
    const at = nearThing(ship)?.id;
    if (out && at !== 'ship' && at !== 'gate') inv.wait -= dt;
    if (inv.wait < 0) {
      inv.wave++;
      inv.queue = waveOf(inv.wave);
      inv.dropIn = 0;
      inv.events.push({ type: 'wave', wave: inv.wave, count: inv.queue.length });
    }
  } else {
    inv.dropIn -= dt;
    if (out && inv.queue.length > 0 && inv.crabs.length < MAX_OUT && inv.dropIn <= 0) {
      drop(inv, ship, inv.queue.shift() as CrabKind);
      inv.dropIn = DROP_GAP;
    }
  }
  const target = out ? findTarget(inv, ship) : null;
  inv.target = target?.id ?? null;
  inv.cool = Math.max(0, inv.cool - dt);
  if (out && pad.fire && !ship.you.roll) {
    if (target && Math.abs(pad.steer) < 0.1) {
      const want = Math.atan2(target.pos[0] - ship.you.pos[0], target.pos[1] - ship.you.pos[1]);
      ship.you.yaw += clamp(wrap(want - ship.you.yaw), -AIM_TURN * dt, AIM_TURN * dt);
    }
    if (inv.cool === 0) {
      shoot(inv, ship, target);
      inv.cool = GUNS[inv.gun].every;
    }
  }
  flyBolts(inv, dt);
  for (const c of inv.crabs) stepCrab(inv, ship, c, dt);
  inv.crabs = inv.crabs.filter((c) => {
    if (c.state !== 'pop' || c.since < POP_TIME) return true;
    inv.popped++;
    inv.events.push({ type: 'pop', pos: middle(c), kind: c.kind, id: c.id });
    return false;
  });
  if (inv.wait < 0 && inv.queue.length === 0 && inv.crabs.length === 0) {
    inv.wait = NEXT_WAIT;
    inv.events.push({ type: 'clear', wave: inv.wave });
  }
}
