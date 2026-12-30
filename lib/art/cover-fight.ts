/**
 * Shooting your way up to the radio tower (docs/specs/drive-tower-cover.md): you walk and run as you
 * like, crouch and hide when you press for it, shoot, and use your fists up close; they do the same. And the long second, when everything stands still
 * and you choose where each shot goes. Pure rules, in the fight's metres; components/cover draws it.
 *
 * Asked 2026-12-26: "he just shoots, hides, shoots, and has to eliminate those different targets in
 * the distance. But they also hide. And then … you freeze time and you can choose the parts of the
 * enemy you want to shoot, and you have a proportion chance of hitting them".
 */

import type { Vec2 } from './blade-duel';
import {
  CHARGE,
  type Charge,
  type Fists,
  GUNS,
  type Gun,
  type GunId,
  newCharge,
  newFists,
  punching,
  REACH,
  STAGGER,
  stepCharge,
  stepFists,
  throwPunch,
} from './combat';
import {
  ahead,
  alongAt,
  clear,
  floorAt,
  GROUND,
  hideAt,
  hidesYou,
  keepOnWay,
  leftOf,
  meetsBall,
  onPath,
  PATH_LONG,
  reachOf,
  roundTo,
  type Spot,
  stepRound,
  type V3,
  WAY_LONG,
  wayAt,
  youAt,
} from './cover-ground';
import type { OnFoot } from './on-foot';
import { dropRoll, sliding, startSlide, stepRoll } from './roll';
import { HATCH, onTop, VIEW, wayUp } from './tower-fight';

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (v: number, to: number, by: number) => v + clamp(to - v, -by, by);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const dist = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/* ── Numbers ───────────────────────────────────────────────── */

export const YOU = {
  walk: 3.6,
  /** With the stick pushed all the way; while you shoot; and crouched. */
  run: 6.2,
  aims: 3,
  creep: 2.4,
  sidle: 1.9,
  /** Going at least so fast, Crouch slides you. */
  slides: 4.4,
  life: 100,
  /** Out of trouble this long (s), you mend this much a second. */
  rest: 3,
  mend: 18,
};
/** How near a stone has to be for the button to hide you behind it (m). */
export const HIDES = 2.6;
/** Your guns are those of lib/art/combat.ts; this is how far they reach, and how kindly they aim. */
export const AIM = { reach: 90, kind: 0.017 };
export const gunHeld = (you: You): Gun => GUNS[you.gun];
/** Their bolts: how fast, how hard, how long they aim before one. */
export const BOLT = { fast: 44, r: 0.05 };
/** Those who come at you: how near, and how long the jump itself takes. */
export const LEAP = { from: 6.5, time: 0.62 };
/** The long second: shots it holds, seconds for one of them to come back, and how a shot plays. */
export const LONG_SECOND = { shots: 3, back: 6.5, first: 0.75, next: 0.5, fly: 0.5, after: 1.05 };

export type Part = 'head' | 'heart' | 'arm' | 'legs';
export const PARTS: Part[] = ['head', 'heart', 'arm', 'legs'];
/** What each part is worth to a shot. */
const WORTH: Record<Part, number> = { head: 2.3, heart: 1.25, arm: 0.55, legs: 0.6 };

/** Who of the Robot Mafia waits on this mountain (components/tower/gang.ts; the Boss and `tommy`, his
 * gunman, in components/mafia/made-men.ts). */
export type RobotKind = 'mask' | 'hat' | 'bell' | 'boxer' | 'boss' | 'tommy';
interface Trait {
  life: number;
  runs: number;
  /** How it shoots: seconds it aims, shots in a string and between them, what one does, how wide. */
  gun?: { aim: number; shots: [number, number]; again: number; damage: number; wild: number };
  /** Or how it comes at you: how long it winds up, how high it jumps, what the blow does. */
  rush?: { wind: number; high: number; damage: number };
  /** Who comes when he calls, once, with half his life gone. */
  calls?: RobotKind[];
}
export const TRAITS: Record<RobotKind, Trait> = {
  // A drum gun: a string of quick shots, and most of them near you only.
  mask: {
    life: 62,
    runs: 3.6,
    gun: { aim: 0.9, shots: [3, 5], again: 0.17, damage: 7, wild: 0.034 },
  },
  // A long rifle: one shot, a long time coming, and it knows where you are.
  hat: {
    life: 50,
    runs: 3.2,
    gun: { aim: 1.5, shots: [1, 1], again: 0.4, damage: 20, wild: 0.01 },
  },
  bell: { life: 46, runs: 5.6, rush: { wind: 0.45, high: 1.1, damage: 18 } },
  // Made for the ray gun you find just before him.
  boxer: { life: 330, runs: 3.2, rush: { wind: 0.7, high: 0.35, damage: 30 } },
  // A Tommy gun, and a great many shots in its drum.
  boss: {
    life: 380,
    runs: 3,
    gun: { aim: 1.1, shots: [6, 9], again: 0.14, damage: 8, wild: 0.042 },
    calls: ['mask', 'mask'],
  },
  // The Boss's own gunman: the same gun, held steadier than the Masks hold theirs.
  tommy: {
    life: 84,
    runs: 3.4,
    gun: { aim: 1, shots: [4, 7], again: 0.14, damage: 7, wild: 0.032 },
  },
};

/** The Boss and his gunman wait on their feet, side by side, and hide only when it begins. */
const proud = (kind: RobotKind) => kind === 'boss' || kind === 'tommy';

/** What is left to one whose gun you shot away: it comes with its bare hands. */
export const BARE = { wind: 0.6, high: 0.3, damage: 14 };
/** Come close to one who shoots, and he hits you with the butt of his gun (m). */
export const BUTT = 2.3;
/** How a robot comes at you now, if it does. */
export const rushOf = (r: Robot) => TRAITS[r.kind].rush ?? (broken(r, 'arm') ? BARE : undefined);

/* ── Who and what ──────────────────────────────────────────── */

export type You = {
  pos: Vec2;
  vel: Vec2;
  /** Which way the body faces. */
  yaw: number;
  aim: { yaw: number; pitch: number };
  /** Crouched, because you pressed for it: nothing else brings you down. */
  low: boolean;
  /** The spot you hide at, and which side of it: null in the open. */
  spot: number | null;
  face: 1 | -1;
  /** How far along it you are, and the edge you would lean round. */
  along: number;
  side: -1 | 0 | 1;
  /** 0 hidden, 1 out and shooting. */
  out: number;
  gun: GunId;
  fists: Fists;
  /** What Fire has gathered (combat.ts), and your legs when they slide (roll.ts). */
  charge: Charge;
  legs: OnFoot;
  life: number;
  since: number;
  shots: number;
  fill: number;
  wait: number;
  /** Seconds since you last shot. */
  fired: number;
  /** How long your thumb has pushed away from the stone; and how long it has rested. */
  push: number;
  calm: number;
};

export interface Robot {
  id: number;
  kind: RobotKind;
  pos: Vec2;
  vel: Vec2;
  /** How high its feet are over the ground. */
  up: number;
  yaw: number;
  pitch: number;
  spot: number | null;
  face: 1 | -1;
  side: -1 | 0 | 1;
  out: number;
  /** `stalk`: out in the open, coming at you step by step, and shooting. */
  act: 'wait' | 'hide' | 'aim' | 'stalk' | 'run' | 'leap' | 'reel' | 'down';
  /** The stretch it belongs to, and whether it is one of the daring ones. */
  stage: number;
  bold: boolean;
  /** How it is still sent back by a punch (m/s), and how near it is to staggering. */
  shove: Vec2;
  sore: number;
  t: number;
  hold: number;
  string: number;
  life: number;
  hits: Record<Part, number>;
  hurt: number;
  /** The way the last shot went that hit it, and where. */
  blow: number;
  sting: Part;
  fall: Fall | null;
  /** Whether it has called the others. */
  called: boolean;
  /** Turns it has taken at this spot. */
  turns: number;
  from: Vec2;
  to: Vec2;
}
/** How many shots a part takes before it breaks: the Boss is twice as hard. */
export function lastsOf(kind: RobotKind, p: Part): number {
  if (p === 'heart') return 99;
  if (kind === 'boss') return 4;
  return p === 'head' && kind !== 'boxer' ? 1 : 2;
}
export const broken = (r: Robot, p: Part) => r.hits[p] >= lastsOf(r.kind, p);
/** Whether a part is hit and still on: an arm hangs and crackles, a leg drags. */
export const injured = (r: Robot, p: Part) => !broken(r, p) && r.hits[p] >= lastsOf(r.kind, p) / 2;
/** Whether it is down in the fight, but its body does not know yet. */
export const headless = (r: Robot): boolean => !!r.fall?.lost && r.t < r.fall.lost.until;
/** How long it has been falling (s). */
export const falling = (r: Robot): number => r.t - (r.fall?.lost?.until ?? 0);
/** Whether a part has come off for good: head and arm fly away whole, but the Boxer's head is in his
 * chest. Of the legs one is left. */
export const gone = (r: Robot, p: Part) =>
  broken(r, p) && (p === 'arm' || (p === 'head' && r.kind !== 'boxer'));

/** How one of them goes down: thrown on its back, spun round, onto its face, first to its knees, or
 * headlong off a roof or out of a window. */
export type FallHow = 'back' | 'spin' | 'front' | 'knees' | 'off' | 'board';
/** What a body does that has lost its head, before it falls: it wanders about and feels its way, stands
 * there stiff, whirls round, or feels for the head that is not there. */
export type Lost = 'roams' | 'stiff' | 'whirls' | 'feels';
export const LOST_HEAD: Record<Lost, { time: number; how: FallHow }> = {
  roams: { time: 2.8, how: 'front' },
  stiff: { time: 0.9, how: 'board' },
  whirls: { time: 1.2, how: 'spin' },
  feels: { time: 1.9, how: 'knees' },
};
/** One after the other, so that no two heads in a row come off alike; now and then it is just thrown. */
const HEADS: (Lost | null)[] = ['roams', 'stiff', 'whirls', 'feels', null];
export interface Fall {
  how: FallHow;
  /** Where the middle of its body was, and where it comes to lie. */
  from: V3;
  to: V3;
  /** How long the fall takes until it hits the ground (s). */
  time: number;
  /** Still on its feet without its head, and until when. */
  lost?: { how: Lost; until: number };
}

export interface Bolt {
  id: number;
  at: V3;
  dir: V3;
  left: number;
  by: number;
  harm: number;
}

/** One shot of the long second. */
export interface Choice {
  robot: number;
  part: Part;
  chance: number;
  hit: boolean;
}
export type Second =
  | { mode: 'choose'; robot: number; part: Part; picks: Choice[]; t: number }
  | { mode: 'play'; picks: Choice[]; at: number; t: number; landed: boolean };

export type CoverEvent =
  /** `big`: what you gathered by holding Fire, straight through everybody in its line. */
  | { type: 'shot'; from: V3; to: V3; hit: boolean; big?: true }
  | { type: 'slide' }
  | { type: 'bolt'; id: number; from: V3 }
  | { type: 'chip'; at: V3 }
  | { type: 'hit'; id: number; part: Part; at: V3; broke: boolean; fist?: boolean; big?: true }
  | { type: 'swing' }
  | { type: 'fell'; id: number }
  | { type: 'crash'; id: number; at: V3 }
  | { type: 'hurt'; from: V3 }
  | { type: 'cover' }
  | { type: 'fill' }
  | { type: 'empty' }
  | { type: 'freeze'; on: boolean }
  | { type: 'pick'; n: number }
  | { type: 'stage'; name: string }
  /** You have come as far as this stretch: a place to begin again from. */
  | { type: 'reach'; stage: number }
  /** The iron chest: it hums and glows, opens, and the ray gun is yours. */
  | { type: 'hums' }
  | { type: 'opens' }
  | { type: 'armed' }
  | { type: 'clear' }
  | { type: 'leap'; id: number }
  | { type: 'land'; id: number }
  | { type: 'call'; id: number }
  | { type: 'rise' }
  | { type: 'view' };

/** The iron chest with the ray gun in it: closed, humming once you may know of it, opening, empty. */
export interface Chest {
  state: 'shut' | 'hums' | 'opens' | 'empty';
  t: number;
}

export interface CoverFight {
  you: You;
  chest: Chest;
  robots: Robot[];
  bolts: Bolt[];
  stage: number;
  /** Whether this stage's robots are awake. */
  on: boolean;
  /** Shots the long second has ready, counted up to LONG_SECOND.shots. */
  charge: number;
  second: Second | null;
  over: 'none' | 'lost' | 'won';
  overT: number;
  /** Since the tower is yours (s): the stair is open. -1 before. */
  yours: number;
  events: CoverEvent[];
  rand: () => number;
  next: number;
  /** How many heads have come off: each goes another way. */
  heads: number;
  /** How far beside your shoulder you look from: less on a narrow screen. */
  beside: number;
}

/** What your thumbs say: x to the right, y ahead. */
export interface CoverPad {
  x: number;
  y: number;
  fire: boolean;
}

/* ── The stages ────────────────────────────────────────────── */

export interface CoverStage {
  name: string;
  /** Where you begin it again, and where it wakes. Nothing ever holds you back. */
  from: number;
  wakes: number;
  /** Which robots, at the spots nearest these places: how far up the path, which kind of spot, and
   * whether they are daring. */
  who: [RobotKind, number, Spot['kind'], 'bold'?][];
}
export const COVER_STAGES: CoverStage[] = [
  {
    name: 'The first shack',
    from: 3,
    wakes: 6,
    who: [
      ['mask', 38.5, 'window', 'bold'],
      ['mask', 35, 'low'],
    ],
  },
  {
    name: 'The long bend',
    from: 41,
    wakes: 43,
    who: [
      ['mask', 71, 'low', 'bold'],
      ['hat', 79, 'roof'],
      ['bell', 79, 'door'],
      ['mask', 77, 'low'],
    ],
  },
  {
    name: 'The Boxer’s ledge',
    from: 86,
    wakes: 89,
    who: [
      ['boxer', 126, 'door'],
      ['mask', 115.5, 'low', 'bold'],
      ['hat', 126, 'roof'],
      ['mask', 120, 'low'],
      ['bell', 126, 'window'],
    ],
  },
  {
    name: 'The Boss',
    from: PATH_LONG - 3,
    wakes: PATH_LONG + 6,
    who: [
      ['boss', PATH_LONG + 33.5, 'low'],
      ['hat', PATH_LONG + 43, 'low'],
      ['tommy', PATH_LONG + 36, 'low', 'bold'],
    ],
  },
];

/** The iron chest: beside the path, after the long bend and before the Boxer. `opens` is how near you
 * have to come, `wide` how near you can, `hums` from how far you see it glow, `shows` how long it takes to give it up (s). */
export const CHEST = { s: 84.5, out: -1.7, wide: 0.85, opens: 3.6, hums: 15, shows: 3.6 } as const;
export const chestAt = (): Vec2 => onPath(CHEST.s, CHEST.out);
/** From this stretch on it is in your hands already. */
const ARMED_FROM = 2;
/** One of an earlier stretch that is so far behind you has lost you (m). */
const LOST = 20;

const spotNear = (s: number, kind: Spot['kind']): Spot =>
  GROUND.spots
    .filter((x) => x.kind === kind)
    .reduce((a, b) => (Math.abs(alongAt(b.at) - s) < Math.abs(alongAt(a.at) - s) ? b : a));

function robot(d: CoverFight, kind: RobotKind, spot: Spot, i: number, bold = false): Robot {
  const pos = hideAt(spot, 1);
  return {
    id: d.next++,
    kind,
    pos,
    vel: [0, 0],
    up: spot.y - floorAt(pos),
    yaw: wrap(spot.yaw + Math.PI),
    pitch: 0,
    spot: spot.id,
    face: 1,
    side: proud(kind) ? 0 : spot.sides[0],
    out: proud(kind) ? 1 : 0,
    act: 'wait',
    stage: d.stage,
    bold,
    shove: [0, 0],
    sore: 0,
    t: 0,
    hold: 0.7 + i * 0.9,
    string: 0,
    life: TRAITS[kind].life,
    hits: { head: 0, heart: 0, arm: 0, legs: 0 },
    hurt: 0,
    blow: 0,
    sting: 'heart',
    fall: null,
    called: false,
    turns: 0,
    from: pos,
    to: pos,
  };
}

function enter(d: CoverFight, stage: number) {
  d.stage = stage;
  d.on = false;
  // Whoever still stands behind you comes along.
  const still = d.robots.filter(alive);
  const taken = still.map((o) => o.spot);
  d.robots = [
    ...still,
    ...COVER_STAGES[stage].who.flatMap(([kind, s, at, bold], i) => {
      const spot = spotNear(s, at);
      return taken.includes(spot.id) ? [] : [robot(d, kind, spot, i, !!bold)];
    }),
  ];
}

/** Begins at a stretch; one past the last, with the tower already yours. */
export function newCoverFight(at = 0, rand: () => number = Math.random): CoverFight {
  const won = at >= COVER_STAGES.length;
  const stage = won ? COVER_STAGES.length - 1 : at;
  const armed = stage >= ARMED_FROM;
  const from = COVER_STAGES[stage].from;
  const yaw = wayAt(from);
  const d: CoverFight = {
    you: {
      pos: onPath(from),
      vel: [0, 0],
      yaw,
      aim: { yaw, pitch: 0.05 },
      low: false,
      spot: null,
      face: -1,
      along: 0,
      side: 1,
      out: 0,
      gun: armed ? 'laser' : 'pistol',
      fists: newFists(),
      charge: newCharge(),
      legs: { speed: 0 },
      life: YOU.life,
      since: 99,
      shots: GUNS[armed ? 'laser' : 'pistol'].holds,
      fill: 0,
      wait: 0,
      fired: 99,
      push: 0,
      calm: 0,
    },
    chest: { state: armed ? 'empty' : 'shut', t: 0 },
    robots: [],
    bolts: [],
    stage: 0,
    on: false,
    charge: LONG_SECOND.shots,
    second: null,
    over: 'none',
    overT: 0,
    yours: -1,
    events: [],
    rand,
    next: 1,
    heads: 0,
    beside: 1,
  };
  enter(d, stage);
  if (won) {
    d.robots = [];
    d.yours = 0;
  }
  return d;
}

export const spotOf = (b: { spot: number | null }): Spot | null =>
  b.spot === null ? null : GROUND.spots[b.spot];
export const alive = (r: Robot) => r.act !== 'down';

/* ── Where they are ────────────────────────────────────────── */

/** How much taller than a man of theirs each is, beside you. */
export const TALL: Record<RobotKind, number> = {
  mask: 1.316,
  hat: 1.316,
  bell: 1.3,
  boxer: 1.45,
  boss: 1.55,
  tommy: 1.4,
};
/** Its parts in its own space (x to its left, y up, z ahead) hidden and out, and how big they are. */
type Parts = Record<Part, { hid: V3; out: V3; r: number }>;
const GUNNER: Parts = {
  head: { hid: [0, 0.86, 0.3], out: [-0.1, 1.6, 0.06], r: 0.18 },
  heart: { hid: [0, 0.62, 0.06], out: [-0.06, 1.24, 0], r: 0.24 },
  arm: { hid: [0.18, 0.5, 0.3], out: [0.05, 1.33, 0.46], r: 0.17 },
  legs: { hid: [0, 0.2, 0], out: [0.06, 0.55, 0.12], r: 0.25 },
};
const BODY: Record<RobotKind, Parts> = {
  mask: GUNNER,
  hat: GUNNER,
  // They shoot from the ribs, not from the shoulder.
  boss: {
    head: { hid: [0.1, 0.72, 0.5], out: [-0.05, 1.7, 0.1], r: 0.2 },
    heart: { hid: [0.02, 0.56, 0.1], out: [0, 1.26, 0], r: 0.28 },
    arm: { hid: [0, 0.52, 0.4], out: [-0.25, 1.15, 0.4], r: 0.17 },
    legs: { hid: [0, 0.2, 0], out: [0, 0.52, 0.04], r: 0.27 },
  },
  tommy: {
    head: { hid: [0.09, 0.7, 0.45], out: [-0.05, 1.74, 0.1], r: 0.18 },
    heart: { hid: [0.02, 0.56, 0.08], out: [0, 1.32, 0], r: 0.23 },
    arm: { hid: [0, 0.52, 0.4], out: [-0.18, 1.2, 0.4], r: 0.17 },
    legs: { hid: [0, 0.2, 0], out: [0, 0.55, 0.04], r: 0.25 },
  },
  // His legs are the clay and cable he floats on.
  bell: {
    head: { hid: [0, 0.72, 0.42], out: [0, 1.66, 0.14], r: 0.27 },
    heart: { hid: [0, 0.56, 0.18], out: [0, 1.38, 0.04], r: 0.18 },
    arm: { hid: [0.44, 0.36, 0.3], out: [0.48, 1.08, 0.3], r: 0.19 },
    legs: { hid: [0, 0.32, -0.2], out: [0, 0.92, -0.06], r: 0.17 },
  },
  // The slot he looks out of, and the boiler round it.
  boxer: {
    head: { hid: [0, 0.94, 0.3], out: [0, 1.2, 0.28], r: 0.13 },
    heart: { hid: [0, 0.72, 0.16], out: [0, 0.96, 0.14], r: 0.3 },
    arm: { hid: [-0.3, 0.72, 0.5], out: [-0.3, 1.02, 0.56], r: 0.2 },
    legs: { hid: [0, 0.3, 0], out: [0, 0.42, 0], r: 0.25 },
  },
};

/** Whether it stands up to its full height: it hides folded, and runs and shoots tall. */
export const stands = (r: Robot) =>
  r.act === 'stalk' || r.act === 'run' || r.act === 'leap' || r.act === 'reel' || headless(r)
    ? 1
    : r.out;

/** How much lower it stands with a leg shot off (in its own space). */
export const LOW: Record<RobotKind, number> = {
  mask: 0.42,
  hat: 0.42,
  bell: 0.4,
  boxer: 0.2,
  boss: 0.38,
  tommy: 0.42,
};
/** Behind a sill or on top of a stone it pulls itself up by its arms. */
export const lowOf = (r: Robot) =>
  broken(r, 'legs') ? (r.spot !== null && r.side === 0 && r.act !== 'run' ? 0.08 : LOW[r.kind]) : 0;

/** How high the middle of its body is over its feet, standing, and over the ground, lying. */
export const MID: Record<RobotKind, number> = {
  mask: 0.9,
  hat: 0.9,
  bell: 1.05,
  boxer: 0.66,
  boss: 0.85,
  tommy: 0.94,
};
const LIES: Record<RobotKind, number> = {
  mask: 0.17,
  hat: 0.17,
  bell: 0.24,
  boxer: 0.34,
  boss: 0.3,
  tommy: 0.19,
};
/** On its knees. */
export const KNEELS = 0.5;

/** How far over it lies on the ground (rad), and how far it has tipped, stiff as a board: slowly over its
 * heels, then all at once. */
export const FLAT = 1.5;
export const tips = (u: number) => FLAT * clamp(u) ** 2.4;

/** Where the middle of its body is, also while it falls, bounces and slides. */
export function bodyAt(r: Robot): V3 {
  const k = TALL[r.kind];
  const { fall: f } = r;
  if (!f || headless(r)) {
    const y = alive(r) || f ? r.up + MID[r.kind] * k : LIES[r.kind] * k;
    return [r.pos[0], floorAt(r.pos) + y, r.pos[1]];
  }
  const along = (u: number): Vec2 => [mix(f.from[0], f.to[0], u), mix(f.from[2], f.to[2], u)];
  const t = falling(r);
  if (t >= f.time) {
    // Once more off the ground, and a little way on.
    const b = t - f.time;
    const [x, z] = along(1 + 0.14 * (1 - Math.exp(-5 * b)));
    const hop = 0.2 * Math.abs(Math.sin(b * 8.5)) * Math.exp(-5.5 * b);
    return [x, floorAt([x, z]) + (LIES[r.kind] + hop) * k, z];
  }
  let u = t / f.time;
  if (f.how === 'knees') {
    const down = Math.min(1, u / 0.35);
    const knees = floorAt([f.from[0], f.from[2]]) + KNEELS * k;
    if (u < 0.62) return [f.from[0], mix(f.from[1], knees, down * down), f.from[2]];
    u = (u - 0.62) / 0.38;
    const [x, z] = along(u);
    return [x, mix(knees, f.to[1], u ** 3), z];
  }
  if (f.how === 'board') {
    const a = tips(u);
    const [x, z] = along(Math.sin(a) / Math.sin(FLAT));
    return [x, mix(f.from[1], f.to[1], (1 - Math.cos(a)) / (1 - Math.cos(FLAT))), z];
  }
  const [x, z] = along(1 - (1 - u) ** 1.35);
  const high = f.how === 'front' ? 0.12 : f.how === 'off' ? 0.5 : 0.38;
  return [x, mix(f.from[1], f.to[1], u * u) + high * 4 * u * (1 - u), z];
}

/** How far a shot throws them, by where it hits. */
const THROWS: Record<Part, number> = { head: 1.2, heart: 2.1, arm: 1.3, legs: -0.7 };

/** How it goes down: by what hit it, and where it stands. */
function fallOf(d: CoverFight, r: Robot, part: Part): Fall {
  const k = TALL[r.kind];
  const spot = spotOf(r);
  const big = r.kind === 'boxer' || r.kind === 'boss';
  const lost = r.fall?.lost;
  const from: V3 = lost ? [r.pos[0], floorAt(r.pos) + r.up + MID[r.kind] * k, r.pos[1]] : bodyAt(r);
  const how: FallHow = lost
    ? LOST_HEAD[lost.how].how
    : (spot?.kind === 'roof' || (spot?.kind === 'window' && !big)) && r.act !== 'run'
      ? 'off'
      : big
        ? 'knees'
        : part === 'legs'
          ? 'front'
          : part === 'arm' || r.kind === 'bell' || (part === 'heart' && d.rand() < 0.35)
            ? 'spin'
            : 'back';
  let to: Vec2;
  if (how === 'off' && spot) {
    const edge = hideAt(spot, -1);
    const l = dist(edge, r.pos) || 1;
    to = [edge[0] + ((edge[0] - r.pos[0]) / l) * 1.3, edge[1] + ((edge[1] - r.pos[1]) / l) * 1.3];
  } else {
    // As far as nothing stands in the way of it.
    const far = lost
      ? how === 'spin'
        ? 1
        : 0.8
      : (big ? -0.9 : THROWS[part]) * (d.second ? 1.3 : 1);
    // Without its head it falls the way it went: on its face, or stiff on its back.
    const way = lost ? r.yaw + (how === 'board' ? Math.PI : 0) : r.blow + (far < 0 ? Math.PI : 0);
    const dir: V3 = [Math.sin(way), 0, Math.cos(way)];
    const go = Math.max(0, Math.min(Math.abs(far), reachOf(from, dir, Math.abs(far) + 0.9) - 0.9));
    to = [r.pos[0] + dir[0] * go, r.pos[1] + dir[2] * go];
  }
  to = keepOnWay(to, 0.3);
  const y = floorAt(to) + LIES[r.kind] * k;
  const times: Partial<Record<FallHow, number>> = {
    knees: r.kind === 'boss' ? 1.7 : 1.35,
    front: 0.5,
    board: 0.95,
  };
  const time = times[how] ?? 0.62;
  return {
    how,
    from,
    to: [to[0], y, to[1]],
    time: how === 'off' ? 0.45 + Math.sqrt(Math.max(0, from[1] - y) / 5) : time,
  };
}

export function partAt(r: Robot, part: Part): { at: V3; r: number } {
  const b = BODY[r.kind][part];
  const k = TALL[r.kind];
  if (!alive(r) && !headless(r)) return { at: bodyAt(r), r: b.r * k };
  const u = stands(r);
  const low = lowOf(r) * u * (part === 'legs' ? 0.6 : 1);
  const [x, y, z] = [0, 1, 2].map((i) => (mix(b.hid[i], b.out[i], u) - (i === 1 ? low : 0)) * k);
  const [f, l] = [ahead(r.yaw), leftOf(r.yaw)];
  return {
    at: [r.pos[0] + l[0] * x + f[0] * z, floorAt(r.pos) + r.up + y, r.pos[1] + l[1] * x + f[1] * z],
    r: b.r * k,
  };
}

/** Where you look from: over your shoulder, on the side you would lean to. */
export function eyeOf(d: CoverFight): V3 {
  const { you } = d;
  const spot = spotOf(you);
  const [f, l] = [ahead(you.aim.yaw), leftOf(you.aim.yaw)];
  // The right shoulder, but for an edge on the left.
  const side = spot && you.side === 1 ? 1 : -1;
  const wall = spot?.kind === 'wall';
  const beside = d.beside * side * (wall ? mix(1.15, 0.62, you.out) : mix(0.85, 0.62, you.out));
  const back = mix(spot ? 3.1 : 3.3, 2.5, you.out);
  const up = spot && !wall ? mix(1.6, 1.52, you.out) : you.low && !wall ? 1.3 : 1.78;
  const at: Vec2 = [
    you.pos[0] + l[0] * beside - f[0] * back,
    you.pos[1] + l[1] * beside - f[1] * back,
  ];
  const drop = Math.sin(you.aim.pitch) * back * 0.8;
  const y = floorAt(you.pos) + up - drop;
  const eye: V3 = [at[0], Math.max(y, floorAt(at) + 0.5), at[1]];
  // A shack or a rock behind you: as far back as it lets you, never inside it.
  const head: V3 = [you.pos[0], floorAt(you.pos) + 1.6, you.pos[1]];
  const way: V3 = [eye[0] - head[0], eye[1] - head[1], eye[2] - head[2]];
  const far = Math.hypot(...way);
  const free = reachOf(head, [way[0] / far, way[1] / far, way[2] / far], far + 0.35);
  if (free >= far + 0.35) return eye;
  const k = Math.max(0.3, free - 0.35, free * 0.6) / far;
  return [head[0] + way[0] * k, head[1] + way[1] * k, head[2] + way[2] * k];
}

export const dirOf = (yaw: number, pitch: number): V3 => [
  Math.sin(yaw) * Math.cos(pitch),
  Math.sin(pitch),
  Math.cos(yaw) * Math.cos(pitch),
];

/** The gun's end, near enough: components/cover draws the shot from the real one. */
export function gunOf(you: You): V3 {
  const [f, l] = [ahead(you.aim.yaw), leftOf(you.aim.yaw)];
  const kind = spotOf(you)?.kind;
  const low = sliding(you.legs) ? 0.8 : kind === 'low' ? 1.35 : you.low && !kind ? 1.05 : 1.45;
  return [
    you.pos[0] + f[0] * 0.7 - l[0] * 0.12,
    floorAt(you.pos) + low,
    you.pos[1] + f[1] * 0.7 - l[1] * 0.12,
  ];
}

/** Your own parts, for their bolts. */
function yours(you: You): { at: V3; r: number }[] {
  const y = floorAt(you.pos);
  const spot = spotOf(you);
  const low = sliding(you.legs)
    ? 0.45
    : spot?.kind === 'low'
      ? mix(0.42, 0.74, you.out)
      : you.low && !spot
        ? 0.64
        : 1;
  // Leaning, he is out past the edge by half of himself.
  const l = leftOf(spot ? spot.yaw + (you.face < 0 ? 0 : Math.PI) : you.yaw);
  const lean = spot ? you.side * you.out * 0.45 : 0;
  return [
    [1.62, 0.17],
    [1.2, 0.27],
    [0.7, 0.22],
  ].map(([h, r]) => ({
    at: [you.pos[0] + l[0] * lean, y + h * low, you.pos[1] + l[1] * lean] as V3,
    r,
  }));
}

/* ── Hitting ───────────────────────────────────────────────── */

/** Whether somebody is where the cross points. */
function underCross(d: CoverFight): boolean {
  const { aim } = d.you;
  const eye = eyeOf(d);
  const dir = dirOf(aim.yaw, aim.pitch);
  const start: V3 = [eye[0] + dir[0] * 2.6, eye[1] + dir[1] * 2.6, eye[2] + dir[2] * 2.6];
  return firstOn(d, start, dir, reachOf(start, dir, AIM.reach)) !== null;
}

/** Everybody the big ray goes through, each where it meets him best. */
function allOn(d: CoverFight, a: V3, dir: V3, far: number) {
  const met: { robot: Robot; part: Part }[] = [];
  for (const robot of d.robots) {
    if (!alive(robot) && !headless(robot)) continue;
    let best: { part: Part; off: number } | null = null;
    for (const part of PARTS) {
      if (gone(robot, part)) continue;
      const { at, r } = partAt(robot, part);
      const v: V3 = [at[0] - a[0], at[1] - a[1], at[2] - a[2]];
      const t = v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2];
      if (t < 0 || t > far) continue;
      const off = Math.hypot(v[0] - dir[0] * t, v[1] - dir[1] * t, v[2] - dir[2] * t) - r;
      if (off < Math.min(CHARGE.wide * 0.6, best?.off ?? 9)) best = { part, off };
    }
    if (best) met.push({ robot, part: best.part });
  }
  return met;
}

/** The first part of a robot on a line, before anything stops it. */
function firstOn(d: CoverFight, a: V3, dir: V3, far: number) {
  let best: { robot: Robot; part: Part; t: number } | null = null;
  for (const r of d.robots) {
    if (!alive(r) && !headless(r)) continue;
    for (const part of PARTS) {
      if (gone(r, part)) continue;
      const p = partAt(r, part);
      const t = meetsBall(p.at, p.r, a, dir);
      if (t !== null && t < (best?.t ?? far)) best = { robot: r, part, t };
    }
  }
  return best;
}

/** What hits it: a shot counts as one toward a broken part, one thin line of the laser as less; a fist
 * breaks nothing, but for the blow that ends it. */
interface Blow {
  tears?: number;
  fist?: { shoves: number; stuns: number };
  big?: true;
}
/** This stretch's robots know of you. */
function wake(d: CoverFight) {
  if (d.on || !d.robots.some(alive)) return;
  d.on = true;
  d.events.push({ type: 'stage', name: COVER_STAGES[d.stage].name });
}
const heavy = (r: Robot) => r.kind === 'boxer' || r.kind === 'boss';

export function harm(
  d: CoverFight,
  r: Robot,
  part: Part,
  damage: number,
  at: V3,
  { tears = 1, fist, big }: Blow = {},
) {
  wake(d);
  r.blow = Math.atan2(r.pos[0] - d.you.pos[0], r.pos[1] - d.you.pos[1]);
  r.sting = part;
  if (r.fall?.lost) {
    // It was only still standing: this ends it.
    r.fall.lost.until = r.t;
    dropDead(d, r);
    d.events.push({ type: 'hit', id: r.id, part, at, broke: false, ...(big && { big }) });
    return;
  }
  r.life -= damage * (fist ? 1 : WORTH[part]);
  const was = broken(r, part);
  if (!fist) r.hits[part] += tears;
  // Nobody lives long without his head; but the Boss does not care.
  if (gone(r, 'head') && !heavy(r)) r.life = Math.min(r.life, 0);
  // The last shot takes off whatever it hits.
  if (r.life <= 0) r.hits[part] = Math.max(r.hits[part], lastsOf(r.kind, part));
  const broke = !was && broken(r, part) && part !== 'heart';
  r.hurt = 1;
  d.events.push({
    type: 'hit',
    id: r.id,
    part,
    at,
    broke,
    ...(fist && { fist: true }),
    ...(big && { big }),
  });
  if (r.life <= 0) {
    r.fall = fallOf(d, r, part);
    r.act = 'down';
    r.t = 0;
    r.vel = [0, 0];
    // A head comes off, and the body goes on for a while: not off a roof, or thrown by the big ray.
    if (gone(r, 'head') && !heavy(r) && !big && r.fall.how !== 'off') {
      const how = HEADS[d.heads++ % HEADS.length];
      // On one leg nobody walks about.
      const does = how === 'roams' && broken(r, 'legs') ? 'feels' : how;
      if (does) {
        r.fall.lost = { how: does, until: LOST_HEAD[does].time };
        r.spot = null;
      }
    }
    d.events.push({ type: 'fell', id: r.id });
    d.charge = Math.min(LONG_SECOND.shots, d.charge + 1);
    return;
  }
  call(d, r);
  if (fist) {
    // Up close it is knocked out of whatever it was doing; the big ones only by the last of the row.
    const strong = fist.shoves > 5;
    if (heavy(r) && !strong) return;
    const k = heavy(r) ? 0.35 : 1;
    r.shove = [Math.sin(r.blow) * fist.shoves * k, Math.cos(r.blow) * fist.shoves * k];
    r.spot = null;
    r.act = 'reel';
    r.t = 0;
    r.hold = fist.stuns * (heavy(r) ? 0.8 : 1);
    return;
  }
  r.sore += tears;
  if (r.act === 'leap' || (r.sore < STAGGER && !broke)) return;
  r.sore = 0;
  // It is thrown back, stands up straight again, and ducks; with its rifle gone or its legs shot it
  // takes longer.
  r.act = 'reel';
  r.t = 0;
  r.hold = broke || big ? 0.95 : 0.5;
  if (big && !heavy(r)) {
    r.shove = [Math.sin(r.blow) * CHARGE.shoves, Math.cos(r.blow) * CHARGE.shoves];
    r.spot = null;
  }
}

/** Now the body knows it too. */
function dropDead(d: CoverFight, r: Robot) {
  const lost = r.fall?.lost;
  r.fall = { ...fallOf(d, r, 'head'), ...(lost && { lost }) };
  r.vel = [0, 0];
}

/** Without its head: what is left of it goes about for a moment, and then falls. */
function wander(d: CoverFight, r: Robot, dt: number) {
  const lost = r.fall?.lost;
  if (!lost || dt <= 0) return;
  r.up = toward(r.up, 0, dt * 8);
  if (lost.how === 'whirls') r.yaw = wrap(r.yaw + 15 * dt * Math.min(1, r.t * 5));
  if (lost.how === 'roams') {
    // Here and there, never straight; and whatever it runs into turns it round.
    const was = r.pos;
    const f = ahead(r.yaw);
    // Never into your face: near you it turns away.
    const to: Vec2 = [d.you.pos[0] - was[0], d.you.pos[1] - was[1]];
    const blocked =
      reachOf([was[0], floorAt(was) + 0.8, was[1]], [f[0], 0, f[1]], 1.2) < 1.1 ||
      (Math.hypot(...to) < 11 && to[0] * f[0] + to[1] * f[1] > 0.35 * Math.hypot(...to));
    r.yaw = wrap(r.yaw + dt * (blocked ? 5 : 2.6 * Math.sin(r.t * 3.1 + r.id * 2)));
    const fast = blocked ? 0 : 1.7 * Math.min(1, r.t * 2);
    r.pos = keepOnWay([was[0] + f[0] * fast * dt, was[1] + f[1] * fast * dt], 0.3);
    r.vel = [(r.pos[0] - was[0]) / dt, (r.pos[1] - was[1]) / dt];
  }
  if (r.t >= lost.until) dropDead(d, r);
}

/** With half his life gone he calls, and more of them come running round the tower. */
function call(d: CoverFight, r: Robot) {
  const { calls, life } = TRAITS[r.kind];
  if (!calls || r.called || r.life > life / 2) return;
  r.called = true;
  d.events.push({ type: 'call', id: r.id });
  const taken = d.robots.filter(alive).map((o) => o.spot);
  const free = GROUND.spots.filter(
    (s) => !s.yours && !taken.includes(s.id) && dist(s.at, r.pos) < 18,
  );
  for (const [i, kind] of calls.entries()) {
    const spot = free[i];
    if (!spot) return;
    const o = robot(d, kind, spot, i);
    o.pos = onPath(WAY_LONG - 4, i * 1.6 - 0.8);
    o.up = 0;
    o.act = 'run';
    d.robots.push(o);
  }
}

function shoot(d: CoverFight, big = false) {
  const { you } = d;
  const gun = gunHeld(you);
  you.wait = gun.again;
  you.fired = 0;
  // The big ray is light you gathered: it takes nothing out of the drum.
  if (!big) you.shots--;
  const eye = eyeOf(d);
  let dir = dirOf(you.aim.yaw, you.aim.pitch);
  // A thumb is not a mouse: what you very nearly aim at, you aim at.
  let near = AIM.kind;
  for (const r of d.robots) {
    if (!alive(r)) continue;
    for (const part of PARTS) {
      if (gone(r, part)) continue;
      const p = partAt(r, part);
      const v: V3 = [p.at[0] - eye[0], p.at[1] - eye[1], p.at[2] - eye[2]];
      const far = Math.hypot(...v);
      const to: V3 = [v[0] / far, v[1] / far, v[2] / far];
      const off = Math.acos(clamp(to[0] * dir[0] + to[1] * dir[1] + to[2] * dir[2], -1, 1));
      const over = off - p.r / far;
      if (over < near && over > 0 && clear(eye, p.at)) {
        near = over;
        dir = to;
      }
    }
  }
  // From behind your own shoulder nothing nearer than you is meant.
  const start: V3 = [eye[0] + dir[0] * 2.6, eye[1] + dir[1] * 2.6, eye[2] + dir[2] * 2.6];
  const stop = reachOf(start, dir, AIM.reach);
  if (big) {
    const all = allOn(d, start, dir, stop);
    const end: V3 = [start[0] + dir[0] * stop, start[1] + dir[1] * stop, start[2] + dir[2] * stop];
    d.events.push({ type: 'shot', from: gunOf(you), to: end, hit: all.length > 0, big: true });
    for (const { robot, part } of all)
      harm(d, robot, part, gun.damage * CHARGE.harm, partAt(robot, part).at, {
        tears: CHARGE.tears,
        big: true,
      });
    if (stop < AIM.reach) d.events.push({ type: 'chip', at: end });
    return;
  }
  const met = firstOn(d, start, dir, stop);
  const t = met?.t ?? stop;
  const at: V3 = [start[0] + dir[0] * t, start[1] + dir[1] * t, start[2] + dir[2] * t];
  d.events.push({ type: 'shot', from: gunOf(you), to: at, hit: !!met });
  if (met) harm(d, met.robot, met.part, gun.damage, at, { tears: gun.tears });
  else {
    if (t < AIM.reach) d.events.push({ type: 'chip', at });
    // Close by their heads, it sends them down.
    for (const r of d.robots)
      if (r.act === 'aim' && dist(r.pos, [at[0], at[2]]) < 1.4 && d.rand() < 0.5) duck(d, r);
  }
}

/* ── You ───────────────────────────────────────────────────── */

/** The stone the button would hide you behind, here where you stand: one between you and where you
 * look, or one you stand beside. */
export function coverNear(d: CoverFight, within = HIDES): { spot: Spot; face: 1 | -1 } | null {
  const { you } = d;
  if (onTop(you.pos)) return null;
  let best: { spot: Spot; face: 1 | -1 } | null = null;
  let off = within;
  for (const s of GROUND.spots) {
    if (!hidesYou(s)) continue;
    const [f, l] = [ahead(s.yaw), leftOf(s.yaw)];
    const [dx, dz] = [you.pos[0] - s.at[0], you.pos[1] - s.at[1]];
    const face = Math.cos(you.aim.yaw - s.yaw) > 0 ? -1 : 1;
    const by = dx * l[0] + dz * l[1];
    if ((dx * f[0] + dz * f[1]) * face < 0 && Math.abs(by) < s.half + 0.2) continue;
    const along = clamp(by, -(s.half - 0.35), s.half - 0.35);
    const far = dist(youAt(s, face, along), you.pos);
    if (far < off) {
      off = far;
      best = { spot: s, face };
    }
  }
  return best;
}

/** The button: down, behind the stone beside you if there is one; and up again. */
export const maySlide = (d: CoverFight) =>
  !d.you.low && !onTop(d.you.pos) && Math.hypot(...d.you.vel) >= YOU.slides && !coverNear(d);

export function crouch(d: CoverFight) {
  const { you } = d;
  if (d.second || d.over !== 'none' || onTop(you.pos) || sliding(you.legs)) return;
  const slides = maySlide(d);
  you.low = !you.low;
  you.spot = null;
  you.push = 0;
  if (!you.low) return;
  if (slides) you.legs.speed = Math.hypot(...you.vel);
  if (slides && startSlide(you.legs, Math.atan2(you.vel[0], you.vel[1]), YOU.slides)) {
    d.events.push({ type: 'slide' });
    return;
  }
  const near = coverNear(d);
  if (near) hide(d, near.spot, near.face);
}

function hide(d: CoverFight, s: Spot, face: 1 | -1) {
  const { you } = d;
  const l = leftOf(s.yaw);
  you.spot = s.id;
  you.face = face;
  you.along = clamp(
    (you.pos[0] - s.at[0]) * l[0] + (you.pos[1] - s.at[1]) * l[1],
    -(s.half - 0.35),
    s.half - 0.35,
  );
  you.vel = [0, 0];
  you.push = 0;
  d.events.push({ type: 'cover' });
}

/** The edge you would lean round, as you see it: 1 to your left. */
function edge(you: You, s: Spot): -1 | 0 | 1 {
  const left = you.face < 0 ? 1 : -1;
  // Over the top of theirs you are too short to shoot.
  const end = Math.abs(you.along) > s.half - 0.62 || !s.sides.includes(0) || !s.yours;
  return end ? ((Math.sign(you.along || 1) * left) as 1 | -1) : 0;
}

/** Who is near enough for your fists, the nearest to where you look first. */
export function inReach(d: CoverFight, far: number = REACH.shows): Robot | null {
  const { you } = d;
  let best: Robot | null = null;
  let least = Number.POSITIVE_INFINITY;
  for (const r of d.robots) {
    const gap = dist(r.pos, you.pos);
    if (!alive(r) || gap > far || r.up > 0.9) continue;
    const way = Math.atan2(r.pos[0] - you.pos[0], r.pos[1] - you.pos[1]);
    const off = Math.abs(wrap(way - you.aim.yaw));
    // Beside you or before you; whoever stands on your toes, from any side.
    if (off > REACH.wide && gap > 1.6) continue;
    if (!clear([you.pos[0], floorAt(you.pos) + 1.7, you.pos[1]], bodyTop(r))) continue;
    const k = gap + off * 1.2;
    if (k < least) {
      least = k;
      best = r;
    }
  }
  return best;
}
const bodyTop = (r: Robot): V3 => [r.pos[0], floorAt(r.pos) + r.up + 1.7, r.pos[1]];

/** You strike. Swings at nothing are allowed. */
export function punch(d: CoverFight) {
  const { you } = d;
  if (d.second || d.over !== 'none' || onTop(you.pos) || d.chest.state === 'opens') return;
  if (!throwPunch(you.fists, inReach(d, REACH.finds)?.id ?? null)) return;
  you.spot = null;
  you.low = false;
  dropRoll(you.legs);
  d.events.push({ type: 'swing' });
}

/** Your fists, while one of them flies: you step in to whom it goes for, and it lands or does not. */
function strike(d: CoverFight, dt: number): Vec2 | null {
  const { you } = d;
  const { fists } = you;
  const flew = punching(fists);
  const p = stepFists(fists, dt);
  const him = d.robots.find((r) => r.id === fists.at && alive(r));
  let go: Vec2 | null = null;
  if (flew && him) {
    const gap = dist(him.pos, you.pos);
    const way = Math.atan2(him.pos[0] - you.pos[0], him.pos[1] - you.pos[1]);
    you.yaw = wrap(you.yaw + wrap(way - you.yaw) * (1 - Math.exp(-22 * dt)));
    you.aim.yaw = wrap(you.aim.yaw + wrap(way - you.aim.yaw) * (1 - Math.exp(-7 * dt)));
    const left = gap - REACH.close - WIDE[him.kind];
    const fast = clamp(left / Math.max(dt, 1e-3), -2, REACH.step);
    go = fists.done ? [0, 0] : [Math.sin(way) * fast, Math.cos(way) * fast];
    if (p && gap < REACH.lands + WIDE[him.kind]) {
      const part: Part = p.id === 'hook' && !heavy(him) ? 'head' : 'heart';
      harm(d, him, part, p.damage, partAt(him, part).at, { fist: p });
      // Fists bring the long second back sooner.
      d.charge = Math.min(LONG_SECOND.shots, d.charge + 0.25);
    }
  }
  if (!punching(fists) && fists.asked) {
    fists.asked = false;
    punch(d);
  }
  return flew ? (go ?? [Math.sin(you.yaw) * 1.4, Math.cos(you.yaw) * 1.4]) : null;
}

function stepYou(d: CoverFight, dt: number, pad: CoverPad) {
  const { you } = d;
  const gun = gunHeld(you);
  you.wait -= dt;
  you.fired += dt;
  you.since += dt;
  if (you.since > YOU.rest) you.life = Math.min(YOU.life, you.life + YOU.mend * dt);
  if (you.fill > 0) {
    you.fill -= dt;
    if (you.fill <= 0) you.shots = gun.holds;
  }
  const lunge = strike(d, dt);
  // With the ray gun a tap shoots; held down it gathers, and letting go gives the big ray.
  const { charge } = you;
  const gathers = you.gun === 'pistol';
  if (gathers) stepCharge(charge, pad.fire, dt, charge.held >= CHARGE.full && underCross(d));
  else you.charge = newCharge();
  // A tap that found the drum empty is forgotten; what you gathered waits for you.
  if (you.fill > 0 && !charge.down && charge.owes === 'tap') charge.owes = null;
  const holds = gathers && (charge.owes === 'big' || (charge.down && charge.owes === null));
  const pulls = gathers ? charge.down || charge.owes !== null : pad.fire;
  // Topping it up waits; only an empty drum has to be filled.
  if (pulls && you.shots > 0) you.fill = 0;
  const able = !lunge && !onTop(you.pos) && you.fill <= 0;
  const want = pulls && able && (you.shots > 0 || holds);
  let spot = spotOf(you);
  // With somebody behind you, you turn round where you crouch.
  if (spot && want && Math.abs(wrap(you.aim.yaw - facing(you, spot))) > 1.3) you.spot = spot = null;
  const open = want || (you.fired < 0.4 && !lunge);
  you.out = toward(you.out, open ? 1 : 0, dt * 6.5);
  if (want && you.wait <= 0 && you.out > 0.85) {
    if (!gathers) shoot(d);
    else if (charge.owes) {
      shoot(d, charge.owes === 'big');
      charge.owes = null;
    }
  }
  const rests = you.gun === 'laser' ? 1.6 : 0.9;
  if (you.shots <= 0 && you.fill <= 0 && !holds) {
    you.fill = gun.fill;
    d.events.push({ type: 'fill' });
  } else if (you.out === 0 && you.shots < gun.holds && you.fill <= 0 && you.fired > rests) {
    // With a moment to himself he fills it up.
    you.fill = gun.fill;
    d.events.push({ type: 'fill' });
  }

  // Your thumb goes by where you look, hidden or not.
  const [f, l] = [ahead(you.aim.yaw), leftOf(you.aim.yaw)];
  const thumb = Math.min(1, Math.hypot(pad.x, pad.y));
  const go: Vec2 = [f[0] * pad.y - l[0] * pad.x, f[1] * pad.y - l[1] * pad.x];
  you.calm = thumb > 0.2 ? 0 : you.calm + dt;

  if (spot) {
    const [sf, sl] = [ahead(spot.yaw), leftOf(spot.yaw)];
    const by = go[0] * sl[0] + go[1] * sl[1];
    const off = go[0] * sf[0] + go[1] * sf[1];
    if (you.out < 0.2) you.along += by * YOU.sidle * dt;
    const end = spot.half - 0.3;
    // Off you go, any way you push: away from it, over to the other side, or on past its edge.
    const leaves =
      thumb > 0.4 &&
      (Math.abs(off) > Math.abs(by) || (Math.abs(you.along) > end && by * you.along > 0));
    you.push = leaves ? you.push + dt : 0;
    you.along = clamp(you.along, -end, end);
    you.side = edge(you, spot);
    if (you.push < 0.1) {
      const goal = youAt(spot, you.face, you.along);
      const was = you.pos;
      const far = dist(goal, was);
      const k = Math.min(1 - Math.exp(-14 * dt), (YOU.run * dt) / Math.max(far, 1e-6));
      you.pos = [mix(was[0], goal[0], k), mix(was[1], goal[1], k)];
      you.vel = dt > 0 ? [(you.pos[0] - was[0]) / dt, (you.pos[1] - was[1]) / dt] : [0, 0];
      you.yaw = facing(you, spot);
      return;
    }
    you.spot = null;
    you.push = 0;
  }

  if (!sliding(you.legs)) you.legs.speed = Math.hypot(...you.vel);
  const slide = you.legs.roll?.slide;
  const slid = stepRoll(you.legs, dt);
  let to: Vec2 = [0, 0];
  if (slid && slide !== undefined) {
    const way = stepRound(you.pos, ahead(slide));
    to = [way[0] * slid.speed, way[1] * slid.speed];
    // Out of it you run on, if your thumb says so; else you stay down.
    if (!sliding(you.legs) && thumb > 0.6) you.low = false;
  } else if (lunge) to = lunge;
  else if (thumb > 0.12) {
    // Up there your steps find the gangway by themselves.
    if (onTop(you.pos) && pad.y > 0.4)
      you.aim.yaw = wrap(
        you.aim.yaw + wrap(wayUp(you.pos, 5) - you.aim.yaw) * (1 - Math.exp(-2.5 * dt)),
      );
    const k = Math.hypot(...go) || 1;
    const dir: Vec2 = [go[0] / k, go[1] / k];
    // Stones do not stop you: your steps go round them.
    const way = onTop(you.pos) ? dir : stepRound(you.pos, dir);
    const most = you.low ? YOU.creep : you.out > 0.3 ? YOU.aims : thumb > 0.92 ? YOU.run : YOU.walk;
    to = [way[0] * most * thumb, way[1] * most * thumb];
  }
  const k = 1 - Math.exp(-(lunge || slid ? 30 : 12) * dt);
  you.vel = [mix(you.vel[0], to[0], k), mix(you.vel[1], to[1], k)];
  let step: Vec2 = [you.pos[0] + you.vel[0] * dt, you.pos[1] + you.vel[1] * dt];
  // Nobody walks through anybody.
  for (const r of d.robots) {
    if (!alive(r) || r.up > 0.9 || r.act === 'leap') continue;
    const [gap, least] = [dist(step, r.pos), REACH.close + WIDE[r.kind] - 0.1];
    if (gap >= least || gap < 1e-3) continue;
    const u = least / gap;
    step = [r.pos[0] + (step[0] - r.pos[0]) * u, r.pos[1] + (step[1] - r.pos[1]) * u];
  }
  const box = chestAt();
  const by = dist(step, box);
  if (by < CHEST.wide && by > 1e-3)
    step = [
      box[0] + ((step[0] - box[0]) * CHEST.wide) / by,
      box[1] + ((step[1] - box[1]) * CHEST.wide) / by,
    ];
  you.pos = keepOnWay(step);
  const speed = Math.hypot(...you.vel);
  if (!lunge) {
    const face = you.out > 0.3 || speed < 0.4 ? you.aim.yaw : Math.atan2(you.vel[0], you.vel[1]);
    you.yaw = wrap(you.yaw + wrap(face - you.yaw) * (1 - Math.exp(-12 * dt)));
  }
  // Crouched, with your thumb at rest beside a stone, you lean against it.
  if (!you.low || slid || you.calm < 0.2 || pad.fire || you.out > 0.1) return;
  const near = coverNear(d, 0.9);
  if (near) hide(d, near.spot, near.face);
}
/** Which way your body is turned behind a stone: at it. */
const facing = (you: You, s: Spot) => wrap(s.yaw + (you.face < 0 ? 0 : Math.PI));
/** How wide each of them is, for whoever stands before it (m). */
const WIDE: Record<RobotKind, number> = {
  mask: 0.35,
  hat: 0.35,
  bell: 0.4,
  boxer: 0.6,
  boss: 0.55,
  tommy: 0.35,
};

/* ── They ──────────────────────────────────────────────────── */

function duck(d: CoverFight, r: Robot) {
  r.act = 'hide';
  r.t = 0;
  r.hold = r.spot === null ? 0.3 : r.bold ? 0.5 + d.rand() * 0.6 : 0.9 + d.rand() * 1.1;
}
/** How far the head of one who hides sticks out: the daring ones all the time, the others before they
 * shoot. A hit, or a shot close by, sends it down first. */
function peeks(r: Robot): number {
  if (r.hurt > 0 || r.spot === null) return 0;
  if (r.bold) return r.t > 0.25 ? 0.5 : 0;
  return r.hold - r.t < 0.55 ? 0.34 : 0;
}

/** Another spot of theirs, free, within a run; for one that comes at you, nearer to you. */
function moveTo(d: CoverFight, r: Robot): Spot | null {
  const taken = new Set(d.robots.filter(alive).map((o) => o.spot));
  const here = dist(r.pos, d.you.pos);
  const free = GROUND.spots.filter((s) => {
    if (s.id === d.you.spot || taken.has(s.id)) return false;
    if (s.kind === 'roof' || s.kind === 'window') return false;
    // The ones with guns keep to their own side of the ground between you.
    if (!rushOf(r) && s.yours) return false;
    const off = dist(s.at, r.pos);
    const gap = dist(s.at, d.you.pos);
    if (off < 2 || off > 16 || gap < 4) return false;
    return rushOf(r) ? gap < here - 2 : gap > 11 && gap < 34;
  });
  return free.length ? free[Math.floor(d.rand() * free.length) % free.length] : null;
}

function run(r: Robot, to: Spot | null) {
  r.act = 'run';
  r.t = 0;
  r.turns = 0;
  r.spot = to?.id ?? null;
}

function bolt(d: CoverFight, r: Robot) {
  const from = partAt(r, 'arm').at;
  const { you } = d;
  const kind = spotOf(you)?.kind;
  const y = floorAt(you.pos) + (kind === 'low' ? 0.95 : you.low && !kind ? 0.8 : 1.25);
  // Its ear or its eye gone, it only guesses; and it never quite leads you.
  const wild =
    (broken(r, 'head') ? 0.09 : (TRAITS[r.kind].gun?.wild ?? 0.02)) +
    (injured(r, 'arm') ? 0.035 : 0) +
    (Math.hypot(...you.vel) > 2 ? 0.042 : 0);
  const v: V3 = [you.pos[0] - from[0], y - from[1], you.pos[1] - from[2]];
  const far = Math.hypot(...v);
  const yaw = Math.atan2(v[0], v[2]) + (d.rand() - 0.5) * 2 * wild;
  const pitch = Math.asin(v[1] / far) + (d.rand() - 0.5) * wild;
  const id = d.next++;
  d.bolts.push({
    id,
    at: from,
    dir: dirOf(yaw, pitch),
    left: 70,
    by: r.id,
    harm: TRAITS[r.kind].gun?.damage ?? 0,
  });
  d.events.push({ type: 'bolt', id, from });
}

function stepLeap(d: CoverFight, r: Robot) {
  const { you } = d;
  const { wind, high, damage } = rushOf(r) ?? BARE;
  if (r.t < wind) {
    r.from = [...r.pos];
    r.to = [...you.pos];
    // It cannot see you any more: it jumps at where it thinks you are.
    if (broken(r, 'head')) {
      const a = r.id * 2.4 + r.turns;
      r.to = [r.to[0] + Math.sin(a) * 1.5, r.to[1] + Math.cos(a) * 1.5];
    }
    return;
  }
  const u = Math.min(1, (r.t - wind) / LEAP.time);
  r.pos = [mix(r.from[0], r.to[0], u * 0.86), mix(r.from[1], r.to[1], u * 0.86)];
  r.up = high * 4 * u * (1 - u);
  if (u < 1) return;
  r.up = 0;
  d.events.push({ type: 'land', id: r.id });
  if (dist(r.pos, you.pos) < 1.9) {
    // One arm is half a blow.
    wound(d, damage * (broken(r, 'arm') && TRAITS[r.kind].rush ? 0.5 : 1), partAt(r, 'heart').at);
    you.spot = null;
    const away = Math.atan2(you.pos[0] - r.pos[0], you.pos[1] - r.pos[1]);
    you.vel = [Math.sin(away) * 7, Math.cos(away) * 7];
  }
  r.act = 'reel';
  r.t = 0;
  r.hold = 1.1;
}

function wound(d: CoverFight, damage: number, from: V3) {
  const { you } = d;
  you.life -= damage;
  you.since = 0;
  d.events.push({ type: 'hurt', from });
  if (you.life > 0 || d.over !== 'none') return;
  you.life = 0;
  d.over = 'lost';
  d.overT = 0;
}

function stepRobot(d: CoverFight, r: Robot, dt: number) {
  const { you } = d;
  const [stood, fell] = [headless(r), falling(r)];
  r.t += dt;
  r.hurt = Math.max(0, r.hurt - dt * 3);
  if (r.act === 'down') {
    if (stood) wander(d, r, dt);
    const f = r.fall;
    const t = falling(r);
    if (f && t >= f.time && fell < f.time)
      d.events.push({
        type: 'crash',
        id: r.id,
        at: [f.to[0], floorAt([f.to[0], f.to[2]]), f.to[2]],
      });
    return;
  }
  const face = Math.atan2(you.pos[0] - r.pos[0], you.pos[1] - r.pos[1]);
  const spot = spotOf(r);
  const gap = dist(r.pos, you.pos);
  const lame = broken(r, 'legs');
  const { gun } = TRAITS[r.kind];
  const rush = rushOf(r);
  /** From how near it jumps: with a bad leg it has to be beside you. */
  const near = lame ? 2.6 : LEAP.from;
  const armed = !!gun && !broken(r, 'arm');
  const was = r.pos;
  let out = 0;
  // The Boss does not hide from somebody who only comes through the gate.
  if (r.act === 'wait' && proud(r.kind)) out = 1;
  // It slides back from a punch, and comes to rest.
  if (Math.hypot(...r.shove) > 0.05) {
    r.pos = keepOnWay([r.pos[0] + r.shove[0] * dt, r.pos[1] + r.shove[1] * dt], 0.3);
    const k = Math.exp(-6 * dt);
    r.shove = [r.shove[0] * k, r.shove[1] * k];
    r.up = toward(r.up, 0, dt * 8);
  }
  if (r.act === 'wait' && d.on && r.t > 0) {
    r.hold -= dt;
    if (r.hold <= 0) duck(d, r);
  } else if (r.act === 'hide') {
    out = peeks(r);
    if (gun && gap < BUTT && r.up < 0.6 && d.over === 'none' && r.t > 0.35) {
      r.act = 'leap';
      d.events.push({ type: 'leap', id: r.id });
      r.t = 0;
    } else if (r.t >= r.hold && d.over === 'none') {
      const busy = d.robots.filter((o) => o.act === 'aim' || o.act === 'stalk').length;
      const most = d.stage === 0 ? 2 : 3;
      const climbs = spot?.kind === 'roof' || spot?.kind === 'window';
      const next = r.turns >= 2 || !armed ? moveTo(d, r) : null;
      if (!armed) {
        if (gap < near) {
          r.act = 'leap';
          d.events.push({ type: 'leap', id: r.id });
          r.t = 0;
        } else if (!lame && next) run(r, next);
        else if (rush) run(r, null);
        else r.hold += 1;
      } else if (next && !lame && !climbs) run(r, next);
      else if (busy < most) {
        // Out into the open: the daring ones now and then, and whoever has you behind his stone.
        const open = !climbs && !lame && (flanked(d, r) || (r.bold && gap > 8 && d.rand() < 0.45));
        r.act = open ? 'stalk' : 'aim';
        if (open) r.spot = null;
        r.t = 0;
        r.turns++;
        const [few, many] = gun.shots;
        r.string = few + Math.floor(d.rand() * (many - few + 0.99));
        if (open) return;
        r.side = spot
          ? spot.sides[Math.floor(d.rand() * spot.sides.length) % spot.sides.length]
          : 0;
        // It cannot rise over the stone on one leg: it crawls out beside it.
        if (lame && spot?.kind === 'low') r.side = spot.sides.find((o) => o !== 0) ?? 0;
      } else r.hold += 0.4;
    }
  } else if ((r.act === 'aim' || r.act === 'stalk') && gun) {
    out = 1;
    if (r.act === 'stalk') {
      // Step by step toward you, a little to one side and to the other.
      const near = gap > 9 ? 1.5 : gap < 5 ? -1 : 0;
      const by = Math.sin(r.t * 1.3 + r.id) * 0.8;
      const [f, l] = [ahead(face), leftOf(face)];
      r.pos = keepOnWay(
        [r.pos[0] + (f[0] * near + l[0] * by) * dt, r.pos[1] + (f[1] * near + l[1] * by) * dt],
        0.3,
      );
      r.up = toward(r.up, 0, dt * 8);
    }
    const time = gun.aim * (d.stage === 0 ? 1.25 : 1);
    if (r.t >= time) {
      bolt(d, r);
      if (--r.string > 0) r.t = time - gun.again;
      else if (r.act === 'stalk') {
        const next = moveTo(d, r);
        if (next) run(r, next);
        else duck(d, r);
      } else duck(d, r);
    }
  } else if (r.act === 'reel') {
    // Between your chosen shots it stands up straight again, and has no time to duck.
    if (d.second) out = r.out;
    else if (r.t >= r.hold) {
      if (r.spot === null && rush) run(r, null);
      else duck(d, r);
    }
  } else if (r.act === 'leap') stepLeap(d, r);
  else if (r.act === 'run') {
    const to = spot ? hideAt(spot, 1) : you.pos;
    const off = dist(to, r.pos);
    const speed = TRAITS[r.kind].runs * (lame ? 0.4 : injured(r, 'legs') ? 0.65 : 1);
    if (spot && off < 0.3) duck(d, r);
    else if (rush && gap < near - (lame ? 0 : 1)) {
      r.act = 'leap';
      d.events.push({ type: 'leap', id: r.id });
      r.t = 0;
    } else {
      const by = roundTo(r.pos, to);
      const l = dist(by, r.pos) || 1;
      const k = Math.min(1, (speed * dt) / l);
      r.pos = keepOnWay([mix(r.pos[0], by[0], k), mix(r.pos[1], by[1], k)], 0.3);
      r.up = toward(r.up, 0, dt * 8);
    }
  }
  r.out = toward(r.out, out, dt * (out ? 3.4 : 5));
  if (spot && r.act !== 'run' && r.act !== 'leap') {
    // At its spot: out round the edge of it, or up.
    const lean = r.side * r.out * (spot.half + 0.5);
    const goal = hideAt(spot, 1, lean);
    const k = 1 - Math.exp(-12 * dt);
    r.pos = [mix(r.pos[0], goal[0], k), mix(r.pos[1], goal[1], k)];
    r.up = spot.y - floorAt(r.pos);
  }
  r.vel = dt > 0 ? [(r.pos[0] - was[0]) / dt, (r.pos[1] - was[1]) / dt] : [0, 0];
  const look =
    r.act === 'run' && Math.hypot(...r.vel) > 0.1 ? Math.atan2(r.vel[0], r.vel[1]) : face;
  if (r.act !== 'reel') r.yaw = wrap(r.yaw + wrap(look - r.yaw) * (1 - Math.exp(-9 * dt)));
  const rise = floorAt(you.pos) + 1.1 - (floorAt(r.pos) + r.up + 1.75);
  r.pitch = Math.atan2(rise, gap);
}

/** You stand on its side of the stone it hides behind. */
function flanked(d: CoverFight, r: Robot): boolean {
  const s = spotOf(r);
  if (!s) return true;
  const f = ahead(s.yaw);
  return (d.you.pos[0] - s.at[0]) * f[0] + (d.you.pos[1] - s.at[1]) * f[1] > s.deep;
}

function stepBolts(d: CoverFight, dt: number) {
  for (const b of d.bolts) {
    const go = Math.min(b.left, BOLT.fast * dt);
    const stop = reachOf(b.at, b.dir, go);
    let met = false;
    if (d.over === 'none')
      for (const p of yours(d.you)) {
        const t = meetsBall(p.at, p.r + BOLT.r, b.at, b.dir);
        if (t !== null && t <= stop) met = true;
      }
    if (met) {
      wound(d, b.harm, b.at);
      b.left = 0;
      continue;
    }
    b.at = [b.at[0] + b.dir[0] * stop, b.at[1] + b.dir[1] * stop, b.at[2] + b.dir[2] * stop];
    b.left = stop < go ? 0 : b.left - go;
    if (stop < go) d.events.push({ type: 'chip', at: b.at });
  }
  d.bolts = d.bolts.filter((b) => b.left > 0);
}

/* ── The long second ───────────────────────────────────────── */

/** How much of a part your gun sees past whatever is between, 0 to 1. */
export function seenOf(d: CoverFight, r: Robot, part: Part): number {
  if (gone(r, part)) return 0;
  const eye = eyeOf(d);
  const p = partAt(r, part);
  const yaw = Math.atan2(p.at[0] - eye[0], p.at[2] - eye[2]);
  const l = leftOf(yaw);
  let n = 0;
  const from: V3 = [
    eye[0] + Math.sin(yaw) * 2.6,
    eye[1] +
      ((p.at[1] - eye[1]) * 2.6) / Math.max(3, Math.hypot(p.at[0] - eye[0], p.at[2] - eye[2])),
    eye[2] + Math.cos(yaw) * 2.6,
  ];
  for (const [u, v] of [
    [0, 0],
    [0.7, 0],
    [-0.7, 0],
    [0, 0.75],
    [0, -0.75],
  ])
    if (clear(from, [p.at[0] + l[0] * u * p.r, p.at[1] + v * p.r, p.at[2] + l[1] * u * p.r])) n++;
  return n / 5;
}

/** The chance a chosen shot lands: how much of it you see, how big and how far it is, and whether it
 * is running. In whole hundredths, never quite certain. */
export function chanceOf(d: CoverFight, r: Robot, part: Part): number {
  const seen = seenOf(d, r, part);
  if (seen === 0) return 0;
  const p = partAt(r, part);
  const eye = eyeOf(d);
  const far = Math.hypot(p.at[0] - eye[0], p.at[1] - eye[1], p.at[2] - eye[2]);
  const big = 1 / (1 + (far / (p.r * 150)) ** 2);
  const still = Math.hypot(...r.vel) > 1.5 ? 0.72 : 1;
  return Math.round(clamp(big * still * (0.3 + 0.7 * seen), 0.04, 0.95) * 100) / 100;
}

/** Those who show something of themselves to shoot at, from the left of what you see to the right. */
export function targets(d: CoverFight): Robot[] {
  const eye = eyeOf(d);
  const off = (r: Robot) => wrap(Math.atan2(r.pos[0] - eye[0], r.pos[1] - eye[2]) - d.you.aim.yaw);
  return d.robots
    .filter(
      (r) =>
        alive(r) &&
        dist(r.pos, d.you.pos) < 60 &&
        Math.abs(off(r)) < 1.3 &&
        PARTS.some((p) => seenOf(d, r, p) > 0),
    )
    .sort((a, b) => off(b) - off(a));
}

export const canFreeze = (d: CoverFight) =>
  d.second === null &&
  d.over === 'none' &&
  d.charge >= 1 &&
  d.chest.state !== 'opens' &&
  targets(d).some((r) => r.act !== 'wait');

/** Everything stands still. False when it cannot be. */
export function freeze(d: CoverFight): boolean {
  if (!canFreeze(d)) return false;
  // The one you look at, unless another shows more of itself.
  const all = targets(d);
  const best = all
    .map((r) => {
      const off = Math.atan2(r.pos[0] - d.you.pos[0], r.pos[1] - d.you.pos[1]) - d.you.aim.yaw;
      return { r, k: Math.max(...PARTS.map((p) => chanceOf(d, r, p))) - Math.abs(wrap(off)) * 0.8 };
    })
    .reduce((a, b) => (b.k > a.k ? b : a)).r;
  d.second = { mode: 'choose', robot: best.id, part: bestPart(d, best), picks: [], t: 0 };
  d.you.charge = newCharge();
  d.events.push({ type: 'freeze', on: true });
  return true;
}
const bestPart = (d: CoverFight, r: Robot): Part =>
  PARTS.reduce((a, b) => (chanceOf(d, r, b) > chanceOf(d, r, a) + 0.12 ? b : a), 'heart' as Part);

/** Another of them: 1 the next to the right, -1 to the left. */
export function lookAt(d: CoverFight, way: 1 | -1) {
  const s = d.second;
  if (s?.mode !== 'choose') return;
  const all = targets(d);
  const i = all.findIndex((r) => r.id === s.robot);
  const next = all[(i + way + all.length) % all.length];
  if (!next) return;
  s.robot = next.id;
  s.part = bestPart(d, next);
}

export const shotsReady = (d: CoverFight) =>
  Math.floor(d.charge + 1e-6) - (d.second?.mode === 'choose' ? d.second.picks.length : 0);

/** One shot at this part of the one you look at. */
export function pick(d: CoverFight, part: Part): boolean {
  const s = d.second;
  if (s?.mode !== 'choose' || shotsReady(d) < 1) return false;
  const r = d.robots.find((o) => o.id === s.robot);
  if (!r) return false;
  const chance = chanceOf(d, r, part);
  if (chance <= 0) return false;
  s.part = part;
  s.picks.push({ robot: r.id, part, chance, hit: false });
  d.events.push({ type: 'pick', n: s.picks.length });
  return true;
}
/** Takes the last one back; with none left, time goes on. */
export function unpick(d: CoverFight) {
  if (d.second?.mode !== 'choose') return;
  if (d.second.picks.pop()) return;
  d.second = null;
  d.events.push({ type: 'freeze', on: false });
}
/** The shots go off, one after the other. */
export function letGo(d: CoverFight): boolean {
  const s = d.second;
  if (s?.mode !== 'choose' || !s.picks.length) return false;
  d.charge -= s.picks.length;
  for (const p of s.picks) p.hit = d.rand() < p.chance;
  d.second = { mode: 'play', picks: s.picks, at: 0, t: 0, landed: false };
  return true;
}

/** How slowly the world goes on while a shot of it plays. */
export const SLOW = 0.07;

/** When the shot that plays now leaves the gun: the first takes a breath longer. */
export const leaves = (s: { at: number }) => (s.at ? LONG_SECOND.next : LONG_SECOND.first);

/** How far before him the picture stops, when the shot has landed (m). */
export const STAYS = 3.1;
/**
 * Where a shot of the long second is seen from: always the one line from over your shoulder to what you
 * aim at. It waits there while the shot leaves, goes after it, and stops before him. `u`: how far the
 * shot has flown, 0 to 1.
 */
export function behindShot(eye: V3, target: V3, u: number): V3 {
  const way: V3 = [target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]];
  const far = Math.hypot(...way) || 1;
  const x = clamp((u - 0.08) / 0.92);
  const k = (Math.max(0, far - STAYS) / far) * x * x * (3 - 2 * x);
  return [eye[0] + way[0] * k, eye[1] + way[1] * k, eye[2] + way[2] * k];
}

/** How long you stay with the one that was hit: until it lies on the ground. */
const afterOf = (r: Robot) =>
  r.fall
    ? STOP.time + (Math.min(1.3, (r.fall.lost?.until ?? 0) + r.fall.time) + 0.45) / FALLS
    : LONG_SECOND.after;
/** When a chosen shot lands, everything holds its breath. */
const STOP = { time: 0.11, pace: 0.03 };
const FALLS = 0.5;

/** How fast time goes for one of them: 1, but in the long second. */
export function paceOf(d: CoverFight, r: Robot): number {
  const s = d.second;
  if (!s) return 1;
  if (s.mode === 'choose') return 0;
  const since = s.t - leaves(s) - LONG_SECOND.fly;
  if (r.act !== 'reel' && alive(r)) return SLOW;
  return s.landed && since < STOP.time ? STOP.pace : FALLS;
}

function stepSecond(d: CoverFight, s: Second, dt: number) {
  const before = s.t;
  s.t += dt;
  if (s.mode !== 'play') return;
  const { you } = d;
  const p = s.picks[s.at];
  const r = d.robots.find((o) => o.id === p.robot);
  if (!r) return;
  you.out = toward(you.out, 1, dt * 4);
  const go = leaves(s);
  const target = partAt(r, p.part).at;
  const eye = eyeOf(d);
  const yaw = Math.atan2(target[0] - eye[0], target[2] - eye[2]);
  you.aim.yaw = wrap(you.aim.yaw + wrap(yaw - you.aim.yaw) * (1 - Math.exp(-9 * dt)));
  const rise = target[1] - eye[1];
  you.aim.pitch = mix(
    you.aim.pitch,
    Math.atan2(rise, Math.hypot(target[0] - eye[0], target[2] - eye[2])),
    1 - Math.exp(-9 * dt),
  );
  if (before < go && s.t >= go) {
    you.fired = 0;
    const miss = missOf(p, target);
    d.events.push({ type: 'shot', from: gunOf(you), to: p.hit ? target : miss, hit: p.hit });
  }
  if (!s.landed && s.t >= go + LONG_SECOND.fly) {
    s.landed = true;
    if (p.hit) harm(d, r, p.part, GUNS.pistol.damage * 1.35, target);
    else d.events.push({ type: 'chip', at: missOf(p, target) });
  }
  if (s.t < go + LONG_SECOND.fly + afterOf(r)) return;
  // What was meant for one that has fallen comes back to you.
  do s.at++;
  while (s.at < s.picks.length && spent(d, s.picks[s.at]));
  s.t = 0;
  s.landed = false;
  if (s.at >= s.picks.length) {
    d.second = null;
    d.events.push({ type: 'freeze', on: false });
  }
}
function spent(d: CoverFight, p: Choice): boolean {
  const r = d.robots.find((o) => o.id === p.robot);
  if (r && alive(r)) return false;
  d.charge = Math.min(LONG_SECOND.shots, d.charge + 1);
  return true;
}
/** Where a chosen shot goes by. */
export const missOf = (p: Choice, at: V3): V3 => {
  const side = p.part === 'head' ? 0.2 : 0.55;
  return [at[0] + side, at[1] + (p.part === 'legs' ? -0.1 : 0.42), at[2] - side];
};

/* ── A step of it ──────────────────────────────────────────── */

/** Your head turns; it holds still while time does. */
export function turnHead(d: CoverFight, yaw: number, pitch: number) {
  if (d.second) return;
  const { aim } = d.you;
  aim.yaw = wrap(aim.yaw + yaw);
  aim.pitch = clamp(aim.pitch + pitch, -0.55, 0.8);
}

/** When you look up at the dish after the last of them fell, and until when (s). */
export const WAKES = { from: 0.9, till: 8.4 };

/** The tower is yours: up its stair, and out to where all of Mars is. */
function toTheTop(d: CoverFight, dt: number) {
  const { you } = d;
  d.yours += dt;
  if (onTop(you.pos)) {
    if (dist(you.pos, VIEW) > 1.4) return;
    d.over = 'won';
    d.overT = 0;
    you.vel = [0, 0];
    d.events.push({ type: 'view' });
  } else if (alongAt(you.pos) > WAY_LONG - 2.5) {
    // The next thing you see is the sky.
    you.pos = [...HATCH];
    you.vel = [0, 0];
    you.spot = null;
    you.low = false;
    you.yaw = wayUp(HATCH, 5);
    you.aim = { yaw: you.yaw, pitch: 0 };
    d.events.push({ type: 'rise' });
  }
}

/** One step of `dt` seconds, at most a twentieth. */
export function stepCover(d: CoverFight, dt: number, pad: CoverPad) {
  d.events = [];
  if (d.over !== 'none') d.overT += dt;
  if (d.second) {
    const { mode } = d.second;
    stepSecond(d, d.second, dt);
    if (mode === 'choose') return;
    for (const r of d.robots) stepRobot(d, r, dt * paceOf(d, r));
    stepBolts(d, dt * SLOW);
    return;
  }
  if (stepChest(d, dt)) return;
  // While the dish wakes and you look up at it, you stand still.
  const watching = d.yours > WAKES.from && d.yours < WAKES.till;
  if (d.over === 'none') stepYou(d, dt, watching ? { x: 0, y: 0, fire: false } : pad);
  for (const r of d.robots) stepRobot(d, r, dt);
  stepBolts(d, dt);
  if (d.over !== 'none') return;
  d.charge = Math.min(LONG_SECOND.shots, d.charge + dt / LONG_SECOND.back);
  if (d.yours >= 0) {
    toTheTop(d, dt);
    return;
  }
  const stage = COVER_STAGES[d.stage];
  const s = alongAt(d.you.pos);
  if (s > stage.wakes) wake(d);
  if (d.on && !d.robots.some(alive)) {
    d.on = false;
    d.events.push({ type: 'clear' });
    if (d.stage === COVER_STAGES.length - 1) d.yours = 0;
  }
  // Those you ran past lose you, and nothing keeps you from the next ones.
  d.robots = d.robots.filter((r) => r.stage === d.stage || !alive(r) || s - alongAt(r.pos) < LOST);
  if (COVER_STAGES[d.stage + 1] && s > COVER_STAGES[d.stage + 1].from) {
    enter(d, d.stage + 1);
    d.events.push({ type: 'reach', stage: d.stage });
  }
}

/** The iron chest. True while it gives up the ray gun: then everybody holds still, and you watch. */
function stepChest(d: CoverFight, dt: number): boolean {
  const { chest, you } = d;
  if (chest.state === 'empty' || d.over !== 'none') return false;
  const gap = dist(you.pos, chestAt());
  const enter = (state: Chest['state']) => {
    chest.state = state;
    chest.t = 0;
  };
  chest.t += dt;
  if (chest.state === 'shut') {
    // You see it glow once its guards are down, or when you come near all the same.
    const guarded = d.stage < 1 || d.robots.some((r) => alive(r) && r.stage === 1);
    if ((guarded || gap > 60) && gap > CHEST.hums) return false;
    enter('hums');
    d.events.push({ type: 'hums' });
  } else if (chest.state === 'hums') {
    if (gap > CHEST.opens) return false;
    enter('opens');
    Object.assign(you, {
      vel: [0, 0],
      spot: null,
      low: false,
      out: 0,
      fists: newFists(),
      charge: newCharge(),
      legs: { speed: 0 },
    });
    d.bolts = [];
    d.events.push({ type: 'opens' });
  } else {
    const at = chestAt();
    const way = Math.atan2(at[0] - you.pos[0], at[1] - you.pos[1]);
    const k = 1 - Math.exp(-6 * dt);
    you.yaw = wrap(you.yaw + wrap(way - you.yaw) * k);
    if (chest.t < CHEST.shows) return true;
    enter('empty');
    you.gun = 'laser';
    you.shots = GUNS.laser.holds;
    you.fill = 0;
    you.wait = 0.2;
    you.aim = { yaw: wayAt(alongAt(you.pos) + 3), pitch: 0.03 };
    d.events.push({ type: 'armed' });
  }
  return chest.state === 'opens';
}

/** Up again, where this stage began. */
export function againFrom(d: CoverFight): CoverFight {
  return { ...newCoverFight(d.stage, d.rand), beside: d.beside };
}
