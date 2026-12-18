/**
 * Melee fighting for the Arena (docs/specs/drive-arena.md). Asked 2026-12-17: "Make good fighting
 * between them possible and against them", then "Melee first".
 *
 * Pure rules, no drawing: fighters on a flat circular floor, on sides that fight every other side.
 * A side is usually a team; in the waves every enemy team joins one side against you.
 * An attack has three beats: wind-up (the tell you can read and block or dodge), the swing (the hit
 * lands at its start, in an arc in front), and recovery (the opening to punish). A hit takes health,
 * knocks the target back and staggers it, which cancels its own wind-up. A block from the front
 * takes most of the damage away and staggers the attacker instead. A dodge is a roll to either
 * side or a quick hop backwards, keeping your eyes on the enemy; you can't be hit while dodging,
 * and a hop can cut a recovery short to get out of trouble.
 */

export type Team = 'player' | 'robots' | 'goblins' | 'lizards' | 'cacti' | 'crabs' | 'delta';

export type FighterState =
  | 'idle'
  | 'windup'
  | 'swing'
  | 'recover'
  | 'stagger'
  | 'block'
  | 'dodge'
  | 'dead';

export type AttackKind = 'slash' | 'heavy';

/** How someone fights with their weapon. Times in seconds, reach in metres. */
export interface Weapon {
  name: string;
  reach: number;
  /** Half-width of the swing's arc, radians. */
  arc: number;
  damage: number;
  knockback: number;
  windup: number;
  swing: number;
  recover: number;
}

export const WEAPONS = {
  sword: {
    name: 'Sword',
    reach: 1.7,
    arc: 1.1,
    damage: 14,
    knockback: 3.2,
    windup: 0.22,
    swing: 0.14,
    recover: 0.26,
  },
  twinDaggers: {
    name: 'Twin daggers',
    reach: 1.25,
    arc: 0.9,
    damage: 8,
    knockback: 1.8,
    windup: 0.14,
    swing: 0.1,
    recover: 0.18,
  },
  cleaver: {
    name: 'Cleaver',
    reach: 1.4,
    arc: 1.0,
    damage: 13,
    knockback: 3,
    windup: 0.3,
    swing: 0.14,
    recover: 0.3,
  },
  staff: {
    name: 'Staff',
    reach: 2.0,
    arc: 1.3,
    damage: 9,
    knockback: 4.2,
    windup: 0.28,
    swing: 0.16,
    recover: 0.26,
  },
  spearShield: {
    name: 'Spear and shield',
    reach: 2.4,
    arc: 0.5,
    damage: 13,
    knockback: 2.6,
    windup: 0.3,
    swing: 0.12,
    recover: 0.34,
  },
  glaive: {
    name: 'Glaive',
    reach: 2.6,
    arc: 1.2,
    damage: 19,
    knockback: 4.6,
    windup: 0.45,
    swing: 0.18,
    recover: 0.42,
  },
  fists: {
    name: 'Fists',
    reach: 1.0,
    arc: 0.8,
    damage: 9,
    knockback: 3.6,
    windup: 0.12,
    swing: 0.1,
    recover: 0.16,
  },
  claws: {
    name: 'Claws',
    reach: 1.9,
    arc: 1.0,
    damage: 15,
    knockback: 4,
    windup: 0.34,
    swing: 0.15,
    recover: 0.36,
  },
  tentacles: {
    name: 'Tentacles',
    reach: 2.4,
    arc: 1.1,
    damage: 12,
    knockback: 3.4,
    windup: 0.3,
    swing: 0.16,
    recover: 0.32,
  },
  goldFists: {
    name: 'Gold-ringed fists',
    reach: 1.15,
    arc: 0.85,
    damage: 13,
    knockback: 3.8,
    windup: 0.14,
    swing: 0.1,
    recover: 0.18,
  },
  talons: {
    name: 'Talons and wings',
    reach: 2.0,
    arc: 1.2,
    damage: 14,
    knockback: 3.6,
    windup: 0.3,
    swing: 0.16,
    recover: 0.32,
  },
  twinBlades: {
    name: 'Twin blades',
    reach: 1.6,
    arc: 1.0,
    damage: 10,
    knockback: 2.2,
    windup: 0.16,
    swing: 0.12,
    recover: 0.2,
  },
} satisfies Record<string, Weapon>;

export type WeaponId = keyof typeof WEAPONS;

/**
 * Combos (asked 2026-12-17: "4 or 5 attacks in a row, makes each different"): slashes chained
 * one after another run through five different cuts. Each follow-up winds up quicker; the fifth is
 * a finisher that hits hardest, throws them back and breaks a block like a heavy. A slash pressed
 * late in a recovery, or just after, continues the combo; a pause or a heavy starts it over.
 */
export const COMBO = {
  length: 5,
  /** Seconds after a slash's recovery ends in which the next slash still chains. */
  window: 0.55,
  /** A follow-up's wind-up, as a share of a first slash's. */
  windup: 0.45,
  /** How far through a recovery the next slash may cut it short. */
  cancel: 0.15,
  damage: [1, 1, 1.15, 1.25, 1.8],
  knockback: [1, 1, 1, 1.2, 2.4],
} as const;

/** The finisher: the last cut of a combo. */
export const isFinisher = (f: Fighter) => f.attack === 'slash' && f.combo === COMBO.length - 1;

/** A heavy attack: slower to start, hits harder and further back. */
export const HEAVY = { damage: 1.9, knockback: 1.8, windup: 2.2, recover: 1.3 };
export const STAGGER = 0.38;
/** A roll covers ground to the side; a hop is a short, quick skip backwards. */
export const DODGE = { time: 0.32, speed: 9, cooldown: 0.55 };
export const HOP = { time: 0.26, speed: 10, cooldown: 0.45 };
/** A hop back may cut short the second half of a stagger (getting out after being hit). */
export const BREAKOUT = 0.5;
/** You keep facing the nearest enemy within this many metres while you walk (backing off). */
export const LOCK_ON = 4.5;

/** Which way to dodge: a roll left or right, a hop back, or a roll the way you are moving. */
export type DodgeKind = 'left' | 'right' | 'back' | 'move';
/** A block from the front lets this much damage through. */
export const BLOCK_LEAK = 0.15;
/** How far either side of straight ahead a block covers, radians. */
export const BLOCK_ARC = 1.2;
/** A shield on the arm blocks almost everything, over a wider front. */
export const SHIELD = { leak: 0.05, arc: 1.6 };
export const ARENA_RADIUS = 13;

export interface FighterInit {
  id: string;
  team: Team;
  weapon: WeaponId;
  hp: number;
  /** Metres per second at a walk. */
  speed: number;
  /** Body radius, metres; also how hard they are to push. */
  radius: number;
  x: number;
  z: number;
  /** 0..1: how often the AI blocks a wind-up it sees. */
  guard?: number;
  /** Who it fights for; fighters on the same side never hit each other. Defaults to the team. */
  side?: string;
  /** Carries a shield: blocks leak less and cover more. Defaults to true for spear and shield. */
  shield?: boolean;
  /** Damage multiplier, from the fighter's level. Defaults to 1. */
  power?: number;
  /** Health won back per second after a few seconds without being hit. Defaults to 0. */
  regen?: number;
  /** How the AI fights. Defaults to 'brawler'. */
  style?: Style;
  /** Fire edge: a hit sets the target burning for this much damage a second. Defaults to 0. */
  burn?: number;
  /** Combo flow: extra damage on the third to fifth cuts of a combo. Defaults to 0. */
  comboBoost?: number;
  /** Fleet wheel: dodge cooldowns are multiplied by this. Defaults to 1. */
  nimble?: number;
  /** Special moves (a Delta Hero's three). Defaults to none. */
  moves?: Move[];
  /** Fights as a boss: rage below half health. Defaults to false. */
  boss?: boolean;
}

export interface Fighter extends Required<FighterInit> {
  maxHp: number;
  /** Facing, radians: 0 looks along +z. */
  yaw: number;
  vx: number;
  vz: number;
  state: FighterState;
  /** Seconds spent in the current state. */
  t: number;
  attack: AttackKind;
  /** The swing already dealt its hit. */
  landed: boolean;
  dodgeReady: number;
  /** The current dodge as drawn: a roll to the side (−1 left, 1 right, 0 along) or a hop back. */
  dodgeMove: { kind: 'roll' | 'hop'; side: -1 | 0 | 1 };
  /** 0..1 eased walk amount, for the walk cycle. */
  walk: number;
  /** AI: who it is after, and when it may next think. */
  target: string | null;
  think: number;
  /** Seconds since last hit taken, for a flash. */
  hurt: number;
  kills: number;
  /** Which cut of a combo this attack is, 0..COMBO.length−1. */
  combo: number;
  /** Seconds left in which a slash still chains after the last one ended. */
  chain: number;
  /** Seconds left of a counter window, after a perfect block or dodge. */
  counter: number;
  /** This attack is a counter. */
  countering: boolean;
  /** A charge: rearing back (tell), then rushing; seconds left of each, and until the next. */
  rearing: number;
  rush: number;
  chargeReady: number;
  /** AI: seconds left holding a block it decided on. */
  holding: number;
  /** The boss move this attack is, if any. */
  move: Move | null;
  /** Seconds until the next special move; until guards may be called again. */
  special: number;
  summonReady: number;
  /** Seconds left of a crab rave's dance (frozen, bobbing), of the Matrix, of a bullet dodge. */
  dancing: number;
  matrix: number;
  untouchable: number;
  /** Seconds left slowed by ink. */
  slowed: number;
  /** Tunnel Man's powers: seconds left frozen in place, and how fast its time runs (Matrix). */
  frozen: number;
  tempo: number;
  /** Seconds left on fire, how much a second, and who lit it. */
  burning: number;
  burnDps: number;
  burnBy: string;
}

/**
 * Perfect defence (asked 2026-12-18): a block raised just before the blow lands, or a dodge started
 * just before a swing would have hit, opens a short **counter** window. The next attack in it winds
 * up twice as fast, hits 1.6× as hard and breaks a block. A perfect block also leaves the attacker
 * staggered for longer.
 */
export const PERFECT = { block: 0.2, dodge: 0.25 };
export const COUNTER = { window: 1.1, damage: 1.6, windup: 0.5, stagger: 1.8 };

/**
 * How a fighter fights (asked 2026-12-18): goblins swarm and come at you from the sides, lizardmen
 * charge, robots hold their guard and punish, the mage keeps his distance and throws fire, cactus
 * brawlers box (the plain style). Rusty is driven by you and has no style.
 */
export type Style = 'brawler' | 'swarm' | 'charge' | 'guard' | 'caster';

/** Below half health a boss is enraged: quicker on its feet, its moves come round sooner. */
export const RAGE = { speed: 1.2, cooldown: 0.6 };
export const enraged = (f: Fighter) => f.boss && f.hp < f.maxHp / 2;

/**
 * What a thrown shot is: the mage's fire bolt, Vatoctopus's ink, Ahmed's coins, Jim Bittar's
 * beer, Professeur X's stun potion and darts.
 */
export type BoltKind = 'fire' | 'ink' | 'gold' | 'beer' | 'potion' | 'dart' | 'spark';
/**
 * Per kind: speed m/s, seconds in flight, damage as a share of the thrower's weapon, hit radius,
 * whether it soaks (slows) whoever it hits, and for a potion how wide it bursts and how long it
 * stuns (it bursts where it hits or lands).
 */
export interface BoltSpec {
  speed: number;
  life: number;
  damage: number;
  radius: number;
  soaks: boolean;
  burst?: number;
  stun?: number;
}
export const BOLTS: Record<BoltKind, BoltSpec> = {
  fire: { speed: 7.5, life: 2.2, damage: 1.4, radius: 0.3, soaks: false },
  ink: { speed: 6.5, life: 2.2, damage: 0.9, radius: 0.35, soaks: true },
  gold: { speed: 9, life: 1.6, damage: 0.8, radius: 0.22, soaks: false },
  beer: { speed: 9, life: 1.35, damage: 0.5, radius: 0.75, soaks: true },
  potion: { speed: 7, life: 1.1, damage: 0.3, radius: 0.3, soaks: false, burst: 1.8, stun: 1.5 },
  dart: { speed: 12, life: 1.2, damage: 0.7, radius: 0.18, soaks: false },
  // Stéphane's riff: a crackling ball of lightning that stuns a moment where it hits.
  spark: { speed: 10, life: 1.3, damage: 0.9, radius: 0.3, soaks: false, burst: 0.6, stun: 0.6 },
};
/** Ink and beer slow whoever they hit: their pace, and for how long. */
export const SOAK = { pace: 0.6, time: 2.5 };

/**
 * The Delta Heroes' special moves (docs/specs/drive-arena.md, Delta Heroes).
 *
 * Times in seconds; reach in metres and arc in radians (π hits all round); damage and knockback
 * as multiples of the weapon's (a negative knockback pulls the target in); stagger holds the one
 * hit for longer; leak is how much a block lets through (moves break a block). A move may throw
 * a fan of shots, call helpers in, be a charge (rear, then rush), or have an effect. `use` is the
 * range, metres between bodies, in which the computer picks it.
 */
export type Move =
  | 'slam'
  | 'scuttle'
  | 'rave'
  | 'sweep'
  | 'pull'
  | 'spit'
  | 'coins'
  | 'uppercut'
  | 'guards'
  | 'beer'
  | 'gust'
  | 'swoop'
  | 'matrix'
  | 'tunnel'
  | 'bullet'
  | 'potion'
  | 'darts'
  | 'tonic'
  | 'chord'
  | 'riff'
  | 'solo';

export type MoveEffect = 'rave' | 'matrix' | 'tunnel' | 'bullet' | 'tonic' | 'shock';

export interface MoveSpec {
  name: string;
  windup: number;
  swing: number;
  recover: number;
  reach: number;
  arc: number;
  damage: number;
  knockback: number;
  use: [number, number];
  stagger?: number;
  leak?: number;
  shot?: { kind: BoltKind; count: number; spread: number };
  summon?: boolean;
  charge?: boolean;
  effect?: MoveEffect;
}

const HIT = { reach: 0, arc: 0, damage: 0, knockback: 0 };
export const MOVES: Record<Move, MoveSpec> = {
  slam: {
    name: 'Claw slam',
    windup: 0.9,
    swing: 0.16,
    recover: 0.7,
    reach: 2.6,
    arc: Math.PI,
    damage: 2.2,
    knockback: 2.2,
    leak: 0.5,
    use: [0, 2],
  },
  scuttle: {
    name: 'Sideways scuttle',
    windup: 0,
    swing: 0,
    recover: 0,
    ...HIT,
    charge: true,
    use: [2, 7],
  },
  rave: {
    name: 'Crab rave',
    windup: 0.6,
    swing: 0.5,
    recover: 0.5,
    ...HIT,
    reach: 3,
    arc: Math.PI,
    effect: 'rave',
    use: [0, 2.5],
  },
  sweep: {
    name: 'Tentacle sweep',
    windup: 0.75,
    swing: 0.3,
    recover: 0.6,
    reach: 3.2,
    arc: Math.PI,
    damage: 1.6,
    knockback: 1.8,
    use: [0, 2.4],
  },
  pull: {
    name: 'Tentacle pull',
    windup: 0.45,
    swing: 0.16,
    recover: 0.5,
    reach: 3.8,
    arc: 0.3,
    damage: 0.8,
    knockback: -2.6,
    stagger: 0.9,
    use: [2, 3.6],
  },
  spit: {
    name: 'Ink spit',
    windup: 0.7,
    swing: 0.15,
    recover: 0.5,
    ...HIT,
    shot: { kind: 'ink', count: 1, spread: 0.25 },
    use: [3, 11],
  },
  coins: {
    name: 'Make it rain',
    windup: 0.5,
    swing: 0.12,
    recover: 0.4,
    ...HIT,
    // Gold coins, diamonds and precious stones (asked 2026-12-18), five in a fan.
    shot: { kind: 'gold', count: 5, spread: 0.22 },
    use: [3, 12],
  },
  uppercut: {
    name: 'Royal uppercut',
    windup: 1.0,
    swing: 0.14,
    recover: 0.6,
    reach: 1.4,
    arc: 0.9,
    damage: 2.6,
    knockback: 3.2,
    use: [0, 1.1],
  },
  guards: {
    name: 'Call the guards',
    windup: 0.8,
    swing: 0.1,
    recover: 0.5,
    ...HIT,
    summon: true,
    use: [0, 99],
  },
  beer: {
    name: 'Beer toss',
    windup: 1.1,
    swing: 0.15,
    recover: 0.6,
    ...HIT,
    shot: { kind: 'beer', count: 1, spread: 0.3 },
    use: [4, 12],
  },
  gust: {
    name: 'Wing gust',
    windup: 0.8,
    swing: 0.25,
    recover: 0.6,
    reach: 5,
    arc: 0.8,
    damage: 0.4,
    knockback: 4.5,
    stagger: 0.7,
    leak: 0.15,
    use: [0, 3.5],
  },
  swoop: { name: 'Swoop', windup: 0, swing: 0, recover: 0, ...HIT, charge: true, use: [2.5, 8] },
  matrix: {
    name: 'Matrix',
    windup: 0.5,
    swing: 0.2,
    recover: 0.4,
    ...HIT,
    effect: 'matrix',
    use: [0, 6],
  },
  tunnel: {
    name: 'Tunnel vision',
    windup: 0.6,
    swing: 0.2,
    recover: 0.4,
    ...HIT,
    effect: 'tunnel',
    use: [1.5, 12],
  },
  bullet: {
    name: 'Bullet dodge',
    windup: 0.05,
    swing: 0.1,
    recover: 1.35,
    ...HIT,
    effect: 'bullet',
    use: [0, 1.5],
  },
  potion: {
    name: 'Stun potion',
    windup: 0.45,
    swing: 0.12,
    recover: 0.4,
    ...HIT,
    shot: { kind: 'potion', count: 1, spread: 0 },
    use: [2, 8],
  },
  darts: {
    name: 'Syringe darts',
    windup: 0.4,
    swing: 0.1,
    recover: 0.4,
    ...HIT,
    shot: { kind: 'dart', count: 3, spread: 0.18 },
    use: [2.5, 12],
  },
  tonic: {
    name: 'Second opinion',
    windup: 0.9,
    swing: 0.2,
    recover: 0.5,
    ...HIT,
    effect: 'tonic',
    use: [3, 99],
  },
  // Stéphane le Malicieux (asked 2026-12-18: a wizard with an electric guitar who electrifies).
  chord: {
    name: 'Power chord',
    windup: 0.8,
    swing: 0.18,
    recover: 0.6,
    reach: 2.8,
    arc: Math.PI,
    damage: 1.6,
    knockback: 1.6,
    stagger: 0.6,
    use: [0, 2.2],
  },
  riff: {
    name: 'Lightning riff',
    windup: 0.5,
    swing: 0.1,
    recover: 0.4,
    ...HIT,
    shot: { kind: 'spark', count: 1, spread: 0.2 },
    use: [3, 12],
  },
  solo: {
    name: 'Guitar solo',
    windup: 0.9,
    swing: 0.5,
    recover: 0.5,
    ...HIT,
    reach: 4.5,
    arc: Math.PI,
    effect: 'shock',
    use: [0, 4],
  },
};

/** Seconds between a boss's special moves (before rage), and between yours. */
export const SPECIAL_COOLDOWN = 3.6;
export const PLAYER_SPECIAL = 3;
/** Ahmed calls his guards at most this often, and only while fewer than this many stand. */
export const GUARDS = { cooldown: 12, max: 4 };
/** Effects: the crab rave's dance, the Matrix, tunnel vision, the bullet dodge, the tonic. */
export const EFFECTS = {
  dance: 2,
  matrix: 5,
  matrixTempo: 0.3,
  tunnelTargets: 3,
  tunnelFreeze: 3,
  tunnelDamage: 20,
  tunnelRange: 14,
  bullet: 1.5,
  tonic: 0.15,
  tonicRange: 4,
  /** Guitar solo: everyone near is electrified: held still this long, and hurt (never finished). */
  shock: 1.2,
  shockDamage: 12,
};

/** Fire edge (an upgrade): a burn lasts this long. */
export const BURN_TIME = 3;

/** A lizardman's charge: it rears back (the tell), then rushes in fast and swings hard. */
export const CHARGE = { tell: 0.45, time: 1.1, speed: 2.6, min: 2.5, max: 7, cooldown: 3.5 };

/** The mage's fire bolt: slow enough to see and roll out of. */
export const BOLT = { speed: 7.5, life: 2.2, radius: 0.3, damage: 1.4, windup: 2.2 };

/** Where a caster likes to stand from its target, metres. */
export const CASTER_RANGE = { near: 4.5, far: 8 };

/** Seconds without being hit before health starts coming back. */
export const REGEN_DELAY = 3;

export interface Input {
  /** A boss's special move for this attack. */
  move?: Move | null;
  /** Wanted move direction in world x/z, length ≤ 1. */
  mx: number;
  mz: number;
  attack: AttackKind | null;
  block: boolean;
  dodge: DodgeKind | null;
}

export const NO_INPUT: Input = { mx: 0, mz: 0, attack: null, block: false, dodge: null };

/** Something worth showing: a hit lands, a block clangs, someone falls. */
export interface FightEvent {
  /**
   * evade: a swing or bolt missed someone mid-dodge. cast: a bolt is thrown. move: a boss's special
   * move lands (its swing starts). summon: a boss calls helpers in.
   */
  kind: 'hit' | 'block' | 'down' | 'evade' | 'cast' | 'move' | 'summon';
  by: string;
  on: string;
  x: number;
  z: number;
  damage: number;
  heavy: boolean;
  /** A perfect block or dodge: the one defending gets a counter window. */
  perfect?: boolean;
  /** cast: which way the bolt flies, and what it is. */
  yaw?: number;
  bolt?: BoltKind;
  /** move: which special move. */
  move?: Move;
  /** A hit by ink: the one hit is slowed. */
  ink?: boolean;
}

export function makeFighter(init: FighterInit): Fighter {
  return {
    guard: 0.3,
    side: init.team,
    shield: init.weapon === 'spearShield',
    power: 1,
    regen: 0,
    style: 'brawler',
    burn: 0,
    comboBoost: 0,
    nimble: 1,
    moves: [],
    boss: false,
    ...init,
    maxHp: init.hp,
    yaw: Math.atan2(-init.x, -init.z),
    vx: 0,
    vz: 0,
    state: 'idle',
    t: 0,
    attack: 'slash',
    landed: false,
    dodgeReady: 0,
    dodgeMove: { kind: 'roll', side: 0 },
    walk: 0,
    target: null,
    think: 0,
    hurt: 9,
    kills: 0,
    combo: 0,
    chain: 0,
    counter: 0,
    countering: false,
    rearing: 0,
    rush: 0,
    chargeReady: 1.5,
    holding: 0,
    move: null,
    special: 2,
    summonReady: 4,
    dancing: 0,
    matrix: 0,
    untouchable: 0,
    slowed: 0,
    frozen: 0,
    tempo: 1,
    burning: 0,
    burnDps: 0,
    burnBy: '',
  };
}

export const alive = (f: Fighter) => f.state !== 'dead';
export const hostile = (a: Fighter, b: Fighter) => a.side !== b.side;

/** The wind-up, swing and recovery times of an attack. */
export function timing(f: Fighter, kind: AttackKind = f.attack) {
  const w = WEAPONS[f.weapon];
  if (f.move) {
    const m = MOVES[f.move];
    return { windup: m.windup, swing: m.swing, recover: m.recover };
  }
  const h = kind === 'heavy';
  const follow = !h && f.combo > 0;
  const finisher = !h && f.combo === COMBO.length - 1;
  const cast = f.style === 'caster' ? BOLT.windup : 1;
  const counter = f.countering ? COUNTER.windup : 1;
  return {
    windup: w.windup * (h ? HEAVY.windup : follow ? COMBO.windup : 1) * cast * counter,
    swing: w.swing,
    recover: w.recover * (h ? HEAVY.recover : finisher ? 1.4 : 1),
  };
}

/**
 * How far through an attack the fighter is, for the arm: 0 at rest, rising to 0.4 at the end of the
 * wind-up, 0.4 → 0.8 through the swing, then 0.8 → 1 as it settles back over recovery (1 is rest
 * again, so the arm never winds up a second time on the way back).
 */
export function strikeAmount(f: Fighter): number {
  const tm = timing(f);
  if (f.state === 'windup') return 0.4 * Math.min(1, f.t / tm.windup);
  if (f.state === 'swing') return 0.4 + 0.4 * Math.min(1, f.t / tm.swing);
  if (f.state === 'recover') return 0.8 + 0.2 * Math.min(1, f.t / tm.recover);
  return 0;
}

/**
 * How much of the loaded pose (end of wind-up) and the hit pose (follow-through) to show at a
 * strike amount; the rest is the rest pose. Wind-up eases in, the swing snaps out fast and slows
 * into the follow-through, recovery eases home. A pose is `load * LOAD + hit * HIT`.
 */
export function strikeBlend(strike: number): { load: number; hit: number } {
  const s = Math.max(0, Math.min(1, strike));
  const smooth = (k: number) => k * k * (3 - 2 * k);
  if (s <= 0.4) return { load: smooth(s / 0.4), hit: 0 };
  if (s <= 0.8) {
    const k = 1 - (1 - (s - 0.4) / 0.4) ** 3;
    return { load: 1 - k, hit: k };
  }
  return { load: 0, hit: 1 - smooth((s - 0.8) / 0.2) };
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function turnToward(f: Fighter, yaw: number, rate: number, dt: number) {
  const d = wrap(yaw - f.yaw);
  const step = rate * dt;
  f.yaw = wrap(f.yaw + Math.max(-step, Math.min(step, d)));
}

function setState(f: Fighter, s: FighterState) {
  f.state = s;
  f.t = 0;
}

/** Can act on new input: standing, walking or holding a block. */
const free = (f: Fighter) => f.state === 'idle' || f.state === 'block';

/** Starts a dodge. Rolls and hops keep you facing the way you were, eyes on the enemy. */
export function startDodge(f: Fighter, kind: DodgeKind, mx = 0, mz = 0) {
  let yaw: number;
  let side: -1 | 0 | 1 = 0;
  let hop = false;
  const len = Math.hypot(mx, mz);
  if (kind === 'left' || kind === 'right') {
    // Looking along +z with y up, your left is +x: a quarter turn anticlockwise from facing.
    side = kind === 'left' ? -1 : 1;
    yaw = f.yaw - side * (Math.PI / 2);
  } else if (kind === 'back' || len < 0.1) {
    hop = true;
    yaw = f.yaw + Math.PI;
  } else {
    yaw = Math.atan2(mx, mz);
    // A roll the way you move: count it as a side roll when it goes mostly sideways.
    const rel = wrap(yaw - f.yaw);
    if (Math.abs(rel) > Math.PI * 0.75) hop = true;
    else if (Math.abs(rel) > Math.PI / 4) side = rel > 0 ? -1 : 1;
  }
  const d = hop ? HOP : DODGE;
  f.vx = Math.sin(yaw) * d.speed;
  f.vz = Math.cos(yaw) * d.speed;
  f.dodgeReady = d.cooldown * f.nimble;
  f.dodgeMove = { kind: hop ? 'hop' : 'roll', side };
  f.move = null;
  f.rearing = 0;
  setState(f, 'dodge');
}

function startAttack(f: Fighter, kind: AttackKind, chained = false, move: Move | null = null) {
  f.move = move;
  f.combo = kind === 'slash' && chained && !move ? (f.combo + 1) % COMBO.length : 0;
  f.chain = 0;
  f.countering = f.counter > 0;
  f.counter = 0;
  f.attack = kind;
  f.landed = false;
  setState(f, 'windup');
}

/** The angle from a to b, as a facing. */
export const yawTo = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.atan2(b.x - a.x, b.z - a.z);

/** Is b inside a's swing: in reach (counting b's body) and inside the arc in front of a. */
export function inSwing(a: Fighter, b: Fighter): boolean {
  const w = a.move ? MOVES[a.move] : WEAPONS[a.weapon];
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  if (d > w.reach + a.radius + b.radius) return false;
  return w.arc >= Math.PI || Math.abs(wrap(yawTo(a, b) - a.yaw)) <= w.arc;
}

/** Deals a's swing to b. Returns what happened, or null when b is not hittable. */
export function strike(a: Fighter, b: Fighter): FightEvent | null {
  if (!alive(b) || b.state === 'dodge' || !hostile(a, b)) return null;
  const w = WEAPONS[a.weapon];
  const mv = a.move ? MOVES[a.move] : null;
  const heavy = a.attack === 'heavy' || isFinisher(a) || a.countering || !!mv;
  const cut = a.attack === 'slash' ? a.combo : 0;
  const dir = yawTo(a, b);
  const arc = b.shield ? SHIELD.arc : BLOCK_ARC;
  const blocked = b.state === 'block' && Math.abs(wrap(dir + Math.PI - b.yaw)) <= arc;
  const flow = a.attack === 'slash' && cut >= 2 ? 1 + a.comboBoost : 1;
  const raw =
    w.damage *
    (mv ? mv.damage : a.attack === 'heavy' ? HEAVY.damage : COMBO.damage[cut]) *
    a.power *
    flow *
    (a.countering ? COUNTER.damage : 1);
  const leak = mv?.leak ?? (b.shield ? SHIELD.leak : BLOCK_LEAK);
  const damage = Math.round(blocked ? raw * leak : raw);
  const push =
    w.knockback *
    (mv ? mv.knockback : a.attack === 'heavy' ? HEAVY.knockback : COMBO.knockback[cut]) *
    (blocked ? (mv?.stagger ? 0.05 : 0.35) : 1);
  const mass = b.radius / 0.45;
  b.vx += (Math.sin(dir) * push) / mass;
  b.vz += (Math.cos(dir) * push) / mass;
  b.hp = Math.max(0, b.hp - damage);
  b.hurt = 0;
  if (a.burn > 0 && !blocked) {
    b.burning = BURN_TIME;
    b.burnDps = a.burn;
    b.burnBy = a.id;
  }
  const ev: FightEvent = {
    kind: blocked ? 'block' : 'hit',
    by: a.id,
    on: b.id,
    x: (a.x + b.x) / 2,
    z: (a.z + b.z) / 2,
    damage,
    heavy,
  };
  if (b.hp <= 0) {
    setState(b, 'dead');
    a.kills++;
    return { ...ev, kind: 'down' };
  }
  if (blocked) {
    // A clean block throws the attacker off balance: the opening to hit back. A heavy breaks
    // through the guard instead. A perfect block (raised just in time) staggers them for longer
    // and opens a counter.
    const perfect = !heavy && b.t <= PERFECT.block;
    if (heavy) setState(b, 'stagger');
    else {
      setState(a, 'stagger');
      if (perfect) {
        a.t = -STAGGER * (COUNTER.stagger - 1);
        b.counter = COUNTER.window;
        return { ...ev, perfect: true };
      }
    }
  } else {
    setState(b, 'stagger');
    // Some moves hold the one hit for longer (a tentacle's grip, a gust).
    if (mv?.stagger) b.t = STAGGER - mv.stagger;
  }
  return ev;
}

/** The AI: pick the nearest enemy, close in, circle a little, swing when in reach, block tells. */
/** A swing or bolt that passes through someone mid-dodge; a dodge started just in time is perfect. */
function evade(by: Fighter, o: Fighter): FightEvent {
  const perfect = o.t <= PERFECT.dodge;
  if (perfect) o.counter = COUNTER.window;
  return { kind: 'evade', by: by.id, on: o.id, x: o.x, z: o.z, damage: 0, heavy: false, perfect };
}

/** A fire bolt in flight. */
export interface Bolt {
  kind: BoltKind;
  by: string;
  side: string;
  x: number;
  z: number;
  yaw: number;
  /** Seconds since thrown. */
  t: number;
  damage: number;
}

/** A bolt for a 'cast' event, thrown by `by`. */
export function makeBolt(by: Fighter, e: FightEvent): Bolt {
  const kind = e.bolt ?? 'fire';
  return {
    kind,
    by: by.id,
    side: by.side,
    x: e.x,
    z: e.z,
    yaw: e.yaw ?? by.yaw,
    t: 0,
    damage: Math.round(WEAPONS[by.weapon].damage * BOLTS[kind].damage * by.power),
  };
}

/**
 * Flies the bolts on by dt and burns whoever they reach: a block from the front takes most of it,
 * a dodge lets it pass (a perfect dodge opens a counter). Spent bolts are dropped from `bolts`.
 */
export function stepBolts(bolts: Bolt[], all: Fighter[], dt: number): FightEvent[] {
  const events: FightEvent[] = [];
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i];
    b.t += dt;
    const spec = BOLTS[b.kind];
    b.x += Math.sin(b.yaw) * spec.speed * dt;
    b.z += Math.cos(b.yaw) * spec.speed * dt;
    let spent = b.t >= spec.life || Math.hypot(b.x, b.z) > ARENA_RADIUS;
    for (const o of all) {
      if (spent || !alive(o) || o.side === b.side) continue;
      if (Math.hypot(o.x - b.x, o.z - b.z) > o.radius + spec.radius) continue;
      const caster = all.find((f) => f.id === b.by);
      if (o.state === 'dodge' || o.untouchable > 0) {
        if (caster) events.push(evade(caster, o));
        continue;
      }
      spent = true;
      const from = b.yaw + Math.PI;
      const arc = o.shield ? SHIELD.arc : BLOCK_ARC;
      const blocked = o.state === 'block' && Math.abs(wrap(from - o.yaw)) <= arc;
      const damage = Math.round(
        blocked ? b.damage * (o.shield ? SHIELD.leak : BLOCK_LEAK) : b.damage,
      );
      o.hp = Math.max(0, o.hp - damage);
      o.hurt = 0;
      o.vx += Math.sin(b.yaw) * (blocked ? 1 : 3);
      o.vz += Math.cos(b.yaw) * (blocked ? 1 : 3);
      const inked = spec.soaks && !blocked;
      if (inked) o.slowed = SOAK.time;
      const ev: FightEvent = {
        kind: blocked ? 'block' : 'hit',
        by: b.by,
        on: o.id,
        x: b.x,
        z: b.z,
        damage,
        heavy: false,
        bolt: b.kind,
        ...(inked ? { ink: true } : {}),
      };
      if (o.hp <= 0) {
        setState(o, 'dead');
        if (caster) caster.kills++;
        events.push({ ...ev, kind: 'down' });
      } else {
        if (!blocked) setState(o, 'stagger');
        events.push(ev);
      }
    }
    if (spent) {
      bolts.splice(i, 1);
      if (spec.burst) events.push(...potionBurst(b, all));
    }
  }
  return events;
}

export function think(f: Fighter, all: Fighter[], rnd: () => number): Input {
  const foes = all.filter((o) => o !== f && alive(o) && hostile(f, o));
  if (!foes.length) return NO_INPUT;
  let target = foes.find((o) => o.id === f.target);
  if (!target || f.think <= 0) {
    // Nearest, with a nudge toward whoever it already chose so it doesn't flicker.
    const score = (o: Fighter) =>
      Math.hypot(o.x - f.x, o.z - f.z) - (o.id === f.target ? 1.5 : 0) + rnd() * 0.8;
    target = foes.reduce((best, o) => (score(o) < score(best) ? o : best));
    f.target = target.id;
    f.think = 0.8 + rnd() * 0.8;
  }
  const w = WEAPONS[f.weapon];
  const dx = target.x - f.x;
  const dz = target.z - f.z;
  const d = Math.hypot(dx, dz) || 1;
  const gap = d - f.radius - target.radius;
  const facing = Math.abs(wrap(yawTo(f, target) - f.yaw)) < 0.5;
  const tell = target.state === 'windup' && target.target === f.id && inSwing(target, f);
  const input: Input = { mx: 0, mz: 0, attack: null, block: false, dodge: null };
  const style = f.style;

  // Hold a block it chose until the blow has passed.
  if (f.holding > 0 && (target.state === 'windup' || target.state === 'swing')) {
    input.block = true;
    return input;
  }
  // Mid-charge: keep going, and swing hard on arrival.
  if (f.rearing > 0 || f.rush > 0) {
    if (f.rush > 0 && gap < w.reach * 0.9) input.attack = 'heavy';
    return input;
  }
  if (f.moves.length && f.special <= 0 && free(f)) {
    const move = pickMove(f, target, all, gap, facing, rnd);
    if (move) {
      input.attack = 'heavy';
      input.move = move;
      return input;
    }
  }
  // Anyone hits back at a staggered foe in reach: the punish.
  if (target.state === 'stagger' && gap < w.reach && facing && style !== 'caster') {
    input.attack = rnd() < 0.3 ? 'heavy' : 'slash';
    return input;
  }
  if (tell) {
    const r = rnd();
    // A robot sees the wind-up and sets its guard; the rest guess.
    const blockOdds = style === 'guard' ? f.guard * 0.6 : f.guard * 0.25;
    if (r < blockOdds) {
      input.block = true;
      f.holding = 0.6;
      return input;
    }
    // Now and then skip back or roll out of a swing instead; goblins are nimble.
    // Goblins are nimble (and Ahmed, who fights like them, nimbler still).
    const dodgeOdds = style === 'swarm' ? (f.moves.length ? 0.25 : 0.1) : 0.04;
    if (r < blockOdds + dodgeOdds) {
      input.dodge = r < blockOdds + dodgeOdds / 2 ? 'back' : rnd() < 0.5 ? 'left' : 'right';
      return input;
    }
  }

  if (style === 'caster') {
    // Keep the distance: back off when crowded, close in when too far, sidestep, then cast.
    const away = d < CASTER_RANGE.near ? -1 : d > CASTER_RANGE.far ? 1 : 0;
    const side = Math.sin(f.t * 0.5 + f.z) > 0 ? 1 : -1;
    input.mx = (dx / d) * away + (-dz / d) * 0.45 * side;
    input.mz = (dz / d) * away + (dx / d) * 0.45 * side;
    if (d < CASTER_RANGE.near - 1.5 && f.dodgeReady <= 0 && rnd() < 0.03) input.dodge = 'back';
    if (facing && d < CASTER_RANGE.far + 2 && rnd() < 0.025) input.attack = 'slash';
    return input;
  }

  if (
    style === 'charge' &&
    f.chargeReady <= 0 &&
    d > CHARGE.min &&
    d < CHARGE.max &&
    facing &&
    rnd() < 0.03
  ) {
    f.rearing = CHARGE.tell;
    f.chargeReady = CHARGE.cooldown;
    return input;
  }

  if (gap > w.reach * 0.85) {
    if (style === 'swarm') {
      // Come round to a side, not straight on: each goblin keeps its own flank.
      const flank = (hashOf(f.id) % 2 === 0 ? 1 : -1) * (0.9 + (hashOf(f.id) % 5) * 0.15);
      const a = Math.atan2(-dx, -dz) + flank;
      const r = w.reach + f.radius + target.radius - 0.2;
      const px = target.x + Math.sin(a) * r - f.x;
      const pz = target.z + Math.cos(a) * r - f.z;
      const pl = Math.hypot(px, pz) || 1;
      input.mx = px / pl;
      input.mz = pz / pl;
    } else {
      input.mx = dx / d;
      input.mz = dz / d;
    }
  } else {
    // In reach: strafe a little so fights move, and swing when lined up.
    const side = Math.sin(f.t * 0.7 + f.x) > 0 ? 1 : -1;
    input.mx = (-dz / d) * 0.35 * side;
    input.mz = (dx / d) * 0.35 * side;
    if (gap < w.reach * 0.4) {
      input.mx -= (dx / d) * 0.5;
      input.mz -= (dz / d) * 0.5;
    }
    // Robots wait behind their guard more and swing less; goblins strike quick and often.
    const swing = style === 'guard' ? 0.035 : style === 'swarm' ? 0.08 : 0.06;
    if (facing && rnd() < swing) input.attack = rnd() < 0.25 ? 'heavy' : 'slash';
    // Goblins skip back out after a strike.
    if (style === 'swarm' && f.state === 'recover' && f.dodgeReady <= 0 && rnd() < 0.08)
      input.dodge = 'back';
  }
  return input;
}

/**
 * A Delta Hero driven by the computer picks one of its special moves whose range fits the gap to
 * its target (and Ahmed only calls guards while too few stand). Null when none fits.
 */
function pickMove(
  f: Fighter,
  target: Fighter,
  all: Fighter[],
  gap: number,
  facing: boolean,
  rnd: () => number,
): Move | null {
  const fits = f.moves.filter((m) => {
    const spec = MOVES[m];
    if (gap < spec.use[0] || gap > spec.use[1]) return false;
    if (spec.summon) {
      const guards = all.filter((o) => alive(o) && o.side === f.side && o.id.startsWith('guard'));
      return f.summonReady <= 0 && guards.length < GUARDS.max;
    }
    if (spec.effect === 'tonic') return f.hp < f.maxHp * 0.7;
    if (spec.effect === 'bullet') return target.state === 'windup';
    return spec.arc >= Math.PI || spec.effect === 'matrix' || facing;
  });
  if (!fits.length || rnd() > 0.5) return null;
  return fits[Math.floor(rnd() * fits.length)];
}

/** The nearest living enemy of f within `range` metres, if any. */
export function nearestFoe(f: Fighter, all: Fighter[], range: number): Fighter | null {
  let best: Fighter | null = null;
  let bd = range;
  for (const o of all) {
    if (o === f || !alive(o) || !hostile(f, o)) continue;
    const d = Math.hypot(o.x - f.x, o.z - f.z);
    if (d <= bd) {
      bd = d;
      best = o;
    }
  }
  return best;
}

/** Holds a fighter still and staggered for `time` seconds (tunnel vision, a stun, a dance). */
export function freeze(f: Fighter, time: number) {
  f.frozen = Math.max(f.frozen, time);
  setState(f, 'stagger');
  f.rearing = 0;
  f.rush = 0;
}

/** A potion bursts where it is: every enemy of its thrower in the cloud is stunned. */
function potionBurst(b: Bolt, all: Fighter[]): FightEvent[] {
  const spec = BOLTS[b.kind];
  const events: FightEvent[] = [
    { kind: 'move', by: b.by, on: '', x: b.x, z: b.z, damage: 0, heavy: false, bolt: b.kind },
  ];
  for (const o of all) {
    if (!alive(o) || o.side === b.side) continue;
    if (Math.hypot(o.x - b.x, o.z - b.z) > (spec.burst ?? 0) + o.radius) continue;
    freeze(o, spec.stun ?? 1);
    events.push({
      kind: 'hit',
      by: b.by,
      on: o.id,
      x: o.x,
      z: o.z,
      damage: 0,
      heavy: false,
      bolt: b.kind,
    });
  }
  return events;
}

/**
 * The moves that are not blows: the crab rave (enemies near dance, frozen), the Matrix (enemies'
 * time runs slow), tunnel vision (the nearest enemies frozen and hurt), the bullet dodge (nothing
 * touches you, and your next blow is a counter), the tonic (you and allies near heal).
 */
export function applyEffect(f: Fighter, effect: MoveEffect, all: Fighter[]): FightEvent[] {
  const events: FightEvent[] = [];
  const foes = all.filter((o) => alive(o) && hostile(f, o));
  const ev = (o: Fighter, damage = 0): FightEvent => ({
    kind: 'hit',
    by: f.id,
    on: o.id,
    x: o.x,
    z: o.z,
    damage,
    heavy: false,
    move: f.move ?? undefined,
  });
  if (effect === 'rave') {
    for (const o of foes)
      if (Math.hypot(o.x - f.x, o.z - f.z) <= MOVES.rave.reach + o.radius + f.radius) {
        freeze(o, EFFECTS.dance);
        o.dancing = EFFECTS.dance;
        events.push(ev(o));
      }
  } else if (effect === 'matrix') {
    for (const o of foes) o.matrix = EFFECTS.matrix;
  } else if (effect === 'tunnel') {
    const near = foes
      .filter((o) => Math.hypot(o.x - f.x, o.z - f.z) <= EFFECTS.tunnelRange)
      .sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))
      .slice(0, EFFECTS.tunnelTargets);
    for (const o of near) {
      freeze(o, EFFECTS.tunnelFreeze);
      const damage = Math.min(EFFECTS.tunnelDamage, Math.max(0, Math.ceil(o.hp) - 1));
      o.hp -= damage;
      o.hurt = 0;
      events.push(ev(o, damage));
    }
  } else if (effect === 'bullet') {
    f.untouchable = EFFECTS.bullet;
    f.counter = EFFECTS.bullet + 0.5;
  } else if (effect === 'shock') {
    for (const o of foes)
      if (Math.hypot(o.x - f.x, o.z - f.z) <= MOVES.solo.reach + o.radius + f.radius) {
        freeze(o, EFFECTS.shock);
        const damage = Math.min(EFFECTS.shockDamage, Math.max(0, Math.ceil(o.hp) - 1));
        o.hp -= damage;
        o.hurt = 0;
        events.push(ev(o, damage));
      }
  } else if (effect === 'tonic') {
    for (const o of all)
      if (alive(o) && !hostile(f, o) && Math.hypot(o.x - f.x, o.z - f.z) <= EFFECTS.tonicRange)
        o.hp = Math.min(o.maxHp, o.hp + o.maxHp * EFFECTS.tonic);
  }
  return events;
}

/** A small stable number from an id, to give each fighter its own habits. */
function hashOf(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * Moves every fighter on by dt. `inputs` holds the moves for fighters driven from outside (the
 * player); everyone else thinks for themselves. Returns what happened this step.
 */
export function step(
  all: Fighter[],
  realDt: number,
  inputs: Record<string, Input>,
  rnd: () => number = Math.random,
): FightEvent[] {
  const events: FightEvent[] = [];
  for (const f of all) {
    // Frozen by Tunnel vision, everything stops; the Matrix slows an enemy's time.
    f.frozen = Math.max(0, f.frozen - realDt);
    f.dancing = Math.max(0, f.dancing - realDt);
    f.matrix = Math.max(0, f.matrix - realDt);
    f.tempo = f.matrix > 0 ? EFFECTS.matrixTempo : 1;
    const dt = f.frozen > 0 ? 0 : realDt * f.tempo;
    // On fire (the fire edge upgrade): burns on even while frozen.
    if (f.burning > 0 && alive(f)) {
      f.burning = Math.max(0, f.burning - realDt);
      f.hp = Math.max(0, f.hp - f.burnDps * realDt);
      if (f.hp <= 0) {
        setState(f, 'dead');
        const by = all.find((o) => o.id === f.burnBy);
        if (by) by.kills++;
        events.push({
          kind: 'down',
          by: f.burnBy,
          on: f.id,
          x: f.x,
          z: f.z,
          damage: 0,
          heavy: false,
        });
        continue;
      }
    }
    f.t += dt;
    f.hurt += dt;
    f.think -= dt;
    f.dodgeReady = Math.max(0, f.dodgeReady - dt);
    f.chain = Math.max(0, f.chain - dt);
    f.counter = Math.max(0, f.counter - dt);
    f.chargeReady = Math.max(0, f.chargeReady - dt);
    f.holding = Math.max(0, f.holding - dt);
    f.special = Math.max(0, f.special - dt);
    f.summonReady = Math.max(0, f.summonReady - dt);
    f.slowed = Math.max(0, f.slowed - dt);
    f.untouchable = Math.max(0, f.untouchable - dt);
    if (f.rearing > 0) {
      f.rearing -= dt;
      if (f.rearing <= 0) f.rush = CHARGE.time;
    } else f.rush = Math.max(0, f.rush - dt);
    if (f.state !== 'idle' && f.state !== 'windup') {
      // Knocked out of a charge.
      if (f.state === 'stagger' || f.state === 'dodge') f.rearing = f.rush = 0;
    }
    if (!alive(f)) {
      f.walk = 0;
      continue;
    }
    const input = f.frozen > 0 ? { ...NO_INPUT } : { ...(inputs[f.id] ?? think(f, all, rnd)) };
    const tm = timing(f);
    let want = 0;

    if (f.state === 'stagger' && f.t >= STAGGER) setState(f, 'idle');
    if (f.state === 'dodge' && f.t >= (f.dodgeMove.kind === 'hop' ? HOP : DODGE).time)
      setState(f, 'idle');
    if (f.state === 'windup' && f.t >= tm.windup) setState(f, 'swing');
    if (f.state === 'recover' && f.t >= tm.recover) {
      f.countering = false;
      f.move = null;
      // A slash leaves a moment to chain the next cut of the combo.
      if (f.attack === 'slash' && f.combo < COMBO.length - 1) f.chain = COMBO.window;
      setState(f, 'idle');
    }
    if (f.regen > 0 && f.hurt >= REGEN_DELAY && f.hp < f.maxHp)
      f.hp = Math.min(f.maxHp, f.hp + f.regen * dt);
    if (f.state === 'block' && !input.block) setState(f, 'idle');

    // A dodge can also cut a recovery short; a hop back can cut your wind-up short, or the second
    // half of a stagger, to get out from under an attack.
    const hopOut =
      input.dodge === 'back' &&
      (f.state === 'windup' || (f.state === 'stagger' && f.t >= STAGGER * BREAKOUT));
    const canDodge = free(f) || f.state === 'recover' || hopOut;
    // Late in a slash's recovery the next slash cuts it short and carries the combo on.
    const canChain =
      f.state === 'recover' &&
      f.attack === 'slash' &&
      f.combo < COMBO.length - 1 &&
      f.t >= tm.recover * COMBO.cancel;
    // Yours: the block comes up whenever you press it, cancelling a wind-up or a recovery, or
    // out of the second half of a stagger.
    const blockOut =
      !!inputs[f.id] &&
      input.block &&
      !input.dodge &&
      (f.state === 'windup' ||
        f.state === 'recover' ||
        (f.state === 'stagger' && f.t >= STAGGER * BREAKOUT));
    if (blockOut) {
      f.move = null;
      setState(f, 'block');
    } else if (canDodge && input.dodge && f.dodgeReady <= 0) {
      startDodge(f, input.dodge, input.mx, input.mz);
    } else if (canChain && input.attack === 'slash') {
      startAttack(f, 'slash', true);
    } else if (free(f)) {
      const move = input.move && f.moves.includes(input.move) && f.special <= 0 ? input.move : null;
      if (move) {
        f.special = f.boss
          ? SPECIAL_COOLDOWN * (enraged(f) ? RAGE.cooldown : 1)
          : inputs[f.id]
            ? PLAYER_SPECIAL
            : SPECIAL_COOLDOWN;
        if (MOVES[move].charge) {
          f.rearing = CHARGE.tell;
          f.chargeReady = CHARGE.cooldown;
          f.move = move;
        } else startAttack(f, 'heavy', false, move);
      } else if (input.attack) {
        startAttack(f, input.attack, f.chain > 0);
      } else if (input.block) {
        if (f.state !== 'block') setState(f, 'block');
      }
    }

    // The swing lands once, at its first moment. A caster's swing throws a fire bolt instead; a
    // boss's move may throw a fan of shots or call helpers in.
    if (f.state === 'swing' && !f.landed) {
      f.landed = true;
      const mv = f.move ? MOVES[f.move] : null;
      if (f.move) {
        events.push({
          kind: 'move',
          by: f.id,
          on: f.target ?? '',
          x: f.x,
          z: f.z,
          damage: 0,
          heavy: true,
          move: f.move,
          yaw: f.yaw,
        });
      }
      const shot =
        f.style === 'caster' ? { kind: 'fire' as BoltKind, count: 1, spread: 0 } : mv?.shot;
      if (shot) {
        // Enraged, a single shot becomes a fan of three.
        const count = shot.count === 1 && enraged(f) ? 3 : shot.count;
        for (let i = 0; i < count; i++) {
          const yaw = f.yaw + (i - (count - 1) / 2) * shot.spread;
          events.push({
            kind: 'cast',
            by: f.id,
            on: f.target ?? '',
            x: f.x + Math.sin(yaw) * (f.radius + 0.3),
            z: f.z + Math.cos(yaw) * (f.radius + 0.3),
            damage: 0,
            heavy: false,
            yaw,
            bolt: shot.kind,
          });
        }
      } else if (mv?.summon) {
        f.summonReady = GUARDS.cooldown;
        events.push({ kind: 'summon', by: f.id, on: '', x: f.x, z: f.z, damage: 0, heavy: false });
      } else if (mv?.effect) {
        events.push(...applyEffect(f, mv.effect, all));
      } else
        for (const o of all) {
          if (o === f || !inSwing(f, o)) continue;
          if ((o.state === 'dodge' || o.untouchable > 0) && alive(o) && hostile(f, o)) {
            events.push(evade(f, o));
            continue;
          }
          const ev = strike(f, o);
          if (ev) events.push(ev);
        }
      f.rush = 0;
    }
    if (f.state === 'swing' && f.t >= tm.swing) setState(f, 'recover');

    // Walking: full speed when free, slow while blocking, a step into the swing.
    if (f.rearing > 0) input.mx = input.mz = 0;
    else if (f.rush > 0 && f.state === 'idle') {
      // Rushing: straight on the way it faces, fast.
      input.mx = Math.sin(f.yaw);
      input.mz = Math.cos(f.yaw);
    }
    const len = Math.min(1, Math.hypot(input.mx, input.mz)) * (f.rush > 0 ? CHARGE.speed : 1);
    if (len > 0.05) {
      const yaw = Math.atan2(input.mx, input.mz);
      const pace =
        (f.state === 'idle'
          ? 1
          : f.state === 'block'
            ? 0.35
            : f.state === 'windup' && !f.move
              ? 0.15
              : 0) *
        (f.slowed > 0 ? SOAK.pace : 1) *
        (enraged(f) ? RAGE.speed : 1);
      if (pace > 0) {
        want = len * pace;
        f.x += Math.sin(yaw) * f.speed * want * dt;
        f.z += Math.cos(yaw) * f.speed * want * dt;
      }
      // Face the way you go unless locked on a target in reach (the AI) or mid-attack. You keep
      // facing the nearest enemy close by, so pulling away backs off instead of turning tail.
      const near = inputs[f.id] ? nearestFoe(f, all, LOCK_ON) : null;
      if (f.state === 'idle' || f.state === 'block')
        turnToward(f, near ? yawTo(f, near) : yaw, 9, dt);
    }
    // The AI keeps facing its target while it fights.
    const tgt = !inputs[f.id] && f.target ? all.find((o) => o.id === f.target) : undefined;
    if (tgt && alive(tgt) && f.state !== 'swing' && f.state !== 'dodge' && f.state !== 'stagger')
      turnToward(f, yawTo(f, tgt), f.rush > 0 ? 1.4 : 6, dt);
    if (f.state === 'swing' && f.t < dt * 1.5) {
      // Lunge into the swing.
      f.vx += Math.sin(f.yaw) * 2.2;
      f.vz += Math.cos(f.yaw) * 2.2;
    }
    f.walk += (want - f.walk) * Math.min(1, dt * 10);
  }

  // Knockback and dashes slide out; bodies push apart; everyone stays in the ring.
  for (const f of all) {
    const dt = f.frozen > 0 ? 0 : realDt * f.tempo;
    f.x += f.vx * dt;
    f.z += f.vz * dt;
    const drag = Math.exp(-dt * (f.state === 'dodge' ? 2 : 8));
    f.vx *= drag;
    f.vz *= drag;
  }
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      if (!alive(a) || !alive(b)) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      const min = a.radius + b.radius;
      if (d >= min || d === 0) continue;
      const push = (min - d) / 2;
      a.x -= (dx / d) * push;
      a.z -= (dz / d) * push;
      b.x += (dx / d) * push;
      b.z += (dz / d) * push;
    }
  for (const f of all) {
    const r = Math.hypot(f.x, f.z);
    const max = ARENA_RADIUS - f.radius;
    if (r > max) {
      f.x *= max / r;
      f.z *= max / r;
    }
  }
  return events;
}

/** The teams still standing. */
export function teamsStanding(all: Fighter[]): Team[] {
  return [...new Set(all.filter(alive).map((f) => f.team))];
}

/** The sides still standing. The fight is over when one is left. */
export function sidesStanding(all: Fighter[]): string[] {
  return [...new Set(all.filter(alive).map((f) => f.side))];
}
