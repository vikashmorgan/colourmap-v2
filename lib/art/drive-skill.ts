/**
 * Drive: skill and crashes (docs/specs/drive-game.md, "Skill and crashes"; 2026-12-03: "skillful
 * driving … imagine exploding when u hit obstacle and how u keep it playful so some degree of skill
 * is involved. and how that changes slope design"). Pure: no three.js, no DOM.
 *
 * - Obstacles stand on the road (a track's `obstacle` rows, lib/art/track-data.ts). Walls still
 *   flow: only an obstacle taken head-on at speed blows you up.
 * - A crash costs time, never the race (unless you chose One life): a breath of slow motion, the
 *   hull bursts in its own colours, and you are back on the line a little behind, slower, and
 *   untouchable for a second.
 * - Going close on purpose pays: a near miss surges you forward and adds to the streak; a crash
 *   wipes the streak.
 * - Forgiving where nobody sees it: obstacles hit smaller than they are drawn, and a touch well off
 *   centre is a graze that nudges you clear instead of a crash.
 * - Fair by construction: `obstacleProblems` refuses an obstacle you cannot see coming for SIGHT
 *   seconds over the road's crests, one in a jump's take-off or landing, or a row that leaves no
 *   lane through.
 */

import type { TrackDef } from '@/lib/art/track';

/** Something standing on the road: m along it, across it (+ left), its radius and height (m). */
export interface Obstacle {
  s: number;
  u: number;
  r: number;
  h: number;
}

/** The Neon District's pylons, unless a row says otherwise. */
export const PYLON = { R: 1.3, H: 4 } as const;

/** What a crash does: nothing (no obstacles at all), back on the line, or the race is over. */
export type CrashMode = 'off' | 'respawn' | 'out';
export const CRASH_MODES: { id: CrashMode; name: string }[] = [
  { id: 'off', name: 'No obstacles' },
  { id: 'respawn', name: 'Crash & go' },
  { id: 'out', name: 'One life' },
];

export const CRASH = {
  /** Slower than this (m/s) a hit is a bump that slows you, not a crash. */
  SPEED: 25,
  /** The vehicle's radius (m). */
  BODY: 1.1,
  /** The share of an obstacle's drawn radius that hits. */
  HIT: 0.85,
  /** Past this share of the hit reach, a touch is off centre: a graze, nudged clear. */
  GRAZE: 0.7,
  /** Passing within this far (m) past the hit reach is a near miss. */
  NEAR: 1.5,
  /** The slow motion: game seconds, and how fast time runs in it (0.12 s at 0.3: 0.4 s to watch). */
  SLOW: 0.12,
  SLOW_RATE: 0.3,
  /** Game seconds from the hit to being back on the road. */
  RESPAWN: 1.4,
  /** How far back along the road (m), the share of the speed kept, and at least this (m/s). */
  BACK: 40,
  KEEP: 0.6,
  MIN: 30,
  /** Untouchable this long (s) once back. */
  GHOST: 1,
  /** A slow bump keeps this share of the speed. */
  BUMP_KEEP: 0.4,
} as const;

export type ContactKind = 'crash' | 'bump' | 'graze' | 'near' | 'over';

export interface Contact {
  kind: ContactKind;
  o: Obstacle;
  /** Where you passed it, across the road from its centre (m, + left). */
  du: number;
}

/** How close (m, centre to centre) the vehicle must come to hit an obstacle. */
export function hitReach(o: Obstacle): number {
  return o.r * CRASH.HIT + CRASH.BODY;
}

/**
 * What passing obstacle `o` did, going from (s0, u0) to (s1, u1) in one step, the body `clear` m
 * over the road, at `speed` m/s; null if the step did not cross its s or passed well wide of it.
 * Deciding at the crossing, not on overlap, means a fast step can never jump through one.
 */
export function passObstacle(
  o: Obstacle,
  s0: number,
  u0: number,
  s1: number,
  u1: number,
  clear: number,
  speed: number,
): Contact | null {
  if (!(s0 < o.s && o.s <= s1)) return null;
  const k = (o.s - s0) / (s1 - s0);
  const du = u0 + (u1 - u0) * k - o.u;
  const a = Math.abs(du);
  const reach = hitReach(o);
  if (a >= reach + CRASH.NEAR) return null;
  if (clear > o.h) return { kind: 'over', o, du };
  if (a >= reach) return { kind: 'near', o, du };
  if (a > reach * CRASH.GRAZE) return { kind: 'graze', o, du };
  return { kind: speed >= CRASH.SPEED ? 'crash' : 'bump', o, du };
}

const RANK: Record<ContactKind, number> = { crash: 4, bump: 3, graze: 2, near: 1, over: 0 };

/** Every obstacle crossed in a step: the worst contact (or null) and how many near misses. */
export function passObstacles(
  list: readonly Obstacle[],
  s0: number,
  u0: number,
  s1: number,
  u1: number,
  clear: number,
  speed: number,
): { worst: Contact | null; near: number } {
  let worst: Contact | null = null;
  let near = 0;
  for (const o of list) {
    const c = passObstacle(o, s0, u0, s1, u1, clear, speed);
    if (!c) continue;
    if (c.kind === 'near') near++;
    if (!worst || RANK[c.kind] > RANK[worst.kind]) worst = c;
  }
  // A step that crashed into one row earns nothing for the pylon beside it.
  if (worst && RANK[worst.kind] >= RANK.bump) near = 0;
  return { worst, near };
}

/** Where a graze or a bump puts you: just clear of the obstacle, on the side you passed it. */
export function nudgeClear(c: Contact): number {
  const side = c.du >= 0 ? 1 : -1;
  return c.o.u + side * (hitReach(c.o) + 0.05);
}

/* ── The streak ────────────────────────────────────────────── */

/** Near misses (and clean flights over an obstacle) in a row since the last crash. */
export function streakAfter(n: number, c: Contact | null, near: number): number {
  if (c && (c.kind === 'crash' || c.kind === 'bump')) return 0;
  return n + near + (c?.kind === 'over' ? 1 : 0);
}

/* ── The crash itself ──────────────────────────────────────── */

export interface Crash {
  /** Game time of the hit, and where along the road. */
  t0: number;
  s: number;
  /** The speed at the hit (m/s). */
  speed: number;
}

/** How fast time runs `t` game seconds into a crash: slow at first, easing back to 1. */
export function crashTimeRate(c: Crash | null, t: number): number {
  if (!c) return 1;
  const x = t - c.t0;
  if (x < 0 || x >= CRASH.SLOW * 2) return 1;
  if (x < CRASH.SLOW) return CRASH.SLOW_RATE;
  const k = (x - CRASH.SLOW) / CRASH.SLOW;
  return CRASH.SLOW_RATE + (1 - CRASH.SLOW_RATE) * k * k * (3 - 2 * k);
}

/** Whether the crash is done and you go again (or, on One life, the race is called). */
export function crashOver(c: Crash, t: number): boolean {
  return t - c.t0 >= CRASH.RESPAWN;
}

/** Where and how fast you come back after a crash. */
export function respawnFrom(c: Crash): { s: number; speed: number } {
  return { s: Math.max(0, c.s - CRASH.BACK), speed: Math.max(CRASH.MIN, c.speed * CRASH.KEEP) };
}

/* ── Racers that drive round them ──────────────────────────── */

/** Room (m) a racer keeps from an obstacle's edge when it picks its way. */
const KEEP_OFF = 2.6;

function blocks(list: readonly Obstacle[], u: number): boolean {
  return list.some((o) => Math.abs(u - o.u) < o.r + KEEP_OFF);
}

/**
 * The line a racer holding `lane` takes past the obstacles between `s0` and `s1`: its own if free,
 * else the nearest free line on the road. If no one line clears them all, the nearest row decides,
 * through the side of its opening nearest the line the rows after it want (so it is already on
 * its way to the next opening).
 */
export function clearLane(
  list: readonly Obstacle[],
  s0: number,
  s1: number,
  lane: number,
  half: number,
): number {
  const ahead = list.filter((o) => o.s > s0 && o.s < s1);
  if (ahead.length === 0) return lane;
  const edge = half - 2;
  const pick = (os: readonly Obstacle[], from: number) => {
    if (!blocks(os, from)) return from;
    for (let d = 0.5; d <= 2 * edge; d += 0.5)
      for (const u of [from + d, from - d]) if (Math.abs(u) <= edge && !blocks(os, u)) return u;
    return null;
  };
  const all = pick(ahead, lane);
  if (all !== null) return all;
  const first = Math.min(...ahead.map((o) => o.s));
  const row = ahead.filter((o) => o.s < first + 8);
  const next = clearLane(ahead, first + 8, s1, lane, half);
  return pick(row, next) ?? lane;
}

/* ── Fair placement ────────────────────────────────────────── */

export const FAIR = {
  /** Every obstacle seen this long (s) before you reach it, at the checking speed. */
  SIGHT: 2,
  /** The checking speed (m/s): fast, near the top speeds (92 – 96 m/s) without boost. */
  SPEED: 80,
  /** The eye over the road (m), and how much of an obstacle must show over a crest. */
  EYE: 1.4,
  SHOW: 0.5,
  /** Clear road before a jump's gap (m, the take-off) and after it (the landing). */
  TAKEOFF: 60,
  LANDING: 150,
  /** The narrowest opening a row may leave (m): over 2.5 times a car's width. */
  LANE: 6,
};

export interface JumpSpan {
  at: number;
  length: number;
  every?: number;
}

/**
 * Problems with where obstacles stand, in plain words; empty means it is fair. Checks that each is
 * on the road, out of every jump's take-off and landing, visible for FAIR.SIGHT s at FAIR.SPEED
 * over the road's rises (a crest hides what is past it), and that each row leaves a lane through.
 */
export function obstacleProblems(
  def: Pick<TrackDef, 'elev' | 'half' | 'gap'>,
  list: readonly Obstacle[],
  jumps: readonly JumpSpan[],
): string[] {
  const out: string[] = [];
  const sight = FAIR.SIGHT * FAIR.SPEED;
  const where = (o: Obstacle) => `the obstacle at ${Math.round(o.s)} m`;
  for (const o of list) {
    const half = def.half(o.s);
    if (Math.abs(o.u) + o.r > half) out.push(`${where(o)} stands off the road`);
    for (const j of jumps) {
      const n = j.every ? Math.round((o.s - j.at) / j.every) : 0;
      const at = j.at + n * (j.every ?? 0);
      if (o.s > at - FAIR.TAKEOFF && o.s < at + j.length + FAIR.LANDING)
        out.push(`${where(o)} is in a jump's take-off or landing`);
    }
    // Seen from every point of the last `sight` metres: the line from the eye to the top half of
    // it never dips under the road between (the void of a jump hides nothing).
    const top = def.elev(o.s) + o.h * (1 - FAIR.SHOW);
    let hidden = false;
    for (let d = 10; d <= sight && !hidden; d += 5) {
      const from = o.s - d;
      if (from < 0) break;
      const eye = def.elev(from) + FAIR.EYE;
      for (let x = 2.5; x < d; x += 2.5) {
        const s = from + x;
        if (def.gap?.(s)) continue;
        if (def.elev(s) > eye + (top - eye) * (x / d)) {
          hidden = true;
          break;
        }
      }
    }
    if (hidden) out.push(`${where(o)} is hidden behind a crest`);
    // Its row: everything beside it that a body could not pass between.
    const row = list.filter((p) => Math.abs(p.s - o.s) < p.r + o.r + 2 * CRASH.BODY);
    const spans = row.map((p) => [p.u - p.r, p.u + p.r] as const).sort((a, b) => a[0] - b[0]);
    let edge = -half;
    let widest = 0;
    for (const [a, b] of spans) {
      widest = Math.max(widest, a - edge);
      edge = Math.max(edge, b);
    }
    widest = Math.max(widest, half - edge);
    if (widest < FAIR.LANE) out.push(`${where(o)} leaves no lane ${FAIR.LANE} m wide`);
  }
  return [...new Set(out)];
}
