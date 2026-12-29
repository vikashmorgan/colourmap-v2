/**
 * Into the mounds (docs/specs/drive-mounds.md): quick aliens on many legs, with glowing eyes, raise
 * great mounds out of the Mars sand. You fight your way in at the foot of one, through its garden and
 * its nursery, to the queen. Pure rules on top of the blade fight's own (lib/art/blade-duel.ts).
 *
 * Asked 2026-12-25: "And then some aliens that build termitières. Where I … have to enter and attack
 * them as another category"; "Like alien spiders or somth like agile alien creatures many legs and
 * glowing eyes."
 *
 * Metres, the floor at y 0, the way in toward -z.
 */

import {
  BODIES,
  type Duel,
  ease2,
  type Fighter,
  fighter,
  gapOf,
  guarded,
  hurt,
  type Power,
  type Quest,
  SNAP,
  set,
  slips,
  toward,
  turnTo,
  type Vec2,
  yawOf,
} from './blade-duel';
import { MARS_GROUND } from './space';

/** Where the mound field stands on Mars: clear of the towns, just east of the northern dunes. */
export const MOUND_FIELD = { x: 1350, z: 3500, r: 210, y: MARS_GROUND };

export interface Room {
  at: Vec2;
  /** The floor you can walk on. */
  r: number;
  /** How high its roof is (m); 0 in the open. */
  high: number;
}

/** The foot of the mound, in the open; the garden; the nursery; the queen's chamber. */
export const ROOMS: Room[] = [
  { at: [0, 0], r: 12, high: 0 },
  { at: [4, -42], r: 11, high: 9 },
  { at: [-15, -74], r: 11, high: 12 },
  { at: [2, -109], r: 13, high: 15 },
];

/** Tunnel i leads into room i + 1. Each bends, so one room is never seen from the last. */
export const TUNNELS: Vec2[][] = [
  [
    [0, -11],
    [-1, -17],
    [-4, -23],
    [-1, -29],
    [3, -33],
  ],
  [
    [0, -51],
    [-2, -56],
    [-8, -58],
    [-13, -62],
    [-14, -66],
  ],
  [
    [-14, -83],
    [-12, -88],
    [-5, -90],
    [0, -95],
    [1, -99],
  ],
];
/** Half the width of a tunnel's floor (m). */
export const TUNNEL_R = 2;

/** Who is in each room. */
export const HUNT: Quest['stages'] = [
  { name: 'The builders', foes: ['mason', 'mason', 'mason'] },
  { name: 'The garden', foes: ['mason', 'warden', 'mason', 'mason'] },
  { name: 'The nursery', foes: ['warden', 'mason', 'mason', 'warden'] },
  { name: 'The queen', foes: ['mason', 'queen', 'mason'] },
];

const dist = (a: Vec2, b: Vec2) => {
  const x = a[0] - b[0];
  const y = a[1] - b[1];
  return Math.sqrt(x * x + y * y);
};

/** The nearest spot on a tunnel's middle line, and how far along it that is (m). */
export function onPath(path: Vec2[], p: Vec2): { at: Vec2; along: number; off: number } {
  let best = { at: path[0], along: 0, off: Number.POSITIVE_INFINITY };
  let run = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const [a, b] = [path[i], path[i + 1]];
    const l = dist(a, b);
    const u = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (l * l);
    const k = Math.max(0, Math.min(1, u));
    const at: Vec2 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const off = dist(at, p);
    if (off < best.off) best = { at, along: run + l * k, off };
    run += l;
  }
  return best;
}

/** Holds a spot on the floor of the rooms up to `open`; `out` widens it, for the camera. */
export function keepInMound(p: Vec2, open: number, out = 0): Vec2 {
  let best: Vec2 = p;
  let over = Number.POSITIVE_INFINITY;
  const hold = (mid: Vec2, r: number) => {
    const d = dist(p, mid);
    if (d - r >= over) return;
    over = d - r;
    best = d <= r ? p : [mid[0] + ((p[0] - mid[0]) / d) * r, mid[1] + ((p[1] - mid[1]) / d) * r];
  };
  const last = Math.min(open, ROOMS.length - 1);
  for (let i = 0; i <= last; i++) {
    hold(ROOMS[i].at, ROOMS[i].r + out);
    if (i > 0) hold(onPath(TUNNELS[i - 1], p).at, TUNNEL_R + out * 0.4);
  }
  return best;
}

/** Which room, or the tunnel on the way to it, a spot is in: 0 outside to 3 at the queen's. */
export function roomAt(p: Vec2): number {
  let best = 0;
  let over = Number.POSITIVE_INFINITY;
  ROOMS.forEach((room, i) => {
    const d = dist(p, room.at) - room.r;
    const t = i > 0 ? onPath(TUNNELS[i - 1], p).off - TUNNEL_R : Number.POSITIVE_INFINITY;
    const near = Math.min(d, t);
    if (near < over) {
      over = near;
      best = i;
    }
  });
  return best;
}

/** How far into the mound a spot is: 0 in the open, 1 once daylight is behind you. */
export function deep(p: Vec2): number {
  if (roomAt(p) > 1) return 1;
  if (dist(p, ROOMS[1].at) < ROOMS[1].r + 1) return 1;
  if (dist(p, ROOMS[0].at) < ROOMS[0].r - 0.5) return 0;
  return Math.min(1, onPath(TUNNELS[0], p).along / 15);
}

const angle = (a: Vec2, b: Vec2) => Math.atan2(b[0] - a[0], b[1] - a[1]);

/** The way from here to a room's middle, through the tunnel that leads there. */
export function wayIn(p: Vec2, stage: number): number {
  const room = ROOMS[Math.min(stage, ROOMS.length - 1)];
  if (stage <= 0 || dist(p, room.at) < room.r + 1) return angle(p, room.at);
  const path = TUNNELS[stage - 1];
  if (dist(p, ROOMS[stage - 1].at) < ROOMS[stage - 1].r - 0.5) return angle(p, path[1]);
  const { along } = onPath(path, p);
  let left = along + 4;
  for (let i = 0; i + 1 < path.length; i++) {
    const l = dist(path[i], path[i + 1]);
    if (left < l) {
      const k = left / l;
      return angle(p, [
        path[i][0] + (path[i + 1][0] - path[i][0]) * k,
        path[i][1] + (path[i + 1][1] - path[i][1]) * k,
      ]);
    }
    left -= l;
  }
  return angle(p, room.at);
}

/* ── The Force: the roof comes down ────────────────────────── */

export const CAVE_IN: Power & { r: number } = {
  name: 'Cave-in',
  wind: 0.7,
  land: 1.05,
  over: 2.4,
  r: 2.8,
  does: 'strike',
  touches: (at, age, p) => age >= 0.7 && age <= 1.05 && dist(at, p) < 2.8,
};

/* ── What the aliens do ────────────────────────────────────── */

/** A spring: from this near to this far, this long in the air, this high, and what it does. */
export const LEAP = { from: 3.6, to: 8.5, time: 0.62, high: 2.3, wind: 0.34, damage: 10 };
/** A bud: seconds to raise it, how many may stand, how many may hatch in a room, most aliens at once. */
export const BUD = { time: 4.2, most: 2, hatch: 2, crowd: 5 };
/** The queen's bite against a mason's. */
const BITE = { mason: 1, warden: 1.7, queen: 2.2 } as const;
const QUEEN_SLAM = 5.5;

const smooth = (u: number) => u * u * (3 - 2 * u);

function bite(d: Duel, f: Fighter, damage: number, reach: number) {
  const { you } = d;
  if (you.act === 'down' || gapOf(f, you) > reach) return;
  if (slips(you, f)) d.events.push({ type: 'dodge', id: 0 });
  else if (!guarded(d, you, f, 'cut1'))
    hurt(d, you, f.id, 'cut1', damage, toward(f, you), f.kind === 'mason' ? 5 : 9);
}

/** Where a mason goes to raise its bud: out by the wall, away from you. */
function site(d: Duel, f: Fighter): Vec2 {
  const room = ROOMS[d.stage];
  const a = angle(d.you.pos, room.at) + f.side * 0.9;
  return [room.at[0] + Math.sin(a) * (room.r - 1.6), room.at[1] + Math.cos(a) * (room.r - 1.6)];
}

function build(d: Duel, f: Fighter, dt: number): Vec2 {
  const b = d.buds.find((o) => o.id === f.string);
  if (!b) {
    set(f, 'free');
    f.wait = 3;
    return [0, 0];
  }
  const gap = dist(f.pos, b.pos);
  turnTo(f, angle(f.pos, b.pos), 9, dt);
  if (gap > 1.7) {
    const k = BODIES[f.kind].speed / gap;
    return [(b.pos[0] - f.pos[0]) * k, (b.pos[1] - f.pos[1]) * k];
  }
  b.grown += dt / BUD.time;
  if (b.grown < 1) return [0, 0];
  // It opens: another one climbs out.
  d.buds = d.buds.filter((o) => o !== b);
  d.hatched++;
  d.events.push({ type: 'hatch', bud: b.id, pos: b.pos });
  const young = fighter(d.nextId++, 'mason', [...b.pos], yawOf(toward(f, d.you)));
  young.wait = 1.5;
  d.foes.push(young);
  set(f, 'free');
  f.wait = 4;
  return [0, 0];
}

/** One alien's step: it circles fast, springs, bites, and when you leave it alone it builds. */
export function stepAlien(d: Duel, f: Fighter, dt: number) {
  const { you } = d;
  const kind = f.kind as keyof typeof BITE;
  const b = BODIES[kind];
  const gap = gapOf(f, you);
  const to = toward(f, you);
  const near = SNAP.reach + b.r * 0.6;
  let want: Vec2 = [0, 0];
  let turn = true;
  f.wait -= dt;
  if (b.poise && f.act !== 'open') f.poise = Math.min(b.poise, f.poise + dt * 4);

  // A warden raises its plated arms to a cut it sees coming.
  if (
    kind === 'warden' &&
    f.act === 'free' &&
    you.act === 'strike' &&
    !you.struck &&
    f.read !== d.strikes &&
    gap < 5
  ) {
    f.read = d.strikes;
    if (d.rand() < 0.7) {
      set(f, 'guard');
      f.hold = 0.7;
    }
  }

  switch (f.act) {
    case 'drop':
      f.y = Math.max(0, f.y - 24 * dt);
      if (f.y === 0) {
        set(f, 'free');
        d.events.push({ type: 'land', id: f.id });
      }
      return;
    case 'reel':
    case 'open':
    case 'guard':
      turn = f.act === 'guard';
      if (f.t >= f.hold) {
        if (f.act === 'open') f.poise = b.poise;
        set(f, 'free');
      }
      break;
    case 'snap':
      if (!f.struck && f.t >= SNAP.at) {
        f.struck = true;
        bite(d, f, SNAP.damage * BITE[kind], near + 0.7);
      }
      if (f.act === 'snap' && f.t >= SNAP.time) set(f, 'back');
      break;
    case 'leap': {
      // It gathers itself, then it is in the air: only then is where it lands settled.
      if (f.t < LEAP.wind) {
        f.from = [...f.pos];
        f.to = [you.pos[0] - to[0] * 1.5, you.pos[1] - to[1] * 1.5];
        break;
      }
      const u = Math.min(1, (f.t - LEAP.wind) / LEAP.time);
      f.pos = [f.from[0] + (f.to[0] - f.from[0]) * u, f.from[1] + (f.to[1] - f.from[1]) * u];
      f.y = LEAP.high * 4 * u * (1 - u);
      turn = u < 0.5;
      if (u >= 1) {
        f.y = 0;
        f.struck = true;
        d.events.push({ type: 'land', id: f.id });
        bite(d, f, LEAP.damage * BITE[kind], 2.6);
        if (f.act === 'leap') set(f, 'back');
      }
      break;
    }
    case 'push':
      if (f.t >= 1) set(f, 'free');
      break;
    case 'build':
      turn = false;
      want = build(d, f, dt);
      break;
    case 'back':
      want = [
        (-to[0] * 0.75 + to[1] * f.side) * b.speed,
        (-to[1] * 0.75 - to[0] * f.side) * b.speed,
      ];
      if (f.t > (kind === 'queen' ? 0.5 : 0.8)) {
        set(f, 'free');
        f.side = d.rand() < 0.5 ? -1 : 1;
      }
      break;
    default: {
      const ready = d.turn <= 0 && you.act !== 'down';
      if (kind === 'queen' && ready && f.pushWait <= 0 && gap < 8) {
        // She brings her forelegs down: the wave runs along the floor, and a jump clears it.
        set(f, 'push');
        f.struck = false;
        f.pushWait = QUEEN_SLAM;
        d.turn = 1.1;
        d.events.push({ type: 'tell', id: f.id, red: false });
      } else if (gap < near && ready) {
        set(f, 'snap');
        f.struck = false;
        d.turn = 0.75;
        d.events.push({ type: 'crab', id: f.id });
      } else if (kind !== 'queen' && ready && gap > LEAP.from && gap < LEAP.to && f.wait <= 0) {
        set(f, 'leap');
        f.struck = false;
        f.wait = 2.6 + d.rand() * 1.8;
        d.turn = 0.8;
        d.events.push({ type: 'tell', id: f.id, red: false });
      } else if (kind === 'mason' && f.wait <= 0 && canBuild(d)) {
        const id = d.nextId++;
        d.buds.push({ id, pos: site(d, f), grown: 0 });
        f.string = id;
        set(f, 'build');
      } else {
        // Never still: it runs round you, darting in and out, faster than it closes.
        const dart = Math.sin(d.time * 1.7 + f.id * 2.4);
        const far = kind === 'queen' ? 3 : f.wait > 0.6 ? 5.4 : 2.4;
        const ahead = Math.max(-0.8, Math.min(1, (gap - far) * 0.6));
        const side =
          kind === 'queen' ? f.side * 0.25 : f.side * (0.55 + 0.45 * smooth(Math.abs(dart)));
        want = [(to[0] * ahead + to[1] * side) * b.speed, (to[1] * ahead - to[0] * side) * b.speed];
        if (d.rand() < dt * 0.5) f.side = -f.side;
      }
    }
  }
  if (turn) turnTo(f, yawOf(to), kind === 'queen' ? 2.6 : 9, dt);
  ease2(f.vel, want, Math.min(1, dt * 9));
}

const canBuild = (d: Duel) =>
  d.buds.length < BUD.most &&
  d.hatched + d.buds.length < BUD.hatch &&
  d.foes.length + d.buds.length < BUD.crowd &&
  !d.foes.some((f) => f.act === 'build');

/** The whole way in, as the blade fight plays it. */
export const MOUND_HUNT: Quest = {
  stages: HUNT,
  keep: (p, open) => keepInMound(p, open),
  middle: (stage) => ROOMS[stage].at,
  start(stage) {
    const { at, r } = ROOMS[stage];
    if (stage === 0) return [at[0], at[1] + r - 5];
    const from = TUNNELS[stage - 1].at(-1) as Vec2;
    const k = 1 - 2.5 / dist(from, at);
    return [at[0] + (from[0] - at[0]) * k, at[1] + (from[1] - at[1]) * k];
  },
  arrived: (p, stage) => dist(p, ROOMS[stage].at) < ROOMS[stage].r - 0.8,
  way: wayIn,
  step: stepAlien,
};
