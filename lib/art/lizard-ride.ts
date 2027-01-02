/**
 * Riding the robot lizard over the dunes of Mars (docs/specs/drive-lizard.md). Pure rules: no
 * three.js. You steer with one hand and shoot with the other, so the gun finds its own way to a crab
 * anywhere round you while the lizard keeps running where you point it. The crabs, the guns and
 * their numbers are the mothership's (space-crabs.ts); here they dig themselves out of the sand.
 */

import {
  REACH as ARM,
  CHARGE,
  type Charge,
  type Fists,
  HUSH,
  newCharge,
  newFists,
  type Punch,
  punching,
  stepCharge,
  stepFists,
  throwPunch,
  WEIGHT,
} from './combat';
import { crabYaw, goldGo } from './crab-gait';
import { settle, withCones } from './foothold';
import { PLAN, REST, spineAt, strideAt } from './lizard';
import { brokeStride, type OnFoot, paceOf } from './on-foot';
import {
  DOWN_TIME,
  newRaider,
  RAIDER_BITE,
  RAIDERS,
  type RaiderKind,
  type RaiderMind,
  type RaiderWhat,
  stepRaider,
} from './raiders';
import { type Cut, nextWeapon, SABER, type Weapon } from './ride-saber';
import { SLIDE, sliding, startRoll, startSlide, stepRoll } from './roll';
import {
  denFor,
  densOf,
  FIRST_DEN,
  NEXT_DEN,
  newScorpion,
  type Prey,
  type Scorpion,
  type ScorpionWhat,
  stepScorpion,
  stuck,
  UNDER,
} from './scorpion';
import { aheadOf, HELP, KEEPS_ON, lookAlong, lookToward, type Sight, under, wayOn } from './sight';
import { boostSnail, newSnail, SNAIL, snailSeat, stepSnail, takeSnailEvents } from './snail';
import {
  BACK_TIME,
  CRABS,
  type Crab,
  type CrabEvent,
  type CrabKind,
  type CrabSpec,
  type CrabState,
  GUNS,
  type GunBolt,
  type GunId,
  POP_TIME,
  SNAP_AT,
  SNAP_TIME,
  type Vec3,
  waveOf,
} from './space-crabs';
import {
  type Boss,
  type BossWhat,
  guarded,
  type Hands,
  isBossWave,
  LOBSTER,
  startHunt,
  stepBoss,
  watching,
} from './tantrum-boss';
import { newHerd, stepHerd, type Wild } from './wild-mounts';

export type Vec2 = [number, number];

/** The ground you ride on. */
export interface Land {
  /** The sand's height at a place. */
  floor(x: number, z: number): number;
  /** Where something `r` wide really ends up: out of the rocks, and inside the open dunes. `y` is how
   * high it is, for what it may pass over. */
  hold(p: Vec2, r: number, y?: number): Vec2;
  /** Whether it is sand there, that can be dug in, and not rock. Left out, it is all sand. */
  sand?(x: number, z: number): boolean;
  /** The rock overhead, where there is any: endless under the open sky. Left out, it is all sky. */
  roof?(x: number, z: number): number;
  /** Whether it is water or another liquid there: no sand flies up from it. Left out, it is dry. */
  wet?(x: number, z: number): boolean;
}

export const RUN = 26;
/**
 * The superboost, to travel: it springs, opens its wings and glides ahead `high` metres over the
 * sand at `speed`, for `time` seconds. Then it comes down, runs on by itself for `rest` seconds, and
 * can go again. Opened as it falls out of a leap, the first beat carries it up at `catch`.
 */
export const GLIDE = {
  speed: 60,
  pull: 34,
  up: 16,
  high: 9,
  time: 4.5,
  sink: 7,
  rest: 1,
  catch: 7,
};
export const BACK_UP = 3.5;
const PICK_UP = 13;
const BRAKE = 20;
/** Radians a second it turns, at a walk and flat out. */
const TURN = { slow: 1.7, fast: 0.95, glide: 0.8, swerve: 2 };
export const LEAP = 11.5;
/** Held down, Leap gathers this much more spring, in this many seconds. */
export const GATHER = { more: 0.75, time: 0.8 };
/** The ground may fall away this far in a step before the lizard is flying (m). */
const BRINK = 1.3;
export const FALL = 21;
export const WALK = 6.5;
/** On foot with nobody near to fight, you work up to a sprint. */
export const SPRINT_ON_FOOT = 11;
/** Nearer than this, somebody to fight keeps you at a walk (m). */
const WARY = 45;
const WALK_TURN = 2.6;
/** So near to where you look you run ahead, and slide; else you roll (radians). */
const AHEAD = 0.9;
/** From the shoulders back to where you sit, and up from the sand to your gun. */
export const SEAT = { back: 1.55, gun: 4 };
/** How near its side you stand to climb on, and how slow it goes to let you off. */
export const REACH = 5.5;
export const HOP_OFF = 5;
/** From one mount to another: how near their saddles are, how long you fly, how high over both. */
export const JUMP = { reach: 10, drop: 14, time: 0.75, high: 3.2, settle: 1 };
/** The lizard's saddle over its feet. */
const SADDLE = 2.9;
/** Left this far behind by you on another mount, the lizard opens its wings to catch up. */
const BEHIND = 60;
/** It follows you when you walk further off than this, and stops this near. */
export const FOLLOW = { far: 16, near: 6 };

export const RANGE = 90;
/** Bolts fly faster out here, or a running lizard would catch them up. */
const BOLT = GUNS.machine.speed + RUN;
/** The gun hand reaches this far round from straight ahead, either way (radians). */
export const SWING = 2.2;
export const FIRST_WAIT = 7;
export const NEXT_WAIT = 14;
export const MAX_OUT = 6;
const DIG_GAP = 0.45;
/** How deep a crab starts under the sand, and how fast it comes up. */
export const DEEP = 2.8;
const DIG_SPEED = 6.5;
/** Out here crabs run faster than in the hangar. */
const HASTE = 1.7;
/** Left this far behind, a crab digs in again and comes up ahead. */
export const LOST = 130;
/** From this speed the lizard runs a small crab over. */
export const TRAMPLE = 10;

/** Up on its back legs it walks, and turns quicker than on four. */
export const UPRIGHT = { run: 10, turn: 2.4, time: 0.55 };
/** Its front claws, when it stands up: one swipe after the other, each landing `at` of the way in. */
export const CLAW = { time: 0.4, at: 0.45, reach: 6.2, wide: 1.25, damage: 3, kick: 13 };
/** What it spits when you tell it to, on a button of its own: seconds between, on four feet and on two,
 * and what a ball does to every crab within `blast` metres of where it bursts. */
export const SPIT = {
  every: { four: 2.4, two: 1.4 },
  speed: 46,
  range: 80,
  blast: 5.5,
  damage: 9,
  kick: 11,
};
/** A kickflip: the lizard rolls once right round under you, in this long. */
export const FLIP = { time: 0.7, up: 8 };
/** From the end of its neck out to its mouth (m). */
const SNOUT = 1.5;

/* ── What comes at you ─────────────────────────────────────── */

/** The crabs, the scorpions (scorpion.ts), and in the Lizard Rider game the termites too, with the
 * mounds they pour out of, and Emperor Tantrum with his lobster (tantrum-boss.ts). */
export type FoeKind =
  | CrabKind
  | 'mason'
  | 'warden'
  | 'nest'
  | 'scorpion'
  | 'lobster'
  | 'emperor'
  // The lizard men of the desert, and their chief whom nothing hurts: only in the story.
  | 'lizardman'
  | 'chief'
  // The Scavengers of the toll road and the Red Lamp Station (raiders.ts): only in the story too.
  | RaiderKind;
export const FOES: Record<FoeKind, CrabSpec> = {
  ...CRABS,
  mason: { hp: 4, speed: 5.6, r: 1.5, mid: 1.4, reach: 3.2, shove: 2.5 },
  warden: { hp: 16, speed: 3.8, r: 2, mid: 1.9, reach: 4.2, shove: 5 },
  nest: { hp: 45, speed: 0, r: 4.6, mid: 4.2, reach: 0, shove: 0 },
  scorpion: { hp: 30, speed: 0, r: 2.2, mid: 1.6, reach: 0, shove: 6 },
  lobster: { hp: 120, speed: 0, r: 3, mid: 2.2, reach: 0, shove: 7 },
  emperor: { hp: 50, speed: 0, r: 1.5, mid: 1.7, reach: 0, shove: 4 },
  lizardman: { hp: 16, speed: 4.6, r: 1.1, mid: 1.5, reach: 2.6, shove: 1.6 },
  chief: { hp: 100, speed: 4.4, r: 1.3, mid: 2, reach: 3.2, shove: 5 },
  ...RAIDERS,
};
/** Seconds a lizard man takes to go down and into the sand. */
export const FALL_TIME = 1.8;
const isBoss = (c: Foe) => c.kind === 'lobster' || c.kind === 'emperor';
export interface Foe extends Omit<Crab, 'kind' | 'state'> {
  kind: FoeKind;
  state: CrabState | 'leap';
  /** Cut down by your blade: it falls in two, and does not burst. */
  cut?: boolean;
  /** A leap: from where to where. */
  from?: Vec2;
  to?: Vec2;
  /** A mound: the termites still inside, and seconds until the next comes out. */
  brood?: FoeKind[];
  hatch?: number;
  /** It stands there and neither fights nor can be hurt: a scorpion under the sand, too. */
  calm?: boolean;
  /** The life the boss began with. */
  full?: number;
  scorpion?: Scorpion;
  /** How deep he still stands in the sand under his cloth (m): only a lizard man, only in the story. */
  sunk?: number;
  /** One of the Scavengers: what he is about. */
  raider?: RaiderMind;
  /** Seconds since the last hit, and which way it sent him: his body goes along and comes back. */
  struck?: number;
  sent?: number;
  /** Seconds he is still stunned. */
  stun?: number;
}
/** What a foe sounds and bursts like: the small crab or the big one. */
export const likeCrab = (k: FoeKind): CrabKind =>
  k === 'mason' || k === 'scuttler' ? 'scuttler' : 'brute';

/** A mason gathers itself, then flies at you: seconds, how high, and from how far. */
export const SPRING = { wind: 0.3, fly: 0.6, high: 3.2, near: 6.5, far: 14 };
/** How deep a mound starts, how fast it breaks out, seconds between two termites, and how high
 * it stands. */
const NEST = { deep: 9, rise: 7, hatch: 1.3, high: 9 };

/** Your fists, against what comes at you out here: how much of a punch's harm counts, how much further
 * it sends them, and how much less it does to the heavy ones. */
export const FIST = { harm: 0.26, sends: 1.7, heavy: 0.3 };
/** A shot stops one of the light ones in his step for this long (s). */
const JOLT = 0.14;
const isHeavy = (c: Foe) =>
  c.kind === 'chief' || c.kind === 'treads' || c.kind === 'warlord' || likeCrab(c.kind) === 'brute';

/** In the game a bite costs the lizard life, and a wave beaten gives some back. */
export const LIFE = 100;
export const BITE: Record<FoeKind, number> = {
  scuttler: 6,
  brute: 14,
  golden: 10,
  mason: 6,
  warden: 14,
  nest: 0,
  // Its claws and its sting have their own (scorpion.ts).
  scorpion: 0,
  lobster: 18,
  emperor: 10,
  lizardman: 9,
  chief: 26,
  ...RAIDER_BITE,
};
export const MEND = 25;
/** After a bite, seconds before the next can cost life. */
const SPARE = 0.6;
/** Each wave of the game is harder: more out at once, quicker, and tougher. */
const hardOf = (r: Ride) => {
  const n = r.game ? Math.max(0, r.wave - 1) : 0;
  return {
    out: Math.min(12, MAX_OUT + n),
    haste: 1 + Math.min(0.6, 0.07 * n),
    hp: 1 + Math.min(3, 0.2 * n),
  };
};

/** The game's waves: crabs and termites from the first, a second mound from the fourth. */
export const gameWave = (n: number): FoeKind[] => {
  const crabs = waveOf(n).slice(n === 1 ? 1 : 0);
  return ['nest', ...crabs, ...(n >= 4 ? (['nest'] as const) : [])];
};
/** The termites in one mound of wave `n`. */
export const broodOf = (n: number): FoeKind[] => [
  ...Array<FoeKind>(Math.min(6, 2 + n)).fill('mason'),
  ...Array<FoeKind>(Math.min(2, Math.floor(n / 2))).fill('warden'),
];

export interface FireBall extends GunBolt {
  /** Seconds since it left the mouth. */
  age: number;
}

export type RideEvent =
  | CrabEvent
  | { type: 'stand'; up: boolean }
  | { type: 'swipe'; side: 1 | -1; hit: boolean }
  | { type: 'spit'; id: number; from: Vec3 }
  | { type: 'burn'; pos: Vec3 }
  | { type: 'flip' }
  | { type: 'over'; wave: number; beaten: number }
  | { type: 'leap' }
  | { type: 'wings' }
  | { type: 'touch'; pos: Vec3; hard: number }
  | { type: 'dig'; pos: Vec3; kind: CrabKind }
  | { type: 'mount' }
  | { type: 'jump' }
  /** A wild one sees you; you ride one for the first time; a snail tucks in, or bumps. */
  | { type: 'wild'; id: number }
  /** Your blade starts a cut to one side; it goes through a foe, or cuts it down. */
  | { type: 'draw'; weapon: Weapon }
  | { type: 'slash'; side: 1 | -1 }
  | { type: 'cut'; id: number; pos: Vec3; side: 1 | -1; down: boolean }
  | { type: 'caught'; id: number }
  | { type: 'snail'; what: 'tuck' | 'roll' | 'touch' | 'out'; pos: Vec3 }
  | { type: 'scorpion'; what: ScorpionWhat; pos: Vec3 }
  | { type: 'boss'; what: BossWhat; pos: Vec3 }
  /** A Scavenger's gun goes off, from where to where. */
  | { type: 'raider'; what: RaiderWhat; from: Vec3; to: Vec3 }
  | { type: 'fist'; what: 'swing' | 'hit'; pos: Vec3; hard: boolean }
  | { type: 'dismount' };

export interface RidePad {
  /** -1 left to 1 right, and -1 back to 1 forward. */
  x: number;
  y: number;
  fire: boolean;
}
export const STILL: RidePad = { x: 0, y: 0, fire: false };

/** What you can sit on: the lizard, or a snail by its number. */
export type Mount = 'lizard' | number;

export interface Ride {
  /** The Lizard Rider game: termites come too, and bites cost life. */
  game: boolean;
  life: number;
  /** Seconds until a bite costs life again. */
  spare: number;
  /** The lizard has no life left: the game is done. */
  over: boolean;
  riding: boolean;
  /** The lizard: its shoulders over the sand, and the way it faces. */
  lizard: {
    pos: Vec2;
    y: number;
    vy: number;
    yaw: number;
    speed: number;
    /** Radians a second, + to its left. */
    turn: number;
    air: boolean;
    /** Leap is held: how much spring it has gathered, 0 to 1; null when it is not. */
    load: number | null;
    /** How fast the ground lifts it (m/s). */
    rise: number;
    /** Strides taken. */
    phase: number;
    /** In a superboost: seconds of glide left (0: it is coming down); null when it is not. */
    glide: number | null;
    /** Seconds it runs on after one before it can start another. */
    rest: number;
    /** Superboost was asked for meanwhile: its wings open as soon as they can. */
    again: boolean;
    /** Told to go on its back legs, and how far up it is, 0 to 1. */
    up: boolean;
    stand: number;
    /** Its claws: which paw swipes (+1 its left), and seconds into the swipe; null when they rest. */
    claw: { side: 1 | -1; t: number } | null;
    /** Seconds until it can spit again, and whether you told it to. */
    spit: number;
    asked: boolean;
    /** How far through a kickflip it is, 0 to 1; null when it is not in one. */
    flip: number | null;
    /** It has done its flip in this leap. */
    flipped: boolean;
    /** It is not here: you cannot climb on, and it does not follow. */
    away: boolean;
  };
  /** You, off the lizard: on foot, in a jump or on a snail. `y` is where your feet are. */
  you: OnFoot & { pos: Vec2; y: number; yaw: number };
  /** The wild snails, which of them you sit on, and the jump you are in. */
  wild: Wild[];
  /** On foot, where you look: the cross in the picture. Null, and the gun finds its own way. */
  sight: Sight | null;
  fists: Fists;
  /** The world holds its breath, after a blow that counts (s). */
  hush: number;
  /** What Fire has gathered while you hold it, on foot with the ray gun. */
  charge: Charge;
  /** Which way your feet last took you, when you look where you like. */
  going: number;
  on: number | null;
  jump: { from: Vec3; to: Mount; t: number } | null;
  /** Seconds until you sit firmly after a jump, so that a second tap does not send you back. */
  settle: number;
  gun: Weapon;
  /** The cut your blade is in. */
  cut: Cut | null;
  cool: number;
  /** Where the gun points: from the way you face (+ to the left), and down. */
  aim: { yaw: number; tilt: number };
  target: number | null;
  wave: number;
  /** Seconds until the next wave, or -1 while one is on. */
  wait: number;
  queue: FoeKind[];
  digIn: number;
  /** Emperor Tantrum, while you hunt and fight him: no wave comes then. */
  boss: Boss | null;
  /** Seconds until another scorpion hides in the sand ahead. */
  den: number;
  /** The crabs, the termites and the scorpions, hidden ones too. */
  crabs: Foe[];
  bolts: GunBolt[];
  balls: FireBall[];
  nextId: number;
  popped: number;
  events: RideEvent[];
  rand: () => number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (v: number, to: number, by: number) => v + clamp(to - v, -by, by);
const ease = (v: number, to: number, k: number, dt: number) =>
  v + (to - v) * (1 - Math.exp(-k * dt));

export function newRide(
  land: Land,
  at: Vec2,
  yaw: number,
  rand: () => number = Math.random,
  game = false,
): Ride {
  return {
    game,
    life: LIFE,
    spare: 0,
    over: false,
    riding: true,
    lizard: {
      pos: at,
      y: land.floor(...at),
      vy: 0,
      yaw,
      speed: 0,
      turn: 0,
      air: false,
      load: null,
      rise: 0,
      phase: 0,
      glide: null,
      rest: 0,
      again: false,
      up: false,
      stand: 0,
      claw: null,
      spit: 0,
      asked: false,
      flip: null,
      flipped: false,
      away: false,
    },
    you: { pos: at, y: land.floor(...at), yaw, speed: 0 },
    wild: newHerd(land, { pos: at, yaw }, rand),
    sight: null,
    fists: newFists(),
    hush: 0,
    charge: newCharge(),
    going: yaw,
    on: null,
    jump: null,
    settle: 0,
    gun: 'ray',
    cut: null,
    cool: 0,
    aim: { yaw: 0, tilt: 0 },
    target: null,
    wave: 0,
    wait: FIRST_WAIT,
    queue: [],
    digIn: 0,
    den: FIRST_DEN,
    boss: null,
    crabs: [],
    bolts: [],
    balls: [],
    nextId: 1,
    popped: 0,
    events: [],
    rand,
  };
}

/** Starts you on a snail that knows you, or on your own feet, with the lizard left at home. */
export function startOn(
  r: Ride,
  on: 'lizard' | 'snail' | 'foot',
  at: Vec2,
  yaw: number,
  land: Land,
) {
  if (on === 'lizard') return;
  r.riding = false;
  r.lizard.away = true;
  Object.assign(r.you, { pos: [...at], y: land.floor(...at), yaw });
  if (on === 'foot') return;
  const own = r.wild[0];
  own.snail = newSnail(land, at, yaw);
  own.tame = true;
  r.on = own.id;
}

/** Where you sit: over the lizard's back. */
export function seatOf(r: Ride): Vec2 {
  const { pos, yaw } = r.lizard;
  return [pos[0] - Math.sin(yaw) * SEAT.back, pos[1] - Math.cos(yaw) * SEAT.back];
}

/** Where you are, on its back or on foot, and the way you face. */
export const youAt = (r: Ride): { pos: Vec2; yaw: number } =>
  r.riding ? { pos: seatOf(r), yaw: r.lizard.yaw } : { pos: r.you.pos, yaw: r.you.yaw };

/** How far from where you are the crabs meet you: the lizard is a big thing to walk round. */
const girthOf = (r: Ride) => (r.riding || r.on !== null ? 1.6 : 0);

/** The snail you sit on. */
export const mountOf = (r: Ride): Wild | undefined => r.wild.find((w) => w.id === r.on);

export function muzzleOf(r: Ride): Vec3 {
  const { pos, yaw } = youAt(r);
  const a = yaw + r.aim.yaw;
  const up = r.riding ? r.lizard.y + SEAT.gun : r.you.y + (sliding(r.you) ? 1.1 : 2);
  // From the right shoulder, out along the gun.
  return [
    pos[0] - Math.cos(yaw) * 0.45 + Math.sin(a) * 1.8,
    up,
    pos[1] + Math.sin(yaw) * 0.45 + Math.cos(a) * 1.8,
  ];
}

/** Where a mount's saddle is. */
function saddleOf(r: Ride, m: Mount): Vec3 {
  const w = r.wild.find((x) => x.id === m);
  if (w) return snailSeat(w.snail);
  const [x, z] = seatOf(r);
  return [x, r.lizard.y + SADDLE, z];
}

/** How high your mount's feet are, or yours. */
const feetOf = (r: Ride): number => (r.riding ? r.lizard.y : (mountOf(r)?.snail.y ?? r.you.y));

/** Where you sit or stand, at your hips. */
function hipsOf(r: Ride): Vec3 {
  if (r.riding) return saddleOf(r, 'lizard');
  return [r.you.pos[0], r.you.y + 1, r.you.pos[1]];
}

export interface Action {
  do: 'on' | 'off' | 'jump';
  to: 'lizard' | 'snail';
}

/** The mount you could get onto from where you are: the lizard first, then the nearest snail. */
function inReachOf(r: Ride): Mount | null {
  const [x, y, z] = hipsOf(r);
  const foot = !r.riding && r.on === null;
  const reach = foot ? REACH : JUMP.reach;
  const far = (m: Mount) => {
    const at = saddleOf(r, m);
    if (Math.abs(at[1] - y) > JUMP.drop) return Number.POSITIVE_INFINITY;
    return Math.hypot(at[0] - x, at[2] - z);
  };
  if (!r.riding && !r.lizard.away && far('lizard') < reach) return 'lizard';
  let best: Mount | null = null;
  let least: number = reach;
  for (const { id } of r.wild) {
    if (id === r.on || far(id) >= least) continue;
    best = id;
    least = far(id);
  }
  return best;
}

/** What the action button would do now, or null. */
export function actionOf(r: Ride): Action | null {
  if (r.over || r.jump || r.settle > 0) return null;
  const to = inReachOf(r);
  const foot = !r.riding && r.on === null;
  if (to !== null) return { do: foot ? 'on' : 'jump', to: to === 'lizard' ? to : 'snail' };
  if (r.riding && !r.lizard.air && Math.abs(r.lizard.speed) < HOP_OFF)
    return { do: 'off', to: 'lizard' };
  const s = mountOf(r)?.snail;
  return s && !s.boosting && Math.abs(s.speed) < HOP_OFF ? { do: 'off', to: 'snail' } : null;
}

/** Lets go of the lizard's saddle: it stays down on four feet. */
function leave(r: Ride) {
  const l = r.lizard;
  l.load = null;
  l.up = false;
  l.claw = null;
  r.riding = false;
}

/** You, on your own feet, in a roll or a slide: nothing gets hold of you. Rolling you don't fire. */
export const rollingOnFoot = (r: Ride) => !r.riding && r.on === null && !r.jump && !!r.you.roll;

/** Running where you look, the same button slides you instead (roll.ts). */
export const maySlide = (r: Ride) =>
  onFeet(r) &&
  !r.over &&
  !!r.sight &&
  r.you.speed >= SLIDE.from &&
  Math.abs(wrap(r.going - r.sight.yaw)) < AHEAD;

/** Rolls the way the stick points, when you are on foot, or slides on. Returns whether you did. */
export function rollOnFoot(r: Ride, pad: RidePad): boolean {
  if (r.riding || r.on !== null || r.jump || r.over) return false;
  if (maySlide(r) && startSlide(r.you, r.going)) return true;
  // Alone he already faces the way he goes.
  const turned = r.sight && Math.abs(wrap(r.you.yaw - r.sight.yaw)) > 0.5;
  return startRoll(r.you, turned ? { x: 0, y: 1 } : pad);
}

/** Climbs on, gets off, or jumps across to another mount. Returns whether anything happened. */
export function act(r: Ride, land: Land): boolean {
  const what = actionOf(r);
  if (!what) return false;
  const to = inReachOf(r);
  if (what.do === 'on' && to === 'lizard') {
    r.riding = true;
    r.lizard.speed = 0;
    r.lizard.load = null;
    r.events.push({ type: 'mount' });
    return true;
  }
  if (what.do !== 'off' && to !== null) {
    const from = hipsOf(r);
    r.you = { pos: [from[0], from[2]], y: from[1] - 1, yaw: youAt(r).yaw, speed: 0 };
    if (r.riding) leave(r);
    r.on = null;
    r.jump = { from, to, t: 0 };
    r.events.push({ type: 'jump' });
    return true;
  }
  const [x, , z] = hipsOf(r);
  const { yaw } = youAt(r);
  // Down on its left side, as one gets off a horse.
  const pos = land.hold([x + Math.cos(yaw) * 3.2, z - Math.sin(yaw) * 3.2], 0.6);
  r.you = { pos, y: land.floor(...pos), yaw, speed: 0 };
  if (r.riding) {
    leave(r);
    r.lizard.speed = 0;
    r.lizard.rest = 0;
  }
  r.on = null;
  r.aim = { yaw: 0, tilt: 0 };
  r.events.push({ type: 'dismount' });
  return true;
}

/** In the air between two saddles. You land on the one you jumped for, however it runs. */
function flyOver(r: Ride, dt: number) {
  const j = r.jump;
  if (!j) return;
  j.t = Math.min(1, j.t + dt / JUMP.time);
  const at = saddleOf(r, j.to);
  const mix = (i: number) => j.from[i] + (at[i] - j.from[i]) * j.t;
  const w = r.wild.find((x) => x.id === j.to);
  const yaw = w ? w.snail.yaw : r.lizard.yaw;
  r.you = {
    pos: [mix(0), mix(2)],
    y: mix(1) - 1 + JUMP.high * 4 * j.t * (1 - j.t),
    yaw: wrap(r.you.yaw + wrap(yaw - r.you.yaw) * Math.min(1, dt * 8)),
    speed: 0,
  };
  if (j.t < 1) return;
  r.jump = null;
  r.settle = JUMP.settle;
  r.events.push({ type: 'mount' });
  if (!w) {
    r.riding = true;
    return;
  }
  r.on = w.id;
  if (w.tame) return;
  // It has never been ridden: off it bolts, with you on it.
  w.tame = true;
  w.snail.rest = 0;
  boostSnail(w.snail);
  r.events.push({ type: 'caught', id: w.id });
}

/** On a snail: it goes where you steer, and you with it. */
function rideSnail(r: Ride, land: Land, pad: RidePad, dt: number) {
  const w = mountOf(r);
  if (!w) return;
  stepSnail(w.snail, land, pad, dt);
  const [x, y, z] = snailSeat(w.snail);
  r.you = { pos: [x, z], y: y - 1, yaw: w.snail.yaw, speed: w.snail.speed };
}

/** Leap is pressed: it squats and gathers itself for as long as you hold. Pressed again in the air,
 * its wings open. */
export function gather(r: Ride): boolean {
  if (r.over || !r.riding) return false;
  if (r.lizard.air) return r.lizard.glide === null && boost(r);
  r.lizard.load = 0;
  return true;
}

/** Leap is let go: up it springs, higher the longer it was held. */
export function leap(r: Ride): boolean {
  const { load } = r.lizard;
  r.lizard.load = null;
  if (r.over || !r.riding || r.lizard.air) return false;
  r.lizard.air = true;
  r.lizard.up = false;
  r.lizard.flipped = false;
  r.lizard.vy = LEAP * (1 + GATHER.more * (load ?? 0)) + clamp(r.lizard.rise, 0, 5);
  r.events.push({ type: 'leap' });
  return true;
}

/** Fireball: the lizard spits one, now or as soon as it is out of its kickflip. */
export function breathe(r: Ride): boolean {
  if (r.over || !r.riding || r.lizard.spit > 0) return false;
  r.lizard.asked = true;
  return true;
}

/** Up on its back legs, or down on all four again. */
export function standUp(r: Ride): boolean {
  const l = r.lizard;
  if (r.over || !r.riding || l.air) return false;
  l.up = !l.up;
  l.rest = 0;
  l.again = false;
  l.load = null;
  r.events.push({ type: 'stand', up: l.up });
  return true;
}

/** Superboost, from a run, a stand or a leap: up it springs, and its wings open. In the air they open
 * where it is. While it comes down or runs on after one, it is remembered. */
export function boost(r: Ride): boolean {
  const l = r.lizard;
  if (r.over) return false;
  const s = mountOf(r)?.snail;
  if (s) return boostSnail(s);
  if (!r.riding || (l.glide ?? 0) > 0 || l.again) return false;
  if (l.glide !== null || (l.rest > 0 && !l.air)) l.again = true;
  else spreadWings(r);
  return true;
}

function spreadWings(r: Ride) {
  const l = r.lizard;
  l.again = false;
  l.rest = 0;
  if (!l.air) {
    l.air = true;
    l.flipped = false;
    l.vy = GLIDE.up + clamp(l.rise, 0, 5);
    r.events.push({ type: 'leap' });
  } else l.vy = Math.max(l.vy, GLIDE.catch);
  l.up = false;
  l.load = null;
  l.glide = GLIDE.time;
  r.events.push({ type: 'wings' });
}

/** The lizard springs if it stands, and rolls right round under you, like a skateboard. Once a
 * leap. */
export function kickflip(r: Ride): boolean {
  const l = r.lizard;
  if (r.over || !r.riding) return false;
  if (!l.air) leap(r);
  if (l.flipped) return false;
  l.flip = 0;
  l.flipped = true;
  // Enough height to come round before it lands.
  l.vy = Math.max(l.vy, FLIP.up);
  r.events.push({ type: 'flip' });
  return true;
}

export function swapGun(r: Ride): Weapon {
  r.gun = nextWeapon(r.gun);
  r.cut = null;
  r.cool = Math.max(r.cool, 0.15);
  r.events.push({ type: 'draw', weapon: r.gun });
  return r.gun;
}

/** Those that came with the wave: scorpions keep out of it. */
const inWave = (r: Ride) => r.crabs.filter((c) => c.kind !== 'scorpion');

export const crabsLeft = (r: Ride) =>
  inWave(r).reduce(
    (n, c) => n + (c.state === 'pop' || isBoss(c) ? 0 : 1 + (c.brood?.length ?? 0)),
    r.queue.length + r.queue.filter((k) => k === 'nest').length * broodOf(r.wave).length,
  );

/* ── The lizard and you ────────────────────────────────────── */

/** Gliding, which way round what stands ahead: + left, - right, 0 when the way is free. */
function swerve(r: Ride, land: Land): number {
  const l = r.lizard;
  const [s, c] = [Math.sin(l.yaw), Math.cos(l.yaw)];
  for (const d of [10, 20, 30, 42]) {
    const to: Vec2 = [l.pos[0] + s * d, l.pos[1] + c * d];
    const at = land.hold(to, 6, l.y);
    const [dx, dz] = [at[0] - to[0], at[1] - to[1]];
    if (Math.hypot(dx, dz) > 0.01) return dx * c - dz * s >= 0 ? 1 : -1;
  }
  return 0;
}

function run(r: Ride, land: Land, x: number, y: number, dt: number) {
  const l = r.lizard;
  l.stand = toward(l.stand, l.up ? 1 : 0, dt / UPRIGHT.time);
  if (l.flip !== null) {
    l.flip += dt / FLIP.time;
    if (l.flip >= 1) l.flip = null;
  }
  // Pulling back is the brake: it brings a glide down too.
  if (y < -0.3 || r.over) {
    l.rest = 0;
    l.again = false;
    if (l.glide !== null) l.glide = 0;
  }
  if (!l.air) l.rest = Math.max(0, l.rest - dt);
  if (l.again && !l.air && l.rest === 0) spreadWings(r);
  const top = l.up ? UPRIGHT.run : RUN;
  const want = l.rest > 0 ? RUN : y >= 0 ? y * top : y * BACK_UP;
  // Off the ground it keeps the speed it leapt with.
  if (!l.air)
    l.speed = toward(l.speed, want, (Math.abs(want) < Math.abs(l.speed) ? BRAKE : PICK_UP) * dt);
  else if (l.glide !== null) l.speed = toward(l.speed, GLIDE.speed, GLIDE.pull * dt);
  const pace = clamp(Math.abs(l.speed) / RUN, 0, 1);
  const four = TURN.slow + (TURN.fast - TURN.slow) * pace;
  const rate = l.glide !== null ? TURN.glide : four + (UPRIGHT.turn - four) * l.stand;
  // It is too fast to be steered round a rock in time, so it sees to that itself.
  const round = l.glide === null ? 0 : swerve(r, land);
  const steer = round ? round * TURN.swerve : -x * rate * (l.air && l.glide === null ? 0.35 : 1);
  l.turn = ease(l.turn, steer, 7, dt);
  l.yaw = wrap(l.yaw + l.turn * dt);
  if (l.load !== null) l.load = Math.min(1, l.load + dt / GATHER.time);
  // Its speed is along the slope, so a climb covers less ground, and is harder work.
  const was = land.floor(...l.pos);
  let go = l.speed;
  if (!l.air) {
    const way = Math.sign(l.speed) * 1.5;
    const next = land.floor(l.pos[0] + Math.sin(l.yaw) * way, l.pos[1] + Math.cos(l.yaw) * way);
    const slope = (next - was) / 1.5;
    // Straight down is a brink it runs off.
    const grade = slope < -2.5 ? 0 : slope;
    go *= (1 - 0.3 * clamp(grade, 0, 1)) / Math.hypot(1, grade);
  }
  const to: Vec2 = [l.pos[0] + Math.sin(l.yaw) * go * dt, l.pos[1] + Math.cos(l.yaw) * go * dt];
  const at = settle(land, l.pos, to, 2, dt, l.air ? l.y : 'climbs');
  const lost = Math.hypot(at[0] - to[0], at[1] - to[1]);
  // Something is in the way: it loses what speed the bump took.
  if (lost > 1e-6 && dt > 0) l.speed *= Math.max(0, 1 - (lost / dt / RUN) * 0.5);
  l.pos = at;
  // Turning on the spot it still picks up its feet.
  const steps = Math.abs(l.speed) + Math.abs(l.turn) * 1.6;
  if (!l.air) l.phase += (Math.sign(l.speed || 1) * steps * dt) / strideAt(pace);
  const floor = land.floor(...l.pos);
  if (l.air) {
    if (l.glide !== null && l.vy < 6) {
      // Its wings carry it: over the dunes ahead while the glide lasts, then gently down.
      const on = land.floor(l.pos[0] + Math.sin(l.yaw) * 24, l.pos[1] + Math.cos(l.yaw) * 24);
      const over = Math.max(floor, on) + GLIDE.high - l.y;
      // Near the sand it flares, and sets down softly.
      const down = clamp((l.y - floor) * 1.1, 2.5, GLIDE.sink);
      l.vy = ease(l.vy, l.glide > 0 ? clamp(over * 1.4, -GLIDE.sink, 9) : -down, 5, dt);
    } else l.vy -= FALL * dt;
    if (l.glide !== null) l.glide = Math.max(0, l.glide - dt);
    l.y += l.vy * dt;
    if (l.vy < 0 && l.y <= floor) {
      r.events.push({
        type: 'touch',
        pos: [l.pos[0], floor, l.pos[1]],
        hard: clamp(-l.vy / 14, 0.3, 1.4),
      });
      if (l.glide !== null) l.rest = GLIDE.rest;
      l.glide = null;
      l.air = false;
      l.flip = null;
      l.vy = 0;
      l.y = floor;
    }
    return;
  }
  const lift = dt > 0 ? (floor - was) / dt : 0;
  // Over a brink, or fast over the top of a climb, it flies on.
  const crest = l.rise > 6 && lift < l.rise - 7 && l.speed > 12;
  if (floor < was - BRINK || crest) {
    l.air = true;
    l.flipped = false;
    l.vy = clamp(l.rise, -6, 9);
    l.load = null;
    l.rise = 0;
    return;
  }
  l.rise = ease(l.rise, lift, 9, dt);
  l.y = floor + (l.y - was) * Math.exp(-14 * dt);
}

/** On its own it comes after you, and waits at your side. */
function follow(r: Ride, land: Land, dt: number) {
  const l = r.lizard;
  if (l.away) return;
  const dx = r.you.pos[0] - l.pos[0];
  const dz = r.you.pos[1] - l.pos[1];
  const d = Math.hypot(dx, dz);
  const going = l.speed > 0.5;
  if (d > FOLLOW.far || (going && d > FOLLOW.near + 2)) {
    const off = wrap(Math.atan2(dx, dz) - l.yaw);
    // After you on a snail it runs flat out, and takes to its wings when it is left behind.
    const top = r.on !== null ? 1 : 0.7;
    const y = Math.abs(off) > 1.2 ? 0.12 : clamp((d - FOLLOW.near) / 40, 0.15, top);
    if (d > BEHIND && Math.abs(off) < 0.4 && !l.air && l.rest === 0 && !r.over) spreadWings(r);
    if (l.glide && d < 25) l.glide = 0;
    run(r, land, clamp(-off * 2, -1, 1), y, dt);
  } else run(r, land, 0, 0, dt);
}

/* ── The gun ───────────────────────────────────────────────── */

const canHit = (c: Foe) => c.state !== 'pop' && !c.calm;
const middle = (c: Foe): Vec3 => [c.pos[0], c.y + FOES[c.kind].mid, c.pos[1]];

/** How far along a shot meets a foe, or null. */
function hits(from: Vec3, dir: Vec3, len: number, c: Foe, wide = 0): number | null {
  const m = middle(c);
  const t = clamp(
    (m[0] - from[0]) * dir[0] + (m[1] - from[1]) * dir[1] + (m[2] - from[2]) * dir[2],
    0,
    len,
  );
  const p = along(from, dir, t);
  const { r } = FOES[c.kind];
  return Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]) > r + wide
    ? null
    : Math.max(0, t - r * 0.6);
}

/** The crab the gun would shoot: near ones first, and those ahead before those behind. */
export function findTarget(r: Ride): Foe | null {
  const { pos, yaw } = youAt(r);
  let best: Foe | null = null;
  let score = Number.POSITIVE_INFINITY;
  for (const c of r.crabs) {
    if (!canHit(c)) continue;
    const dx = c.pos[0] - pos[0];
    const dz = c.pos[1] - pos[1];
    const d = Math.hypot(dx, dz);
    const off = Math.abs(wrap(Math.atan2(dx, dz) - yaw));
    if (d > RANGE || off > SWING) continue;
    // It stays on the one it has unless another is clearly better.
    // What bites goes before the mound it came from.
    const s = d * (1 + off * 0.6) * (c.kind === 'nest' ? 1.7 : 1) * (c.id === r.target ? 0.75 : 1);
    if (s < score) {
      best = c;
      score = s;
    }
  }
  return best;
}

const along = (p: Vec3, d: Vec3, t: number): Vec3 => [
  p[0] + d[0] * t,
  p[1] + d[1] * t,
  p[2] + d[2] * t,
];

/** How far a shot goes before it meets the sand. */
export function sandAt(land: Land, from: Vec3, dir: Vec3): number {
  const under = (t: number) => {
    const p = along(from, dir, t);
    return p[1] < land.floor(p[0], p[2]);
  };
  for (let t = 4; t <= RANGE; t += 4) {
    if (!under(t)) continue;
    let [lo, hi] = [t - 4, t];
    for (let i = 0; i < 6; i++) {
      const mid = (lo + hi) / 2;
      if (under(mid)) hi = mid;
      else lo = mid;
    }
    return hi;
  }
  return RANGE;
}

/** His claws, or his blade, stop what comes along `dir`: only sparks fly. */
function blocked(r: Ride, c: Foe, dir: Vec3): boolean {
  if (c.kind !== 'chief' && !guarded(r.boss, c, dir)) return false;
  const pos = along(middle(c), dir, -FOES[c.kind].r);
  r.events.push({ type: 'boss', what: 'block', pos });
  return true;
}

/** It goes through him: he is thrown back by it, and stands up again. */
function feel(c: Foe, dir: Vec3) {
  c.hurt = 1;
  c.struck = 0;
  c.sent = Math.atan2(dir[0], dir[2]);
}

function hurt(
  r: Ride,
  c: Foe,
  dir: Vec3,
  at: Vec3,
  gun: GunId,
  g: { damage: number; kick: number; big?: true } = GUNS[gun],
) {
  if (blocked(r, c, dir)) return;
  const twice = c.scorpion && stuck(c, c.scorpion) ? 2 : 1;
  c.hp -= g.damage * twice;
  feel(c, dir);
  if (gun === 'ray' && !isHeavy(c) && !c.scorpion) c.stun = Math.max(c.stun ?? 0, JOLT);
  const heavy = c.kind === 'nest' || isBoss(c) ? 0 : likeCrab(c.kind) === 'brute' ? 0.25 : 1;
  c.push = [c.push[0] + dir[0] * g.kick * heavy, c.push[1] + dir[2] * g.kick * heavy];
  r.events.push({ type: 'hit', pos: at, gun, id: c.id, ...(g.big && { big: true }) });
  if (c.hp <= 0 && !isBoss(c)) burst(c);
}

const burst = (c: Foe) => {
  c.state = 'pop';
  c.since = 0;
};

/** Where the cross in the picture lies: on somebody, or on the sand, or far off. */
export function crossOn(r: Ride, land: Land): { at: Vec3; foe: Foe | null } | null {
  const s = r.sight;
  if (!s) return null;
  const { pos, y } = r.you;
  const eye = s.eye ?? [pos[0], y + 2, pos[1]];
  const dir = s.dir ?? aheadOf(s);
  const past = (pos[0] - eye[0]) * dir[0] + (pos[1] - eye[2]) * dir[2] + 0.6;
  const foes = r.crabs.filter((c) => canHit(c) && c.y + FOES[c.kind].mid > land.floor(...c.pos));
  const on = under(
    eye,
    dir,
    foes.map((c) => ({ at: middle(c), r: FOES[c.kind].r })),
    past,
  );
  if (on) return { at: on.at, foe: foes[on.i] };
  return { at: along(eye, dir, Math.max(past + 2, sandAt(land, eye, dir))), foe: null };
}

/** While you hold Fire, your look is drawn onto somebody who is almost under the cross. */
function drawLook(r: Ride, dt: number) {
  const s = r.sight;
  if (!s) return;
  const { pos, y } = r.you;
  const eye = s.eye ?? [pos[0], y + 2, pos[1]];
  const dir = s.dir ?? aheadOf(s);
  const now = [Math.atan2(dir[0], dir[2]), Math.asin(clamp(dir[1], -1, 1))];
  let best: [number, number] | null = null;
  let least: number = HELP.draws;
  for (const c of r.crabs) {
    if (!canHit(c) || Math.hypot(c.pos[0] - pos[0], c.pos[1] - pos[1]) > WARY) continue;
    const m = middle(c);
    const d = [m[0] - eye[0], m[1] - eye[1], m[2] - eye[2]];
    const yaw = wrap(Math.atan2(d[0], d[2]) - now[0]);
    const up = Math.atan2(d[1], Math.hypot(d[0], d[2])) - now[1];
    const off = Math.hypot(yaw, up);
    if (off >= least) continue;
    least = off;
    best = [yaw, up];
  }
  // By hand you go before it.
  const pull = HELP.pull * (s.idle < 0.15 ? 0.35 : 1);
  if (best) lookToward(s, s.yaw + best[0], s.pitch + best[1], pull, dt);
}

function aimGun(r: Ride, goal: Vec3 | null, dt: number) {
  let yaw = 0;
  let tilt = 0;
  if (goal) {
    const you = youAt(r);
    const m = goal;
    yaw = wrap(Math.atan2(m[0] - you.pos[0], m[2] - you.pos[1]) - you.yaw);
    const from = muzzleOf(r);
    tilt = Math.atan2(from[1] - m[1], Math.max(1, Math.hypot(m[0] - from[0], m[2] - from[2])));
  }
  // Quick onto a crab; once it is gone the arm comes back at its own pace.
  const k = goal ? (r.sight ? 26 : 16) : 3;
  r.aim.yaw = ease(r.aim.yaw, clamp(yaw, -SWING, SWING), k, dt);
  r.aim.tilt = ease(r.aim.tilt, clamp(tilt, -0.7, 1), k, dt);
}

/** What you gathered goes through everybody in its line, and stops only in the sand. */
function bigRay(r: Ride, from: Vec3, dir: Vec3, len: number) {
  r.events.push({ type: 'shot', gun: 'ray', from, to: along(from, dir, len), big: true });
  const g = {
    damage: GUNS.ray.damage * CHARGE.harm,
    kick: GUNS.ray.kick * 1.7,
    big: true as const,
  };
  let met = false;
  for (const c of r.crabs) {
    const t = canHit(c) ? hits(from, dir, len, c, CHARGE.wide) : null;
    if (t === null) continue;
    met = true;
    hurt(r, c, dir, along(from, dir, t), 'ray', g);
  }
  if (met) r.hush = WEIGHT;
  if (len < RANGE) r.events.push({ type: 'wall', pos: along(from, dir, len), gun: 'ray' });
}

function shoot(r: Ride, land: Land, gun: GunId, goal: Vec3 | null, big = false) {
  const g = GUNS[gun];
  const from = muzzleOf(r);
  const a = youAt(r).yaw + r.aim.yaw;
  let dir: Vec3 = [Math.sin(a), 0, Math.cos(a)];
  if (goal) {
    const m = goal;
    const d = Math.hypot(m[0] - from[0], m[1] - from[1], m[2] - from[2]) || 1;
    dir = [(m[0] - from[0]) / d, (m[1] - from[1]) / d, (m[2] - from[2]) / d];
  }
  if (g.spread > 0) {
    const s = (r.rand() - 0.5) * 2 * g.spread;
    dir = [dir[0] + dir[2] * s, dir[1] + (r.rand() - 0.5) * g.spread, dir[2] - dir[0] * s];
    const l = Math.hypot(...dir);
    dir = [dir[0] / l, dir[1] / l, dir[2] / l];
  }
  let len = sandAt(land, from, dir);
  if (big) {
    bigRay(r, from, dir, len);
    return;
  }
  // Aimed by hand it stays in the first it meets.
  let first: Foe | null = null;
  if (r.sight && g.speed === 0)
    for (const c of r.crabs) {
      const t = canHit(c) ? hits(from, dir, len, c) : null;
      if (t === null) continue;
      first = c;
      len = t;
    }
  r.events.push({ type: 'shot', gun, from, to: along(from, dir, len) });
  if (g.speed > 0) {
    r.bolts.push({ id: r.nextId++, pos: from, dir, left: len });
    return;
  }
  if (first) {
    hurt(r, first, dir, along(from, dir, len), gun);
    return;
  }
  for (const c of r.crabs) {
    if (!canHit(c)) continue;
    const t = hits(from, dir, len, c);
    if (t !== null) hurt(r, c, dir, along(from, dir, t), gun);
  }
  if (len < RANGE) r.events.push({ type: 'wall', pos: along(from, dir, len), gun });
}

function flyBolts(r: Ride, dt: number) {
  r.bolts = r.bolts.filter((b) => {
    const step = Math.min(b.left, BOLT * dt);
    let first: { c: Foe; t: number } | null = null;
    for (const c of r.crabs) {
      if (!canHit(c)) continue;
      const t = hits(b.pos, b.dir, step, c);
      if (t !== null && (!first || t < first.t)) first = { c, t };
    }
    if (first) {
      hurt(r, first.c, b.dir, along(b.pos, b.dir, first.t), 'machine');
      return false;
    }
    b.pos = along(b.pos, b.dir, step);
    b.left -= step;
    if (b.left > 0) return true;
    r.events.push({ type: 'wall', pos: b.pos, gun: 'machine' });
    return false;
  });
}

/* ── Your blade ────────────────────────────────────────────── */

/** Held Fire swings it from side to side without a stop; let go, the cut it is in still ends. */
function slash(r: Ride, target: Foe | null, fire: boolean, dt: number) {
  if (r.gun !== 'saber' || r.jump) {
    r.cut = null;
    return;
  }
  if (!r.cut) {
    if (!fire || r.cool > 0) return;
    r.cut = { side: 1, t: 0 };
    r.events.push({ type: 'slash', side: 1 });
  }
  const { side, t } = r.cut;
  r.cut.t += dt;
  const at = SABER.time * SABER.at;
  if (t < at && r.cut.t >= at) cutThrough(r, target, side);
  if (r.cut.t < SABER.time) return;
  r.cut = fire ? { side: side > 0 ? -1 : 1, t: r.cut.t - SABER.time } : null;
  if (r.cut) r.events.push({ type: 'slash', side: r.cut.side });
}

/** How near something must be to be cut. */
const saberReach = (r: Ride, c: Foe) =>
  (r.riding || r.on !== null ? SABER.reach.saddle : SABER.reach.foot) + FOES[c.kind].r;

function cutThrough(r: Ride, target: Foe | null, side: 1 | -1) {
  const [x, , z] = hipsOf(r);
  const way = youAt(r).yaw + r.aim.yaw;
  for (const c of r.crabs) {
    if (!canHit(c)) continue;
    const [dx, dz] = [c.pos[0] - x, c.pos[1] - z];
    const d = Math.hypot(dx, dz);
    if (d > saberReach(r, c)) continue;
    if (c !== target && Math.abs(wrap(Math.atan2(dx, dz) - way)) > SABER.wide) continue;
    // Out of a leap it comes down over his claws.
    const drop = c.y - feetOf(r);
    const len = Math.hypot(dx, drop, dz) || 1;
    if (blocked(r, c, [dx / len, drop / len, dz / len])) continue;
    // Away from you, and along with the cut.
    const a = Math.atan2(dx, dz) + side * 0.6;
    c.hp -= SABER.damage;
    feel(c, [Math.sin(a), 0, Math.cos(a)]);
    const heavy = c.kind === 'nest' || isBoss(c) ? 0 : likeCrab(c.kind) === 'brute' ? 0.4 : 1;
    c.push = [
      c.push[0] + Math.sin(a) * SABER.kick * heavy,
      c.push[1] + Math.cos(a) * SABER.kick * heavy,
    ];
    const down = c.hp <= 0;
    r.events.push({ type: 'cut', id: c.id, pos: middle(c), side, down });
    // He and his lobster go down in their own way (tantrum-boss.ts).
    if (!down || isBoss(c)) continue;
    burst(c);
    // A mound breaks as it always does; what walks falls in two.
    c.cut = c.kind !== 'nest';
  }
}

/* ── Your fists ────────────────────────────────────────────── */

/** On your own feet, with your hands free. */
const onFeet = (r: Ride) => !r.riding && r.on === null && !r.jump;

/** Whom a punch would find: the nearest, whichever way you look. */
export function inPunch(r: Ride, far: number = ARM.shows): Foe | null {
  if (!onFeet(r) || r.over) return null;
  let best: Foe | null = null;
  let least = far;
  for (const c of r.crabs) {
    if (!canHit(c) || c.state === 'drop' || c.kind === 'nest') continue;
    const d = Math.hypot(c.pos[0] - r.you.pos[0], c.pos[1] - r.you.pos[1]) - FOES[c.kind].r;
    if (d >= least) continue;
    best = c;
    least = d;
  }
  return best;
}

/** You press Punch. */
export function punchOnFoot(r: Ride): boolean {
  if (!onFeet(r) || r.over || r.you.roll) return false;
  if (throwPunch(r.fists, inPunch(r)?.id ?? null)) startPunch(r);
  return true;
}

function startPunch(r: Ride) {
  const { pos, y } = r.you;
  r.events.push({ type: 'fist', what: 'swing', pos: [pos[0], y + 1.6, pos[1]], hard: false });
}

/** You step in to him, and it lands. Returns whether your feet are busy with it. */
function box(r: Ride, land: Land, dt: number): boolean {
  const f = r.fists;
  if (!onFeet(r) || r.you.roll) {
    if (punching(f)) r.fists = newFists();
    return false;
  }
  const at = r.crabs.find((c) => c.id === f.at && canHit(c));
  const busy = punching(f);
  if (busy) {
    const { you } = r;
    let way = r.sight?.yaw ?? you.yaw;
    if (at) {
      const [dx, dz] = [at.pos[0] - you.pos[0], at.pos[1] - you.pos[1]];
      way = Math.atan2(dx, dz);
      const gap = Math.hypot(dx, dz) - FOES[at.kind].r - ARM.close;
      if (gap > 0 && !f.done) {
        const by = Math.min(gap, ARM.step * dt);
        const to: Vec2 = [you.pos[0] + Math.sin(way) * by, you.pos[1] + Math.cos(way) * by];
        you.pos = settle(land, you.pos, to, 0.6, dt, 'walks');
      }
      if (r.sight) lookToward(r.sight, way, r.sight.pitch, 5, dt);
    }
    you.yaw = wrap(you.yaw + clamp(wrap(way - you.yaw), -14 * dt, 14 * dt));
    you.speed = 0;
    brokeStride(you);
    if (r.sight) r.sight.hot = KEEPS_ON;
  }
  const p = stepFists(f, dt);
  if (p && at) landPunch(r, at, p);
  if (!punching(f) && f.asked) {
    f.asked = false;
    if (throwPunch(f, inPunch(r)?.id ?? null)) startPunch(r);
  }
  return busy;
}

function landPunch(r: Ride, c: Foe, p: Punch) {
  const [dx, dz] = [c.pos[0] - r.you.pos[0], c.pos[1] - r.you.pos[1]];
  const d = Math.hypot(dx, dz) || 1;
  if (d - FOES[c.kind].r > ARM.lands) return;
  const dir: Vec3 = [dx / d, 0, dz / d];
  const m = middle(c);
  const at: Vec3 = [m[0] - dir[0] * 0.5, Math.min(m[1], r.you.y + 1.9), m[2] - dir[2] * 0.5];
  const hard = p.id === 'hook';
  r.events.push({ type: 'fist', what: 'hit', pos: at, hard });
  hurt(r, c, dir, at, 'machine', { damage: p.damage * FIST.harm, kick: p.shoves * FIST.sends });
  if (hard) r.hush = WEIGHT;
  else if (c.state === 'pop') r.hush = HUSH.time;
  if (c.state === 'pop' || c.scorpion || isBoss(c) || c.kind === 'chief') return;
  c.stun = p.stuns * (isHeavy(c) ? FIST.heavy : 1);
  // What he was about to do is lost to him.
  if (isHeavy(c) || c.state === 'leap') return;
  c.state = 'back';
  c.since = 0;
  if (c.raider) c.raider.act = 'rest';
}

/* ── Its claws and its fire ────────────────────────────────── */

/** Where its mouth is. */
export function mouthOf(r: Ride): Vec3 {
  const { pos, y, yaw, stand } = r.lizard;
  const [, up, z] = spineAt(PLAN.neck, { ...REST, stand });
  const ahead = z + SNOUT;
  return [pos[0] + Math.sin(yaw) * ahead, y + up, pos[1] + Math.cos(yaw) * ahead];
}

/** The crabs its claws can reach. */
const inReach = (r: Ride) =>
  r.crabs.filter((c) => {
    if (!canHit(c) || c.state === 'drop') return false;
    const dx = c.pos[0] - r.lizard.pos[0];
    const dz = c.pos[1] - r.lizard.pos[1];
    return (
      Math.hypot(dx, dz) < CLAW.reach + FOES[c.kind].r &&
      Math.abs(wrap(Math.atan2(dx, dz) - r.lizard.yaw)) < CLAW.wide
    );
  });

/** Up on two legs it claws, left and right by turns, at any crab that comes near and all the while
 * Fire is held. */
function swipe(r: Ride, fire: boolean, dt: number) {
  const l = r.lizard;
  if (l.stand < 0.8) {
    l.claw = null;
    return;
  }
  if (!l.claw) {
    if (fire || inReach(r).length > 0) l.claw = { side: 1, t: 0 };
    return;
  }
  const { side, t } = l.claw;
  l.claw.t += dt;
  const at = CLAW.time * CLAW.at;
  if (t < at && l.claw.t >= at) {
    const near = inReach(r);
    // Forward, and across to the other side.
    const a = l.yaw - side * 0.5;
    const dir: Vec3 = [Math.sin(a), 0, Math.cos(a)];
    for (const c of near) hurt(r, c, dir, middle(c), 'machine', CLAW);
    r.events.push({ type: 'swipe', side, hit: near.length > 0 });
  }
  if (l.claw.t >= CLAW.time)
    l.claw = fire || inReach(r).length > 0 ? { side: side > 0 ? -1 : 1, t: 0 } : null;
}

function spit(r: Ride, land: Land, target: Foe | null, dt: number) {
  const l = r.lizard;
  l.spit = Math.max(0, l.spit - dt);
  if (!r.riding) l.asked = false;
  if (!l.asked || l.spit > 0 || l.flip !== null) return;
  l.asked = false;
  const from = mouthOf(r);
  let to: Vec3 = [Math.sin(l.yaw), 0, Math.cos(l.yaw)];
  if (target) {
    const m = middle(target);
    const d = Math.hypot(m[0] - from[0], m[1] - from[1], m[2] - from[2]) || 1;
    const off = wrap(Math.atan2(m[0] - from[0], m[2] - from[2]) - l.yaw);
    // Its neck turns only so far: what is behind it is yours to shoot.
    if (Math.abs(off) < 1.3)
      to = [(m[0] - from[0]) / d, (m[1] - from[1]) / d, (m[2] - from[2]) / d];
  }
  r.balls.push({
    id: r.nextId++,
    pos: from,
    dir: to,
    left: Math.min(SPIT.range, sandAt(land, from, to)),
    age: 0,
  });
  r.events.push({ type: 'spit', id: r.nextId - 1, from });
  l.spit = l.stand > 0.5 ? SPIT.every.two : SPIT.every.four;
}

function flyBalls(r: Ride, dt: number) {
  r.balls = r.balls.filter((b) => {
    b.age += dt;
    const step = Math.min(b.left, (SPIT.speed + Math.max(0, r.lizard.speed)) * dt);
    let hit = step;
    for (const c of r.crabs) {
      if (!canHit(c)) continue;
      const t = hits(b.pos, b.dir, step, c);
      if (t !== null) hit = Math.min(hit, t);
    }
    b.pos = along(b.pos, b.dir, hit);
    b.left -= hit;
    if (hit === step && b.left > 0) return true;
    for (const c of r.crabs) {
      if (!canHit(c)) continue;
      const m = middle(c);
      const d: Vec3 = [m[0] - b.pos[0], m[1] - b.pos[1], m[2] - b.pos[2]];
      const far = Math.hypot(...d);
      if (far > SPIT.blast + FOES[c.kind].r) continue;
      const out: Vec3 = far > 0.3 ? [d[0] / far, 0, d[2] / far] : b.dir;
      hurt(r, c, out, m, 'machine', SPIT);
    }
    r.events.push({ type: 'burn', pos: b.pos });
    return false;
  });
}

/* ── The crabs ─────────────────────────────────────────────── */

/** A place ahead of you for a crab to come up: further off the faster you go. */
function ahead(r: Ride, land: Land): Vec2 {
  const { pos, yaw } = youAt(r);
  const speed = r.riding ? Math.max(0, r.lizard.speed) : 0;
  const a = yaw + (r.rand() - 0.5) * 1.1;
  const d = 26 + speed * 1.5 + r.rand() * 22;
  return land.hold([pos[0] + Math.sin(a) * d, pos[1] + Math.cos(a) * d], 3);
}

/** One of them, `deep` under the sand, its face to you. */
function bury(r: Ride, land: Land, kind: FoeKind, at: Vec2, deep: number): Foe {
  const you = youAt(r).pos;
  const c: Foe = {
    id: r.nextId++,
    kind,
    pos: at,
    y: land.floor(...at) - deep,
    hp: FOES[kind].hp * hardOf(r).hp,
    yaw: Math.atan2(you[0] - at[0], you[1] - at[1]),
    state: 'drop',
    since: 0,
    side: r.rand() < 0.5 ? -1 : 1,
    turnAt: 0.5 + r.rand(),
    push: [0, 0],
    hurt: 0,
  };
  c.full = c.hp;
  r.crabs.push(c);
  return c;
}

function dig(r: Ride, land: Land, kind: FoeKind, at = ahead(r, land)): Foe {
  const deep = kind === 'nest' ? NEST.deep : DEEP * (likeCrab(kind) === 'brute' ? 1.6 : 1);
  const c = bury(r, land, kind, at, deep);
  if (kind === 'nest') Object.assign(c, { brood: broodOf(r.wave), hatch: NEST.hatch });
  r.events.push({ type: 'dig', pos: [at[0], land.floor(...at), at[1]], kind: likeCrab(kind) });
  return c;
}

/** One of them comes up out of the sand right at a place, as the story tells it to. */
export function ambush(r: Ride, land: Land, kind: FoeKind, at: Vec2): Foe {
  if (kind !== 'scorpion') return dig(r, land, kind, land.hold(at, 1.4));
  const c = bury(r, land, kind, land.hold(at, 3), UNDER);
  c.calm = true;
  c.scorpion = newScorpion(c.hp);
  return c;
}

/** A Scavenger steps out from behind something: on his feet, no sand about it. */
export function stepsOut(r: Ride, land: Land, kind: RaiderKind, at: Vec2): Foe {
  const c = bury(r, land, kind, land.hold(at, 1), 0);
  c.state = 'run';
  c.raider = newRaider();
  return c;
}

/** Something has its jaws in you: it costs you ground, and in the game some life. */
function bite(r: Ride, land: Land, c: Foe, cost = BITE[c.kind]) {
  // It snaps where you were.
  if (rollingOnFoot(r)) return;
  const { kind } = c;
  const you = youAt(r).pos;
  const d = Math.hypot(you[0] - c.pos[0], you[1] - c.pos[1]) || 1;
  const { shove } = FOES[kind];
  const s = mountOf(r)?.snail;
  if (r.riding) r.lizard.speed *= 0.35;
  else if (s) s.speed *= 0.35;
  else
    r.you.pos = land.hold(
      [
        r.you.pos[0] + ((you[0] - c.pos[0]) / d) * shove,
        r.you.pos[1] + ((you[1] - c.pos[1]) / d) * shove,
      ],
      0.6,
    );
  r.events.push({ type: 'nip', kind: likeCrab(kind) });
  if (!r.game || r.spare > 0) return;
  r.spare = SPARE;
  r.life = Math.max(0, r.life - cost);
  if (r.life > 0 || r.over) return;
  r.over = true;
  r.events.push({ type: 'over', wave: r.wave, beaten: r.popped });
}

/** A mound breaks out of the sand, and its termites come out one by one until it is broken. */
function stepNest(r: Ride, land: Land, c: Foe, dt: number) {
  const floor = land.floor(...c.pos);
  if (c.state === 'drop') {
    c.y = Math.min(floor, c.y + NEST.rise * dt);
    if (c.y >= floor) c.state = 'run';
    return;
  }
  c.y = floor;
  c.hatch = (c.hatch ?? 0) - dt;
  const out = inWave(r).filter((o) => o.kind !== 'nest' && o.state !== 'pop').length;
  if (!c.brood?.length || c.hatch > 0 || out >= hardOf(r).out || r.over) return;
  c.hatch = NEST.hatch;
  const you = youAt(r).pos;
  const a = Math.atan2(you[0] - c.pos[0], you[1] - c.pos[1]) + (r.rand() - 0.5) * 1.6;
  const off = FOES.nest.r + 2;
  dig(r, land, c.brood.shift() as FoeKind, [
    c.pos[0] + Math.sin(a) * off,
    c.pos[1] + Math.cos(a) * off,
  ]);
}

/** A mason in the air. Returns once it is down, its bite done or missed. */
function spring(r: Ride, land: Land, c: Foe, floor: number, low: boolean) {
  const [from, to] = [c.from ?? c.pos, c.to ?? c.pos];
  const u = clamp((c.since - SPRING.wind) / SPRING.fly, 0, 1);
  c.pos = land.hold([from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u], 1.4, c.y);
  c.y = land.floor(...c.pos) + SPRING.high * Math.sin(u * Math.PI);
  if (u < 1) return;
  c.y = floor;
  const you = youAt(r).pos;
  const d = Math.hypot(you[0] - c.pos[0], you[1] - c.pos[1]);
  if (low && !r.over && d < FOES[c.kind].reach + girthOf(r)) bite(r, land, c);
  c.state = 'back';
  c.since = 0;
}

/** How far the lizard's body goes before and behind where you sit (m). */
const LONG = { front: 3.6, back: 4.5 };
/** What a scorpion knows of you. */
function preyOf(r: Ride, land: Land, c: Foe): Prey {
  const { pos, yaw } = youAt(r);
  const snail = mountOf(r)?.snail;
  const speed = r.riding ? r.lizard.speed : (snail?.speed ?? r.you.speed);
  const [s, k] = [Math.sin(yaw), Math.cos(yaw)];
  // The lizard is long: what counts is the part of it that is nearest.
  const along = r.riding
    ? clamp((c.pos[0] - pos[0]) * s + (c.pos[1] - pos[1]) * k, -LONG.back, LONG.front)
    : 0;
  return {
    pos: [pos[0] + s * along, pos[1] + k * along],
    you: { pos, yaw },
    vel: [s * speed, k * speed],
    low: r.riding ? r.lizard.y - land.floor(...r.lizard.pos) < 1.6 : r.jump === null,
    girth: girthOf(r),
    // The boss has you to himself: whatever is up digs in.
    over: r.over || r.boss !== null,
    haste: hardOf(r).haste,
    bite: (cost) => bite(r, land, c, cost),
    tell: (what, at) => r.events.push({ type: 'scorpion', what, pos: at }),
    rand: r.rand,
  };
}

/** Somewhere ahead another scorpion digs itself in, unseen. */
function hideScorpions(r: Ride, land: Land, dt: number) {
  if (r.boss) {
    r.crabs = r.crabs.filter((c) => c.scorpion?.act !== 'lurk');
    r.den = Math.max(r.den, FIRST_DEN);
    return;
  }
  const out = r.crabs.filter((c) => c.kind === 'scorpion').length;
  if (r.over || out >= densOf(r.game, r.wave)) return;
  r.den -= dt;
  if (r.den > 0) return;
  const at = denFor(youAt(r), land, r.rand);
  r.den = at ? NEXT_DEN[r.game ? 'game' : 'ride'] : 1;
  if (!at) return;
  const c = bury(r, land, 'scorpion', at, UNDER);
  c.calm = true;
  c.scorpion = newScorpion(c.hp);
}

function stepCrab(r: Ride, land: Land, c: Foe, dt: number) {
  const spec = FOES[c.kind];
  if (c.struck !== undefined) c.struck += dt;
  if (c.stun && c.stun > 0 && c.state !== 'pop' && c.state !== 'leap') {
    c.stun = Math.max(0, c.stun - dt);
    c.hurt = Math.max(0, c.hurt - dt * 6);
    c.pos = land.hold([c.pos[0] + c.push[0] * dt, c.pos[1] + c.push[1] * dt], 1, c.y);
    if (c.state !== 'drop') c.y = land.floor(...c.pos);
    const fade = Math.exp(-6 * dt);
    c.push = [c.push[0] * fade, c.push[1] * fade];
    return;
  }
  if (c.scorpion && c.state !== 'pop') {
    stepScorpion(c, c.scorpion, land, preyOf(r, land, c), dt);
    return;
  }
  if (c.raider && c.state !== 'pop') {
    stepRaider(
      c,
      c.raider,
      land,
      {
        pos: youAt(r).pos,
        y: r.you.y,
        over: r.over,
        others: r.crabs,
        rand: r.rand,
        bite: (cost) => bite(r, land, c, cost),
        tell: (what, from, to) => r.events.push({ type: 'raider', what, from, to }),
      },
      dt,
    );
    return;
  }
  // What he and his lobster do is their own (tantrum-boss.ts).
  if (isBoss(c)) return;
  c.since += dt;
  c.hurt = Math.max(0, c.hurt - dt * 6);
  if (c.state === 'pop') return;
  if (c.kind === 'nest') {
    stepNest(r, land, c, dt);
    return;
  }
  const floor = land.floor(...c.pos);
  if (c.state === 'drop') {
    c.y += DIG_SPEED * dt;
    if (c.y < floor) return;
    c.y = floor;
    c.state = 'run';
    c.since = 0;
    r.events.push({ type: 'land', pos: [c.pos[0], floor, c.pos[1]], kind: likeCrab(c.kind) });
    return;
  }
  if (c.state !== 'leap') c.y = floor;
  const you = youAt(r).pos;
  const dx = you[0] - c.pos[0];
  const dz = you[1] - c.pos[1];
  const d = Math.hypot(dx, dz) || 1;
  const to: Vec2 = [dx / d, dz / d];
  const reach = spec.reach + girthOf(r);
  const low = r.riding ? r.lizard.y - floor < 1.6 : r.jump === null;
  const s = mountOf(r)?.snail;
  if (s && s.tuck > 0.8 && s.speed > TRAMPLE && likeCrab(c.kind) === 'scuttler') {
    // Rolling, the shell flattens the small ones.
    if (d < SNAIL.r + spec.r) {
      burst(c);
      return;
    }
  }
  if (
    r.riding &&
    likeCrab(c.kind) === 'scuttler' &&
    low &&
    d < 2.6 + spec.r &&
    Math.abs(r.lizard.speed) > TRAMPLE
  ) {
    burst(c);
    return;
  }
  const gold = c.kind === 'golden';
  const face = Math.atan2(dx, dz);
  c.yaw += wrap((gold ? crabYaw(face, c.side, c.state) : face) - c.yaw) * Math.min(1, dt * 6);
  if (c.calm) return;
  if (c.state === 'leap') {
    spring(r, land, c, floor, low);
    return;
  }
  let go = 0;
  let side = 0;
  if (r.over) {
    // It is done with you: it wanders off.
    c.state = 'back';
    go = -0.6;
  } else if (c.state === 'snap') {
    const was = c.since - dt;
    const shut = SNAP_TIME * SNAP_AT;
    if (was < shut && c.since >= shut && low && d < reach + 1) bite(r, land, c);
    if (c.since >= SNAP_TIME) {
      c.state = 'back';
      c.since = 0;
    }
  } else if (c.state === 'back') {
    go = -0.6;
    side = c.side * 0.8;
    if (c.since >= BACK_TIME) {
      c.state = 'run';
      c.since = 0;
    }
  } else if (d < reach) {
    c.state = 'snap';
    c.since = 0;
  } else {
    c.turnAt -= dt;
    if (c.turnAt <= 0 && !gold) {
      c.side = -c.side;
      c.turnAt = 0.7 + r.rand() * 1.1;
      if (c.kind === 'mason' && d > SPRING.near && d < SPRING.far) {
        // It springs at where you will be.
        const lead = r.riding ? r.lizard.speed * (SPRING.wind + SPRING.fly) * 0.8 : 0;
        const { yaw } = r.lizard;
        c.state = 'leap';
        c.since = 0;
        c.from = c.pos;
        c.to = [
          you[0] + Math.sin(yaw) * lead - to[0] * 2,
          you[1] + Math.cos(yaw) * lead - to[1] * 2,
        ];
        return;
      }
    }
    side = c.side * Math.min(0.8, d / 40);
    go = Math.sqrt(1 - side * side);
    if (gold) [go, side] = goldGo(c, d);
  }
  let ax = 0;
  let az = 0;
  for (const o of r.crabs) {
    if (o === c || o.state === 'pop' || o.state === 'drop') continue;
    const ox = c.pos[0] - o.pos[0];
    const oz = c.pos[1] - o.pos[1];
    const od = Math.hypot(ox, oz);
    const min = spec.r + FOES[o.kind].r + 0.4;
    if (od < 0.01 || od >= min) continue;
    ax += (ox / od) * (min - od) * 4;
    az += (oz / od) * (min - od) * 4;
  }
  const speed = spec.speed * HASTE * hardOf(r).haste;
  c.pos = land.hold(
    [
      c.pos[0] + ((to[0] * go + to[1] * side) * speed + c.push[0] + ax) * dt,
      c.pos[1] + ((to[1] * go - to[0] * side) * speed + c.push[1] + az) * dt,
    ],
    1.4,
    c.y,
  );
  const fade = Math.exp(-6 * dt);
  c.push = [c.push[0] * fade, c.push[1] * fade];
}

/* ── One step ──────────────────────────────────────────────── */

/** What Emperor Tantrum may do to you and the sand. */
function handsOf(r: Ride, land: Land, fire = false): Hands {
  const you = youAt(r);
  return {
    you,
    high: Math.max(0, feetOf(r) - land.floor(...(r.riding ? r.lizard.pos : you.pos))),
    fire,
    dig: (kind, at) => dig(r, land, kind, at),
    bite: (c) => bite(r, land, c),
    won: () => {
      r.life = LIFE;
      r.popped++;
    },
  };
}

/** The hunt for Emperor Tantrum begins (tantrum-boss.ts). */
export function hunt(r: Ride, land: Land) {
  r.queue = [];
  r.wait = NEXT_WAIT;
  startHunt(r, land, handsOf(r, land));
}

/** Eye to eye with him, you stand and turn to him. */
function staredDown(r: Ride): RidePad {
  const { pos, yaw } = youAt(r);
  const at = r.boss?.lobster.pos ?? pos;
  const off = wrap(Math.atan2(at[0] - pos[0], at[1] - pos[1]) - yaw);
  return { x: clamp(-off * 2, -1, 1), y: 0, fire: false };
}

/** The land with the mounds and the lobster on it: you go round one, over it, or slide down its
 * side. */
const withNests = (r: Ride, land: Land): Land =>
  withCones(
    land,
    r.crabs.flatMap((c) => {
      if ((c.kind !== 'nest' && c.kind !== 'lobster') || c.state === 'pop') return [];
      const high = c.kind === 'nest' ? NEST.high : LOBSTER.high;
      return [{ pos: c.pos, r: FOES[c.kind].r, y: c.y, high }];
    }),
  );

/** Whether Fire gathers a big ray when you hold it: aimed by hand, with the ray gun. */
export const gathers = (r: Ride) => r.sight !== null && onFeet(r) && r.gun === 'ray' && !r.over;

/** One step of the ride. Leaps and getting on or off are their own calls, between steps. */
export function stepRide(r: Ride, land: Land, given: RidePad, dt: number) {
  // With no life left the lizard only lies there.
  const pad =
    r.boss?.phase === 'stare' ? staredDown(r) : r.over || watching(r.boss) ? STILL : given;
  const ground = withNests(r, land);
  if (r.riding) run(r, ground, pad.x, pad.y, dt);
  else if (r.jump || r.on !== null) {
    if (r.jump) flyOver(r, dt);
    else rideSnail(r, ground, pad, dt);
    if (!r.riding) follow(r, ground, dt);
  } else {
    const you = r.you;
    const slide = you.roll?.slide;
    const roll = stepRoll(you, dt);
    const { sight } = r;
    if (!roll && !sight) you.yaw = wrap(you.yaw - pad.x * WALK_TURN * dt);
    const { pos: at } = you;
    const wary =
      pad.fire ||
      r.boss !== null ||
      r.crabs.some(
        (c) =>
          c.state !== 'pop' &&
          // One that still hides gives nothing away.
          c.scorpion?.act !== 'lurk' &&
          Math.hypot(c.pos[0] - at[0], c.pos[1] - at[1]) < WARY,
      );
    if (wary) brokeStride(you);
    const boxing = box(r, ground, dt);
    const on = sight && wayOn(sight, pad);
    if (sight && on) {
      if (pad.fire) sight.hot = KEEPS_ON;
      lookAlong(sight, pad.x, wary, dt);
      if (pad.fire && r.gun !== 'saber') drawLook(r, dt);
      if (!roll && !boxing) {
        // With somebody about you keep your face to where you look; alone you turn where you go.
        const faces = wary || sight.hot > 0 ? sight.yaw : on.push > 0.1 ? on.yaw : you.yaw;
        you.yaw = wrap(you.yaw + wrap(faces - you.yaw) * (1 - Math.exp(-(wary ? 16 : 11) * dt)));
        const ahead = paceOf(you, { y: on.push }, { walk: WALK, run: SPRINT_ON_FOOT }, dt);
        // Backward is slower, but never slow.
        const back = wary && pad.y < 0 ? 1 + 0.25 * pad.y : 1;
        you.speed = toward(you.speed, ahead * back, 34 * dt);
      }
      // Down on your hip you still turn to where you aim.
      if (slide !== undefined)
        you.yaw = wrap(you.yaw + wrap(sight.yaw - you.yaw) * (1 - Math.exp(-16 * dt)));
    } else if (!roll && !boxing) {
      const ahead = paceOf(you, pad, { walk: WALK, run: SPRINT_ON_FOOT }, dt);
      you.speed = toward(you.speed, pad.y < 0 ? pad.y * WALK * 0.5 : ahead, 30 * dt);
    }
    if (on && on.push > 0.1 && slide === undefined) r.going = on.yaw;
    const way = slide ?? (roll || !sight ? you.yaw + (roll?.turn ?? 0) : r.going);
    const by = (roll?.speed ?? (boxing ? 0 : you.speed)) * dt;
    const to: Vec2 = [you.pos[0] + Math.sin(way) * by, you.pos[1] + Math.cos(way) * by];
    you.pos = settle(ground, you.pos, to, 0.6, dt, 'walks');
    if (Math.hypot(you.pos[0] - at[0], you.pos[1] - at[1]) < Math.abs(by) * 0.5) brokeStride(you);
    you.y = land.floor(...you.pos);
    follow(r, ground, dt);
  }
  for (const id of stepHerd(r.wild, youAt(r), r.on, land, r.rand, dt))
    r.events.push({ type: 'wild', id });
  for (const { snail } of r.wild)
    for (const { type: what } of takeSnailEvents(snail))
      r.events.push({ type: 'snail', what, pos: [snail.pos[0], snail.y, snail.pos[1]] });
  r.settle = Math.max(0, r.settle - dt);
  if (r.boss) stepBoss(r, land, handsOf(r, land, given.fire), dt);
  else if (r.over) r.queue = [];
  else if (r.wait >= 0) {
    r.wait -= dt;
    if (r.wait < 0) {
      r.wave++;
      r.queue = r.game ? gameWave(r.wave) : waveOf(r.wave);
      r.digIn = 0;
      r.events.push({ type: 'wave', wave: r.wave, count: r.queue.length });
    }
  } else {
    r.digIn -= dt;
    if (r.queue.length > 0 && inWave(r).length < hardOf(r).out && r.digIn <= 0) {
      dig(r, land, r.queue.shift() as FoeKind);
      r.digIn = DIG_GAP;
    }
  }
  r.spare = Math.max(0, r.spare - dt);
  r.hush = Math.max(0, r.hush - dt);
  const seen = crossOn(r, land);
  // A blade needs nobody under the cross.
  const target = seen && r.gun !== 'saber' ? seen.foe : findTarget(r);
  r.target = target?.id ?? null;
  const goal = seen && r.gun !== 'saber' ? seen.at : target && middle(target);
  const ready = !seen || pad.fire || (r.sight?.hot ?? 0) > 0 || target !== null;
  aimGun(r, ready ? goal : null, dt);
  r.cool = Math.max(0, r.cool - dt);
  const free = (!rollingOnFoot(r) || sliding(r.you)) && !punching(r.fists);
  const fires = pad.fire && free;
  if (gathers(r)) {
    // A tap shoots; held down it gathers, and letting go gives the big ray.
    stepCharge(r.charge, pad.fire, dt, r.target !== null);
    const { owes } = r.charge;
    if (owes && free && r.cool === 0) {
      shoot(r, land, 'ray', goal, owes === 'big');
      r.charge.owes = null;
      r.cool = GUNS.ray.every;
      if (r.sight) r.sight.hot = KEEPS_ON;
    }
  } else {
    r.charge = newCharge();
    if (r.gun !== 'saber' && fires && r.cool === 0) {
      shoot(r, land, r.gun, goal);
      r.cool = GUNS[r.gun].every;
    }
  }
  slash(r, target, fires, dt);
  flyBolts(r, dt);
  swipe(r, pad.fire, dt);
  spit(r, land, target, dt);
  flyBalls(r, dt);
  hideScorpions(r, land, dt);
  for (const c of r.crabs) stepCrab(r, land, c, dt);
  const you = youAt(r).pos;
  r.crabs = r.crabs.filter((c) => {
    if (c.state === 'pop') {
      if (c.cut) {
        r.popped++;
        return false;
      }
      if (c.since < (c.kind === 'lizardman' ? FALL_TIME : c.raider ? DOWN_TIME : POP_TIME))
        return true;
      r.popped++;
      r.events.push({ type: 'pop', pos: middle(c), kind: likeCrab(c.kind), id: c.id });
      return false;
    }
    if (isBoss(c) || Math.hypot(c.pos[0] - you[0], c.pos[1] - you[1]) < LOST) return true;
    // A scorpion you outran is gone; another hides further on.
    if (c.kind === 'scorpion') return false;
    if (c.kind === 'nest') {
      // A mound left behind comes up again ahead of you, as broken as it was.
      c.pos = ahead(r, land);
      c.y = land.floor(...c.pos) - NEST.deep;
      c.state = 'drop';
      return true;
    }
    r.queue.push(c.kind);
    return false;
  });
  if (!r.over && !r.boss && r.wait < 0 && r.queue.length === 0 && inWave(r).length === 0) {
    r.wait = NEXT_WAIT;
    r.life = Math.min(LIFE, r.life + MEND);
    r.events.push({ type: 'clear', wave: r.wave });
    if (r.game && isBossWave(r.wave)) hunt(r, land);
  }
}

/** The events since the last call, handed over once. */
export function takeEvents(r: Ride): RideEvent[] {
  const out = r.events;
  r.events = [];
  return out;
}
