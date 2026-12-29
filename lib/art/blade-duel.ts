/**
 * The light blade fight (docs/specs/drive-blade.md): you against crabs, then robots, then the
 * rival, on the round floor of the pirates' ball room. Pure rules: no three.js.
 *
 * Asked 2026-12-24: "the core is the lightsaber fights … it has to look cool and fluid and natural …
 * he can just cut crabs and leave like a trail of light as he slices them in pieces of 2 after like a
 * few hits … But then he fights like other robots and then lightsaber people"; "you jump once, it
 * puts you high, a second jump you do the front flip, then you can attack through it"; "force
 * elements that push people back"; "what could be innovative that … no one's ever done before".
 *
 * The new thing is **hung light**: every cut stays in the air where you made it. Push, and all the
 * light you have hung flies at whoever is in front of you. Blows you land charge the Force, and a
 * push with a full charge also calls the place you fight in (a `Power`).
 */

import {
  BALANCE,
  BLOCK,
  blockWindow,
  COMBO_TIME,
  type ComboId,
  comboOf,
  DRUNK,
  isRed,
  JUMP_CALL,
  lurch,
  PATIENCE,
  type Phrase,
  type Press,
  phraseOf,
  recovery,
  SAND,
  SPECIAL,
  specialOf,
  type Why,
} from './blade-craft';
import {
  CHAIN,
  chainOf,
  FINISHERS,
  fromAir,
  isFinish,
  isKick,
  MOVES,
  type MoveId,
  PASSING,
  PUSH,
  RAISE,
} from './blade-moves';
import { LANCE_CHAIN, LANCER } from './lance-moves';

export type Vec2 = [number, number];
/** Mason, warden and queen live in the mounds (lib/art/mound-hunt.ts). */
export type FoeKind =
  | 'scuttler'
  | 'brute'
  | 'drifter'
  | 'sneak'
  /** The living lizard men, with lances. Asked 2026-12-27: "some real lizard men". */
  | 'hunter'
  | 'stalker'
  | 'guard'
  | 'rival'
  /** The bosses before Eclipse, asked 2026-12-27: "the golden head, la tête en brosse, and the fur". */
  | 'hask'
  | 'regent'
  | 'mason'
  | 'warden'
  | 'queen'
  /** The robots of the radio tower (lib/art/tower-fight.ts). */
  | 'lookout'
  | 'climber'
  | 'furnace'
  | 'operator';
export type Kind = 'you' | FoeKind;

export type Act =
  | 'free'
  | 'strike'
  | 'guard'
  /** Off the floor: a jump, or a flip (`turns` says how many). */
  | 'air'
  | 'push'
  /** Knocked back. */
  | 'reel'
  /** Guard broken, on one knee: anyone can end it. */
  | 'open'
  /** Two blades locked. */
  | 'lock'
  /** Thrown back through the air by two blades that met up there. */
  | 'blown'
  | 'down'
  /** Crabs: dropping in, snapping, backing off. */
  | 'drop'
  | 'snap'
  | 'back'
  /** The mounds' aliens: springing at you, and raising a bud. */
  | 'leap'
  | 'build'
  /** The tower's lookouts: the rifle on you, before the shot. */
  | 'aim';

export interface Body {
  /** Life, guard strength, metres a second, how wide it stands. */
  life: number;
  poise: number;
  speed: number;
  r: number;
  /** A blade in its hands. */
  armed: boolean;
}

export const BODIES: Record<Kind, Body> = {
  you: { life: 100, poise: 100, speed: 6.2, r: 0.6, armed: true },
  scuttler: { life: 20, poise: 0, speed: 5, r: 0.95, armed: false },
  brute: { life: 62, poise: 0, speed: 3.2, r: 1.05, armed: false },
  drifter: { life: 58, poise: 45, speed: 3.8, r: 0.6, armed: true },
  sneak: { life: 46, poise: 40, speed: 4.4, r: 0.6, armed: true },
  hunter: { life: 100, poise: 42, speed: 4, r: 0.65, armed: true },
  stalker: { life: 84, poise: 38, speed: 4.6, r: 0.6, armed: true },
  guard: { life: 60, poise: 50, speed: 4.2, r: 0.6, armed: true },
  rival: { life: 540, poise: 170, speed: 5.6, r: 0.6, armed: true },
  hask: { life: 390, poise: 160, speed: 4.3, r: 0.75, armed: true },
  regent: { life: 330, poise: 130, speed: 5.8, r: 0.6, armed: true },
  mason: { life: 20, poise: 0, speed: 6.4, r: 0.8, armed: false },
  warden: { life: 70, poise: 46, speed: 4.4, r: 1.15, armed: false },
  queen: { life: 340, poise: 0, speed: 2.1, r: 1.9, armed: false },
  lookout: { life: 40, poise: 0, speed: 4.2, r: 0.65, armed: false },
  climber: { life: 34, poise: 0, speed: 6.4, r: 0.85, armed: false },
  furnace: { life: 130, poise: 80, speed: 1.9, r: 1.15, armed: false },
  operator: { life: 320, poise: 0, speed: 4.6, r: 0.95, armed: false },
};

/** Who comes, in order (his words: crabs, "then … other robots and then lightsaber people"). */
export const STAGES: { name: string; foes: FoeKind[] }[] = [
  { name: 'Space crabs', foes: ['scuttler', 'scuttler', 'scuttler'] },
  { name: 'The brute', foes: ['scuttler', 'brute', 'scuttler'] },
  { name: 'Lizard men', foes: ['drifter', 'sneak'] },
  { name: 'Lances', foes: ['hunter', 'stalker'] },
  { name: 'Pirate guards', foes: ['guard', 'guard'] },
  { name: 'The Regent', foes: ['regent'] },
  { name: 'The whole watch', foes: ['guard', 'guard', 'guard'] },
  { name: 'Captain Hask', foes: ['hask'] },
  { name: 'Eclipse', foes: ['rival'] },
];

/**
 * A fight that leads somewhere: rooms joined by tunnels, one stage in each, in place of the round
 * floor. The next stage waits until you have walked there.
 */
export interface Quest {
  stages: { name: string; foes: FoeKind[] }[];
  /** Holds a spot on the floor of the rooms opened so far. */
  keep(p: Vec2, open: number): Vec2;
  /** The middle of a stage's room, and where you start in it. */
  middle(stage: number): Vec2;
  start(stage: number): Vec2;
  arrived(p: Vec2, stage: number): boolean;
  /** Which way to walk from here to reach a stage's room (radians). */
  way(p: Vec2, stage: number): number;
  /** What its own creatures do. */
  step(d: Duel, f: Fighter, dt: number): void;
  /** A stage has just been cleared. */
  cleared?(d: Duel, stage: number): void;
}

/** A small spire an alien is raising: grown (1), another comes out of it. Any cut brings it down. */
export interface Bud {
  id: number;
  pos: Vec2;
  grown: number;
}

/* ── Numbers ───────────────────────────────────────────────── */

/** The floor you fight on, inside the broken ring (m). */
export const RING = 13;
/** A jump: up, and the pull back down. A back flip goes straight into its turn. */
export const JUMP = 10.8;
export const BACK_JUMP = 10.4;
export const GRAVITY = 25;
/** How high one flip takes you, and two, and three, wherever you were when you pressed (m). */
export const FLIP_TOP = [4.6, 7.6, 10.2];
/** A flip's slowest and fastest turn (rad/s), and how long before the floor it is over (s). */
export const FLIP_SPIN = [5.6, 14];
const FLIP_OPEN = 0.22;
/** A press this early still counts once you are free (s). */
export const BUFFER = 0.3;
/** A broken guard stays open this long; the rival's last one until you end it. */
export const OPEN_TIME = 3.4;
/** Pushing: how far, how wide, how often. */
export const FORCE = { reach: 9, arc: 0.95, wait: 0.9, knock: 13, height: 1 };
/** Hung light: how long it stays, how much of it, how fast it flies, its share of the cut. */
export const HANG = { life: 3.2, most: 5, speed: 21, far: 20, share: 0.55, r: 1.5 };
/** This much damage dealt fills the Force. */
export const CHARGE = 110;
/** What a place does to whoever it catches. */
export const CALLED = { damage: 26, knock: 9, float: 1.7, height: 1.5, held: 1.9, graze: 8 };
/** The rival calls the place too, from its second phase on: how often, and what it does to you. */
export const RIVAL_CALL = { wait: 9, share: 0.5, held: 0.9 };
/** Two blades landing within this of each other lock (s). */
export const LOCK_NEAR = 0.15;
/**
 * A lock: what a tap is worth, how long it holds at most, how long until the next, how far apart the
 * two stand, the moment at its start when neither gives way (s), how fast the two of them wheel round
 * together to face the view (rad/s), and how slowly the world runs as the blades meet.
 *
 * It has two parts. `turn` seconds in, the blades grind home a second time, both start again from
 * the middle, and the pair wheels on by `round`, to be seen from the side. Nobody has won before
 * `show` seconds of that: until then a push goes no farther than `least`.
 */
export const LOCK = {
  tap: 0.17,
  /** What losing it costs them. */
  balance: 45,
  most: 6.4,
  wait: 9,
  gap: 1.75,
  hold: 0.35,
  wheel: 2.6,
  slow: { secs: 0.9, to: 0.32 },
  turn: 1.7,
  show: 1.5,
  least: 0.7,
  round: Math.PI / 2 - 0.58,
};
/**
 * Blades that meet in the air: both this high at least, this near, not again for `wait` seconds. For
 * `meet` seconds the two swing in on each other, `gap` apart, until the blades touch. Then each is
 * thrown up and back, tumbles over once when there is `room` under it, and slides to a stop.
 */
export const AIR = {
  high: 1.1,
  reach: 3.8,
  gap: 2,
  meet: 0.13,
  wait: 4,
  up: 5.6,
  back: 8.5,
  room: 2,
  skid: 0.55,
};
/** Eclipse steps off and holds a pose: for how long, how far off, and at most how often (s, m, s). */
export const PAUSE = { time: 1.9, room: 5.6, wait: 7 };
/** The lizard men are in no hurry: farther off than this they walk up to you, at this share of their speed (m). */
export const STROLL = { from: 4.4, pace: 0.55 };

/**
 * How the ones who fence alone do it. Eclipse can do everything. Hask is slow and heavy: he stays on
 * the floor, walks through light cuts and brings the blade down from above. The Regent is quick:
 * point first, blade thrown from afar, and gone again behind a last cut.
 */
export interface Style {
  /** How often a guard meets your blow, and how fast its own blows load: at first, more each phase. */
  guard: number;
  pace: [number, number];
  /** Goes up over you, or meets you there. */
  leaps: boolean;
  /** Light cuts do not stop it. */
  heavy: boolean;
  /** From a few steps off; from across the floor (null: never); in place of a chain, and how often. */
  close: MoveId;
  far: MoveId | null;
  special: MoveId;
  often: number;
  /** How often it leaves behind a last cut. */
  parts: number;
  /** How much harder it hits than its cuts would. */
  bite: number;
}
export const STYLES: Partial<Record<Kind, Style>> = {
  rival: {
    guard: 0.84,
    pace: [0.46, 0.07],
    leaps: true,
    heavy: false,
    close: 'dash',
    far: 'throw',
    special: 'reap',
    often: 0.15,
    parts: 0.25,
    bite: 1.6,
  },
  hask: {
    guard: 0.72,
    pace: [0.4, 0.05],
    leaps: false,
    heavy: true,
    close: 'dash',
    far: null,
    special: 'hammer',
    often: 0.4,
    parts: 0,
    bite: 1.6,
  },
  regent: {
    guard: 0.82,
    pace: [0.48, 0.06],
    leaps: false,
    heavy: false,
    close: 'lunge',
    far: 'throw',
    special: 'round',
    often: 0.35,
    parts: 0.6,
    bite: 1.5,
  },
};
/** Who fights with a lance, and whether it still has a whole one. */
export const isLancer = (k: Kind) => k === 'hunter' || k === 'stalker';
export const lanced = (f: Fighter) => isLancer(f.kind) && !f.broken;
const strolls = (k: Kind) => k === 'drifter' || k === 'sneak' || isLancer(k);
/** Crabs' snap, as the crab models draw it. */
export const SNAP = { time: 0.8, at: 0.48, reach: 2.5, damage: 9 };
const TAU = Math.PI * 2;

export interface Fighter {
  id: number;
  kind: Kind;
  pos: Vec2;
  y: number;
  vy: number;
  /** Walking speed, and speed from being thrown (dies away). */
  vel: Vec2;
  shove: Vec2;
  yaw: number;
  act: Act;
  /** Seconds in this act (a strike's runs on its own clock). */
  t: number;
  life: number;
  poise: number;
  /** 1 as it is hurt, fading. */
  hurt: number;
  move: MoveId;
  /** The strike has landed; its light has been hung. */
  struck: boolean;
  hungIt: boolean;
  /** A guard is up in the way of its blow; and once it lands: a blade stopped it. */
  met: boolean;
  stopped: boolean;
  /** Its lance is cut in two: it goes on with the front half, held like a blade. */
  broken: boolean;
  /** Guarding: the blow it is meeting, so the blade goes where that one comes from. */
  against: MoveId | null;
  /** Blades locked: how far it is winning (1) or giving way (-1). */
  press: number;
  /** Where in the ground chain the next cut is, and how long the chain stays warm. */
  chain: number;
  /** How many chains it has begun: they take turns. */
  round: number;
  warm: number;
  from: Vec2;
  to: Vec2;
  y0: number;
  spin0: number;
  spin1: number;
  /** Turned over in the air (radians, + forward), where it is headed, how fast. */
  spin: number;
  spinTo: number;
  spinRate: number;
  turns: number;
  /** Seconds left without weight (a place's power). */
  float: number;
  /** Seconds since the feet came down. */
  landed: number;
  /** How long a reel, an open guard or a flight backwards lasts. */
  hold: number;
  /** Seconds left of sliding backwards on its feet. */
  skid: number;
  /** Seconds left of standing off in a pose. */
  pause: number;
  pushWait: number;
  callWait: number;
  /* The computer's side of it. */
  wait: number;
  string: number;
  side: number;
  /** Which of your strikes it has already made up its mind about. */
  read: number;
  /** Blows taken lately: nobody stands there for a fourth. */
  taken: number;
  /** A boss: 1, 2 or 3. */
  phase: number;
  /** Who the strike is meant for (an id; -1 nobody), and how far a thrown blade goes (m). */
  aim: number;
  fling: number;
  /** What a boss is in the middle of saying (blade-craft.ts), and how long it holds the next blow back. */
  phrase: Phrase | null;
  rest: number;
  /** How many of your cuts it has stopped in a row. */
  blocked: number;
  /** Seconds until its balance begins to come back. */
  still: number;
  /** The great move a boss has just seen, and for how long it is ready for that one (s). */
  knows: MoveId | null;
  wary: number;
  /** Seconds left with sand in its eyes. */
  blind: number;
  /** Seconds it has been staggering about like a drunk; 0 while it is not. */
  drunk: number;
  /** What the open hand sends out. */
  cast: 'force' | 'pulse' | 'sand';
}

/** A cut left hanging in the air. */
export interface Hung {
  id: number;
  by: number;
  mine: boolean;
  move: MoveId;
  pos: Vec2;
  y: number;
  yaw: number;
  age: number;
  /** Flying: which way, and how far it has gone; null while it hangs. */
  dir: Vec2 | null;
  gone: number;
  damage: number;
  hit: number[];
}

export type DuelEvent =
  | { type: 'stage'; stage: number; name: string }
  | { type: 'swing'; id: number; move: MoveId }
  /** A blow begins: `red`, no guard holds it. */
  | { type: 'tell'; id: number; red: boolean }
  | { type: 'hit'; id: number; by: number; move: MoveId; heavy: boolean; pos: Vec2; y: number }
  | {
      type: 'clash';
      a: number;
      b: number;
      move: MoveId;
      pos: Vec2;
      y: number;
      parry: boolean;
      air?: boolean;
      /** How many you have turned back in a row. */
      streak?: number;
    }
  | { type: 'slice'; id: number; kind: FoeKind; move: MoveId; yaw: number }
  | { type: 'hang'; hung: number; by: number }
  | { type: 'fly'; count: number; by: number }
  | { type: 'spent'; hung: number }
  | { type: 'push'; id: number }
  | { type: 'burst'; id: number; pos: Vec2; r: number }
  | { type: 'jump'; id: number; turns: number; back: boolean }
  | { type: 'land'; id: number; turns?: number }
  | { type: 'dodge'; id: number; red?: boolean }
  /** A combo's great move begins; and each blow of it but the last. */
  | { type: 'combo'; combo: ComboId }
  | { type: 'early'; id: number; move: MoveId; n: number }
  /** Sand: all round you, or out of the hand into their eyes. */
  | { type: 'pulse'; pos: Vec2 }
  | { type: 'sand'; pos: Vec2; yaw: number }
  | { type: 'break'; id: number }
  /** Its lance is cut in two. */
  | { type: 'snapped'; id: number }
  | { type: 'lock'; a: number; b: number }
  /** The second part of a lock: the blades grind home again. */
  | { type: 'grind' }
  | { type: 'unlock'; won: boolean }
  | { type: 'phase'; phase: number }
  | { type: 'crab'; id: number }
  | { type: 'power'; name: string; at: Vec2; mine: boolean }
  /** In a quest: the way on is open; a bud was cut down, or let another out. */
  | { type: 'open'; stage: number }
  | { type: 'crumble'; bud: number; pos: Vec2 }
  | { type: 'hatch'; bud: number; pos: Vec2 }
  /** You are somewhere else at once: up a stair, a lift. */
  | { type: 'rise' }
  | { type: 'down' }
  | { type: 'won' };

/**
 * What a place does when a full push calls it: a warning (`wind`), the moment it lands, and when it
 * is over (s). `touches` says whether it is hitting a spot on the floor at that age.
 */
export interface Power {
  name: string;
  wind: number;
  land: number;
  over: number;
  /** Starts from whoever calls it rather than from their target. */
  fromCaller?: boolean;
  /**
   * What it does: `lift` takes their weight, `strike` hurts and throws, `hold` closes round them for
   * you to cut, `wall` only stands between: nobody behind it sees, strikes or guards against you.
   */
  does: 'lift' | 'strike' | 'hold' | 'wall';
  /** Whether it is on a spot; `from` is whoever called it, `y` how high the one there is. */
  touches(at: Vec2, age: number, p: Vec2, o: { from: Vec2; y: number }): boolean;
}

/** The ball room's own: the great sphere wakes and everything near loses its weight. */
export const WEIGHTLESS: Power = {
  name: 'Weightless',
  wind: 0.5,
  land: 0.5,
  over: 2.4,
  does: 'lift',
  touches: (_at, age) => age >= 0.5 && age < 0.75,
};

export type Command = 'strike' | 'jump' | 'push' | 'pulse' | 'sand' | 'special';

export interface Pad {
  /** Stick: x right, y away from the camera, each -1..1. */
  x: number;
  y: number;
  guard: boolean;
  /** Which way the camera looks (radians, 0 along +z). */
  view: number;
}

export const REST: Pad = { x: 0, y: 0, guard: false, view: 0 };

/** A button that comes up in the fight, over whoever it is about. */
export type Prompt = {
  kind: 'finish' | 'lock' | 'jump' | 'guard' | 'push';
  foe: number;
  /** Seconds until the blow it answers lands: the ring round the button closes with it. */
  left?: number;
} | null;

export interface Duel {
  you: Fighter;
  foes: Fighter[];
  hung: Hung[];
  stage: number;
  /** Seconds until the next stage comes in, or -1 while one is on. */
  wait: number;
  over: 'none' | 'down' | 'won';
  /** Who you are facing. */
  target: number | null;
  press: { what: Command; left: number } | null;
  /** The Force, 0..1: full, the next push calls the place. */
  charge: number;
  power: Power;
  /** The place at work: where, for how long, whom it has caught. */
  called: { at: Vec2; from: Vec2; mine: boolean; age: number; hit: number[] } | null;
  /** Blades locked: with whom, how it is going (-1 lost, 1 won), for how long, and which way you
   * come to face (radians; null: as you stood). */
  lock: {
    foe: number;
    push: number;
    t: number;
    yaw: number;
    face: number | null;
    side: boolean;
  } | null;
  lockWait: number;
  /** Two blades about to meet in the air: with whom, out of which move, where, which way from you. */
  air: { foe: number; move: MoveId; mid: Vec2; y: number; dir: Vec2 } | null;
  /** Seconds until blades may meet in the air again, and until Eclipse may stand off again. */
  airWait: number;
  pauseWait: number;
  /** The ways worth looking here (radians): a lock wheels round until you face the nearest one. */
  vistas: number[];
  quest: Quest | null;
  buds: Bud[];
  /** How many have hatched in this stage. */
  hatched: number;
  /** The world stands still, or runs slow, for this long (real seconds). */
  stop: number;
  slow: number;
  slowTo: number;
  strikes: number;
  /** Seconds since Guard was pressed, and how often it was lately with no blow to meet. */
  raised: number;
  eager: number;
  guarding: boolean;
  /** Blows turned back in a row. */
  streak: number;
  /** What you pressed since your chain began, how long ago the last one was, and the combo you are in. */
  pressed: string;
  since: number;
  combo: ComboId | null;
  /** The special button is up: about whom, why, and for how much longer; and until it may come again. */
  special: { foe: number; why: Why; left: number } | null;
  specialWait: number;
  /** How many specials you have done, and the last of them. */
  specials: number;
  lastSpecial: MoveId | null;
  /** Your blows in a row on the same one, and how long ago the last was. */
  flurry: { foe: number; n: number; since: number };
  /** Handfuls of sand you hold; null where there is none to use. */
  sand: number | null;
  /** How many you have finished: the ways to do it take turns. */
  ended: number;
  /** Seconds until another foe may start on you. */
  turn: number;
  nextId: number;
  time: number;
  events: DuelEvent[];
  rand: () => number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const gapOf = (a: Fighter, b: Fighter) =>
  Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1]);
export const toward = (a: Fighter, b: Fighter): Vec2 => {
  const d = gapOf(a, b) || 1;
  return [(b.pos[0] - a.pos[0]) / d, (b.pos[1] - a.pos[1]) / d];
};
export const yawOf = (d: Vec2) => Math.atan2(d[0], d[1]);
/** Anything that fights without a blade. */
const isBeast = (f: Fighter) => !BODIES[f.kind].armed;
/** Whoever takes three phases and one last cut. */
export const isBoss = (f: Fighter) =>
  !!STYLES[f.kind] || f.kind === 'queen' || f.kind === 'operator';
/** Whoever a quest moves by its own rules. */
const QUEST_KIND: Partial<Record<Kind, true>> = {
  mason: true,
  warden: true,
  queen: true,
  lookout: true,
  climber: true,
  furnace: true,
  operator: true,
};
/** Beasts that walk in; the others come down on you. */
const WALKS_IN: Partial<Record<Kind, true>> = { lookout: true, furnace: true, operator: true };
/** How much nearer a beast's hide is than a robot's chest (m). */
const hide = (f: Fighter) => (isBeast(f) ? Math.max(0.8, BODIES[f.kind].r - 0.4) : 0);
const facing = (a: Fighter, b: Fighter, within: number) =>
  Math.abs(wrap(yawOf(toward(a, b)) - a.yaw)) <= within;

export function fighter(id: number, kind: Kind, pos: Vec2, yaw: number): Fighter {
  const b = BODIES[kind];
  return {
    id,
    kind,
    pos,
    y: 0,
    vy: 0,
    vel: [0, 0],
    shove: [0, 0],
    yaw,
    act: 'free',
    t: 0,
    life: b.life,
    poise: b.poise,
    hurt: 0,
    move: 'cut1',
    struck: false,
    hungIt: false,
    met: false,
    stopped: false,
    broken: false,
    against: null,
    press: 0,
    chain: 0,
    round: 0,
    warm: 0,
    from: pos,
    to: pos,
    y0: 0,
    spin0: 0,
    spin1: 0,
    spin: 0,
    spinTo: 0,
    spinRate: 0,
    turns: 0,
    float: 0,
    landed: 9,
    hold: 0,
    skid: 0,
    pause: 0,
    pushWait: 0,
    callWait: 3,
    wait: 1,
    string: 0,
    side: id % 2 ? 1 : -1,
    read: 0,
    taken: 0,
    phase: 1,
    aim: -1,
    fling: 0,
    phrase: null,
    rest: 0,
    blocked: 0,
    still: 0,
    knows: null,
    wary: 0,
    blind: 0,
    drunk: 0,
    cast: 'force',
  };
}

export function newDuel(
  stage = 0,
  rand: () => number = Math.random,
  power: Power = WEIGHTLESS,
  quest: Quest | null = null,
): Duel {
  const start: Vec2 = quest?.start(stage) ?? [0, 7];
  return {
    you: fighter(0, 'you', start, quest?.way(start, stage) ?? Math.PI),
    foes: [],
    hung: [],
    stage: stage - 1,
    wait: 1,
    over: 'none',
    target: null,
    press: null,
    charge: 0,
    power,
    called: null,
    lock: null,
    lockWait: 0,
    air: null,
    airWait: 0,
    pauseWait: PAUSE.wait,
    vistas: [],
    quest,
    buds: [],
    hatched: 0,
    stop: 0,
    slow: 0,
    slowTo: 1,
    strikes: 0,
    raised: 9,
    eager: 0,
    guarding: false,
    streak: 0,
    pressed: '',
    since: 9,
    combo: null,
    // The mounds and the tower are fights of their own.
    special: null,
    specialWait: 0,
    specials: 0,
    lastSpecial: null,
    flurry: { foe: -1, n: 0, since: 9 },
    sand: quest ? null : SAND.first,
    ended: 0,
    turn: 1,
    nextId: 1,
    time: 0,
    events: [],
    rand,
  };
}

/** Back on your feet, at the stage you fell in. */
export function retry(d: Duel) {
  const { rand, stage, power, quest, vistas, ended } = d;
  Object.assign(d, newDuel(d.over === 'won' ? 0 : stage, rand, power, quest), { vistas, ended });
}

/** Who comes in this fight, in order. */
export const stagesOf = (d: Duel) => d.quest?.stages ?? STAGES;

export const foeOf = (d: Duel, id: number | null) => d.foes.find((f) => f.id === id) ?? null;
const byId = (d: Duel, id: number) => (id === 0 ? d.you : foeOf(d, id));

export function set(f: Fighter, act: Act) {
  f.act = act;
  f.t = 0;
}

/** Slows the world; a deeper or longer slow wins over a lighter one. */
function slowDown(d: Duel, secs: number, to: number) {
  if (d.slow > 0 && d.slowTo < to) return;
  d.slow = secs;
  d.slowTo = to;
}

/** Takes balance from somebody who has any. Whether that was the last of it. */
function unbalance(f: Fighter, by: number): boolean {
  if (BODIES[f.kind].poise <= 0) return false;
  f.poise -= by;
  f.still = BALANCE.wait;
  return f.poise <= 0;
}

/** A handful more. */
function gather(d: Duel) {
  if (d.sand !== null) d.sand = Math.min(SAND.most, d.sand + 1);
}

/* ── Striking ──────────────────────────────────────────────── */

/** How far round them a side step goes (radians). */
const FLANK = 0.95;

/** Starts a move, carrying the fighter to where it lands. */
export function strike(d: Duel, f: Fighter, id: MoveId, at: Fighter | null) {
  const m = MOVES[id];
  const inAir = f.y > 0.05;
  set(f, 'strike');
  f.move = id;
  f.struck = false;
  f.hungIt = false;
  f.met = false;
  f.stopped = false;
  f.from = f.pos;
  f.y0 = f.y;
  f.vy = 0;
  const want = at ? toward(f, at) : ([Math.sin(f.yaw), Math.cos(f.yaw)] as Vec2);
  const room = at ? gapOf(f, at) - m.gap - (isBeast(at) ? hide(at) - 0.3 : 0) : m.carry * 0.45;
  const go = clamp(room, id === 'back' || !inAir ? -0.4 : -1.2, m.carry);
  const along = (n: number) => keepIn(d, [f.pos[0] + want[0] * n, f.pos[1] + want[1] * n]);
  f.to = along(go);
  f.aim = at?.id ?? -1;
  if (m.path === 'away') f.to = along(-m.carry);
  else if (at && (m.path === 'through' || m.path === 'over')) f.to = along(gapOf(f, at) + m.gap);
  else if (at && m.path === 'round') {
    // To their side: `side` says which.
    const a = yawOf([-want[0], -want[1]]) - f.side * FLANK;
    const off = m.gap + hide(at);
    f.to = keepIn(d, [at.pos[0] + Math.sin(a) * off, at.pos[1] + Math.cos(a) * off]);
  } else if (m.path === 'fling') {
    f.to = f.pos;
    // A little past them: they step back while it is on its way.
    f.fling = at ? clamp(gapOf(f, at) + 1.5, 3.4, m.reach) : m.reach * 0.8;
  }
  f.vel = [0, 0];
  // Out of a turn it carries on round the same way and comes out upright.
  f.spin0 = f.spin;
  const need = m.spin * (f.spin < -0.01 ? -1 : 1);
  if (m.spin > 0) f.spin1 = Math.ceil((f.spin + need) / TAU - 0.02) * TAU;
  else f.spin1 = Math.round(f.spin / TAU) * TAU;
  if (id === 'back') f.spin1 = -Math.ceil(Math.abs(f.spin) / TAU - 0.05) * TAU;
  f.turns = 0;
  if (f.id === 0) {
    d.strikes++;
    if (isFinish(id)) d.ended++;
  }
  d.events.push({ type: 'swing', id: f.id, move: id });
}

/** How the next one whose guard is broken ends: another way each time, where there is room for it. */
function finisher(d: Duel, foe: Fighter): MoveId {
  // The creatures of a quest are not built to be lifted, or walked through.
  if (!BODIES[foe.kind].armed) return 'finish';
  const id = FINISHERS[d.ended % FINISHERS.length];
  const { path, gap } = MOVES[id];
  if (path !== 'through' && path !== 'over') return id;
  const to = toward(d.you, foe);
  const past: Vec2 = [foe.pos[0] + to[0] * gap, foe.pos[1] + to[1] * gap];
  const kept = keepIn(d, past);
  return Math.hypot(kept[0] - past[0], kept[1] - past[1]) > 0.4 ? 'finish' : id;
}

/**
 * What the strike button does for you now. Out of a guard it is a lunge; just after a push the blade
 * goes after them on its own; pulling back, it is a last cut on the way out; to the side, a step round.
 */
export function chooseMove(d: Duel, pad: Pad): { move: MoveId; at: Fighter | null } {
  const { you } = d;
  const at = foeOf(d, d.target);
  const open = d.foes.filter((f) => f.act === 'open').sort((a, b) => gapOf(you, a) - gapOf(you, b));
  if (open[0] && gapOf(you, open[0]) < 9) return { move: finisher(d, open[0]), at: open[0] };
  if (you.act === 'air') {
    if (d.combo === 'moonrise') return { move: 'moonfall', at };
    if (you.spinTo < 0) return { move: 'back', at };
    return { move: you.turns >= 2 ? 'comet' : you.turns === 1 ? 'wheel' : 'fall', at };
  }
  const chained = you.warm > 0 ? you.chain : 0;
  const d0 = at ? gapOf(you, at) : 99;
  if (at && you.act === 'push' && d0 > 3 && d0 < MOVES.throw.reach) return { move: 'throw', at };
  if (at && you.act === 'guard' && d0 < 5.6) return { move: 'lunge', at };
  if (at && Math.hypot(pad.x, pad.y) > 0.6) {
    const dir = stickDir(pad);
    const to = toward(you, at);
    if (d0 < 3.8 && to[0] * dir[0] + to[1] * dir[1] < -0.55) return { move: 'part', at };
    const across = to[1] * dir[0] - to[0] * dir[1];
    if (chained === 0 && d0 < 4.6 && Math.abs(across) > 0.55) {
      you.side = Math.sign(across);
      return { move: 'round', at };
    }
  }
  if (chained === 0 && at && d0 > 4 && d0 < 9 && pad.y > 0.3) return { move: 'dash', at };
  return { move: chainOf(you.round)[chained], at: d0 < 6 ? at : null };
}

/** Holds a spot inside the ring, or on the quest's own floor. */
function keepIn(d: Duel, p: Vec2): Vec2 {
  if (d.quest) return d.quest.keep(p, d.wait >= 0 ? d.stage + 1 : d.stage);
  const r = Math.hypot(p[0], p[1]);
  return r > RING ? [(p[0] / r) * RING, (p[1] / r) * RING] : p;
}

/** How far the heavy ones are thrown, against 1 for everyone else. */
const THROWN: Partial<Record<Kind, number>> = {
  brute: 0.35,
  warden: 0.45,
  rival: 0.7,
  hask: 0.45,
  regent: 0.8,
  queen: 0.1,
  furnace: 0.12,
  operator: 0.4,
};

function throwBack(f: Fighter, dir: Vec2, speed: number) {
  const k = THROWN[f.kind] ?? 1;
  f.shove = [dir[0] * speed * k, dir[1] * speed * k];
}

/** A blow that gets through. */
export function hurt(
  d: Duel,
  f: Fighter,
  by: number,
  move: MoveId,
  damage: number,
  dir: Vec2,
  knock: number,
) {
  const m = MOVES[move];
  const heavy = damage >= 20;
  const extra = f.act === 'reel' || f.act === 'open' ? 1.5 : 1;
  const style = STYLES[f.kind];
  const before = f.life;
  f.life -= damage * extra;
  // The one great cut into a broken guard is worth a whole third of a boss's life.
  if (style && f.act === 'open' && isFinish(move))
    f.life = Math.min(f.life, ((3 - f.phase) / 3) * BODIES[f.kind].life);
  f.taken += 1;
  f.hurt = 1;
  throwBack(f, dir, knock);
  d.stop = Math.max(d.stop, m.stop);
  if (by === 0) {
    d.charge = Math.min(1, d.charge + damage / CHARGE);
    if (!isKick(move)) pressOn(d, f);
  }
  d.events.push({ type: 'hit', id: f.id, by, move, heavy, pos: f.pos, y: f.y });
  if (d.lock && (d.lock.foe === f.id || f.id === 0)) endLock(d);
  if (f.id === 0) {
    d.streak = 0;
    d.pressed = '';
    if (f.life <= 0) {
      f.life = 0;
      set(f, 'down');
      d.over = 'down';
      slowDown(d, 0.9, 0.3);
      d.events.push({ type: 'down' });
      return;
    }
  } else if (isBoss(f)) {
    if (f.life <= 0 && !isFinish(move)) {
      // It takes the last cut to end it.
      f.life = 1;
      openUp(d, f, 99);
      return;
    }
    if (f.life > 0) nextPhase(d, f);
  } else if (f.life <= 0 && isKick(move) && !isBeast(f)) {
    // A foot cuts nobody in two: it leaves them on their knees, for the blade.
    f.life = 1;
    openUp(d, f, OPEN_TIME);
    return;
  }
  if (f.life <= 0) {
    slice(d, f, move, yawOf(dir));
    return;
  }
  if (f.act === 'open') return;
  if (lanced(f) && f.life < BODIES[f.kind].life / 2) {
    // Half beaten, it throws the shaft in the way of the blow, and that is the end of the shaft.
    f.life = BODIES[f.kind].life / 2;
    openUp(d, f, OPEN_TIME);
    return;
  }
  // A cut that lands costs them balance too.
  if (f.id !== 0 && by === 0 && before > 0 && unbalance(f, m.poise * BALANCE.landed)) {
    openUp(d, f, OPEN_TIME);
    return;
  }
  // Heavy things shrug off a light cut; nobody is reeled out of the air into the floor.
  if ((f.kind === 'brute' || f.kind === 'warden' || f.kind === 'furnace') && !heavy) return;
  if ((f.kind === 'queen' || f.kind === 'operator') && f.act !== 'free') return;
  // A boss cuts through a light blow to land its own; the heavy one is only stopped by a heavy one.
  if (style && !heavy && style.heavy) return;
  // In the middle of what it says, only a great blow stops it; else you have to answer it.
  const saying = f.string > 0 || (f.act === 'strike' && !f.struck);
  if (style && saying && damage < GREAT_BLOW) return;
  // Behind its lance it takes a light cut and goes through with the thrust.
  if (lanced(f) && !heavy && f.act === 'strike' && !f.struck) return;
  // Cut while it floats, it goes on floating.
  if (f.float > 0) return;
  // Your opening on a boss is as long as it is: light cuts do not make it longer.
  if (style && !heavy && f.act === 'reel') return;
  f.hold = (heavy ? 0.7 : 0.42) * (style ? 0.75 : 1);
  set(f, 'reel');
  f.string = 0;
  f.blocked = 0;
}

function slice(d: Duel, f: Fighter, move: MoveId, yaw: number) {
  d.foes = d.foes.filter((o) => o !== f);
  d.events.push({ type: 'slice', id: f.id, kind: f.kind as FoeKind, move, yaw });
  if (d.foes.length === 0) slowDown(d, isBoss(f) ? 1.6 : 0.55, 0.25);
}

function openUp(d: Duel, f: Fighter, secs: number) {
  // What gives first is the lance: it has to be worn down once more without it.
  if (lanced(f)) {
    f.broken = true;
    f.poise = BODIES[f.kind].poise * LANCER.left;
    f.hold = LANCER.stagger;
    f.string = 0;
    f.taken = 0;
    // Thrown clear of you: it takes up what is left in both hands.
    throwBack(f, toward(d.you, f), LANCER.thrown);
    f.wait = 0.2;
    set(f, 'reel');
    d.stop = Math.max(d.stop, 0.12);
    slowDown(d, 0.5, 0.3);
    d.events.push({ type: 'snapped', id: f.id });
    return;
  }
  f.hold = secs;
  f.poise = 0;
  set(f, 'open');
  f.string = 0;
  f.blocked = 0;
  f.blind = 0;
  slowDown(d, 0.35, 0.3);
  d.events.push({ type: 'break', id: f.id });
}

/** A boss at two thirds and one third of its life throws you off and comes back harder. */
function nextPhase(d: Duel, f: Fighter) {
  const full = BODIES[f.kind].life;
  const phase = f.life > (full * 2) / 3 ? 1 : f.life > full / 3 ? 2 : 3;
  if (phase <= f.phase) return;
  f.phase = phase;
  f.poise = BODIES[f.kind].poise;
  f.act = 'free';
  d.events.push({ type: 'phase', phase });
  force(d, f, 0.5);
}

/** A blade that is out of the hand, or already leaving, does not hold against another; nor a thrust. */
const locks = (id: MoveId) => {
  const { path, point } = MOVES[id];
  return path !== 'fling' && path !== 'away' && !point && id !== 'butt';
};

/** Its blow turned back by your blade: it staggers, and enough of them break its guard. */
function turned(d: Duel, by: Fighter, a: Fighter) {
  a.stopped = true;
  a.struck = true;
  const over = unbalance(a, BALANCE.turned);
  // A boss in the middle of a phrase goes on with it: blade, blade, blade, and only then the opening.
  if (!over && STYLES[a.kind] && a.string > 0) {
    throwBack(a, toward(by, a), 1.5);
    slowDown(d, 0.12, 0.5);
    return;
  }
  throwBack(a, toward(by, a), 5);
  if (over) openUp(d, a, OPEN_TIME);
  else {
    a.hold = 0.95;
    a.string = 0;
    set(a, 'reel');
  }
  slowDown(d, 0.28, 0.35);
}

/** A boss turns yours back: you are off for a moment, and it is its turn. */
function repel(d: Duel, f: Fighter, a: Fighter) {
  f.blocked = 0;
  set(f, 'free');
  f.wait = 0;
  d.turn = 0;
  throwBack(a, toward(f, a), 4);
  a.stopped = true;
  a.hold = 0.34;
  a.warm = 0;
  d.pressed = '';
  set(a, 'reel');
}

/** Something to take: the special button comes up, unless it has only just been there. */
function offer(d: Duel, foe: Fighter, why: Why) {
  if (d.special || d.specialWait > 0 || foe.id === 0 || foe.act === 'open' || foe.life <= 0) return;
  if (gapOf(foe, d.you) > SPECIAL.near) return;
  d.special = { foe: foe.id, why, left: SPECIAL.stays };
}

/** One more of your blows on this one, stopped or not: enough of them and it weakens. */
function pressOn(d: Duel, f: Fighter) {
  const on = d.flurry.foe === f.id && d.flurry.since < SPECIAL.flurry;
  d.flurry = { foe: f.id, n: on ? d.flurry.n + 1 : 1, since: 0 };
  const whole = BODIES[f.kind].poise;
  if (d.flurry.n >= SPECIAL.blows || (whole > 0 && f.poise < whole * SPECIAL.low))
    offer(d, f, 'weak');
}

function stepSpecial(d: Duel, dt: number) {
  d.flurry.since += dt;
  d.specialWait = Math.max(0, d.specialWait - dt);
  const dizzy = d.foes.find(
    (f) => f.blind > 0.8 && f.drunk > 0.4 && gapOf(f, d.you) < SPECIAL.near,
  );
  if (dizzy) offer(d, dizzy, 'balance');
  const s = d.special;
  if (!s) return;
  const f = foeOf(d, s.foe);
  if (!f || f.act === 'open' || d.you.act === 'down') {
    d.special = null;
    return;
  }
  // It comes up and stays up, whatever else goes on: nothing about it flickers.
  if (d.lock) return;
  s.left -= dt;
  // And they begin nothing new, to give you room to take it.
  d.turn = Math.max(d.turn, 0.2);
  if (s.left > 0) return;
  d.special = null;
  d.specialWait = SPECIAL.rest;
}

/** The special button pressed: somebody on their knees is ended; else the next special move. */
function special(d: Duel) {
  const { you } = d;
  const open = d.foes
    .filter((f) => f.act === 'open' && gapOf(you, f) < 9)
    .sort((a, b) => gapOf(you, a) - gapOf(you, b))[0];
  const foe = open ?? foeOf(d, d.special?.foe ?? null);
  if (!foe) return;
  you.yaw = yawOf(toward(you, foe));
  if (open) {
    strike(d, you, finisher(d, open), open);
  } else if (d.special) {
    const { why } = d.special;
    const to = toward(you, foe);
    const past: Vec2 = [foe.pos[0] + to[0] * MOVES.quiet.gap, foe.pos[1] + to[1] * MOVES.quiet.gap];
    const kept = keepIn(d, past);
    const behind = Math.hypot(kept[0] - past[0], kept[1] - past[1]) < 0.4;
    const about = { why, gap: gapOf(you, foe), kickable: !isBeast(foe), behind };
    const move = specialOf(about, d.specials, d.lastSpecial);
    d.specials++;
    d.lastSpecial = move;
    d.special = null;
    d.specialWait = SPECIAL.rest;
    d.flurry.n = 0;
    // Nobody has learned this one, and whatever they were in the middle of is over.
    foe.wary = 0;
    foe.string = 0;
    if (foe.act === 'strike' && !foe.struck) {
      foe.hold = MOVES[move].hit + 0.1;
      set(foe, 'reel');
    }
    strike(d, you, move, foe);
  }
  you.chain = 0;
  d.pressed = '';
}

/** What the guard does with a blow. Returns whether it held. */
export function guarded(d: Duel, f: Fighter, a: Fighter, move: MoveId): boolean {
  if (f.act !== 'guard' || !facing(f, a, 1.4)) return false;
  // The red ones go through it.
  if (f.id === 0 && !isBeast(a) && isRed(move)) return false;
  const m = MOVES[move];
  const mid: Vec2 = [(f.pos[0] + a.pos[0]) / 2, (f.pos[1] + a.pos[1]) / 2];
  const parry = f.id === 0 && f.t < blockWindow(d.eager);
  a.stopped = true;
  if (f.id === 0) {
    // It met a blow: no tapping at nothing.
    d.eager = 0;
    d.raised = BLOCK.calm;
    d.pressed = '';
    d.streak = parry ? d.streak + 1 : 0;
  }
  f.against = isBeast(a) ? null : move;
  if (f.id === 0) offer(d, a, 'blocked');
  else if (a.id === 0) pressOn(d, f);
  // The third cut of your chain meets its guard, or its blow a guard you hold: neither gives way.
  const deep = f.id === 0 ? !parry && a.chain > 1 : a.chain === 3;
  if (
    deep &&
    d.lockWait <= 0 &&
    !d.lock &&
    !isBeast(a) &&
    !isBeast(f) &&
    !fromAir(move) &&
    locks(move)
  ) {
    startLock(d, f.id === 0 ? a : f);
    return true;
  }
  // Enough of your chain: a boss turns the next cut back, and then it is its turn.
  const back = a.id === 0 && !!STYLES[f.kind] && !m.breaks && f.blocked >= PATIENCE;
  const clash = { a: a.id, b: f.id, move, pos: mid, y: 1.6, parry: parry || back };
  d.events.push({ type: 'clash', ...clash, ...(parry && { streak: d.streak }) });
  d.stop = Math.max(d.stop, parry ? 0.12 : 0.06);
  if (back) {
    repel(d, f, a);
    return true;
  }
  if (a.id === 0) f.blocked++;
  if (parry) {
    gather(d);
    f.poise = Math.min(BODIES.you.poise, f.poise + BALANCE.mends);
    turned(d, f, a);
    // You are free at once: the answer is yours.
    set(f, 'free');
    f.warm = 0.6;
    return true;
  }
  unbalance(f, m.poise * (f.id === 0 ? 0.8 : 1));
  throwBack(f, toward(a, f), m.knock * 0.6);
  if (f.poise <= 0) {
    if (f.id === 0) {
      f.poise = 40;
      f.hold = 1.1;
      set(f, 'reel');
    } else openUp(d, f, OPEN_TIME);
  } else if (m.breaks && lanced(f)) openUp(d, f, OPEN_TIME);
  else if (m.breaks) {
    f.hold = 0.5;
    set(f, 'reel');
  } else if (f.id !== 0) {
    // It stays behind its blade while you keep coming: blow, block, blow, block.
    f.hold = Math.max(f.hold, f.t + MOVES[CHAIN[2]].chain + 0.12);
  }
  return true;
}

/** Whether a blow passes under or past somebody in the air. */
export const slips = (f: Fighter, a: Fighter) =>
  (f.act === 'air' && (f.y > 1 || f.turns > 0)) ||
  f.act === 'blown' ||
  (f.act === 'strike' && (fromAir(f.move) || isKick(f.move)) && !f.struck) ||
  Math.abs(f.y - a.y) > 1.8;

/** A bud comes down. */
function fell(d: Duel, b: Bud) {
  d.buds = d.buds.filter((o) => o !== b);
  d.events.push({ type: 'crumble', bud: b.id, pos: b.pos });
}

/** Its point is on the way to you, near enough for a cut of yours to meet the shaft. */
const thrusting = (f: Fighter) =>
  lanced(f) &&
  f.act === 'strike' &&
  !!MOVES[f.move].point &&
  !f.struck &&
  f.t > MOVES[f.move].hit * 0.6;
/** How much farther than a body a cut reaches the shaft held out to it (m). */
const SHAFT = 1.3;

/** Whom a blow can land on. With sand in its eyes one of them hits whoever is there. */
const inTheWay = (d: Duel, f: Fighter): Fighter[] =>
  f.id === 0 ? [...d.foes] : f.blind > 0 ? [d.you, ...d.foes.filter((o) => o !== f)] : [d.you];

/** A blow of a combo before its last one: it hurts a little, and holds them for the rest. */
function landEarly(d: Duel, f: Fighter, n: number) {
  const m = MOVES[f.move];
  d.events.push({ type: 'early', id: f.id, move: f.move, n });
  for (const o of [...d.foes])
    if (gapOf(f, o) < m.reach + hide(o) && !(o.knows === f.move && o.wary > 0)) {
      // They glow only a little: the last blow is the bright one.
      hurt(d, o, f.id, f.move, m.damage * 0.3, toward(f, o), 0);
      o.hurt = Math.min(o.hurt, 0.5);
    }
}

/** The same great move twice running: a boss is ready for it, unless it is off balance, and turns it back. */
function learned(d: Duel, f: Fighter, a: Fighter): boolean {
  if (a.id !== 0 || !STYLES[f.kind] || !BEGIN.has(a.move)) return false;
  const seen = f.knows === a.move && f.wary > 0;
  f.knows = a.move;
  f.wary = WARY;
  if (!seen || f.act === 'reel' || f.act === 'open' || f.blind > 0) return false;
  const pos: Vec2 = [(f.pos[0] + a.pos[0]) / 2, (f.pos[1] + a.pos[1]) / 2];
  d.events.push({ type: 'clash', a: a.id, b: f.id, move: a.move, pos, y: 1.6, parry: true });
  d.stop = Math.max(d.stop, 0.1);
  repel(d, f, a);
  return true;
}
/** How long it stays ready for that one (s). */
const WARY = 9;

/** What a blow has to do to stop a boss in the middle of a phrase. */
const GREAT_BLOW = 26;

/** Lands a strike on everyone in its way. */
function land(d: Duel, f: Fighter) {
  const m = MOVES[f.move];
  const others = inTheWay(d, f);
  let landed = false;
  for (const o of others) {
    if (o.act === 'down' || (f.id !== 0 && walled(d, f.pos, o.pos))) continue;
    const reach = (m.path === 'fling' ? f.fling : m.reach) + hide(o);
    const dist = gapOf(f, o);
    const inBurst = m.burst > 0 && dist < m.burst;
    if (f.id === 0 && thrusting(o) && dist < reach + SHAFT && facing(f, o, m.arc) && f.y < 1) {
      // Cut at as it comes, the lance is beaten aside.
      const mid: Vec2 = [(f.pos[0] + o.pos[0]) / 2, (f.pos[1] + o.pos[1]) / 2];
      const met = { move: o.move, pos: mid, y: 1.5, parry: true };
      d.events.push({ type: 'clash', a: o.id, b: f.id, ...met });
      d.stop = Math.max(d.stop, 0.1);
      turned(d, f, o);
      landed = true;
      continue;
    }
    if (!(dist < reach && (facing(f, o, m.arc) || dist < 0.9)) && !inBurst) continue;
    if (slips(o, f) || dist < (m.inside ?? 0)) {
      if (o.id === 0) {
        const red = isRed(f.move) && !isBeast(f);
        d.events.push(red ? { type: 'dodge', id: 0, red } : { type: 'dodge', id: 0 });
        slowDown(d, red ? 0.4 : 0.22, 0.4);
        if (red) {
          // It put everything into that one, and you were not there.
          gather(d);
          f.string = 0;
          if (unbalance(f, BALANCE.missed)) openUp(d, f, OPEN_TIME);
          else {
            f.hold = 0.85;
            set(f, 'reel');
          }
        }
      }
      continue;
    }
    landed = true;
    // Walked through, they are thrown the way you went.
    const dir = m.path === 'through' ? toward({ ...f, pos: f.from }, o) : toward(f, o);
    if (canLock(d, f, o)) {
      startLock(d, f.id === 0 ? o : f);
      return;
    }
    if (inBurst && dist >= reach) {
      hurt(d, o, f.id, f.move, m.damage * 0.35, dir, m.knock * 0.8);
      continue;
    }
    if (learned(d, o, f)) continue;
    // A foot goes in under the blade.
    if (!isKick(f.move) && guarded(d, o, f, f.move)) {
      if (f.move === 'moon' && f.id === 0) aloft(o);
      continue;
    }
    hurt(d, o, f.id, f.move, m.damage * (STYLES[f.kind]?.bite ?? 1), dir, m.knock);
    if (f.move === 'moon' && f.id === 0) aloft(o);
  }
  if (f.id === 0) {
    for (const b of [...d.buds]) {
      const gap = Math.hypot(b.pos[0] - f.pos[0], b.pos[1] - f.pos[1]);
      const off = wrap(yawOf([b.pos[0] - f.pos[0], b.pos[1] - f.pos[1]]) - f.yaw);
      if (gap < Math.max(m.burst, 1.2) || (gap < m.reach + 0.5 && Math.abs(off) < m.arc))
        fell(d, b);
    }
  }
  if (m.burst > 0 || f.move === 'wheel')
    d.events.push({ type: 'burst', id: f.id, pos: f.pos, r: m.burst || 2.4 });
  if (landed && isFinish(f.move)) slowDown(d, 0.9, 0.22);
  else if (landed && GREAT.has(f.move)) slowDown(d, 0.55, 0.3);
  // The leg stays out there a moment, to be seen.
  else if (landed && isKick(f.move)) slowDown(d, 0.45, 0.35);
}

/** The last blow of each combo. */
const GREAT = new Set<MoveId>(['moonfall', 'cyclone', 'quiet']);
/** The one that begins it: what a boss learns. */
const BEGIN = new Set<MoveId>(['moon', 'cyclone', 'quiet']);
/** Moonrise: how long they hang in the air, how fast you go up, and how long after the cut (s, m/s). */
const MOON = { float: 1.5, up: 12, after: 0.07, top: 0.34 };
/** Moonrise takes them up with you, guard or no guard, and they hang there for the end of it. */
function aloft(o: Fighter) {
  if (o.life <= 0 || o.act === 'open') return;
  set(o, 'reel');
  o.float = MOON.float;
  o.hold = MOON.float + 0.3;
  o.string = 0;
}

/* ── Blades locked ─────────────────────────────────────────── */

/** Both cutting at the same moment, blade to blade. */
function canLock(d: Duel, a: Fighter, b: Fighter): boolean {
  if (d.lockWait > 0 || d.lock || isBeast(a) || isBeast(b) || isKick(a.move)) return false;
  if (b.act !== 'strike' || fromAir(b.move) || fromAir(a.move)) return false;
  if ([a.move, b.move].some((id) => MOVES[id].point || id === 'butt')) return false;
  return Math.abs(b.t - MOVES[b.move].hit) < LOCK_NEAR && facing(b, a, 1);
}

function startLock(d: Duel, foe: Fighter) {
  const { you } = d;
  const yaw = yawOf(toward(you, foe));
  const off = (v: number) => Math.abs(wrap(v - yaw));
  const face = d.vistas.length ? d.vistas.reduce((a, b) => (off(b) < off(a) ? b : a)) : null;
  d.lock = { foe: foe.id, push: 0, t: 0, yaw, face, side: false };
  set(you, 'lock');
  set(foe, 'lock');
  you.shove = [0, 0];
  foe.shove = [0, 0];
  you.struck = true;
  foe.struck = true;
  foe.string = 0;
  you.press = 0;
  foe.press = 0;
  d.stop = 0.12;
  slowDown(d, LOCK.slow.secs, LOCK.slow.to);
  d.events.push({ type: 'lock', a: 0, b: foe.id });
}

function endLock(d: Duel) {
  const foe = d.lock && foeOf(d, d.lock.foe);
  d.lock = null;
  d.lockWait = LOCK.wait;
  if (d.you.act === 'lock') set(d.you, 'free');
  if (foe?.act === 'lock') set(foe, 'free');
}

function stepLock(d: Duel, dt: number) {
  const l = d.lock;
  if (!l) return;
  const foe = foeOf(d, l.foe);
  if (!foe) {
    endLock(d);
    return;
  }
  l.t += dt;
  if (l.t > LOCK.hold) l.push -= dt * (foe.kind === 'rival' ? 0.42 + foe.phase * 0.08 : 0.34);
  if (l.t < LOCK.turn + LOCK.show) l.push = clamp(l.push, -LOCK.least, LOCK.least);
  if (!l.side && l.t >= LOCK.turn) {
    l.side = true;
    l.push *= 0.3;
    if (l.face !== null) l.face = wrap(l.face - LOCK.round);
    d.stop = 0.1;
    slowDown(d, 0.6, 0.35);
    d.events.push({ type: 'grind' });
  }
  const { you } = d;
  you.press = clamp(l.push, -1, 1);
  foe.press = -you.press;
  const left = l.face === null ? 0 : wrap(l.face - l.yaw);
  l.yaw += clamp(left * 4.5 * dt, -LOCK.wheel * dt, LOCK.wheel * dt);
  const { yaw } = l;
  const dir: Vec2 = [Math.sin(yaw), Math.cos(yaw)];
  you.yaw = yawOf(dir);
  foe.yaw = yawOf([-dir[0], -dir[1]]);
  // The one giving way is walked back.
  const mid: Vec2 = [
    (you.pos[0] + foe.pos[0]) / 2 + dir[0] * l.push * dt * 1.6,
    (you.pos[1] + foe.pos[1]) / 2 + dir[1] * l.push * dt * 1.6,
  ];
  const k = Math.min(1, dt * 14);
  for (const [f, s] of [
    [you, -1],
    [foe, 1],
  ] as const) {
    const at: Vec2 = [mid[0] + (dir[0] * s * LOCK.gap) / 2, mid[1] + (dir[1] * s * LOCK.gap) / 2];
    f.pos = keepIn(d, [f.pos[0] + (at[0] - f.pos[0]) * k, f.pos[1] + (at[1] - f.pos[1]) * k]);
  }
  if (Math.abs(l.push) < 1 && l.t < LOCK.most) return;
  const won = l.push > 0;
  endLock(d);
  d.events.push({ type: 'unlock', won });
  if (won) {
    throwBack(foe, dir, 11);
    if (unbalance(foe, LOCK.balance)) openUp(d, foe, OPEN_TIME);
    else {
      foe.hold = 1.2;
      set(foe, 'reel');
    }
    you.warm = 0.8;
    foe.pause = PAUSE.time;
    slowDown(d, 0.25, 0.4);
  } else {
    foe.pause = PAUSE.time;
    hurt(d, you, foe.id, 'cut1', 6, [-dir[0], -dir[1]], 9);
  }
}

/* ── Blades met in the air ─────────────────────────────────── */

const flying = (f: Fighter) =>
  f.y > AIR.high && (f.act === 'air' || (f.act === 'strike' && fromAir(f.move) && !f.struck));

/** You and one with a blade, both off the floor, one of you cutting: neither gets through. */
function airClash(d: Duel) {
  const { you } = d;
  if (d.airWait > 0 || d.lock || !flying(you)) return;
  const foe = d.foes.find(
    (f) =>
      BODIES[f.kind].armed &&
      flying(f) &&
      (f.act === 'strike' || you.act === 'strike') &&
      gapOf(f, you) < AIR.reach &&
      Math.abs(f.y - you.y) < 2,
  );
  if (!foe) return;
  d.airWait = AIR.wait;
  d.air = {
    foe: foe.id,
    move: you.act === 'strike' ? you.move : foe.move,
    mid: [(you.pos[0] + foe.pos[0]) / 2, (you.pos[1] + foe.pos[1]) / 2],
    y: (you.y + foe.y) / 2 + 0.15,
    dir: toward(you, foe),
  };
  foe.string = 0;
  for (const f of [you, foe]) {
    set(f, 'blown');
    f.t = -AIR.meet;
    f.vel = [0, 0];
    f.shove = [0, 0];
    f.vy = 0;
    f.turns = 0;
    f.spinTo = 0;
    f.spin0 = wrap(f.spin);
  }
}

/** The two of them swinging in on each other, and the moment the blades touch. */
function stepAirClash(d: Duel, dt: number) {
  const c = d.air;
  if (!c) return;
  const { you } = d;
  const foe = foeOf(d, c.foe);
  if (!foe || you.act !== 'blown' || foe.act !== 'blown') {
    d.air = null;
    return;
  }
  const k = 1 - Math.exp(-22 * dt);
  for (const [f, side] of [
    [you, -1],
    [foe, 1],
  ] as const) {
    f.yaw = yawOf([-c.dir[0] * side, -c.dir[1] * side]);
    const at = (i: 0 | 1) => c.mid[i] + (c.dir[i] * side * AIR.gap) / 2;
    f.pos = keepIn(d, [f.pos[0] + (at(0) - f.pos[0]) * k, f.pos[1] + (at(1) - f.pos[1]) * k]);
    f.y += (c.y - f.y) * k;
    f.spin = f.spin0 * Math.max(0, -f.t / AIR.meet);
  }
  if (you.t < 0) return;
  d.air = null;
  d.events.push({
    type: 'clash',
    a: 0,
    b: foe.id,
    move: c.move,
    pos: c.mid,
    y: c.y + 1.6,
    parry: false,
    air: true,
  });
  blow(you, [-c.dir[0], -c.dir[1]]);
  blow(foe, c.dir);
  d.stop = Math.max(d.stop, 0.16);
  slowDown(d, 0.75, 0.3);
}

/** Thrown back by a blade in the air: over once if there is height for it, or only bent back. */
function blow(f: Fighter, dir: Vec2) {
  f.t = 0;
  f.vy = AIR.up;
  f.hold = (f.vy + Math.sqrt(f.vy * f.vy + 2 * GRAVITY * f.y)) / GRAVITY;
  f.shove = [dir[0] * AIR.back, dir[1] * AIR.back];
  f.spin = 0;
  f.spin1 = f.y > AIR.room ? -TAU : 0;
}

function stepBlown(d: Duel, f: Fighter, dt: number) {
  if (f.t < 0) return;
  f.vy -= GRAVITY * dt;
  f.y = Math.max(0, f.y + f.vy * dt);
  const u = clamp(f.t / (f.hold * 0.9), 0, 1);
  f.spin = f.spin1 * smooth(u);
  if (f.spin1 === 0) f.spin -= 0.85 * Math.sin(Math.PI * u);
  if (f.y > 0) return;
  f.spin = 0;
  f.vy = 0;
  f.landed = 0;
  f.skid = AIR.skid;
  if (STYLES[f.kind]) f.pause = PAUSE.time;
  set(f, 'free');
  d.events.push({ type: 'land', id: f.id });
}

/* ── The push, and the light you hang ──────────────────────── */

/** The push goes out: everyone in front is thrown, and the light this one hung flies. */
function force(d: Duel, f: Fighter, share = 1) {
  d.events.push({ type: 'push', id: f.id });
  const mine = f.id === 0;
  const others = mine ? [...d.foes] : [d.you];
  const aim = mine ? foeOf(d, d.target) : d.you;
  for (const o of others) {
    const dist = gapOf(f, o);
    if (dist > FORCE.reach || (!facing(f, o, FORCE.arc) && dist > 1.6)) continue;
    // It runs along the floor: over it you are safe.
    if (o.y > FORCE.height || o.act === 'down') {
      if (o.id === 0 && o.act === 'air') d.events.push({ type: 'dodge', id: 0 });
      continue;
    }
    if (o.act === 'open' || (!mine && walled(d, f.pos, o.pos))) continue;
    if (d.lock) endLock(d);
    throwBack(o, toward(f, o), FORCE.knock * share * (1 - (dist / FORCE.reach) * 0.5));
    o.hold = 0.55;
    o.string = 0;
    set(o, 'reel');
  }
  const flying = d.hung.filter((h) => h.mine === mine && !h.dir);
  for (const h of flying) {
    const to: Vec2 = aim
      ? aim.pos
      : [f.pos[0] + Math.sin(f.yaw) * 9, f.pos[1] + Math.cos(f.yaw) * 9];
    const dx = to[0] - h.pos[0];
    const dz = to[1] - h.pos[1];
    const l = Math.hypot(dx, dz);
    // Light already past them flies on the way you push.
    h.dir = l > 0.6 ? [dx / l, dz / l] : [Math.sin(f.yaw), Math.cos(f.yaw)];
    h.yaw = yawOf(h.dir);
  }
  if (flying.length) d.events.push({ type: 'fly', count: flying.length, by: f.id });
  // Yours takes the place back from a rival who is calling it.
  if (mine && d.charge >= 1 && !d.called?.mine) {
    d.charge = 0;
    call(d, f, aim);
    // The push holds the one it is meant for until it lands.
    if (aim?.act === 'reel') aim.hold = Math.max(aim.hold, d.power.wind + 0.15);
  }
}

/** The sand all round you rises and runs out: everyone near is thrown, and light on its way to you goes out. */
function pulse(d: Duel, f: Fighter) {
  const { reach, knock, balance, hold } = SAND.pulse;
  d.events.push({ type: 'pulse', pos: [...f.pos] });
  for (const o of [...d.foes]) {
    const dist = gapOf(f, o);
    if (dist > reach || o.act === 'open' || o.act === 'drop' || o.y > 3) continue;
    if (unbalance(o, balance)) {
      openUp(d, o, OPEN_TIME);
      continue;
    }
    throwBack(o, toward(f, o), knock * (1 - (dist / reach) * 0.4));
    o.hold = hold;
    o.string = 0;
    set(o, 'reel');
  }
  for (const h of d.hung.filter((o) => !o.mine))
    if (Math.hypot(h.pos[0] - f.pos[0], h.pos[1] - f.pos[1]) < reach) spend(d, h);
}

/** A handful into their eyes: they neither guard nor see you, and hit whoever is there. */
function throwSand(d: Duel, f: Fighter) {
  const { reach, arc, time, boss, hold } = SAND.eyes;
  d.events.push({ type: 'sand', pos: [...f.pos], yaw: f.yaw });
  for (const o of d.foes) {
    if (gapOf(f, o) > reach || (!facing(f, o, arc) && gapOf(f, o) > 1.6)) continue;
    if (o.act === 'open' || o.act === 'drop') continue;
    o.blind = STYLES[o.kind] ? boss : time;
    o.string = 0;
    o.pause = 0;
    o.hold = hold;
    o.wait = 0.6 + d.rand() * 0.5;
    set(o, 'reel');
  }
}

/** How far a shove still carries somebody (m): it dies away at SHOVE_FADE a second. */
const SHOVE_FADE = 7;

/** Calls the place, to where its target will have been thrown by then. */
export function call(d: Duel, f: Fighter, aim: Fighter | null) {
  const at: Vec2 =
    aim && !d.power.fromCaller
      ? keepIn(d, [aim.pos[0] + aim.shove[0] / SHOVE_FADE, aim.pos[1] + aim.shove[1] / SHOVE_FADE])
      : [...f.pos];
  const mine = f.id === 0;
  d.called = { at, from: [...f.pos], mine, age: 0, hit: [] };
  d.events.push({ type: 'power', name: d.power.name, at, mine });
}

/** Whether a wall you called stands between two spots now. */
function walled(d: Duel, a: Vec2, b: Vec2): boolean {
  const c = d.called;
  if (!c || d.power.does !== 'wall') return false;
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const p: Vec2 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    if (d.power.touches(c.at, c.age, p, { from: c.from, y: 0 })) return true;
  }
  return false;
}

/** The place at work on everyone it touches. */
function stepPower(d: Duel, dt: number) {
  const c = d.called;
  if (!c) return;
  c.age += dt;
  const { does } = d.power;
  for (const o of does === 'wall' ? [] : c.mine ? [...d.foes] : [d.you]) {
    if (c.hit.includes(o.id) || o.act === 'down') continue;
    if (!d.power.touches(c.at, c.age, o.pos, { from: c.from, y: o.y })) continue;
    c.hit.push(o.id);
    if (does === 'lift') {
      if (o.act === 'open') continue;
      if (d.lock) endLock(d);
      o.float = CALLED.float;
      o.hold = CALLED.float + 0.4;
      o.string = 0;
      set(o, 'reel');
      continue;
    }
    const away = Math.hypot(o.pos[0] - c.at[0], o.pos[1] - c.at[1]) > 0.5;
    const from = away ? c.at : c.from;
    const l = Math.hypot(o.pos[0] - from[0], o.pos[1] - from[1]) || 1;
    const dir: Vec2 = [(o.pos[0] - from[0]) / l, (o.pos[1] - from[1]) / l];
    const by = c.mine ? -1 : -2;
    const held = does === 'hold';
    const damage = (held ? CALLED.graze : CALLED.damage) * (c.mine ? 1 : RIVAL_CALL.share);
    hurt(d, o, by, 'comet', damage, dir, held ? 0 : CALLED.knock);
    if (held && o.life > 0 && (o.act as Act) !== 'open') {
      if (d.lock) endLock(d);
      set(o, 'reel');
      o.hold = c.mine ? CALLED.held : RIVAL_CALL.held;
    }
  }
  if (c.age >= d.power.over) d.called = null;
}

function hang(d: Duel, f: Fighter) {
  const m = MOVES[f.move];
  const mine = f.id === 0;
  const id = d.nextId++;
  d.hung.push({
    id,
    by: f.id,
    mine,
    move: f.move,
    pos: [f.pos[0] + Math.sin(f.yaw) * 1.3, f.pos[1] + Math.cos(f.yaw) * 1.3],
    y: 1.5,
    yaw: f.yaw,
    age: 0,
    dir: null,
    gone: 0,
    damage: m.damage * HANG.share * (mine ? 1 : 0.7),
    hit: [],
  });
  const own = d.hung.filter((h) => h.mine === mine && !h.dir);
  if (own.length > HANG.most) spend(d, own[0]);
  d.events.push({ type: 'hang', hung: id, by: f.id });
}

function spend(d: Duel, h: Hung) {
  d.hung = d.hung.filter((o) => o !== h);
  d.events.push({ type: 'spent', hung: h.id });
}

function stepHung(d: Duel, dt: number) {
  for (const h of [...d.hung]) {
    h.age += dt;
    if (!h.dir) {
      if (h.age > HANG.life) spend(d, h);
      else {
        // Anyone who walks into it is burned.
        const others = h.mine ? d.foes : [d.you];
        const o = others.find(
          (f) =>
            h.age > 0.5 &&
            f.act === 'free' &&
            f.y < 1 &&
            Math.hypot(f.pos[0] - h.pos[0], f.pos[1] - h.pos[1]) < 0.7,
        );
        if (o) {
          hurt(d, o, h.by, h.move, h.damage * 0.6, [-Math.sin(o.yaw), -Math.cos(o.yaw)], 3);
          spend(d, h);
        }
      }
      continue;
    }
    const step = HANG.speed * dt;
    const was = h.pos;
    h.pos = [h.pos[0] + h.dir[0] * step, h.pos[1] + h.dir[1] * step];
    if (!h.mine && walled(d, was, h.pos)) {
      spend(d, h);
      continue;
    }
    h.gone += step;
    for (const o of h.mine ? [...d.foes] : [d.you]) {
      if (h.hit.includes(o.id) || o.act === 'down') continue;
      const near = Math.hypot(o.pos[0] - h.pos[0], o.pos[1] - h.pos[1]);
      if (near > HANG.r + BODIES[o.kind].r * 0.4) continue;
      h.hit.push(o.id);
      if (o.y > 1.4) {
        if (o.id === 0) d.events.push({ type: 'dodge', id: 0 });
        continue;
      }
      if (o.act === 'guard') {
        const mid: Vec2 = [o.pos[0] - h.dir[0], o.pos[1] - h.dir[1]];
        const back = o.id === 0 && o.t < blockWindow(d.eager) * 1.4;
        d.events.push({
          type: 'clash',
          a: h.by,
          b: o.id,
          move: h.move,
          pos: mid,
          y: 1.5,
          parry: back,
        });
        if (back) {
          // Turned back at whoever threw it.
          gather(d);
          d.eager = 0;
          d.raised = BLOCK.calm;
          h.mine = true;
          h.dir = [-h.dir[0], -h.dir[1]];
          h.yaw = yawOf(h.dir);
          h.gone = 0;
          h.hit = [];
          continue;
        }
        o.poise -= h.damage;
        spend(d, h);
        break;
      }
      hurt(d, o, h.by, h.move, h.damage, h.dir, 6);
    }
    if (h.gone > HANG.far && d.hung.includes(h)) spend(d, h);
  }
}

/* ── You ───────────────────────────────────────────────────── */

/** A button pressed: kept a moment, so a press just before you are free still counts. */
export function press(d: Duel, what: Command) {
  d.press = { what, left: what === 'special' ? SPECIAL.keep : BUFFER };
}

/** Whether something new may start now. */
function ready(f: Fighter, what: Command): boolean {
  // The pulse is there for when they are all over you.
  if (what === 'pulse' && f.act === 'reel') return f.t > 0.12;
  if (f.act === 'free' || f.act === 'guard') return true;
  if (f.act === 'air') return what === 'strike' || what === 'jump';
  if (f.act === 'strike') return f.struck && f.t >= MOVES[f.move].chain;
  if (f.act === 'push') return f.t > PUSH.out + 0.12;
  if (f.act === 'reel') return what === 'jump' && f.t > f.hold * 0.5;
  return false;
}

/** The stick as a direction on the floor. */
export function stickDir(pad: Pad): Vec2 {
  const s = Math.sin(pad.view);
  const c = Math.cos(pad.view);
  return [s * pad.y - c * pad.x, c * pad.y + s * pad.x];
}

function jump(d: Duel, f: Fighter, back: boolean) {
  const inAir = f.act === 'air';
  if (inAir && f.turns >= FLIP_TOP.length) return false;
  if (inAir) {
    // The second press turns you over; each one more, while you turn, sends you round again.
    f.vy = Math.max(f.vy, Math.sqrt(2 * GRAVITY * Math.max(1.2, FLIP_TOP[f.turns] - f.y)));
    f.turns++;
    const way = f.spinTo !== 0 ? Math.sign(f.spinTo) : back ? -1 : 1;
    f.spinTo = way * TAU * f.turns;
  } else {
    set(f, 'air');
    f.vy = JUMP;
    f.turns = 0;
    f.spin = 0;
    f.spinTo = 0;
    f.spinRate = 0;
    if (back) {
      // Pulling back, the first press is already the back flip.
      f.vy = BACK_JUMP;
      f.turns = 1;
      f.spinTo = -TAU;
    }
  }
  if (back) {
    const away: Vec2 = [-Math.sin(f.yaw) * 7.5, -Math.cos(f.yaw) * 7.5];
    f.vel = away;
  }
  d.events.push({ type: 'jump', id: f.id, turns: f.turns, back: f.spinTo < 0 });
  return true;
}

function stepYou(d: Duel, pad: Pad, dt: number) {
  const { you } = d;
  if (you.act === 'down') return;
  const dir = stickDir(pad);
  const push = Math.min(1, Math.hypot(pad.x, pad.y));
  d.target = pickTarget(d, dir, push);
  const at = foeOf(d, d.target);
  const p = d.press;
  d.since += dt;
  if (d.since > COMBO_TIME) d.pressed = '';
  if (you.act !== 'air' && you.act !== 'strike') d.combo = null;
  raise(d, pad.guard, dt);
  if (p) {
    if (you.act === 'lock') {
      if (p.what === 'strike' && d.lock) d.lock.push += LOCK.tap;
      d.press = null;
    } else if (ready(you, p.what)) {
      if (combo(d, p.what, at)) d.press = null;
      else if (p.what === 'special') {
        special(d);
        d.press = null;
      } else if (p.what === 'strike' && you.act === 'air' && d.combo && you.t < MOON.top)
        // Pressed on the way up, it comes from the top all the same.
        p.left = BUFFER;
      else if (p.what === 'strike') {
        const { move, at: who } = chooseMove(d, pad);
        const next = you.warm > 0 ? you.chain : 0;
        const i = chainOf(you.round)[next] === move ? next : -1;
        if (who) you.yaw = yawOf(toward(you, who));
        // Nobody there: it goes the way you push the stick.
        else if (Math.hypot(pad.x, pad.y) > 0.3) you.yaw = yawOf(stickDir(pad));
        strike(d, you, move, who);
        you.chain = i >= 0 ? (i + 1) % CHAIN.length : 1;
        // Once through, the next goes the other way.
        if (i === CHAIN.length - 1) you.round++;
        note(d, i > 0 ? `${d.pressed}S` : 'S');
        d.press = null;
      } else if (p.what === 'jump') {
        const back = pad.y < -0.35;
        if (jump(d, you, back)) d.press = null;
      } else if (p.what === 'pulse' || p.what === 'sand') {
        if (d.sand) {
          d.sand--;
          set(you, 'push');
          you.cast = p.what;
          you.struck = false;
        }
        d.press = null;
      } else if (you.pushWait <= 0) {
        set(you, 'push');
        you.cast = 'force';
        you.struck = false;
        you.pushWait = FORCE.wait;
        d.press = null;
      }
    }
  }
  if (d.press) {
    d.press.left -= dt;
    if (d.press.left <= 0) d.press = null;
  }
  if (pad.guard && canGuard(you)) {
    set(you, 'guard');
    // It counts from the press, not from when the arms were free; held down, it only holds.
    you.t = d.raised;
  }
  if (!pad.guard && you.act === 'guard') set(you, 'free');
  // Walking.
  const pace =
    BODIES.you.speed *
    (you.act === 'free' ? 1 : you.act === 'guard' ? 0.4 : you.act === 'air' ? 1 : 0);
  const grip = you.act === 'air' ? 2.5 : 11;
  const want: Vec2 = [dir[0] * pace, dir[1] * pace];
  if (you.act !== 'air' || push > 0.1) {
    if (!(you.act === 'air' && you.spinTo < 0)) ease2(you.vel, want, Math.min(1, dt * grip));
  }
  if (at && (you.act === 'free' || you.act === 'guard' || you.act === 'air' || you.act === 'push'))
    turnTo(you, yawOf(toward(you, at)), 13, dt);
  else if (!at && you.act === 'free' && push > 0.15) turnTo(you, yawOf(dir), 11, dt);
  // Life comes back slowly once you are left alone.
  if (you.hurt <= 0 && you.act === 'free')
    you.life = Math.min(BODIES.you.life, you.life + dt * 2.2);
}

/** A guard may come up out of nearly anything: before your own cut has gone, and as soon as it has. */
function canGuard(f: Fighter): boolean {
  if (f.act === 'free') return true;
  // Turned back by a boss, you are only out of it for a moment.
  if (f.act === 'reel') return f.hold < 0.4 && f.t > 0.12;
  if (f.act !== 'strike' || fromAir(f.move) || GREAT.has(f.move) || isFinish(f.move)) return false;
  const { hit } = MOVES[f.move];
  return f.struck ? f.t > hit + 0.1 : f.t < hit * 0.45;
}

/** Follows the Guard button: how long ago it was pressed, and whether it is only being tapped. */
function raise(d: Duel, on: boolean, dt: number) {
  if (on && !d.guarding) {
    d.eager = d.raised < BLOCK.calm ? d.eager + 1 : 0;
    d.raised = 0;
    if (d.pressed) note(d, `${d.pressed}G`);
  } else d.raised += dt;
  d.guarding = on;
}

function note(d: Duel, pressed: string) {
  d.pressed = pressed;
  d.since = 0;
}

const KEYS: Partial<Record<Command, Press>> = { strike: 'S', jump: 'J', push: 'F' };

/** Whether this press completes a combo; then its great move is what happens. */
function combo(d: Duel, what: Command, at: Fighter | null): boolean {
  const { you } = d;
  const key = KEYS[what];
  const c = key && you.act !== 'air' ? comboOf(d.pressed, key) : null;
  if (!c || !at || at.act === 'open' || gapOf(you, at) > 6) return false;
  d.combo = c.id;
  d.pressed = '';
  you.yaw = yawOf(toward(you, at));
  strike(d, you, c.move, at);
  you.chain = 0;
  d.events.push({ type: 'combo', combo: c.id });
  return true;
}

export function ease2(v: Vec2, to: Vec2, k: number) {
  v[0] += (to[0] - v[0]) * k;
  v[1] += (to[1] - v[1]) * k;
}

export function turnTo(f: Fighter, yaw: number, rate: number, dt: number) {
  f.yaw = wrap(f.yaw + clamp(wrap(yaw - f.yaw) * Math.min(1, dt * 14), -rate * dt, rate * dt));
}

/** Who you face: near ones first, the way you push the stick, and it does not flicker. */
function pickTarget(d: Duel, dir: Vec2, push: number): number | null {
  let best: number | null = null;
  let score = Number.POSITIVE_INFINITY;
  for (const f of d.foes) {
    if (f.act === 'drop' && f.y > 3) continue;
    const to = toward(d.you, f);
    let s = gapOf(d.you, f) - push * 2.4 * (to[0] * dir[0] + to[1] * dir[1]);
    if (f.id === d.target) s -= d.you.act === 'free' || d.you.act === 'air' ? 1.6 : 4;
    if (f.act === 'open') s -= 2;
    if (s < score) {
      score = s;
      best = f.id;
    }
  }
  return best;
}

/* ── The others ────────────────────────────────────────────── */

/** How fast a strike's clock runs: a foe loads slower than you, so you can see it come. */
export function paceOf(f: Fighter): number {
  if (f.id === 0 || f.struck) return 1;
  const style = STYLES[f.kind];
  if (style) {
    const [base, more] = style.pace;
    const beat = f.phrase?.[f.chain - 1]?.pace ?? 1;
    return (base + f.phase * more + (f.string > 0 && f.chain > 1 ? 0.12 : 0)) * beat;
  }
  // A leap falls as fast as anything does.
  if (f.move === 'pounce') return 0.62;
  // The other end of a lance is quick: it is all it has against you close by.
  if (f.move === 'butt') return 0.7;
  return lanced(f) ? 0.46 : 0.4;
}

function foeStrike(d: Duel, f: Fighter, id: MoveId) {
  strike(d, f, id, d.you);
  d.events.push({ type: 'tell', id: f.id, red: isRed(id) });
}

/** A boss begins to say something: its phrases take turns. */
function speak(d: Duel, f: Fighter) {
  f.phrase = phraseOf(f.kind as FoeKind, f.phase, f.round);
  f.round++;
  f.chain = 1;
  f.blocked = 0;
  f.string = (f.phrase?.length ?? 1) - 1;
  f.rest = f.phrase?.[1]?.rest ?? 0;
  foeStrike(d, f, f.phrase?.[0].move ?? 'cut1');
}

/** The next blow of it, once it has been held back long enough. */
function speakOn(d: Duel, f: Fighter, dist: number, dt: number) {
  if (!f.phrase || f.string <= 0) return;
  if (f.act === 'guard' || f.act === 'reel' || f.act === 'open' || f.blind > 0) f.string = 0;
  const over = f.act === 'free' || (f.act === 'strike' && f.struck && f.t >= MOVES[f.move].chain);
  if (!over || f.string <= 0) return;
  f.rest -= dt;
  if (f.rest > 0) return;
  if (dist > 6.5) {
    f.string = 0;
    return;
  }
  const next = f.phrase[f.chain];
  f.string--;
  f.chain++;
  f.rest = f.phrase[f.chain]?.rest ?? 0;
  foeStrike(d, f, next.move);
}

function stepCrab(d: Duel, f: Fighter, dt: number) {
  const { you } = d;
  const b = BODIES[f.kind];
  const dist = gapOf(f, you);
  const to = toward(f, you);
  const blind = walled(d, f.pos, you.pos) || f.blind > 0;
  let ahead = 0;
  let side = 0;
  if (f.act === 'drop') {
    f.y = Math.max(0, f.y - 26 * dt);
    if (f.y === 0) {
      set(f, 'free');
      d.events.push({ type: 'land', id: f.id });
    }
    return;
  }
  if (f.act === 'reel') {
    if (f.t >= f.hold) set(f, 'free');
  } else if (f.act === 'snap') {
    if (!f.struck && f.t >= SNAP.at) {
      f.struck = true;
      if (dist < SNAP.reach + b.r + 0.3 && you.act !== 'down' && !blind) {
        if (slips(you, f)) d.events.push({ type: 'dodge', id: 0 });
        else if (!guarded(d, you, f, 'cut1'))
          hurt(
            d,
            you,
            f.id,
            'cut1',
            SNAP.damage * (f.kind === 'brute' ? 1.8 : 1),
            to,
            f.kind === 'brute' ? 9 : 5,
          );
      }
    }
    if (f.act === 'snap' && f.t >= SNAP.time) set(f, 'back');
  } else if (f.act === 'back') {
    ahead = -0.7;
    side = f.side;
    if (f.t > 1) {
      set(f, 'free');
      f.side = d.rand() < 0.5 ? -1 : 1;
    }
  } else if (blind) {
    // It has lost you: it feels its way along the sand, and snaps at whatever it bumps into.
    side = f.side * 0.4;
    const o = d.foes.find((x) => x !== f && x.act !== 'drop' && gapOf(f, x) < SNAP.reach + b.r);
    if (o && f.blind > 0 && d.rand() < dt * 2) {
      set(f, 'snap');
      f.struck = true;
      d.events.push({ type: 'crab', id: f.id });
      hurt(d, o, f.id, 'cut1', SNAP.damage, toward(f, o), 4);
    }
  } else if (dist < SNAP.reach + b.r * 0.5 && d.turn <= 0 && you.act !== 'down') {
    set(f, 'snap');
    f.struck = false;
    d.turn = 0.7;
    d.events.push({ type: 'crab', id: f.id });
  } else {
    side = f.side * Math.min(0.8, dist / 12);
    ahead = dist > SNAP.reach + b.r * 0.4 ? 1 : 0;
  }
  turnTo(f, yawOf(to), 7, dt);
  ease2(
    f.vel,
    [(to[0] * ahead + to[1] * side) * b.speed, (to[1] * ahead - to[0] * side) * b.speed],
    Math.min(1, dt * 8),
  );
}

/** Caught in your chain, it breaks out: a boss throws you off, flips or cuts its way out; a guard blocks. */
function breakOut(d: Duel, f: Fighter) {
  f.taken = 0;
  f.read = d.strikes;
  const style = STYLES[f.kind];
  if (lanced(f)) {
    // The other end of it makes room for the point again.
    f.string = 0;
    foeStrike(d, f, 'butt');
  } else if (!style) {
    set(f, 'guard');
    f.hold = 0.7;
  } else if (f.pushWait <= 0 && (style.heavy || d.rand() < 0.5)) {
    f.pushWait = 5;
    set(f, 'push');
    f.struck = true;
    force(d, f, 0.7);
  } else if (style.leaps) jump(d, f, true);
  else if (style.heavy) {
    set(f, 'guard');
    f.hold = 0.7;
  } else foeStrike(d, f, 'part');
}

/** Taking your weight or hiding from you would only stop the fight: the rival leaves those to you. */
const callable = (d: Duel) => d.power.does === 'strike' || d.power.does === 'hold';

/** What it does with a whole lance from this far off, if anything. */
function useLance(d: Duel, f: Fighter, dist: number) {
  const roll = d.rand();
  const [least, most] = LANCER.leap;
  if (dist > LANCER.strikes && !(dist < most && roll < 0.5)) {
    // Too far for a thrust and in no mood to leap: it comes on.
    f.wait = 0.5;
    return;
  }
  f.chain = 1;
  f.round++;
  if (dist < LANCER.inside) {
    f.string = d.rand() < 0.5 ? 1 : 0;
    foeStrike(d, f, 'butt');
  } else if (dist > least && roll < 0.5) {
    f.string = 0;
    foeStrike(d, f, 'pounce');
  } else {
    f.string = Math.floor(d.rand() * 3);
    foeStrike(d, f, roll < 0.25 ? 'scythe' : roll < 0.45 ? 'stoop' : 'jab');
  }
  d.turn = 0.7;
  f.wait = 0.4 + d.rand() * 0.6;
}

/** The last cut is on its way to them: they stand still for it. */
const ending = (d: Duel, f: Fighter) => d.you.act === 'strike' && d.you.aim === f.id;

/** Out of balance or blinded, on its feet: it staggers. On its last knee a boss waits for the end. */
function reels(d: Duel, f: Fighter): boolean {
  if (f.y > 0.05 || f.float > 0 || !BODIES[f.kind].armed) return false;
  if (f.act === 'open') return f.hold < 90 && f.t > DRUNK.shock && !ending(d, f);
  return f.act === 'free' && f.blind > 0;
}

function stepFoe(d: Duel, f: Fighter, dt: number) {
  const { you } = d;
  const b = BODIES[f.kind];
  const style = STYLES[f.kind];
  const leaps = !!style?.leaps;
  const dist = gapOf(f, you);
  const to = toward(f, you);
  // Behind a wall it has lost you: it neither guards nor strikes, and feels its way along.
  const blind = walled(d, f.pos, you.pos) || f.blind > 0;
  let want: Vec2 = [0, 0];
  if (f.act !== 'open' && f.still <= 0)
    f.poise = Math.min(
      b.poise,
      f.poise + dt * (style ? BALANCE.boss : BALANCE.back) * recovery(f.life / b.life),
    );
  if (f.act === 'free' || f.act === 'guard') {
    if (f.blind <= 0) turnTo(f, yawOf(to), 9, dt);
    // Your blade comes: guard it, slip back out of it, or take it.
    const danger =
      you.act === 'strike' && !you.struck && f.read !== d.strikes && dist < 5.5 && f.act === 'free';
    if (danger && !blind) {
      f.read = d.strikes;
      const roll = d.rand();
      const over = fromAir(you.move) && !isKick(you.move);
      if (leaps && over && you.y > AIR.high && d.airWait <= 0 && roll < 0.55) {
        // Up to meet you.
        f.vel = [to[0] * 2, to[1] * 2];
        jump(d, f, false);
      } else if (leaps && over && roll < 0.65) jump(d, f, true);
      else if (roll < (style?.guard ?? (lanced(f) ? 0.62 : 0.45)) + f.taken * 0.15) {
        set(f, 'guard');
        // As long as your blow is on its way: some of them take their time.
        f.hold = Math.max(0.5, MOVES[you.move].hit - you.t + 0.1);
      }
    }
  }
  if (f.act === 'guard' && f.t >= f.hold) {
    set(f, 'free');
    // It answers out of its guard.
    f.wait = Math.min(f.wait, style ? 0.05 : 0.35);
  }
  if (f.act === 'reel' && f.t >= f.hold) {
    set(f, 'free');
    f.wait = Math.min(f.wait, style ? 0.2 : 0.45);
    // Out of a chain, but never out of the middle of a combo: that one you see to its end.
    if (f.taken > 1.6 && dist < 4 && !d.combo) breakOut(d, f);
  }
  if (f.act === 'open' && f.t >= f.hold) {
    f.poise = b.poise;
    set(f, 'free');
  }
  if (f.act === 'push' && f.t >= PUSH.time) set(f, 'free');
  if (style) speakOn(d, f, dist, dt);
  else if (f.act === 'strike' && f.struck && f.string > 0 && f.t >= MOVES[f.move].chain + 0.04) {
    f.string--;
    f.chain++;
    if (lanced(f)) {
      if (dist < LANCER.inside) foeStrike(d, f, 'butt');
      else if (dist < LANCER.strikes) foeStrike(d, f, LANCE_CHAIN[Math.min(2, f.chain - 1)]);
    } else if (dist < 5) foeStrike(d, f, chainOf(f.round, false)[Math.min(3, f.chain - 1)]);
  }
  if (style?.parts && f.act === 'strike' && f.struck && f.string === 0) {
    // The string is over: it may leave behind one last cut.
    if (f.t >= MOVES[f.move].chain) {
      f.string = -1;
      if (dist < 3.8 && locks(f.move) && d.rand() < style.parts) foeStrike(d, f, 'part');
    }
  }
  if (f.act === 'air' && !f.struck && f.vy < 1 && f.spinTo > 0 && f.y > 1) {
    // Up and over: the rival comes down on you.
    strike(d, f, f.turns >= 2 ? 'comet' : 'wheel', you);
    d.events.push({ type: 'tell', id: f.id, red: isRed(f.move) });
  }
  if (style && (f.act === 'guard' || f.act === 'strike' || f.act === 'air')) f.pause = 0;
  if (f.blind > 0 && f.act === 'free') {
    // It swings at where it last heard something.
    f.wait -= dt;
    if (f.wait <= 0) {
      f.wait = 0.7 + d.rand() * 0.6;
      f.yaw = wrap(f.yaw + (d.rand() - 0.5) * 4);
      f.chain = 1;
      f.string = -1;
      strike(d, f, lanced(f) ? 'scythe' : 'cut3', null);
    }
  } else if (style && f.string > 0 && f.phrase && f.act === 'free') {
    // In the middle of a phrase it stands and holds the next blow back.
    want = [0, 0];
  } else if (style && f.pause > 0 && f.act === 'free') {
    // Standing off: back until there is room, then quite still, unless you come for it.
    f.pause = dist < 3.2 ? 0 : f.pause - dt;
    d.pauseWait = PAUSE.wait;
    f.wait = Math.max(f.wait, 0.25);
    if (dist < PAUSE.room) want = [to[0] * -b.speed * 0.8, to[1] * -b.speed * 0.8];
  } else if (f.act === 'free' && you.act !== 'down') {
    if (style && d.pauseWait <= 0 && dist > 3.4 && !blind) f.pause = PAUSE.time + 0.5;
    // Inside its point it does not wait for its turn as long.
    f.wait -= lanced(f) && dist < LANCER.inside ? dt * 2.5 : dt;
    const mine = f.wait <= 0 && d.turn <= 0 && !blind;
    if (mine && lanced(f)) useLance(d, f, dist);
    else if (mine) {
      const roll = d.rand();
      if (style && f.phase > 1 && f.callWait <= 0 && !d.called && callable(d)) {
        // It calls the place on you: the floor shows where, and you have until it lands.
        set(f, 'push');
        f.struck = true;
        f.callWait = RIVAL_CALL.wait;
        f.wait = 0.9;
        d.turn = 0.9;
        call(d, f, you);
      } else if (leaps && dist > 4.5 && roll < 0.4) {
        f.vel = [to[0] * 3, to[1] * 3];
        jump(d, f, false);
        f.struck = false;
        jump(d, f, false);
        for (let n = 1; n < f.phase; n++) if (d.rand() < 0.5) jump(d, f, false);
        d.turn = 1.2;
        f.wait = 1.2;
      } else if (style && f.phase > 1 && f.pushWait <= 0 && roll > 0.74) {
        set(f, 'push');
        f.struck = false;
        f.pushWait = 5;
        f.wait = 0.5;
        d.events.push({ type: 'tell', id: f.id, red: false });
      } else if (style?.far && dist > 5.2 && dist < MOVES.throw.reach && roll < 0.62) {
        // From across the floor: the blade alone.
        f.chain = 1;
        f.string = -1;
        foeStrike(d, f, style.far);
        d.turn = 1;
        f.wait = 0.8;
      } else if (style && dist < 5 && f.round % 3 === 2 && roll < style.often * 2) {
        // Its own way in, in place of a chain.
        f.chain = 1;
        f.string = -1;
        f.round++;
        foeStrike(d, f, style.special);
        d.turn = 0.8;
        f.wait = 0.7;
      } else if (style && dist < 4.6) {
        speak(d, f);
        d.turn = 0.5;
        f.wait = 0.3 + d.rand() * 0.5;
      } else if (dist < 4.2) {
        f.chain = 1;
        f.string = Math.floor(d.rand() * 2);
        f.round++;
        foeStrike(d, f, 'cut1');
        d.turn = 0.8;
        f.wait = 0.7 + d.rand() * 1;
      } else if (style && dist < (style.close === 'lunge' ? 6 : 8) && roll < 0.8) {
        f.chain = 1;
        f.phrase = null;
        f.string = -1;
        foeStrike(d, f, style.close);
        d.turn = 0.8;
        f.wait = 0.8;
      }
    }
    if (f.act === 'free') {
      // Circles you, closing in as its moment comes.
      const near = lanced(f)
        ? LANCER[f.wait <= 0.3 ? 'near' : 'far']
        : f.wait <= 0.3
          ? 2.8
          : style
            ? 4
            : 4.8;
      const most = strolls(f.kind) && dist > STROLL.from ? STROLL.pace : 1;
      const ahead = blind ? 0 : clamp((dist - near) * 0.9, -0.7, most);
      const side = f.side * (blind ? 0.25 : dist < 8 ? 0.5 : 0.15);
      want = [(to[0] * ahead + to[1] * side) * b.speed, (to[1] * ahead - to[0] * side) * b.speed];
      if (d.rand() < dt * 0.35) f.side = -f.side;
    }
  }
  // A foot is on its way to them: they stand for it.
  if (f.act === 'free' && ending(d, f) && isKick(you.move) && !you.struck) want = [0, 0];
  f.drunk = reels(d, f) ? f.drunk + dt : 0;
  if (f.drunk > 0) {
    const { right, ahead, turn } = lurch(f.drunk, f.id);
    // It half knows where you are, unless there is sand in its eyes.
    if (f.blind <= 0) turnTo(f, yawOf(to), 1.6, dt);
    f.yaw = wrap(f.yaw + turn * dt);
    const [s, c] = [Math.sin(f.yaw), Math.cos(f.yaw)];
    want = [s * ahead - c * right, c * ahead + s * right];
  }
  if (f.act !== 'air') ease2(f.vel, want, Math.min(1, dt * 9));
}

/* ── Bodies in motion ──────────────────────────────────────── */

const smooth = (u: number) => u * u * (3 - 2 * u);

/** How high a move out of the air goes on its own (m). */
const HOP: Partial<Record<MoveId, number>> = {
  finish: 2.7,
  vault: 3.3,
  comet: 1.3,
  wheel: 0.9,
  moonfall: 1.6,
  back: 0,
  flykick: 1.7,
  pounce: 2.6,
  butterfly: 0.95,
};
/** The cuts out of a front flip. */
const fromAFlip = (id: MoveId) => id === 'wheel' || id === 'comet' || id === 'moonfall';
/** From 0 to 1, leaving at one pace and arriving at another. */
const carryOn = (u: number, leave: number, arrive: number) =>
  u * (leave + u * (3 - 2 * leave - arrive + u * (leave + arrive - 2)));
/** The part of a pounce spent going down into the knees first. */
const CROUCH = 0.2;
/** And the part of it in which it still aims. */
const AIMS = 0.55;

/** A strike's own clock: the carry, the fall, the turn, the blow, the light it leaves. */
function stepStrike(d: Duel, f: Fighter, dt: number) {
  const m = MOVES[f.move];
  m.early?.forEach((at, n) => {
    if (f.t >= at && f.t - dt < at) landEarly(d, f, n);
  });
  const u = clamp(f.t / m.hit, 0, 1);
  const foe = byId(d, f.aim);
  if (m.path === 'away') {
    // The cut first, then the way out.
    const go = smooth(clamp((f.t - m.hit * 0.7) / 0.42, 0, 1));
    f.pos = [f.from[0] + (f.to[0] - f.from[0]) * go, f.from[1] + (f.to[1] - f.from[1]) * go];
  }
  // Held up by the hand, with nothing under them.
  if (f.move === 'lift' && !f.struck && foe?.act === 'open' && f.t > RAISE.up) foe.float = 0.25;
  if (!f.struck) {
    const air = fromAir(f.move);
    // The return lands first, then shoots in; everything else travels all the way through.
    let go = smooth(u);
    if (f.move === 'back') go = smooth(clamp((u - 0.42) / 0.58, 0, 1));
    else if (f.move === 'lift') go = smooth(clamp((f.t - RAISE.go) / (m.hit - RAISE.go), 0, 1));
    else if (m.path === 'through')
      go = smooth(clamp((f.t - PASSING.from) / (PASSING.to - PASSING.from), 0, 1));
    else if (m.path === 'away') go = smooth(clamp((f.t - m.hit * 0.7) / 0.42, 0, 1));
    if (f.move === 'pounce' && foe && u < AIMS) {
      // Until it comes down it can still choose where: running in under it does not take you past it.
      const to = toward(f, foe);
      const back = MOVES.pounce.gap;
      if (gapOf(f, foe) > 0.4) f.yaw = yawOf(to);
      f.to = keepIn(d, [foe.pos[0] - to[0] * back, foe.pos[1] - to[1] * back]);
    }
    if ((isKick(f.move) || (f.id === 0 && fromAFlip(f.move))) && foe && u < 0.9) {
      // Wherever they back off to, you go with them: the way there is drawn again from here.
      const done = smooth(clamp((f.t - dt) / m.hit, 0, 1));
      const to = toward(f, foe);
      const room = clamp(gapOf(f, foe) - m.gap, -0.4, m.carry);
      const end = keepIn(d, [f.pos[0] + to[0] * room, f.pos[1] + to[1] * room]);
      f.yaw = yawOf(to);
      f.to = end;
      f.from = [(f.pos[0] - end[0] * done) / (1 - done), (f.pos[1] - end[1] * done) / (1 - done)];
    }
    // To their side it goes round, eyes on them; over their head it turns to face them again.
    if (m.path === 'round' && foe) f.yaw = yawOf(toward(f, foe));
    if (m.path === 'over')
      f.yaw = wrap(
        yawOf([f.to[0] - f.from[0], f.to[1] - f.from[1]]) +
          Math.PI * smooth(clamp((u - 0.3) / 0.55, 0, 1)),
      );
    f.pos = [f.from[0] + (f.to[0] - f.from[0]) * go, f.from[1] + (f.to[1] - f.from[1]) * go];
    if (air) {
      const hop = HOP[f.move] ?? 0.5;
      const fall = f.move === 'back' ? clamp(u / 0.42, 0, 1) ** 1.6 : u ** 3;
      const up = f.move === 'pounce' ? clamp((u - CROUCH) / (1 - CROUCH), 0, 1) : u;
      f.y = Math.max(0, f.y0 * (1 - fall) + hop * 4 * up * (1 - up));
      const over = clamp(u / (f.move === 'back' ? 0.4 : 0.94), 0, 1);
      const way = f.spin1 - f.spin0;
      if (fromAFlip(f.move)) {
        // Goes on as fast as the flip was turning, so nothing jerks, and is unhurried as the feet come under.
        const flow = clamp((f.spinRate * m.hit * 0.94) / Math.max(0.5, Math.abs(way)), 0.5, 2.2);
        f.spin = f.spin0 + way * carryOn(over, flow, 0.3);
      } else f.spin = f.spin0 + way * (over * 0.75 + over * over * 0.25);
    }
    if (f.move === 'butterfly') {
      // Its own small jump, out of the crouch and down again with the cut.
      const up = clamp((u - 0.24) / 0.76, 0, 1);
      f.y = f.y0 * (1 - u) + (HOP.butterfly ?? 0) * 4 * up * (1 - up);
    }
    if (f.t >= m.hit) {
      f.struck = true;
      f.y = 0;
      f.spin = 0;
      f.spinTo = 0;
      f.landed = fromAir(f.move) ? 0 : f.landed;
      land(d, f);
    }
  }
  if (f.act !== 'strike') return;
  if (f.move === 'moon' && f.id === 0 && f.t >= m.hit + MOON.after) {
    // Over backwards behind the cut: the blade draws the whole circle.
    set(f, 'air');
    f.vy = MOON.up;
    f.turns = 1;
    f.spin = 0;
    f.spinTo = -TAU;
    f.spinRate = 0;
    d.events.push({ type: 'jump', id: 0, turns: 1, back: true });
    return;
  }
  if (f.struck && !f.hungIt && !isKick(f.move) && f.t >= m.hit + 0.09) {
    f.hungIt = true;
    if (f.id === 0 || (STYLES[f.kind] && f.phase === 3)) hang(d, f);
  }
  if (f.t >= m.time) {
    set(f, 'free');
    f.warm = 0.35;
    // It has stepped off: now it lets you look at it.
    if (m.path === 'away' && STYLES[f.kind]) f.pause = PAUSE.time;
  } else if (f.struck) f.warm = 0.35;
}

function stepAir(d: Duel, f: Fighter, dt: number) {
  f.vy -= GRAVITY * dt;
  f.y += f.vy * dt;
  const left = Math.abs(f.spinTo - f.spin);
  if (left > 0) {
    // Gathers fast, takes the whole flight to go round, and opens out as the feet come under.
    const flight = (f.vy + Math.sqrt(Math.max(0, f.vy * f.vy + 2 * GRAVITY * f.y))) / GRAVITY;
    const even = left / Math.max(0.05, flight - FLIP_OPEN);
    const most = Math.min(clamp(even * 1.15, FLIP_SPIN[0], FLIP_SPIN[1]), 2.4 + left * 7);
    f.spinRate += (most - f.spinRate) * Math.min(1, dt * 16);
    f.spin += Math.sign(f.spinTo - f.spin) * Math.min(left, f.spinRate * dt);
  }
  if (f.y <= 0 && f.vy < 0) {
    f.y = 0;
    f.vy = 0;
    f.spin = 0;
    f.spinTo = 0;
    f.landed = 0;
    set(f, 'free');
    d.events.push({ type: 'land', id: f.id, turns: f.turns });
    f.turns = 0;
  }
}

function stepBody(d: Duel, f: Fighter, dt: number) {
  f.t += dt * (f.act === 'strike' ? paceOf(f) : 1);
  f.hurt = Math.max(0, f.hurt - dt * 1.4);
  f.warm = Math.max(0, f.warm - dt);
  f.taken = Math.max(0, f.taken - dt * 0.9);
  f.landed += dt;
  f.pushWait = Math.max(0, f.pushWait - dt);
  f.callWait = Math.max(0, f.callWait - dt);
  f.still = Math.max(0, f.still - dt);
  f.blind = Math.max(0, f.blind - dt);
  f.wary = Math.max(0, f.wary - dt);
  if (f.float > 0) {
    // Adrift: up, and a slow turn, until the weight comes back.
    f.float = f.act === 'reel' || f.act === 'open' ? f.float - dt : 0;
    f.y += (CALLED.height - f.y) * Math.min(1, dt * 3.5);
    f.vy = 0;
  } else if (f.act === 'strike') stepStrike(d, f, dt * paceOf(f));
  else if (f.act === 'blown') stepBlown(d, f, dt);
  else if (f.act === 'air') stepAir(d, f, dt);
  else if (f.act !== 'drop' && f.act !== 'leap' && f.y > 0) {
    // Hit out of the air: down you come.
    f.vy -= GRAVITY * dt;
    f.y = Math.max(0, f.y + f.vy * dt);
    f.spin += (Math.round(f.spin / TAU) * TAU - f.spin) * Math.min(1, dt * 12);
    if (f.y === 0) f.spin = 0;
  }
  if (f.act === 'push' && !f.struck && f.t >= PUSH.out * (f.id === 0 ? 1 : 3)) {
    f.struck = true;
    if (f.cast === 'pulse') pulse(d, f);
    else if (f.cast === 'sand') throwSand(d, f);
    else force(d, f);
  }
  if (f.id === 0) {
    if (f.act === 'push' && f.t >= PUSH.time) set(f, 'free');
    if (f.act === 'reel' && f.t >= f.hold) set(f, 'free');
    if (f.act !== 'guard') f.poise = Math.min(BODIES.you.poise, f.poise + dt * 16);
  }
  const fixed = f.act === 'strike' || f.act === 'lock' || f.act === 'down' || f.act === 'open';
  const drift = fixed && f.drunk <= 0 ? 0 : 1;
  const planted = f.act === 'reel' || f.act === 'push' ? 0 : drift;
  f.pos = keepIn(d, [
    f.pos[0] + (f.vel[0] * planted + f.shove[0]) * dt,
    f.pos[1] + (f.vel[1] * planted + f.shove[1]) * dt,
  ]);
  // Thrown through the air nothing slows it; down again it slides.
  f.skid = Math.max(0, f.skid - dt);
  const fade = Math.exp(-(f.act === 'blown' ? 1.2 : f.skid > 0 ? 4.5 : SHOVE_FADE) * dt);
  f.shove = [f.shove[0] * fade, f.shove[1] * fade];
}

/** On its way through somebody, or over them. */
const passing = (f: Fighter) =>
  f.act === 'strike' && (MOVES[f.move].path === 'through' || MOVES[f.move].path === 'over');

/** Nobody stands inside anybody. */
function spread(d: Duel) {
  const all = [d.you, ...d.foes].filter((f) => f.y < 1 && f.act !== 'lock' && !passing(f));
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      const min = BODIES[a.kind].r + BODIES[b.kind].r + 0.1;
      const g = gapOf(a, b);
      if (g >= min || g < 1e-4) continue;
      const to = toward(a, b);
      const k = (min - g) / 2;
      a.pos = keepIn(d, [a.pos[0] - to[0] * k, a.pos[1] - to[1] * k]);
      b.pos = keepIn(d, [b.pos[0] + to[0] * k, b.pos[1] + to[1] * k]);
    }
  }
}

function enter(d: Duel) {
  d.stage++;
  d.wait = -1;
  const s = stagesOf(d)[d.stage];
  const mid: Vec2 = d.quest?.middle(d.stage) ?? [0, 0];
  const at: Vec2 = [d.you.pos[0] - mid[0], d.you.pos[1] - mid[1]];
  d.hatched = 0;
  d.turn = 1.2;
  s.foes.forEach((kind, i) => {
    const n = s.foes.length;
    // They come in on the far side from you, spread out.
    const a = yawOf([-at[0], Math.abs(at[1]) < 0.5 ? -1 : -at[1]]) + (i - (n - 1) / 2) * 0.55;
    const r = STYLES[kind] ? 6 : kind === 'queen' || kind === 'operator' ? 5 : 7.5;
    const pos = keepIn(d, [mid[0] + Math.sin(a) * r, mid[1] + Math.cos(a) * r]);
    const f = fighter(d.nextId++, kind, pos, a + Math.PI);
    if (isBeast(f) && !WALKS_IN[kind]) {
      f.y = 14 + i * 5;
      f.act = 'drop';
    }
    f.wait = 1.2 + i * 0.9;
    // It lets you look at it first.
    if (STYLES[kind]) f.pause = PAUSE.time;
    d.foes.push(f);
  });
  d.events.push({ type: 'stage', stage: d.stage, name: s.name });
}

/** Seconds until the blow somebody has begun lands; Infinity without one. */
export function lands(f: Fighter): number {
  if (f.struck) return Number.POSITIVE_INFINITY;
  if (f.act === 'strike') return Math.max(0, (MOVES[f.move].hit - f.t) / paceOf(f));
  if (f.act === 'snap') return Math.max(0, SNAP.at - f.t);
  return f.act === 'leap' ? 0.3 : Number.POSITIVE_INFINITY;
}

/** The button that comes up now, if any. */
export function promptOf(d: Duel): Prompt {
  if (d.lock) return { kind: 'lock', foe: d.lock.foe };
  if (d.you.act === 'down') return null;
  const open = d.foes.find((f) => f.act === 'open' && gapOf(f, d.you) < 9);
  if (open) return { kind: 'finish', foe: open.id };
  const pushing = d.foes.find((f) => f.act === 'push' && !f.struck);
  if (pushing) return { kind: 'jump', foe: pushing.id };
  // A wave along the floor called on you: over it, as it reaches you.
  const c = d.called;
  if (c && !c.mine && d.power.fromCaller && d.you.y < 0.5 && !c.hit.includes(0)) {
    const soon = c.age + 0.3;
    const foe = d.foes.find((f) => STYLES[f.kind]);
    for (let a = c.age; foe && a < soon; a += 0.04)
      if (d.power.touches(c.at, a, d.you.pos, { from: c.from, y: 0 }))
        return { kind: 'jump', foe: foe.id };
  }
  // Whichever lands first: block it, or if it is red jump it.
  let first: Fighter | null = null;
  let left = Number.POSITIVE_INFINITY;
  for (const f of d.foes) {
    const soon = lands(f);
    if (f.blind > 0 || soon >= left || gapOf(f, d.you) > 6) continue;
    first = f;
    left = soon;
  }
  if (first && d.you.act !== 'air') {
    const red = first.act === 'strike' && isRed(first.move);
    if (!red) return { kind: 'guard', foe: first.id, left };
    if (left < JUMP_CALL) return { kind: 'jump', foe: first.id, left };
    return null;
  }
  const hung = d.hung.filter((h) => h.mine && !h.dir).length;
  if (hung >= 3 && d.target !== null) return { kind: 'push', foe: d.target };
  return null;
}

/** Every guard goes to meet the blow that is on its way to it. */
function meet(d: Duel) {
  const coming = (f: Fighter, a: Fighter) =>
    a.act === 'strike' && !a.struck && gapOf(f, a) < 6 ? a.move : null;
  for (const f of [d.you, ...d.foes]) if (!f.struck) f.met = false;
  for (const f of [d.you, ...d.foes]) {
    if (f.act !== 'guard') {
      f.against = null;
      continue;
    }
    const from = f.id === 0 ? d.foes : [d.you];
    let best: MoveId | null = null;
    let left = Number.POSITIVE_INFINITY;
    for (const a of from) {
      const move = coming(f, a);
      if (!move) continue;
      if (facing(f, a, 1.4) && gapOf(f, a) < (lanced(a) ? 5 : 4) && facing(a, f, 0.5)) a.met = true;
      const soon = (MOVES[move].hit - a.t) / paceOf(a);
      if (soon < left) {
        left = soon;
        best = move;
      }
    }
    if (best) f.against = best;
  }
}

/** One step of the fight; `dt` is real time, the world's own can stand still or run slow. */
export function stepDuel(d: Duel, pad: Pad, dt: number): number {
  d.events = [];
  let w = dt;
  if (d.stop > 0) {
    d.stop -= dt;
    w = dt * 0.04;
  } else if (d.slow > 0) {
    d.slow -= dt;
    // Eases back up to speed at the end.
    w = dt * (d.slowTo + (1 - d.slowTo) * clamp(1 - d.slow / 0.25, 0, 1));
  }
  d.time += w;
  d.turn = Math.max(0, d.turn - w);
  d.lockWait = Math.max(0, d.lockWait - w);
  d.airWait = Math.max(0, d.airWait - w);
  d.pauseWait = Math.max(0, d.pauseWait - w);
  if (d.wait >= 0) {
    d.wait -= w;
    // A quest waits for you to walk there.
    if (d.wait < 0 && d.quest && !d.quest.arrived(d.you.pos, d.stage + 1)) d.wait = 0;
    if (d.wait < 0) enter(d);
  }
  stepSpecial(d, w);
  stepYou(d, pad, w);
  for (const f of [...d.foes]) {
    if (QUEST_KIND[f.kind]) d.quest?.step(d, f, w);
    else if (isBeast(f)) stepCrab(d, f, w);
    else stepFoe(d, f, w);
  }
  stepLock(d, w);
  airClash(d);
  stepAirClash(d, w);
  for (const f of [d.you, ...d.foes]) if (byId(d, f.id)) stepBody(d, f, w);
  meet(d);
  stepHung(d, w);
  stepPower(d, w);
  spread(d);
  if (d.wait < 0 && d.foes.length === 0 && d.over === 'none') {
    for (const b of [...d.buds]) fell(d, b);
    d.quest?.cleared?.(d, d.stage);
    if (d.stage + 1 < stagesOf(d).length) {
      d.wait = d.quest ? 0.6 : 2.4;
      if (d.quest) d.events.push({ type: 'open', stage: d.stage + 1 });
      d.you.life = Math.min(BODIES.you.life, d.you.life + 35);
    } else {
      d.over = 'won';
      d.events.push({ type: 'won' });
    }
  }
  return w;
}
