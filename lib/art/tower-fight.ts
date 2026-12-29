/**
 * Taking back the radio tower (docs/specs/drive-radio-tower.md). You come up the last of the path,
 * climbers drop on you at a ledge, lookouts shoot from the yard, the furnace holds its shield before
 * you, the operator keeps the dish; then you climb, and walk out over the drop to see all of Mars.
 * Pure rules on top of the blade fight's own (lib/art/blade-duel.ts).
 *
 * Asked 2026-12-26: "they have to attack different enemies and robots that took a radio tower … Cool
 * robots, badass robots. In order to take back control of it and then go on top".
 *
 * Everything is in the fight's metres, SIZE of the world's to one, from the middle of the mountain;
 * the tower's head lies TOP_AT away in the same plan, since it stands over its own feet.
 */

import {
  BODIES,
  call,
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
import { LEDGE, LOOKOUT, lean, PATH, PEAK, pathAt, peakHeight } from './radio-tower';

/** The world's metres in one of the fight's: everybody on Mars is about 3 m tall. */
export const SIZE = 1.33;
const TAU = Math.PI * 2;
const at = (a: number, r: number): Vec2 => [(Math.cos(a) * r) / SIZE, (Math.sin(a) * r) / SIZE];
const dist = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const angle = (a: Vec2, b: Vec2) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* ── The ground you walk ───────────────────────────────────── */

/** Where on the path you come in, and the middle line of it from there to the gate. */
export const PATH_IN = 0.72;
const LINE: Vec2[] = Array.from({ length: 91 }, (_, i) => {
  const p = pathAt(PATH_IN + (i / 90) * (1 - PATH_IN));
  return [p.x / SIZE, p.z / SIZE];
});
const LEDGE_AT: Vec2 = [pathAt(LEDGE.u).x / SIZE, pathAt(LEDGE.u).z / SIZE];
const LEDGE_R = (LEDGE.r - 1.4) / SIZE;
const PATH_R = (PATH.wide / 2 - 1) / SIZE;
/** The yard: between the tower's legs and the wall of plates. */
export const YARD = { in: 20.5 / SIZE, out: 34.5 / SIZE };
const YARD_MID = (YARD.in + YARD.out) / 2;
export const GATE = (PATH.from + PATH.turns * TAU) % TAU;
/** Where the lookouts, the furnace and the operator stand, going round the tower. */
const POSTS = [GATE - 0.15, GATE - 1.75, GATE - 3.3];
/** The foot of the stair, inside the legs. */
const STAIR: Vec2 = at(POSTS[2], 15);
/** The tower's head, in the plan: its middle, the floor round the dish's foot, and the gangway. */
export const TOP_AT: Vec2 = [220, 0];
const DECK = { in: 7.4 / SIZE, out: 10.6 / SIZE };
const WAY: Vec2 = [Math.cos(LOOKOUT.way), Math.sin(LOOKOUT.way)];
const onWay = (u: number): Vec2 => [
  TOP_AT[0] + (WAY[0] * u) / SIZE,
  TOP_AT[1] + (WAY[1] * u) / SIZE,
];
const END = LOOKOUT.from + LOOKOUT.long + 1.6;
/** Where the stair lets you out, a quarter round from the gangway. */
const HATCH_WAY = LOOKOUT.way + 1.9;
export const HATCH: Vec2 = [
  TOP_AT[0] + (Math.cos(HATCH_WAY) * 9) / SIZE,
  TOP_AT[1] + (Math.sin(HATCH_WAY) * 9) / SIZE,
];
/** The end of the gangway, over the drop. */
export const VIEW: Vec2 = onWay(END);

export const onTop = (p: Vec2) => p[0] > TOP_AT[0] / 2;

/** The nearest spot on a line, and how far along it that is, in its own pieces. */
function onLine(line: Vec2[], p: Vec2): { at: Vec2; i: number } {
  let best = { at: line[0], i: 0 };
  let off = Number.POSITIVE_INFINITY;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]];
    const l = dist(a, b) ** 2;
    const k = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l, 0, 1);
    const spot: Vec2 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const d = dist(spot, p);
    if (d < off) {
      off = d;
      best = { at: spot, i: i + k };
    }
  }
  return best;
}
const LEDGE_I = onLine(LINE, LEDGE_AT).i;

/** Holds a spot on the ground opened so far; `out` widens it, for the camera. */
export function keepAtTower(p: Vec2, open: number, out = 0): Vec2 {
  let best: Vec2 = p;
  let over = Number.POSITIVE_INFINITY;
  const disc = (mid: Vec2, r: number, r0 = 0) => {
    const d = dist(p, mid) || 1e-6;
    const want = clamp(d, r0, r);
    if (Math.abs(d - want) >= over) return;
    over = Math.abs(d - want);
    const k = want / d;
    best = over === 0 ? p : [mid[0] + (p[0] - mid[0]) * k, mid[1] + (p[1] - mid[1]) * k];
  };
  const strip = (line: Vec2[], r: number) => disc(onLine(line, p).at, r);
  if (onTop(p)) {
    disc(TOP_AT, DECK.out + out, DECK.in);
    if (open >= 5) {
      strip([onWay(LOOKOUT.from), onWay(END)], 1.05 / SIZE + out);
      disc(VIEW, 1.2 / SIZE + out);
    }
    return best;
  }
  strip(open >= 1 ? LINE : LINE.slice(0, Math.ceil(LEDGE_I) + 1), PATH_R + out * 0.5);
  disc(LEDGE_AT, LEDGE_R + out);
  if (open >= 1) {
    strip([LINE[LINE.length - 1], at(GATE, 33)], 4 / SIZE + out * 0.3);
    disc([0, 0], YARD.out + out, YARD.in);
  }
  if (open >= 4) strip([STAIR, at(POSTS[2], 24)], 1.6 / SIZE);
  return best;
}

/** How high the ground under a spot is, over the desert (world m). */
export function towerFloor(p: Vec2): number {
  if (!onTop(p)) return peakHeight(p[0] * SIZE, p[1] * SIZE).y + 0.06;
  const u = ((p[0] - TOP_AT[0]) * WAY[0] + (p[1] - TOP_AT[1]) * WAY[1]) * SIZE;
  const side = Math.abs((p[1] - TOP_AT[1]) * WAY[0] - (p[0] - TOP_AT[0]) * WAY[1]) * SIZE;
  const out = side < 3.4 ? clamp((u - LOOKOUT.from) / LOOKOUT.long, 0, 1) : 0;
  return PEAK.high + LOOKOUT.y + 2.6 * out ** 1.7 + 0.08 - (1 - Math.min(1, out * 12)) * 0.95;
}

/** What to add to a spot of the plan, in the world's metres from the mountain's middle, to stand
 * where it is seen: nothing on the mountain, the tower's lean at its head. */
export function towerShift(p: Vec2): [number, number] {
  if (!onTop(p)) return [0, 0];
  const [x, z] = lean(LOOKOUT.y);
  return [x - TOP_AT[0] * SIZE, z - TOP_AT[1] * SIZE];
}

/* ── Who comes ─────────────────────────────────────────────── */

export const TOWER_STAGES: Quest['stages'] = [
  { name: 'The ledge', foes: ['climber', 'climber'] },
  { name: 'The gate', foes: ['lookout', 'climber', 'lookout'] },
  { name: 'The furnace', foes: ['lookout', 'furnace'] },
  { name: 'The operator', foes: ['operator'] },
  { name: '', foes: [] },
  { name: '', foes: [] },
];
/** The last fight; what comes after it is only the way up. */
export const LAST_FIGHT = 3;

/** Whether the tower is yours: its last keeper is down. */
export const towerWon = (d: Duel) =>
  d.stage > LAST_FIGHT || (d.stage === LAST_FIGHT && d.wait >= 0);

/** What the music needs to know: whether anyone fights you, whether it is yours, and whether you have
 * walked out over the drop. */
export interface TowerMood {
  fighting: boolean;
  won: boolean;
  out: boolean;
}
export const moodOf = (d: Duel): TowerMood => ({
  fighting: d.foes.length > 0,
  won: towerWon(d),
  out: onTop(d.you.pos) && dist(d.you.pos, TOP_AT) > DECK.out + 0.6,
});

const middle = (stage: number): Vec2 => {
  if (stage <= 0) return LEDGE_AT;
  if (stage <= LAST_FIGHT) return at(POSTS[stage - 1], YARD_MID * SIZE);
  return stage === 4 ? STAIR : VIEW;
};

/** The way from here to where a stage waits. */
export function wayUp(p: Vec2, stage: number): number {
  if (onTop(p)) {
    // Round close to the dish's foot, so you come onto the gangway from its open end.
    const end = onWay(LOOKOUT.from - 0.1);
    const u = ((p[0] - TOP_AT[0]) * WAY[0] + (p[1] - TOP_AT[1]) * WAY[1]) * SIZE;
    if (u > LOOKOUT.from - 0.5) return angle(p, onWay(END + 40));
    return round(p, end, TOP_AT, 7.9 / SIZE);
  }
  const r = Math.hypot(...p);
  if (r > YARD.out + 0.4) {
    const { i } = onLine(LINE, p);
    if (stage <= 0 && Math.abs(i - LEDGE_I) < 2) return angle(p, LEDGE_AT);
    const next = LINE[Math.min(LINE.length - 1, Math.floor(i) + 4)];
    return i > LINE.length - 2.5 ? angle(p, at(GATE, 28)) : angle(p, next);
  }
  const goal = middle(Math.max(1, stage));
  if (dist(p, goal) < 7) return angle(p, goal);
  return round(p, goal, [0, 0], YARD_MID);
}

/** Round a middle to a goal, the short way. */
function round(p: Vec2, goal: Vec2, mid: Vec2, r: number): number {
  const a = Math.atan2(p[1] - mid[1], p[0] - mid[0]);
  const b = Math.atan2(goal[1] - mid[1], goal[0] - mid[0]);
  const left = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  if (Math.abs(left) < 0.35) return angle(p, goal);
  const c = a + Math.sign(left) * 0.35;
  return angle(p, [mid[0] + Math.cos(c) * r, mid[1] + Math.sin(c) * r]);
}

/* ── The Force: the dish calls the storm down ──────────────── */

/** A warning on the ground, then the lightning the tower was built to survive. */
export const STORM: Power & { r: number } = {
  name: 'Storm call',
  wind: 0.75,
  land: 0.95,
  over: 1.9,
  r: 3,
  does: 'strike',
  touches: (spot, age, p) => age >= 0.75 && age <= 0.95 && dist(spot, p) < 3,
};

/* ── What the robots do ────────────────────────────────────── */

export const LEAP = { from: 3.4, to: 9, time: 0.6, high: 2.8, wind: 0.36, damage: 11 };
/** A lookout: how near and far it likes to stand, how long it aims, and its bolt. */
export const RIFLE = { near: 6.5, far: 11, aim: 0.95, again: 0.2, damage: 12, most: 16 };
/** The furnace's hammer, and the wave when it brings its shield down. */
export const HAMMER = { time: 1.75, at: 0.95, reach: 3.7, damage: 24, wave: 7 };
/** The operator's sweep and its leap behind the glaive. */
export const GLAIVE = { time: 1.05, at: 0.55, reach: 3.9, damage: 15, call: 7.5, leap: 4.2 };

/** How long a robot's blow takes, and when it lands (s). */
export function blowOf(kind: Fighter['kind']): { time: number; at: number } {
  if (kind === 'furnace') return HAMMER;
  return kind === 'operator' ? GLAIVE : SNAP;
}

function blow(d: Duel, f: Fighter, damage: number, reach: number, knock: number) {
  const { you } = d;
  const to = toward(f, you);
  const off = Math.abs(Math.atan2(Math.sin(yawOf(to) - f.yaw), Math.cos(yawOf(to) - f.yaw)));
  if (you.act === 'down' || gapOf(f, you) > reach || off > 1.25) return;
  if (slips(you, f)) d.events.push({ type: 'dodge', id: 0 });
  else if (!guarded(d, you, f, 'cut1')) hurt(d, you, f.id, 'cut1', damage, to, knock);
}

/** A bolt out of the rifle. It flies as thrown light does, so a guard raised in time sends it back. */
function shoot(d: Duel, f: Fighter) {
  const dir: Vec2 = [Math.sin(f.yaw), Math.cos(f.yaw)];
  d.hung.push({
    id: d.nextId++,
    by: f.id,
    mine: false,
    move: 'cut1',
    pos: [f.pos[0] + dir[0] * 1.5, f.pos[1] + dir[1] * 1.5],
    y: 1.5,
    yaw: f.yaw,
    age: 0,
    dir,
    gone: 0,
    damage: RIFLE.damage,
    hit: [],
  });
  d.events.push({ type: 'fly', count: 1, by: f.id });
}

const walkBy = (f: Fighter, to: Vec2, ahead: number, side: number): Vec2 => {
  const { speed } = BODIES[f.kind];
  return [(to[0] * ahead + to[1] * side) * speed, (to[1] * ahead - to[0] * side) * speed];
};

/** What every one of them does the same way: drops in, reels, kneels. Whether that is all. */
function shared(d: Duel, f: Fighter, dt: number): boolean {
  if (f.act === 'drop') {
    f.y = Math.max(0, f.y - 22 * dt);
    if (f.y === 0) {
      set(f, 'free');
      d.events.push({ type: 'land', id: f.id });
    }
    return true;
  }
  if (f.act !== 'reel' && f.act !== 'open') return false;
  if (f.t >= f.hold) {
    if (f.act === 'open') f.poise = BODIES[f.kind].poise;
    set(f, 'free');
  }
  ease2(f.vel, [0, 0], Math.min(1, dt * 9));
  return true;
}

function leap(d: Duel, f: Fighter, damage: number) {
  const { you } = d;
  if (f.t < LEAP.wind) {
    const to = toward(f, you);
    f.from = [...f.pos];
    f.to = [you.pos[0] - to[0] * 1.5, you.pos[1] - to[1] * 1.5];
    return;
  }
  const u = Math.min(1, (f.t - LEAP.wind) / LEAP.time);
  f.pos = [f.from[0] + (f.to[0] - f.from[0]) * u, f.from[1] + (f.to[1] - f.from[1]) * u];
  f.y = LEAP.high * 4 * u * (1 - u);
  if (u < 1) return;
  f.y = 0;
  f.struck = true;
  d.events.push({ type: 'land', id: f.id });
  blow(d, f, damage, 2.7, 7);
  if (f.act === 'leap') set(f, 'back');
}

/** Four arms and no fear: round you on all of them, then through the air. */
function climber(d: Duel, f: Fighter, dt: number): Vec2 {
  const to = toward(f, d.you);
  const gap = gapOf(f, d.you);
  const ready = d.turn <= 0 && d.you.act !== 'down';
  if (f.act === 'leap') {
    leap(d, f, LEAP.damage);
    return [0, 0];
  }
  if (f.act === 'snap') {
    if (!f.struck && f.t >= SNAP.at) {
      f.struck = true;
      blow(d, f, SNAP.damage, SNAP.reach + 0.9, 5);
    }
    if (f.act === 'snap' && f.t >= SNAP.time) set(f, 'back');
    return [0, 0];
  }
  if (f.act === 'back') {
    if (f.t > 0.8) set(f, 'free');
    return walkBy(f, to, -0.8, f.side * 0.8);
  }
  if (ready && gap < 2.9) start(d, f, 'snap', 0.75);
  else if (ready && f.wait <= 0 && gap > LEAP.from && gap < LEAP.to) {
    start(d, f, 'leap', 0.8);
    f.wait = 2.4 + d.rand() * 1.8;
  }
  const far = f.wait > 0.6 ? 5.6 : 2.5;
  if (d.rand() < dt * 0.4) f.side = -f.side;
  return walkBy(f, to, clamp((gap - far) * 0.6, -0.8, 1), f.side * 0.65);
}

function start(d: Duel, f: Fighter, act: Fighter['act'], turn: number) {
  set(f, act);
  f.struck = false;
  d.turn = turn;
  d.events.push({ type: 'tell', id: f.id, red: false });
}

/** It keeps its distance, puts the rifle to its cheek, and shoots; up close it is only thin. */
function lookout(d: Duel, f: Fighter, dt: number): Vec2 {
  const to = toward(f, d.you);
  const gap = gapOf(f, d.you);
  if (f.act === 'aim') {
    // It leads you until just before the shot, so a late step to the side is enough.
    if (f.t < RIFLE.aim - 0.22) turnTo(f, yawOf(to), 5, dt);
    if (f.t >= RIFLE.aim) {
      shoot(d, f);
      if (f.string > 0) {
        f.string--;
        f.t = RIFLE.aim - RIFLE.again;
      } else set(f, 'back');
    }
    return [0, 0];
  }
  if (f.act === 'snap') {
    if (!f.struck && f.t >= SNAP.at) {
      f.struck = true;
      blow(d, f, 7, 3, 9);
    }
    if (f.act === 'snap' && f.t >= SNAP.time) set(f, 'back');
    return [0, 0];
  }
  if (f.act === 'back') {
    if (f.t > 0.6) set(f, 'free');
    return walkBy(f, to, gap < RIFLE.near ? -0.9 : 0, f.side * 0.5);
  }
  if (d.you.act !== 'down') {
    if (gap < 2.4 && f.wait <= 1.2 && d.turn <= 0) {
      start(d, f, 'snap', 0.7);
      f.wait = 1.6;
    } else if (f.wait <= 0 && d.turn <= 0 && gap > 3.4 && gap < RIFLE.most) {
      start(d, f, 'aim', 0.9);
      f.string = d.rand() < 0.4 ? 1 : 0;
      f.wait = 1.9 + d.rand() * 1.4;
    }
  }
  const ahead = gap < RIFLE.near ? -1 : gap > RIFLE.far ? 0.8 : 0;
  if (d.rand() < dt * 0.4) f.side = -f.side;
  return walkBy(f, to, ahead, f.side * 0.45);
}

/** Behind its piece of the dish nothing reaches it from the front: break the shield, or go round. */
function furnace(d: Duel, f: Fighter): Vec2 {
  const to = toward(f, d.you);
  const gap = gapOf(f, d.you);
  if (f.act === 'snap') {
    if (!f.struck && f.t >= HAMMER.at) {
      f.struck = true;
      d.events.push({
        type: 'burst',
        id: f.id,
        pos: [f.pos[0] + Math.sin(f.yaw) * 2.6, f.pos[1] + Math.cos(f.yaw) * 2.6],
        r: 2.6,
      });
      blow(d, f, HAMMER.damage, HAMMER.reach, 11);
    }
    // The hammer is in the ground: this is your moment.
    if (f.act === 'snap' && f.t >= HAMMER.time) set(f, 'free');
    return [0, 0];
  }
  if (f.act === 'push') {
    if (f.t >= 1.2) set(f, 'free');
    return [0, 0];
  }
  if (f.act === 'free') set(f, 'guard');
  f.hold = 99;
  if (d.turn <= 0 && d.you.act !== 'down') {
    if (f.pushWait <= 0 && gap > 3.6 && gap < 8) {
      start(d, f, 'push', 1.2);
      f.pushWait = HAMMER.wave;
    } else if (gap < HAMMER.reach && f.wait <= 0) {
      start(d, f, 'snap', 1);
      f.wait = 1.6 + d.rand();
    }
  }
  return walkBy(f, to, clamp((gap - 2.4) * 0.8, -0.3, 1), 0);
}

/** Tall and in no hurry: the sweep, the leap, and from its second phase on the storm. */
function operator(d: Duel, f: Fighter, dt: number): Vec2 {
  const to = toward(f, d.you);
  const gap = gapOf(f, d.you);
  if (f.act === 'leap') {
    leap(d, f, 18);
    return [0, 0];
  }
  if (f.act === 'snap') {
    if (!f.struck && f.t >= GLAIVE.at) {
      f.struck = true;
      blow(d, f, GLAIVE.damage, GLAIVE.reach, 8);
    }
    if (f.act === 'snap' && f.t >= GLAIVE.time) {
      if (f.string > 0 && gap < GLAIVE.reach + 1) {
        f.string--;
        f.side = -f.side;
        start(d, f, 'snap', 0.6);
      } else set(f, 'back');
    }
    return f.t < GLAIVE.at ? walkBy(f, to, 0.35, 0) : [0, 0];
  }
  if (f.act === 'push') {
    if (f.t >= 1.1) set(f, 'free');
    return [0, 0];
  }
  if (f.act === 'back') {
    if (f.t > 0.7) set(f, 'free');
    return walkBy(f, to, -0.55, f.side * 0.5);
  }
  if (d.turn <= 0 && d.you.act !== 'down') {
    if (f.phase > 1 && f.callWait <= 0 && !d.called) {
      set(f, 'push');
      f.struck = true;
      f.callWait = GLAIVE.call - f.phase;
      d.turn = 1.1;
      call(d, f, d.you);
    } else if (gap < GLAIVE.reach && f.wait <= 0.6) {
      start(d, f, 'snap', 0.6);
      f.string = Math.floor(d.rand() * f.phase);
      f.wait = 1.1 + d.rand() * 0.8;
    } else if (f.wait <= 0 && gap > GLAIVE.leap && gap < 10) {
      start(d, f, 'leap', 1);
      f.wait = 2 + d.rand() * 1.5;
    }
  }
  if (d.rand() < dt * 0.3) f.side = -f.side;
  const far = f.wait > 0.7 ? 5 : 3;
  return walkBy(f, to, clamp((gap - far) * 0.6, -0.7, 1), f.side * 0.35);
}

export function stepRobot(d: Duel, f: Fighter, dt: number) {
  f.wait -= dt;
  if (f.kind === 'furnace' && f.act === 'guard')
    f.poise = Math.min(BODIES.furnace.poise, f.poise + dt * 3);
  // Each time the operator is driven back, one more comes down the tower to it.
  if (f.kind === 'operator' && f.string >= 0 && f.phase > f.round + 1) {
    f.round++;
    const p = middle(LAST_FIGHT);
    const more = fighter(d.nextId++, 'climber', [p[0] * 0.8, p[1] * 0.8], f.yaw);
    more.y = 18;
    more.act = 'drop';
    d.foes.push(more);
  }
  if (shared(d, f, dt)) return;
  const move = { climber, lookout, furnace, operator }[f.kind as 'climber'];
  const want = move(d, f, dt);
  const slow = f.kind === 'furnace' ? 2 : f.kind === 'operator' ? 5 : 9;
  const fixed = f.act === 'aim' || (f.act === 'leap' && f.t > LEAP.wind);
  const landed = f.act === 'snap' && f.struck;
  if (!fixed && !landed) turnTo(f, yawOf(toward(f, d.you)), slow, dt);
  ease2(f.vel, want, Math.min(1, dt * 9));
}

export const TOWER_FIGHT: Quest = {
  stages: TOWER_STAGES,
  keep: (p, open) => keepAtTower(p, open),
  middle,
  start(stage) {
    if (stage <= 0) return LINE[1];
    if (stage === 1) return LINE[LINE.length - 4];
    return stage <= LAST_FIGHT + 1 ? at(POSTS[stage - 2], YARD_MID * SIZE) : HATCH;
  },
  arrived(p, stage) {
    if (stage === 4) return dist(p, STAIR) < 2;
    if (stage === 5) return onTop(p) && dist(p, VIEW) < 2.2;
    if (stage === 1) return Math.hypot(...p) < YARD.out - 0.5;
    return dist(p, middle(stage)) < 8;
  },
  way: wayUp,
  step: stepRobot,
  // Up the stair: the next thing you see is the sky.
  cleared(d, stage) {
    if (stage !== 4) return;
    d.you.pos = [...HATCH];
    d.you.vel = [0, 0];
    d.you.shove = [0, 0];
    d.you.yaw = wayUp(HATCH, 5);
    d.events.push({ type: 'rise' });
  },
};
