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

export type Team = 'player' | 'robots' | 'goblins' | 'lizards' | 'cacti';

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
  window: 0.4,
  /** A follow-up's wind-up, as a share of a first slash's. */
  windup: 0.65,
  /** How far through a recovery the next slash may cut it short. */
  cancel: 0.3,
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
export const HOP = { time: 0.24, speed: 8, cooldown: 0.45 };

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
}

/** Seconds without being hit before health starts coming back. */
export const REGEN_DELAY = 3;

export interface Input {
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
  kind: 'hit' | 'block' | 'down';
  by: string;
  on: string;
  x: number;
  z: number;
  damage: number;
  heavy: boolean;
}

export function makeFighter(init: FighterInit): Fighter {
  return {
    guard: 0.3,
    side: init.team,
    shield: init.weapon === 'spearShield',
    power: 1,
    regen: 0,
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
  };
}

export const alive = (f: Fighter) => f.state !== 'dead';
export const hostile = (a: Fighter, b: Fighter) => a.side !== b.side;

/** The wind-up, swing and recovery times of an attack. */
export function timing(f: Fighter, kind: AttackKind = f.attack) {
  const w = WEAPONS[f.weapon];
  const h = kind === 'heavy';
  const follow = !h && f.combo > 0;
  const finisher = !h && f.combo === COMBO.length - 1;
  return {
    windup: w.windup * (h ? HEAVY.windup : follow ? COMBO.windup : 1),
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
  f.dodgeReady = d.cooldown;
  f.dodgeMove = { kind: hop ? 'hop' : 'roll', side };
  setState(f, 'dodge');
}

function startAttack(f: Fighter, kind: AttackKind, chained = false) {
  f.combo = kind === 'slash' && chained ? (f.combo + 1) % COMBO.length : 0;
  f.chain = 0;
  f.attack = kind;
  f.landed = false;
  setState(f, 'windup');
}

/** The angle from a to b, as a facing. */
export const yawTo = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.atan2(b.x - a.x, b.z - a.z);

/** Is b inside a's swing: in reach (counting b's body) and inside the arc in front of a. */
export function inSwing(a: Fighter, b: Fighter): boolean {
  const w = WEAPONS[a.weapon];
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  if (d > w.reach + a.radius + b.radius) return false;
  return Math.abs(wrap(yawTo(a, b) - a.yaw)) <= w.arc;
}

/** Deals a's swing to b. Returns what happened, or null when b is not hittable. */
export function strike(a: Fighter, b: Fighter): FightEvent | null {
  if (!alive(b) || b.state === 'dodge' || !hostile(a, b)) return null;
  const w = WEAPONS[a.weapon];
  const heavy = a.attack === 'heavy' || isFinisher(a);
  const cut = a.attack === 'slash' ? a.combo : 0;
  const dir = yawTo(a, b);
  const arc = b.shield ? SHIELD.arc : BLOCK_ARC;
  const blocked = b.state === 'block' && Math.abs(wrap(dir + Math.PI - b.yaw)) <= arc;
  const raw = w.damage * (a.attack === 'heavy' ? HEAVY.damage : COMBO.damage[cut]) * a.power;
  const damage = Math.round(blocked ? raw * (b.shield ? SHIELD.leak : BLOCK_LEAK) : raw);
  const push =
    w.knockback *
    (a.attack === 'heavy' ? HEAVY.knockback : COMBO.knockback[cut]) *
    (blocked ? 0.35 : 1);
  const mass = b.radius / 0.45;
  b.vx += (Math.sin(dir) * push) / mass;
  b.vz += (Math.cos(dir) * push) / mass;
  b.hp = Math.max(0, b.hp - damage);
  b.hurt = 0;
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
    // through the guard instead.
    if (heavy) setState(b, 'stagger');
    else setState(a, 'stagger');
  } else {
    setState(b, 'stagger');
  }
  return ev;
}

/** The AI: pick the nearest enemy, close in, circle a little, swing when in reach, block tells. */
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
  if (tell) {
    const r = rnd();
    if (r < f.guard * 0.25) {
      input.block = true;
      return input;
    }
    // Now and then skip back or roll out of a swing instead.
    if (r < f.guard * 0.25 + 0.04) {
      input.dodge = r < f.guard * 0.25 + 0.02 ? 'back' : rnd() < 0.5 ? 'left' : 'right';
      return input;
    }
  }
  if (gap > w.reach * 0.85) {
    input.mx = dx / d;
    input.mz = dz / d;
  } else {
    // In reach: strafe a little so fights move, and swing when lined up.
    const side = Math.sin(f.t * 0.7 + f.x) > 0 ? 1 : -1;
    input.mx = (-dz / d) * 0.35 * side;
    input.mz = (dx / d) * 0.35 * side;
    if (gap < w.reach * 0.4) {
      input.mx -= (dx / d) * 0.5;
      input.mz -= (dz / d) * 0.5;
    }
    if (facing && rnd() < 0.06) input.attack = rnd() < 0.25 ? 'heavy' : 'slash';
  }
  return input;
}

/**
 * Moves every fighter on by dt. `inputs` holds the moves for fighters driven from outside (the
 * player); everyone else thinks for themselves. Returns what happened this step.
 */
export function step(
  all: Fighter[],
  dt: number,
  inputs: Record<string, Input>,
  rnd: () => number = Math.random,
): FightEvent[] {
  const events: FightEvent[] = [];
  for (const f of all) {
    f.t += dt;
    f.hurt += dt;
    f.think -= dt;
    f.dodgeReady = Math.max(0, f.dodgeReady - dt);
    f.chain = Math.max(0, f.chain - dt);
    if (!alive(f)) {
      f.walk = 0;
      continue;
    }
    const input = inputs[f.id] ?? think(f, all, rnd);
    const tm = timing(f);
    let want = 0;

    if (f.state === 'stagger' && f.t >= STAGGER) setState(f, 'idle');
    if (f.state === 'dodge' && f.t >= (f.dodgeMove.kind === 'hop' ? HOP : DODGE).time)
      setState(f, 'idle');
    if (f.state === 'windup' && f.t >= tm.windup) setState(f, 'swing');
    if (f.state === 'recover' && f.t >= tm.recover) {
      // A slash leaves a moment to chain the next cut of the combo.
      if (f.attack === 'slash' && f.combo < COMBO.length - 1) f.chain = COMBO.window;
      setState(f, 'idle');
    }
    if (f.regen > 0 && f.hurt >= REGEN_DELAY && f.hp < f.maxHp)
      f.hp = Math.min(f.maxHp, f.hp + f.regen * dt);
    if (f.state === 'block' && !input.block) setState(f, 'idle');

    // A dodge can also cut a recovery short.
    const canDodge = free(f) || f.state === 'recover';
    // Late in a slash's recovery the next slash cuts it short and carries the combo on.
    const canChain =
      f.state === 'recover' &&
      f.attack === 'slash' &&
      f.combo < COMBO.length - 1 &&
      f.t >= tm.recover * COMBO.cancel;
    if (canDodge && input.dodge && f.dodgeReady <= 0) {
      startDodge(f, input.dodge, input.mx, input.mz);
    } else if (canChain && input.attack === 'slash') {
      startAttack(f, 'slash', true);
    } else if (free(f)) {
      if (input.attack) {
        startAttack(f, input.attack, f.chain > 0);
      } else if (input.block) {
        if (f.state !== 'block') setState(f, 'block');
      }
    }

    // The swing lands once, at its first moment.
    if (f.state === 'swing' && !f.landed) {
      f.landed = true;
      for (const o of all) {
        if (o === f || !inSwing(f, o)) continue;
        const ev = strike(f, o);
        if (ev) events.push(ev);
      }
    }
    if (f.state === 'swing' && f.t >= tm.swing) setState(f, 'recover');

    // Walking: full speed when free, slow while blocking, a step into the swing.
    const len = Math.min(1, Math.hypot(input.mx, input.mz));
    if (len > 0.05) {
      const yaw = Math.atan2(input.mx, input.mz);
      const pace =
        f.state === 'idle' ? 1 : f.state === 'block' ? 0.35 : f.state === 'windup' ? 0.15 : 0;
      if (pace > 0) {
        want = len * pace;
        f.x += Math.sin(yaw) * f.speed * want * dt;
        f.z += Math.cos(yaw) * f.speed * want * dt;
      }
      // Face the way you go unless locked on a target in reach (the AI) or mid-attack.
      if (f.state === 'idle' || f.state === 'block') turnToward(f, yaw, 9, dt);
    }
    // The AI keeps facing its target while it fights.
    const tgt = !inputs[f.id] && f.target ? all.find((o) => o.id === f.target) : undefined;
    if (tgt && alive(tgt) && f.state !== 'swing' && f.state !== 'dodge' && f.state !== 'stagger')
      turnToward(f, yawTo(f, tgt), 6, dt);
    if (f.state === 'swing' && f.t < dt * 1.5) {
      // Lunge into the swing.
      f.vx += Math.sin(f.yaw) * 2.2;
      f.vz += Math.cos(f.yaw) * 2.2;
    }
    f.walk += (want - f.walk) * Math.min(1, dt * 10);
  }

  // Knockback and dashes slide out; bodies push apart; everyone stays in the ring.
  for (const f of all) {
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
