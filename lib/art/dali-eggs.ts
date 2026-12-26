/**
 * The eggs Dalí paints on Mars (docs/specs/drive-dali.md). Some stay in the sky; some fall and lie a
 * quarter buried in the sand, of gold or of plain shell. Ride up to one and it opens: a treasure, a
 * mystery, or a riddle whose answer is a place on the dunes. Pure: no three.js.
 */

import type { Post } from './lizard-land';
import type { Vec2 } from './lizard-ride';
import { eggWide } from './mars-eggs';

/** The middle of all he does out here: he walks and rides round it. */
export const MIDDLE: Vec2 = [-667, 2654];

/* ── Where they may be ─────────────────────────────────────── */

export interface Slot {
  /** How far round the middle it is, and where. */
  round: number;
  pos: Vec2;
  /** How high its middle hangs over the sand (m); a sand egg's is worked out. */
  high: number;
  /** Half its length (m). */
  half: number;
}
const slot = (round: number, out: number, high: number, half: number): Slot => ({
  round,
  pos: [MIDDLE[0] + Math.sin(round) * out, MIDDLE[1] + Math.cos(round) * out],
  high,
  half,
});
const turn = Math.PI * 2;

/** Out past the way he rides, so his great pet never treads on one. */
export const SAND_SLOTS: Slot[] = Array.from({ length: 8 }, (_, i) =>
  slot(0.4 + (i / 8) * turn, 31 + ((i * 5) % 7), 0, 1.35 + 0.13 * ((i * 3) % 5)),
);
export const SKY_SLOTS: Slot[] = Array.from({ length: 16 }, (_, i) =>
  slot((i / 16) * turn, 42 + ((i * 29) % 37), 16 + ((i * 17) % 23), 3.4 + ((i * 7) % 5) * 0.8),
);
/** How much of a fallen egg's length is under the sand. */
export const BURIED = 0.25;
/** These lie there before you come: he has been at it a while. */
const EARLY = [2, 4, 7];

/* ── What is in them ───────────────────────────────────────── */

export type TreasureId = 'watch' | 'pearl' | 'ant';
export type MysteryId = 'nest' | 'butterflies' | 'moon';
export type RiddleId = 'comb' | 'wave' | 'ring' | 'hats';
export type Find =
  | { kind: 'treasure'; id: TreasureId }
  | { kind: 'mystery'; id: MysteryId }
  | { kind: 'riddle'; id: RiddleId };

export const TREASURE_SAY: Record<TreasureId, string> = {
  watch: 'A treasure: a soft watch. It is always the hour you like best.',
  pearl: 'A treasure: a pearl. It still remembers the sea of Mars.',
  ant: 'A treasure: a golden ant, still warm from the brush.',
};
export const MYSTERY_SAY: Record<MysteryId, string> = {
  nest: 'In the egg, an egg. It would rather fly.',
  butterflies: 'Butterflies. How long were they in there?',
  moon: 'A small moon climbs out, and stays up.',
};

export interface Riddle {
  text: string;
  /** Said as well when you have looked for a while. */
  hint: string;
  solved: string;
  /** Where the answer is, and how near counts (m). */
  at: Vec2;
  near: number;
}

/** Each answer is something that stands on the dunes, and can be seen from far off. */
export const RIDDLES: Record<RiddleId, Riddle> = {
  comb: {
    text: 'A thousand rooms and not one door. No bee has ever lived here, only the wind.',
    hint: 'Turn your back to the moon.',
    solved: 'The stone honeycomb. You found it.',
    at: [-500, 2320],
    near: 130,
  },
  wave: {
    text: 'I have been about to break for a million years, and I have never been wet.',
    hint: 'Ride toward the sun.',
    solved: 'The stone wave. You found it.',
    at: [60, 2620],
    near: 170,
  },
  ring: {
    text: 'I flew once. Now I lie in the sand, and the moon looks through me. Stand where I hold nothing.',
    hint: 'Ride toward the moon.',
    solved: 'The heart of the fallen ring. You found it.',
    at: [-1110, 3420],
    near: 130,
  },
  hats: {
    text: 'We are tall and thin and we never sit down. Nobody has seen us without our stone hats.',
    hint: 'Ride toward the sun, on past the wave.',
    solved: 'The stone men in their hats. You found them.',
    at: [760, 2820],
    near: 170,
  },
};

/** In the order you find them. */
export const FINDS: Find[] = [
  { kind: 'treasure', id: 'watch' },
  { kind: 'riddle', id: 'comb' },
  { kind: 'mystery', id: 'nest' },
  { kind: 'treasure', id: 'pearl' },
  { kind: 'riddle', id: 'wave' },
  { kind: 'mystery', id: 'butterflies' },
  { kind: 'treasure', id: 'ant' },
  { kind: 'riddle', id: 'ring' },
  { kind: 'mystery', id: 'moon' },
  { kind: 'riddle', id: 'hats' },
];

/** What is said of a find. A riddle's own words stand on the screen until it is solved. */
export const RIDDLE_SAY = 'A riddle. Ride to the answer.';
export const sayOf = (f: Find): string =>
  f.kind === 'treasure'
    ? TREASURE_SAY[f.id]
    : f.kind === 'mystery'
      ? MYSTERY_SAY[f.id]
      : RIDDLE_SAY;

/* ── How they are now ──────────────────────────────────────── */

export interface SandEgg {
  id: number;
  slot: number;
  /** Of gold, or of plain shell. */
  gold: boolean;
  state: 'fall' | 'lies' | 'open' | 'sink';
  since: number;
  /** Where he painted it, and how high over the sand there: it falls from there to its place. */
  from: { pos: Vec2; high: number } | null;
  /** What came out of it. */
  find: Find | null;
}
/** Up there until there are too many. What `rises` came out of the sand under it. */
export interface SkyEgg {
  id: number;
  kind: 'egg' | 'moon';
  rises?: boolean;
  pos: Vec2;
  high: number;
  half: number;
  since: number;
  /** Its place among the slots, if he painted it there. */
  slot?: number;
  /** Seconds since its gold began to run off; under 0 while it waits its turn. */
  pop?: number;
}
export interface Eggs {
  sand: SandEgg[];
  sky: SkyEgg[];
  /** Finds not come yet, and the riddle you are at, with the seconds you have been at it. */
  left: Find[];
  riddle: { id: RiddleId; since: number } | null;
  solved: RiddleId[];
  count: number;
}
export type EggEvent =
  | { type: 'thud'; pos: Vec2; half: number }
  /** One in the sky bursts; `first` of a row of them. */
  | { type: 'bubble'; pos: Vec2; high: number; half: number; first: boolean }
  | { type: 'crack'; find: Find; pos: Vec2; gold: boolean }
  | { type: 'solved'; id: RiddleId };

/** Seconds: to fall, for the shell to open, for what is in it to rise, until that is gone, and until
 * the shell sinks into the sand; how long to sink; and how long you look before a hint. */
export const EGG_TIME = { fall: 1.5, open: 1.3, rise: 2.2, gone: 8, sink: 16, sunk: 3, hint: 45 };
/** How near its shell you come before it opens (m): while it is still ahead of you, over the lizard's
 * head. */
export const TOUCH = 10;

/** With this many in the sky it is too many: the oldest burst, one after another, until this few are
 * left. A riddle's great egg and the moon stay. */
export const CROWD = { many: 8, few: 4 };
/** A bubble's last seconds: its gold runs off, only the film is left and trembles, it bursts, and the
 * last gold drops are gone; and how long after one the next begins. */
export const BUBBLE = { drain: 1.5, burst: 2.3, gone: 4.3, next: 0.6 };

export function newEggs(): Eggs {
  return {
    sand: EARLY.map((slot, id) => ({
      id,
      slot,
      gold: id !== 1,
      state: 'lies',
      since: 0,
      from: null,
      find: null,
    })),
    sky: [],
    left: [...FINDS],
    riddle: null,
    solved: [],
    count: EARLY.length,
  };
}

const off = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** The free place on the sand nearest ahead of `round`, or -1. */
export function freeSand(e: Eggs, round: number): number {
  return pick(SAND_SLOTS, (i) => e.sand.some((s) => s.slot === i), round, Math.PI);
}
/** The free place in the sky ahead of `round` as he rides, near enough for his sword, or -1. */
export function freeSky(e: Eggs, round: number): number {
  return pick(SKY_SLOTS, (i) => e.sky.some((s) => s.slot === i), round + 0.7, 0.9);
}
function pick(slots: Slot[], taken: (i: number) => boolean, round: number, reach: number): number {
  let best = -1;
  let least = reach;
  slots.forEach((s, i) => {
    const d = Math.abs(off(s.round, round));
    if (d > least || taken(i)) return;
    best = i;
    least = d;
  });
  return best;
}

/** He has painted one that falls. */
export function dropEgg(e: Eggs, slot: number, from: { pos: Vec2; high: number }) {
  const gold = nextGold(e);
  e.sand.push({ id: e.count++, slot, gold, state: 'fall', since: 0, from, find: null });
}
/** He has painted one that stays up. */
export function hangEgg(e: Eggs, slot: number) {
  const { pos, high, half } = SKY_SLOTS[slot];
  e.sky.push({ id: e.count++, kind: 'egg', pos, high, half, since: 0, slot });
  const his = e.sky.filter((s) => s.kind === 'egg' && s.half < PRIZE.half && s.pop === undefined);
  if (his.length < CROWD.many) return;
  his.slice(0, his.length - CROWD.few).forEach((s, i) => {
    s.pop = -0.8 - i * BUBBLE.next;
  });
}

/** Whether the next one that falls is of gold: every third is plain shell. */
export const nextGold = (e: Eggs) => e.count % 3 !== 1;

/** Where he draws, `k` (0 to 1) of the way round an egg's outline: across and up, for half its length. */
export function eggLineAt(k: number): Vec2 {
  const a = Math.max(0, Math.min(1, k)) * turn;
  const up = -Math.cos(a);
  return [-Math.sign(Math.sin(a)) * eggWide(up), up];
}

/** Where a sand egg's middle is: over the sand there, and how far under it has sunk. */
export function sandEggAt(s: SandEgg): { pos: Vec2; high: number; half: number } {
  const { pos, half } = SAND_SLOTS[s.slot];
  const rest = half * (1 - 2 * BURIED);
  if (s.state === 'fall' && s.from) {
    const u = Math.min(1, s.since / EGG_TIME.fall);
    const at: Vec2 = [
      s.from.pos[0] + (pos[0] - s.from.pos[0]) * u,
      s.from.pos[1] + (pos[1] - s.from.pos[1]) * u,
    ];
    // Up a little first, as if he had flicked it, then down hard.
    return { pos: at, high: s.from.high + (rest - s.from.high) * u + 14 * u * (1 - u), half };
  }
  const sunk = s.state === 'sink' ? Math.min(1, s.since / EGG_TIME.sunk) ** 2 : 0;
  return { pos, high: rest - sunk * 1.8 * half, half };
}

/** The next thing to find. No second riddle while you are still at one; and when all have come, the
 * treasures and mysteries come again. */
export function nextFind(e: Eggs): Find {
  const fits = (f: Find) => f.kind !== 'riddle' || !e.riddle;
  if (!e.left.some(fits)) e.left.push(...FINDS.filter((f) => f.kind !== 'riddle'));
  return e.left.splice(e.left.findIndex(fits), 1)[0];
}

/** What you bump into: every egg that lies there, until it sinks. */
export function eggPosts(e: Eggs, floor: (x: number, z: number) => number): Post[] {
  return e.sand
    .filter((s) => s.state === 'lies' || s.state === 'open')
    .map((s) => {
      const { pos, half } = sandEggAt(s);
      const top = floor(...pos) + half * (s.state === 'open' ? 0.7 : 1.5);
      return { x: pos[0], z: pos[1], r: half * 0.7, top };
    });
}

/** What climbs out of an egg and stays up. */
const FLEDGE: Partial<Record<MysteryId, Pick<SkyEgg, 'kind' | 'high' | 'half'>>> = {
  nest: { kind: 'egg', high: 17, half: 0.95 },
  moon: { kind: 'moon', high: 40, half: 3 },
};
/** The great egg for a riddle solved: how far before you, how high, half its length (m). */
const PRIZE = { ahead: 58, high: 21, half: 9 };
/** Seconds for what rises to be at its height. */
const CLIMB = 7;
/** How high its middle is over the sand now (m), before it bobs. */
export const skyHigh = (s: SkyEgg): number => {
  if (!s.rises) return s.high;
  const u = Math.min(1, s.since / CLIMB);
  return -s.half + (s.high + s.half) * u * u * (3 - 2 * u);
};

/** One moment on, with you here. */
export function stepEggs(e: Eggs, you: Vec2, dt: number): EggEvent[] {
  const out: EggEvent[] = [];
  const away = (p: Vec2) => Math.hypot(p[0] - you[0], p[1] - you[1]);
  const go = (s: SandEgg, state: SandEgg['state']) => {
    s.state = state;
    s.since = 0;
  };
  let first = true;
  for (const s of e.sky) {
    s.since += dt;
    if (s.pop === undefined) continue;
    const was = s.pop;
    s.pop += dt;
    if (was < BUBBLE.burst && s.pop >= BUBBLE.burst)
      out.push({ type: 'bubble', pos: s.pos, high: s.high, half: s.half, first });
    else if (was >= BUBBLE.burst) first = false;
  }
  e.sky = e.sky.filter((s) => s.pop === undefined || s.pop < BUBBLE.gone);
  for (const s of e.sand) {
    s.since += dt;
    const { pos, half } = SAND_SLOTS[s.slot];
    if (s.state === 'fall' && s.since >= EGG_TIME.fall) {
      go(s, 'lies');
      out.push({ type: 'thud', pos, half });
    } else if (s.state === 'lies' && away(pos) < half + TOUCH) {
      go(s, 'open');
      s.find = nextFind(e);
      if (s.find.kind === 'riddle') e.riddle = { id: s.find.id, since: 0 };
      const up = s.find.kind === 'mystery' && FLEDGE[s.find.id];
      if (up) e.sky.push({ id: e.count++, rises: true, pos, ...up, since: 0 });
      out.push({ type: 'crack', find: s.find, pos, gold: s.gold });
    } else if (s.state === 'open' && s.since > EGG_TIME.sink) go(s, 'sink');
  }
  e.sand = e.sand.filter((s) => s.state !== 'sink' || s.since < EGG_TIME.sunk);
  if (e.riddle) {
    e.riddle.since += dt;
    const { id } = e.riddle;
    const r = RIDDLES[id];
    if (away(r.at) < r.near) {
      e.riddle = null;
      e.solved.push(id);
      // It comes up out of the sand before you, on your way to the answer.
      const k = PRIZE.ahead / Math.max(1, away(r.at));
      const pos: Vec2 = [you[0] + (r.at[0] - you[0]) * k, you[1] + (r.at[1] - you[1]) * k];
      const { high, half } = PRIZE;
      e.sky.push({ id: e.count++, kind: 'egg', rises: true, pos, high, half, since: 0 });
      out.push({ type: 'solved', id });
    }
  }
  return out;
}

/** The riddle you are at, as it stands on the screen. */
export function riddleNow(e: Eggs): string | null {
  if (!e.riddle) return null;
  const { text, hint } = RIDDLES[e.riddle.id];
  return e.riddle.since > EGG_TIME.hint ? `${text} ${hint}` : text;
}
