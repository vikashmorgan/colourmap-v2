/**
 * The lake and the city on its far shore (2026-11-24: "THAT DISTANT LAKE AND REFLECTION AWESOME FOR
 * THE DOUBLE SIDE STUFF. THAT'S WHERE U BUILD THE BIG CITY IN THE DISTANCE"). Pure: no three.js.
 *
 * Around each Undertown, right of the street, the underpass's void opens onto a lake
 * (lib/art/chinatown-paths.ts), and across it stands a big city: a skyline of lit towers, tallest
 * in the middle, mirrored in the water. On top you look out over it; flipped under in Undertown it
 * hangs over your head, city and reflection changing places. Laid out in the road's frame at one
 * point (AT m into the run): `a` along the road's heading there, `b` out to the right (m), so the
 * far shore never folds round the road's bends.
 */

import { underRunAt, underStart } from './undertown';

export const LAKE_CITY = {
  /** Where along each Undertown run the city faces (m from the run's start). */
  AT: 490,
  /** The water: from NEAR to FAR + SHORE m out from the road's centre at AT, LENGTH m along. */
  NEAR: 150,
  FAR: 620,
  SHORE: 220,
  LENGTH: 1700,
  /** The lake's level (m; the underpass's void floor is 12 m under the street's datum). */
  LEVEL: -12.4,
  /** The towers: how many, how deep their band behind the far shore (m), how tall (m). */
  TOWERS: 72,
  BAND: 170,
  LOW: 45,
  HIGH: 240,
} as const;

export interface LakeTower {
  /** Along the road's heading at the anchor, and out to the right (m), from the anchor. */
  a: number;
  b: number;
  /** Half its width along and across, its height (m). */
  w: number;
  d: number;
  h: number;
  /** Its light: an index into the city's tones; and whether it wears a lit crown. */
  tone: number;
  crown: boolean;
  /** How far back to life it is (docs/specs/drive-tracks.md, "comes back to life"). */
  life: TowerLife;
  /** A ruin broken off: its top stepped and jagged, this share of it gone (0 when whole). */
  broken: number;
  /** A searchlight leaning up from its roof into the haze (alive towers only). */
  beam: boolean;
}

export type TowerLife = 'ruin' | 'waking' | 'alive';

/** The skyline from ruin to life, along the shore. */
export const LIFE = {
  /** Where along the shore (0 its first end, 1 its last) ruin gives way to waking, and waking to
   * alive; how ragged each border is (± share of the shore). */
  WAKE: 0.36,
  ALIVE: 0.64,
  RAGGED: 0.08,
  /** The share of windows still lit, by life. */
  LIT: { ruin: 1 / 12, waking: 0.5, alive: 0.78 } as Record<TowerLife, number>,
  /** The share of ruins broken off, and how much of a broken one is gone (min, max). */
  BROKEN: 0.65,
  GONE: [0.15, 0.45] as const,
  /** The share of alive towers over BEAM_FROM m that carry a searchlight. */
  BEAM: 0.3,
  BEAM_FROM: 110,
} as const;

/** How far back to life the shore is at u (0 its first end, 1 its last), `jitter` in [0, 1)
 * moving the border by up to ± RAGGED. */
export function lifeAt(u: number, jitter = 0.5): TowerLife {
  const shift = (jitter * 2 - 1) * LIFE.RAGGED;
  if (u + shift < LIFE.WAKE) return 'ruin';
  if (u + shift < LIFE.ALIVE) return 'waking';
  return 'alive';
}

function hash(n: number, k: number): number {
  const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Where along the road the city of Undertown run k faces (m). */
export function lakeAnchor(k: number): number {
  return underStart(k) + LAKE_CITY.AT;
}

/** The Undertown run whose lake city is nearest s, or null off the road (before its start). */
export function lakeNear(s: number): number | null {
  if (!(s >= 0)) return null;
  const k0 = underRunAt(s - LAKE_CITY.AT);
  const ks = [k0, k0 + 1].filter((k) => k >= 0);
  return ks.reduce((a, b) => (Math.abs(s - lakeAnchor(b)) < Math.abs(s - lakeAnchor(a)) ? b : a));
}

/**
 * The towers of run k's city: spread along the far shore, the tallest in the middle and fewer,
 * lower ones toward its ends (a skyline, not a wall), the nearer row lower so the taller stand
 * over it. The same every time.
 */
export function lakeTowers(k: number): LakeTower[] {
  const { TOWERS, FAR, BAND, LOW, HIGH, LENGTH } = LAKE_CITY;
  const out: LakeTower[] = [];
  for (let i = 0; i < TOWERS; i++) {
    const r = (j: number) => hash(k * 101 + i, j);
    // Along: denser in the middle.
    const x = (i + r(1) * 0.8) / TOWERS - 0.5;
    const a = Math.sign(x) * Math.abs(2 * x) ** 1.3 * (LENGTH * 0.42);
    const depth = r(2);
    const b = FAR + 25 + depth * BAND;
    const bell = Math.exp(-((a / (LENGTH * 0.22)) ** 2));
    const h = LOW + (HIGH - LOW) * bell * (0.45 + 0.55 * r(3)) * (0.7 + 0.3 * depth);
    const life = lifeAt(a / LENGTH + 0.5, r(8));
    const ruin = life === 'ruin';
    const [g0, g1] = LIFE.GONE;
    out.push({
      a,
      b,
      w: 7 + r(4) * 10,
      d: 7 + r(5) * 9,
      h,
      tone: Math.floor(r(6) * 4),
      crown: !ruin && h > 120 && r(7) < 0.6,
      life,
      broken: ruin && r(9) < LIFE.BROKEN ? g0 + (g1 - g0) * r(10) : 0,
      beam: life === 'alive' && h > LIFE.BEAM_FROM && r(11) < LIFE.BEAM,
    });
  }
  return out;
}

/**
 * The works on the water (2026-12-13: "a part that's like industrial with those cool pipes coming
 * up and tubes … old industrial sort of half abandoned part with one part that's still factories
 * … over the water"): a row of factories standing on piles in the lake in front of the skyline,
 * through its ruined and waking stretch, joined by pipes. Those toward the living city still work.
 */
export const WORKS = {
  /** How many, and the stretch of shore they stand along (share of the shore, 0 its first end). */
  COUNT: 9,
  FROM: 0.08,
  TO: 0.66,
  /** Out from the road's centre at the anchor (m): in the water, in front of the towers. */
  NEAR: 470,
  FAR: 570,
  /** The deck on its piles over the water (m), the halls' height on it (min, max, m). */
  DECK: 6,
  HALL: [14, 30] as const,
  /** Chimneys per factory (min, max), their height over the deck and radius (min, max, m). */
  STACKS: [1, 3] as const,
  STACK_H: [36, 78] as const,
  STACK_R: [1.6, 3.2] as const,
  /** The pipes between neighbours: how many (1 or 2), their radius (m). */
  PIPE_R: 1.1,
  /** Factories past this share of the shore (with a ragged border) still work. */
  WORKING: 0.42,
} as const;

export interface LakeStack {
  /** Its foot on the deck (a, b, m), its radius and height over the deck (m). */
  a: number;
  b: number;
  r: number;
  h: number;
}

export interface LakeWorks {
  a: number;
  b: number;
  /** Half its width along and across, its hall's height over the deck (m). */
  w: number;
  d: number;
  h: number;
  stacks: LakeStack[];
  /** Still working (lit, smoking) or dead (dark, rusting). */
  working: boolean;
  /** What it does (docs/specs/drive-tracks.md, "The works on the water"): a flare of fire on its
   * tallest chimney, a great winding wheel beside its hall, plasma arcing over an electric works,
   * or nothing more. */
  kind: WorksKind;
}

export type WorksKind = 'plain' | 'flare' | 'wheel' | 'electric';

/** Run k's works on the water: COUNT factories spread along their stretch, the same every time. */
export function lakeWorks(k: number): LakeWorks[] {
  const W = WORKS;
  const out: LakeWorks[] = [];
  for (let i = 0; i < W.COUNT; i++) {
    const r = (j: number) => hash(k * 211 + i * 7 + 5000, j);
    const u = W.FROM + ((W.TO - W.FROM) * (i + 0.2 + r(1) * 0.6)) / W.COUNT;
    const a = (u - 0.5) * LAKE_CITY.LENGTH;
    const w = 16 + r(2) * 18;
    const d = 12 + r(3) * 12;
    const b = W.NEAR + d + r(4) * (W.FAR - W.NEAR - 2 * d);
    const h = W.HALL[0] + (W.HALL[1] - W.HALL[0]) * r(5);
    const n = W.STACKS[0] + Math.floor(r(6) * (W.STACKS[1] - W.STACKS[0] + 1));
    const stacks: LakeStack[] = [];
    for (let s = 0; s < n; s++) {
      const q = (j: number) => r(20 + s * 4 + j);
      const sr = W.STACK_R[0] + (W.STACK_R[1] - W.STACK_R[0]) * q(0);
      stacks.push({
        // Along the hall's back, clear of its ends.
        a: a + (-0.7 + (1.4 * (s + 0.5)) / n) * (w - sr),
        b: b + d * 0.55,
        r: sr,
        h: W.STACK_H[0] + (W.STACK_H[1] - W.STACK_H[0]) * q(1),
      });
    }
    const working = u + (r(7) * 2 - 1) * 0.06 > W.WORKING;
    out.push({ a, b, w, d, h, stacks, working, kind: 'plain' });
  }
  // The works nearest the living city is the electric one; the others still working burn a flare
  // on every other chimney; the dead keep their wheels, the second always.
  const live = out.filter((f) => f.working);
  live.forEach((f, i) => {
    f.kind = i === live.length - 1 ? 'electric' : i % 2 === 0 ? 'flare' : 'plain';
  });
  out
    .filter((f) => !f.working)
    .forEach((f, i) => {
      if (i === 1 || hash(k * 17 + i, 3) < 0.4) f.kind = 'wheel';
    });
  return out;
}

/** The pipes of run k's works: from each factory to the next along the shore, at one or two
 * heights over the deck, as [a, b, height] ends (heights over the deck). */
export function lakePipes(k: number): [[number, number, number], [number, number, number]][] {
  const works = lakeWorks(k);
  const out: [[number, number, number], [number, number, number]][] = [];
  for (let i = 0; i + 1 < works.length; i++) {
    const p = works[i];
    const q = works[i + 1];
    const two = hash(k * 31 + i, 9) < 0.5;
    const levels = two ? [0.35, 0.7] : [0.5];
    for (const f of levels) {
      const z = Math.min(p.h, q.h) * f;
      out.push([
        [p.a + p.w, p.b - p.d * 0.3, z],
        [q.a - q.w, q.b - q.d * 0.3, z],
      ]);
    }
  }
  return out;
}

/**
 * The Nova core (2026-12-13: "at the core of the city is this Nova core … hot, warm, like pulsing
 * … it feels like life … the heart of the city … it wasn't abandoned at all … the city itself is
 * actually alive"): a glowing heart hanging among the tallest towers in the middle of the skyline,
 * breathing warm light, with threads of light running from it to the crowns of the towers that
 * have come back to life.
 */
export const NOVA = {
  /** Where it hangs: along the shore (m from the anchor), out (m), its height over the water. */
  A: 0,
  B: LAKE_CITY.FAR + 25 + LAKE_CITY.BAND * 0.45,
  Z: 165,
  /** Its glow's radii (m): the white-hot heart, the fire round it, the halo in the haze. */
  HEART: 9,
  FIRE: 26,
  HALO: 95,
  /** The rings that turn round it (radii, m). */
  RINGS: [44, 60] as const,
  /** Its heartbeat: seconds per beat; how deep the breath (share), the second beat's delay (s). */
  BEAT: 2.6,
  DEPTH: 0.32,
  ECHO: 0.38,
  /** How many towers it reaches with threads of light, at most. */
  THREADS: 8,
} as const;

/**
 * The heart's light at time t (s), as a multiplier per channel (r, g, b): a slow beat, a double
 * thump like a heart's, swelling into white-gold at its peak and sinking to a deep red-orange
 * between beats. Mean about 1; never off.
 */
export function novaGlow(t: number): [number, number, number] {
  const { BEAT, DEPTH, ECHO } = NOVA;
  const ph = (((t % BEAT) + BEAT) % BEAT) / BEAT;
  const thump = (x: number) => Math.exp(-(((x * BEAT) / 0.16) ** 2));
  // The beat, its softer echo just after, and the wrap so the beat at the cycle's end is felt.
  const p = thump(ph) + thump(ph - 1) + 0.55 * thump(ph - ECHO / BEAT);
  const k = 1 - DEPTH * 0.5 + DEPTH * Math.min(1, p);
  // Hotter (whiter) the stronger it beats: green and blue rise faster than red.
  return [k, k ** 1.6, k ** 2.4];
}

/** The towers run k's Nova core reaches: crowned towers come back to life, nearest it first. */
export function novaThreads(k: number): LakeTower[] {
  return lakeTowers(k)
    .filter((t) => t.crown && t.life !== 'ruin')
    .sort((x, y) => Math.abs(x.a - NOVA.A) - Math.abs(y.a - NOVA.A))
    .slice(0, NOVA.THREADS);
}
