/**
 * Drive: the ship's powers and their skill trees (docs/specs/drive-powers.md). 2026-12-17: "different
 * powers you can have with your ship and different levels … electricity … fire … we can do like power
 * trees"; "maybe the third category will be lasers".
 *
 * Pure: the three schools and their nine powers, each power's ranks, the energy bar, mastery (XP,
 * levels, skill points), buying ranks, and what each power hits. components/drive/powers-run.ts
 * plays them, powers-view.ts draws them, PowersHud.tsx shows them.
 */

export type School = 'electric' | 'fire' | 'laser';
export const SCHOOLS: readonly School[] = ['electric', 'fire', 'laser'];

export type PowerId =
  | 'bolt'
  | 'shock'
  | 'ring'
  | 'fireball'
  | 'flame'
  | 'blaze'
  | 'rail'
  | 'prism'
  | 'drone';

/** The three keys: forward, close, body. */
export type Slot = 0 | 1 | 2;
export const SLOT_KEYS = ['j', 'k', 'l'] as const;

export interface SchoolSpec {
  name: string;
  /** Its core and glow colours (sRGB hex). */
  colour: string;
  glow: string;
  powers: readonly [PowerId, PowerId, PowerId];
}

export const SCHOOL: Record<School, SchoolSpec> = {
  electric: {
    name: 'Electricity',
    colour: '#bfe8ff',
    glow: '#7a6bff',
    powers: ['bolt', 'shock', 'ring'],
  },
  fire: {
    name: 'Fire',
    colour: '#ffb347',
    glow: '#ff5a1a',
    powers: ['fireball', 'flame', 'blaze'],
  },
  laser: { name: 'Laser', colour: '#ffd970', glow: '#e09a1c', powers: ['rail', 'prism', 'drone'] },
};

export interface PowerSpec {
  name: string;
  school: School;
  slot: Slot;
  /** Energy it costs, and seconds before it can fire again. */
  cost: number;
  cooldown: number;
  /** What each rank gives, as the tree says it. */
  ranks: readonly [string, string, string];
}

export const POWER: Record<PowerId, PowerSpec> = {
  bolt: {
    name: 'Lightning bolt',
    school: 'electric',
    slot: 0,
    cost: 25,
    cooldown: 0.6,
    ranks: [
      'A bolt to the nearest racer ahead',
      'Jumps on to a second racer',
      'Jumps to three, and stuns',
    ],
  },
  shock: {
    name: 'Side shock',
    school: 'electric',
    slot: 1,
    cost: 20,
    cooldown: 0.5,
    ranks: ['Arcs to the racer beside you', 'Every racer beside you', 'Reaches further, and stuns'],
  },
  ring: {
    name: 'Storm ring',
    school: 'electric',
    slot: 2,
    cost: 40,
    cooldown: 1,
    ranks: ['A crackling ring round you', 'Bigger, longer, shoves them', 'Lasers glance off it'],
  },
  fireball: {
    name: 'Fireball',
    school: 'fire',
    slot: 0,
    cost: 30,
    cooldown: 0.7,
    ranks: [
      'A ball that bursts on a racer',
      'Three balls in a fan',
      'They home in, the road burns',
    ],
  },
  flame: {
    name: 'Flamethrower',
    school: 'fire',
    slot: 1,
    cost: 35,
    cooldown: 0.5,
    ranks: ['A cone of fire ahead', 'Longer, and they keep burning', 'Longest, half again as wide'],
  },
  blaze: {
    name: 'Blaze',
    school: 'fire',
    slot: 2,
    cost: 50,
    cooldown: 1,
    ranks: ['Your ship on fire: rams hit hard', 'Longer, harder, faster', 'Ends in a nova'],
  },
  rail: {
    name: 'Rail',
    school: 'laser',
    slot: 0,
    cost: 35,
    cooldown: 0.6,
    ranks: ['A beam through every racer in line', 'Hits harder', 'Hardest, and slows them'],
  },
  prism: {
    name: 'Prism',
    school: 'laser',
    slot: 1,
    cost: 30,
    cooldown: 0.5,
    ranks: ['The beam splits in three', 'A fan of five', 'Five, hitting harder'],
  },
  drone: {
    name: 'Drone',
    school: 'laser',
    slot: 2,
    cost: 45,
    cooldown: 1,
    ranks: ['A drone that lasers ahead', 'Longer, faster', 'Longest, fastest'],
  },
};

export const POWERS = Object.keys(POWER) as PowerId[];

/** The power on a school's key. */
export function powerAt(school: School, slot: Slot): PowerId {
  return SCHOOL[school].powers[slot];
}

/* ── Energy ────────────────────────────────────────────────── */

export const ENERGY = { MAX: 100, REGEN: 9 };

export function regen(energy: number, dt: number): number {
  return Math.min(ENERGY.MAX, energy + ENERGY.REGEN * dt);
}

/** Whether power p can fire at t: enough energy, cooled down. */
export function ready(p: PowerId, energy: number, firedAt: number, t: number): boolean {
  return energy >= POWER[p].cost && t - firedAt >= POWER[p].cooldown;
}

/* ── Mastery and the tree ──────────────────────────────────── */

/** XP for each school level (level 1 at 0). */
export const LEVELS = [0, 300, 800, 1500, 2500, 4000, 6000];

export type Rank = 1 | 2 | 3;

export interface Loadout {
  school: School;
  ranks: Record<PowerId, Rank>;
  xp: Record<School, number>;
}

export const START_LOADOUT: Loadout = {
  school: 'electric',
  ranks: {
    bolt: 1,
    shock: 1,
    ring: 1,
    fireball: 1,
    flame: 1,
    blaze: 1,
    rail: 1,
    prism: 1,
    drone: 1,
  },
  xp: { electric: 0, fire: 0, laser: 0 },
};

export function levelOf(xp: number): number {
  let l = 1;
  for (let i = 1; i < LEVELS.length; i++) if (xp >= LEVELS[i]) l = i + 1;
  return l;
}

/** How far to the next level (0–1), and the XP it needs (null at the top). */
export function levelProgress(xp: number): { k: number; next: number | null } {
  const l = levelOf(xp);
  if (l >= LEVELS.length) return { k: 1, next: null };
  const a = LEVELS[l - 1];
  const b = LEVELS[l];
  return { k: (xp - a) / (b - a), next: b };
}

/** A school's points left to spend: one per level past 1, less the ranks bought. */
export function pointsLeft(l: Loadout, school: School): number {
  const spent = SCHOOL[school].powers.reduce((a, p) => a + l.ranks[p] - 1, 0);
  return levelOf(l.xp[school]) - 1 - spent;
}

export function canRaise(l: Loadout, p: PowerId): boolean {
  return l.ranks[p] < 3 && pointsLeft(l, POWER[p].school) > 0;
}

/** Buys power p's next rank (unchanged if it can't). */
export function raise(l: Loadout, p: PowerId): Loadout {
  if (!canRaise(l, p)) return l;
  return { ...l, ranks: { ...l.ranks, [p]: (l.ranks[p] + 1) as Rank } };
}

export function nextSchool(s: School): School {
  return SCHOOLS[(SCHOOLS.indexOf(s) + 1) % SCHOOLS.length];
}

export function gainXp(l: Loadout, school: School, xp: number): Loadout {
  if (xp <= 0) return l;
  return { ...l, xp: { ...l.xp, [school]: l.xp[school] + xp } };
}

/** Where the loadout is kept on the device (a game experiment; docs/specs/drive-powers.md). */
export const POWERS_KEY = 'drive.powers';

/** A loadout from storage, sound or not: anything missing or wrong falls back to the start. */
export function parseLoadout(raw: string | null): Loadout {
  if (!raw) return START_LOADOUT;
  try {
    const o = JSON.parse(raw) as Partial<Loadout>;
    const school = SCHOOLS.includes(o.school as School) ? (o.school as School) : 'electric';
    const ranks = { ...START_LOADOUT.ranks };
    for (const p of POWERS) {
      const r = o.ranks?.[p];
      if (r === 1 || r === 2 || r === 3) ranks[p] = r;
    }
    const xp = { ...START_LOADOUT.xp };
    for (const s of SCHOOLS) {
      const x = o.xp?.[s];
      if (typeof x === 'number' && Number.isFinite(x) && x >= 0) xp[s] = x;
    }
    const l: Loadout = { school, ranks, xp };
    // Ranks bought past the points earned (an edited store) fall back to 1.
    for (const s of SCHOOLS)
      if (pointsLeft(l, s) < 0) for (const p of SCHOOL[s].powers) l.ranks[p] = 1;
    return l;
  } catch {
    return START_LOADOUT;
  }
}

/* ── What each rank does ───────────────────────────────────── */

const by = <T>(rank: Rank, a: T, b: T, c: T): T => (rank === 1 ? a : rank === 2 ? b : c);

export const BOLT = {
  REACH: 220,
  CHAIN: 40,
  hops: (r: Rank) => by(r, 1, 2, 3),
  damage: (r: Rank) => by(r, 28, 34, 40),
  stun: (r: Rank) => by(r, 0, 0, 1),
  SHOW: 0.3,
};
export const SHOCK = {
  ALONG: 10,
  across: (r: Rank) => by(r, 9, 11, 14),
  all: (r: Rank) => r >= 2,
  damage: (r: Rank) => by(r, 30, 30, 40),
  stun: (r: Rank) => by(r, 0, 0, 1),
  SHOW: 0.3,
};
export const RING = {
  radius: (r: Rank) => by(r, 7, 9, 11),
  last: (r: Rank) => by(r, 3, 4, 5),
  dps: (r: Rank) => by(r, 22, 26, 32),
  shove: (r: Rank) => r >= 2,
  guards: (r: Rank) => r >= 3,
};
export const FIREBALL = {
  SPEED: 80,
  LIFE: 3,
  NEAR: 4,
  DAMAGE: 45,
  /** How fast each ball of the fan drifts across (m/s). */
  fan: (r: Rank) => by<number[]>(r, [0], [-6, 0, 6], [-6, 0, 6]),
  radius: (r: Rank) => by(r, 8, 9, 11),
  homes: (r: Rank) => r >= 3,
  /** The burning patch rank 3 leaves: seconds and life a second. */
  PATCH: { LAST: 3, DPS: 20, R: 6 },
};
export const FLAME = {
  reach: (r: Rank) => by(r, 20, 26, 32),
  last: (r: Rank) => by(r, 2, 2.5, 3),
  /** The cone's half-width: at the nose, and added per m along. */
  ROOT: 1.6,
  spread: (r: Rank) => by(r, 0.3, 0.3, 0.45),
  DPS: 40,
  burns: (r: Rank) => r >= 2,
  BURN: { LAST: 3, DPS: 10 },
};
export const BLAZE = {
  last: (r: Rank) => by(r, 4, 5, 6),
  ram: (r: Rank) => by(r, 2.5, 3, 3.5),
  FLAT: 25,
  speed: (r: Rank) => by(r, 0, 0.12, 0.12),
  nova: (r: Rank) => r >= 3,
  NOVA: { R: 12, DAMAGE: 50 },
};
export const RAIL = {
  REACH: 300,
  WIDE: 2.5,
  damage: (r: Rank) => by(r, 35, 45, 55),
  slows: (r: Rank) => r >= 3,
  SHOW: 0.4,
};
export const PRISM = {
  REACH: 240,
  WIDE: 2.4,
  /** Each beam's slope across per m along. */
  fan: (r: Rank) =>
    by<number[]>(r, [-0.05, 0, 0.05], [-0.08, -0.04, 0, 0.04, 0.08], [-0.08, -0.04, 0, 0.04, 0.08]),
  damage: (r: Rank) => by(r, 22, 22, 30),
  SHOW: 0.4,
};
export const DRONE = {
  REACH: 120,
  last: (r: Rank) => by(r, 8, 10, 12),
  every: (r: Rank) => by(r, 1, 0.7, 0.5),
  DAMAGE: 12,
  ORBIT: 2.6,
  SHOW: 0.12,
};
/** A stun: the share of speed it takes each second while it holds. */
export const STUN = { SLOW: 0.4 };

/* ── What they hit ─────────────────────────────────────────── */

/** A racer as the powers see it: its gap ahead along the road (m) and its offset across (m). */
export interface Target {
  ds: number;
  du: number;
}

/** The racers a lightning bolt strikes, in order: the nearest ahead in a forgiving line, then each
 * next nearest within CHAIN m of the last, up to the rank's hops. */
export function boltChain(targets: readonly Target[], rank: Rank): number[] {
  let first = -1;
  for (let i = 0; i < targets.length; i++) {
    const { ds, du } = targets[i];
    if (ds < 1 || ds > BOLT.REACH || Math.abs(du) > 6 + ds * 0.03) continue;
    if (first < 0 || ds < targets[first].ds) first = i;
  }
  if (first < 0) return [];
  const out = [first];
  while (out.length < BOLT.hops(rank)) {
    const last = targets[out[out.length - 1]];
    let best = -1;
    let bestD = BOLT.CHAIN;
    for (let i = 0; i < targets.length; i++) {
      if (out.includes(i)) continue;
      const d = Math.hypot(targets[i].ds - last.ds, targets[i].du - last.du);
      if (d < bestD) {
        best = i;
        bestD = d;
      }
    }
    if (best < 0) break;
    out.push(best);
  }
  return out;
}

/** The racers a side shock reaches: beside you, nearest first (only the nearest at rank 1). */
export function shockTargets(targets: readonly Target[], rank: Rank): number[] {
  const near = targets
    .map((t, i) => ({ i, d: Math.hypot(t.ds, t.du), t }))
    .filter(({ t }) => Math.abs(t.ds) <= SHOCK.ALONG && Math.abs(t.du) <= SHOCK.across(rank))
    .sort((a, b) => a.d - b.d)
    .map((x) => x.i);
  return SHOCK.all(rank) ? near : near.slice(0, 1);
}

export function inRing(t: Target, rank: Rank): boolean {
  return Math.hypot(t.ds, t.du) < RING.radius(rank);
}

export function inFlame(t: Target, rank: Rank): boolean {
  return (
    t.ds > 0 &&
    t.ds <= FLAME.reach(rank) &&
    Math.abs(t.du) <= FLAME.ROOT + t.ds * FLAME.spread(rank)
  );
}

/** Every racer the rail passes through. */
export function railHits(targets: readonly Target[]): number[] {
  const out: number[] = [];
  targets.forEach((t, i) => {
    if (t.ds > 1 && t.ds <= RAIL.REACH && Math.abs(t.du) <= RAIL.WIDE) out.push(i);
  });
  return out;
}

/** For each beam of the prism's fan, the nearest racer it hits (or -1). */
export function prismHits(targets: readonly Target[], rank: Rank): number[] {
  return PRISM.fan(rank).map((k) => {
    let best = -1;
    targets.forEach((t, i) => {
      if (t.ds < 1 || t.ds > PRISM.REACH || Math.abs(t.du - t.ds * k) > PRISM.WIDE) return;
      if (best < 0 || t.ds < targets[best].ds) best = i;
    });
    return best;
  });
}

/** The racer the drone shoots: the nearest ahead within reach, or -1. */
export function droneTarget(targets: readonly Target[]): number {
  let best = -1;
  targets.forEach((t, i) => {
    if (t.ds < 1 || t.ds > DRONE.REACH) return;
    if (best < 0 || t.ds < targets[best].ds) best = i;
  });
  return best;
}

/** The life a ram takes while ablaze: the bump's own, times the rank's, plus a flat bite. */
export function blazeRam(bump: number, rank: Rank): number {
  return BLAZE.FLAT + bump * BLAZE.ram(rank);
}

/** A jagged line from a to b in `n` pieces: each inner point pushed off the line by up to `jag` m
 * (most in the middle), from a 0–1 random source. For bolts and arcs. */
export function jagged(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
  n: number,
  jag: number,
  rnd: () => number,
): { x: number; y: number; z: number }[] {
  const out = [a];
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const w = Math.sin(Math.PI * k) * jag;
    out.push({
      x: a.x + (b.x - a.x) * k + (rnd() - 0.5) * 2 * w,
      y: a.y + (b.y - a.y) * k + (rnd() - 0.5) * 2 * w,
      z: a.z + (b.z - a.z) * k + (rnd() - 0.5) * 2 * w * 0.6,
    });
  }
  out.push(b);
  return out;
}
