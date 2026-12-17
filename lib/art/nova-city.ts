/**
 * Nova City round its road (docs/specs/drive-nova-city.md, step 2). Pure: no three.js.
 *
 * The lap tells the city's story, section by section: the crossing over open water, the ruins,
 * the works, the waking streets under the city, and the living city round the Nova core. This lays
 * the city out along the road in world coordinates: towers on both sides (ruin to life by
 * section; the lake city's LakeTower, its a and b the world's x and y), factories in the works
 * with pipes crossing over the road, and the Nova core at the heart of the closing spiral. The
 * city is a grid (its blocks square to the world) and the highway curves through it.
 */

import type { LakeStack, LakeTower, LakeWorks, TowerLife } from './lake-city';
import {
  frameAt,
  heightAt,
  makeTrackWorld,
  NOVA_CITY,
  NOVA_LAP,
  project,
  type Track,
} from './track';

export type NovaSection = 'crossing' | 'ruins' | 'works' | 'waking' | 'alive';

/** The sections, in metres into the lap (lib/art/tracks/nova.json). */
export const NOVA_SECTIONS: readonly { id: NovaSection; from: number; to: number }[] = [
  { id: 'crossing', from: 0, to: 1000 },
  { id: 'ruins', from: 1000, to: 2500 },
  { id: 'works', from: 2500, to: 4500 },
  { id: 'waking', from: 4500, to: 6000 },
  { id: 'alive', from: 6000, to: NOVA_LAP },
];

/** The closing spiral (nova.json): where it runs, in metres into the lap. */
export const NOVA_SPIRAL = { from: 6100, to: 7600 } as const;

export const NOVA_LAYOUT = {
  /** One slot of city every SLOT m of road, a block each side. */
  SLOT: 64,
  /** How far past the road's edge the nearest blocks stand (m), and how deep the band (m). */
  GAP: 46,
  BAND: 150,
  /** Clear of every stretch of road, not just its own (m past an edge, besides the block). */
  CLEAR: 26,
  /** The margin the placement keeps beyond CLEAR, so a block never sits on the line (m). */
  MARGIN: 16,
  /** Tower heights by life (min, max, m over the water). */
  HIGH: { ruin: [30, 120], waking: [50, 170], alive: [70, 230] } as Record<
    TowerLife,
    readonly [number, number]
  >,
  /** The share of slots that stand empty, by section (open water on the crossing). */
  EMPTY: { crossing: 0.82, ruins: 0.15, works: 0.55, waking: 0.12, alive: 0.05 } as Record<
    NovaSection,
    number
  >,
  /** The works: a factory every WORKS_EVERY m each side, pipes over the road every PIPE_EVERY m,
   * their clearance over the road (m). */
  WORKS_EVERY: 230,
  PIPE_EVERY: 170,
  PIPE_OVER: 9,
  /** The Nova core: how high over the spiral's top it hangs (m). */
  CORE_OVER: 70,
} as const;

/** The lap's world, made once. */
let world: Track | null = null;
export function novaTrack(): Track {
  if (!world) world = makeTrackWorld(NOVA_CITY).track;
  return world;
}

const lapOf = (s: number) => ((s % NOVA_LAP) + NOVA_LAP) % NOVA_LAP;

export function sectionAt(s: number): NovaSection {
  const x = lapOf(s);
  return (NOVA_SECTIONS.find((q) => x >= q.from && x < q.to) ?? NOVA_SECTIONS[0]).id;
}

/** How far back to life the city is in a section (the works and the crossing: waking). */
export function lifeOf(sec: NovaSection): TowerLife {
  if (sec === 'ruins') return 'ruin';
  if (sec === 'alive') return 'alive';
  return 'waking';
}

function hash(n: number, k: number): number {
  const v = Math.sin(n * 157.3 + k * 289.1) * 43758.5453;
  return v - Math.floor(v);
}

/** Where (s, u) lies in the world (u positive to the left of the road). */
function at(t: Track, s: number, u: number): { x: number; y: number } {
  const f = frameAt(t, s);
  return { x: f.x - Math.sin(f.h) * u, y: f.y + Math.cos(f.h) * u };
}

/** Whether a block of half-size (w, d) at (x, y) stands clear of every stretch of road. */
function clearOfRoad(t: Track, x: number, y: number, w: number, d: number, near: number): boolean {
  const r = Math.hypot(w, d);
  // Look for the nearest road from several hints, so a loop of the spiral or a later bend that
  // passes close is found too.
  for (const hint of [near - 1200, near - 400, near, near + 400, near + 1200, near + 2400]) {
    if (hint < 0) continue;
    const q = project(t, x, y, hint);
    const f = frameAt(t, Math.max(0, q.s));
    const dx = x - f.x;
    const dy = y - f.y;
    if (Math.hypot(dx, dy) - r < f.half + NOVA_LAYOUT.CLEAR + NOVA_LAYOUT.MARGIN) return false;
  }
  return true;
}

/** The open ground round the Nova core, inside the spiral's loops (m from its middle). */
const CORE_CLEAR = 120;
const cores = new Map<number, { x: number; y: number; z: number }>();
/** Clear of the open ground round lap `lap`'s core. */
function coreClear(x: number, y: number, r: number, lap: number): boolean {
  let c = cores.get(lap);
  if (!c) {
    c = novaCore(lap);
    cores.set(lap, c);
  }
  return Math.hypot(x - c.x, y - c.y) - r > CORE_CLEAR;
}

/**
 * The towers along the road from `from` to `to` (m): a block each side of each slot, some empty,
 * none on the road or the spiral's loops, the same every time. Ruin to life by section.
 */
export function novaTowersBetween(from: number, to: number): LakeTower[] {
  const t = novaTrack();
  const L = NOVA_LAYOUT;
  const out: LakeTower[] = [];
  for (let k = Math.max(0, Math.floor(from / L.SLOT)); k * L.SLOT < to; k++) {
    const s0 = k * L.SLOT + L.SLOT / 2;
    const sec = sectionAt(s0);
    const life = lifeOf(sec);
    for (const side of [1, -1] as const) {
      const r = (j: number) => hash(k * 2 + (side > 0 ? 0 : 1), j);
      if (r(1) < L.EMPTY[sec]) continue;
      const w = 9 + r(2) * 14;
      const d = 9 + r(3) * 14;
      const half = frameAt(t, s0).half;
      const u = side * (half + L.GAP + Math.max(w, d) + r(4) * L.BAND);
      const p = at(t, s0 + (r(5) - 0.5) * L.SLOT * 0.6, u);
      const lap = Math.floor(s0 / NOVA_LAP);
      if (!clearOfRoad(t, p.x, p.y, w, d, s0) || !coreClear(p.x, p.y, Math.hypot(w, d), lap))
        continue;
      const [lo, hi] = L.HIGH[life];
      const h = lo + (hi - lo) * r(6) ** 1.4;
      const ruin = life === 'ruin';
      out.push({
        a: p.x,
        b: p.y,
        w,
        d,
        h,
        tone: Math.floor(r(7) * 4),
        crown: !ruin && h > 120 && r(8) < 0.55,
        life,
        broken: ruin && r(9) < 0.65 ? 0.15 + 0.3 * r(10) : 0,
        beam: life === 'alive' && h > 140 && r(11) < 0.25,
      });
    }
  }
  return out;
}

/**
 * The factories of the works from `from` to `to` (m), both sides of the road, in world
 * coordinates: dead toward the ruins, working toward the waking streets, with their kinds
 * (flare, wheel, electric) as on the lake.
 */
export function novaWorksBetween(from: number, to: number): LakeWorks[] {
  const t = novaTrack();
  const L = NOVA_LAYOUT;
  const out: LakeWorks[] = [];
  const works = NOVA_SECTIONS.find((q) => q.id === 'works') ?? NOVA_SECTIONS[2];
  const laps = Math.floor(Math.max(0, from) / NOVA_LAP);
  for (let lap = laps; lap * NOVA_LAP < to; lap++) {
    const base = lap * NOVA_LAP;
    let i = 0;
    for (let x = works.from + L.WORKS_EVERY / 2; x < works.to; x += L.WORKS_EVERY, i++) {
      const s = base + x;
      if (s < from || s >= to) continue;
      for (const side of [1, -1] as const) {
        const r = (j: number) => hash(i * 2 + (side > 0 ? 0 : 1) + 900, j);
        const w = 16 + r(1) * 14;
        const d = 12 + r(2) * 10;
        const half = frameAt(t, s).half;
        const u = side * (half + L.CLEAR + 20 + Math.hypot(w, d));
        const p = at(t, s, u);
        if (!clearOfRoad(t, p.x, p.y, w, d, s)) continue;
        const n = 1 + Math.floor(r(3) * 3);
        const stacks: LakeStack[] = [];
        for (let j = 0; j < n; j++) {
          const sr = 1.6 + r(10 + j) * 1.6;
          stacks.push({
            a: p.x + (-0.7 + (1.4 * (j + 0.5)) / n) * (w - sr),
            b: p.y + d * 0.4,
            r: sr,
            h: 40 + r(20 + j) * 40,
          });
        }
        // Dead in the first half of the works, working in the second (ragged).
        const u01 = (x - works.from) / (works.to - works.from);
        const working = u01 + (r(4) - 0.5) * 0.2 > 0.45;
        out.push({ a: p.x, b: p.y, w, d, h: 14 + r(5) * 16, stacks, working, kind: 'plain' });
      }
    }
  }
  // Kinds as on the lake: flares on every other working one, the last working one electric, the
  // dead keep their wheels.
  const live = out.filter((f) => f.working);
  live.forEach((f, i) => {
    f.kind = i === live.length - 1 ? 'electric' : i % 2 === 0 ? 'flare' : 'plain';
  });
  out
    .filter((f) => !f.working)
    .forEach((f, i) => {
      if (i % 2 === 1) f.kind = 'wheel';
    });
  return out;
}

export interface NovaPipe {
  /** Its two ends in the world and their height (m, absolute), beside the road each side. */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  z: number;
  /** Its radius (m). */
  r: number;
}

/** The pipes crossing over the road through the works (2026-12-13: "pipes overhead"): every
 * PIPE_EVERY m, from one side's factories to the other's, PIPE_OVER m above the road. */
export function novaPipesBetween(from: number, to: number): NovaPipe[] {
  const t = novaTrack();
  const L = NOVA_LAYOUT;
  const works = NOVA_SECTIONS.find((q) => q.id === 'works') ?? NOVA_SECTIONS[2];
  const out: NovaPipe[] = [];
  for (let lap = Math.floor(Math.max(0, from) / NOVA_LAP); lap * NOVA_LAP < to; lap++) {
    for (let x = works.from + 60; x < works.to; x += L.PIPE_EVERY) {
      const s = lap * NOVA_LAP + x;
      if (s < from || s >= to) continue;
      const f = frameAt(t, s);
      const reach = f.half + 40;
      const a = at(t, s, reach);
      const b = at(t, s, -reach);
      // Over the road's highest point across (its bank lifts one edge).
      const top = Math.max(heightAt(t, s, f.half), heightAt(t, s, -f.half), heightAt(t, s, 0));
      out.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, z: top + L.PIPE_OVER, r: 1.4 });
    }
  }
  return out;
}

/** The Nova core of lap `lap` (the road goes on, each lap's spiral somewhere new): at the heart of
 * its closing spiral (the middle of its loops), high over its top. */
export function novaCore(lap = 0): { x: number; y: number; z: number } {
  const t = novaTrack();
  let x = 0;
  let y = 0;
  let top = -1e9;
  let n = 0;
  for (let s = NOVA_SPIRAL.from; s <= NOVA_SPIRAL.to; s += 10) {
    const f = frameAt(t, lap * NOVA_LAP + s);
    x += f.x;
    y += f.y;
    top = Math.max(top, heightAt(t, lap * NOVA_LAP + s, 0));
    n++;
  }
  return { x: x / n, y: y / n, z: top + NOVA_LAYOUT.CORE_OVER };
}

/** The living towers lap `lap`'s Nova core reaches with its threads of light: crowned, not
 * ruined, within REACH m of it, nearest first, at most THREADS. */
export const CORE_REACH = { REACH: 900, THREADS: 10 } as const;
export function novaCoreThreads(lap = 0): LakeTower[] {
  const c = novaCore(lap);
  const near = (p: LakeTower) => Math.hypot(p.a - c.x, p.b - c.y);
  const base = lap * NOVA_LAP;
  return novaTowersBetween(base + NOVA_SPIRAL.from - 1200, base + NOVA_SPIRAL.to + 600)
    .filter((p) => p.crown && p.life !== 'ruin' && near(p) < CORE_REACH.REACH)
    .sort((p, q) => near(p) - near(q))
    .slice(0, CORE_REACH.THREADS);
}

/* ── Chinatown behind you (step 6) ───────────────────────────── */

/**
 * Chinatown across the water behind the crossing's start (2026-12-17: "connected to Chinatown on
 * the other side of the water, and there was the city behind"): a front row of low shophouses on
 * the water's edge with red lanterns strung along it, and taller towers behind. In metres behind
 * the start (BACK) and across the road's line at the start (ALONG, either side).
 */
export const CHINATOWN_SHORE = {
  /** The shophouses' fronts: this far behind the start; this deep a band; one every STEP m. */
  FRONT: 600,
  ROW: 40,
  STEP: 22,
  /** Their heights (m over the water). */
  LOW: [14, 40] as const,
  /** The towers behind: from FRONT + ROW back this far; one every TOWER_STEP m; heights. */
  DEPTH: 260,
  TOWER_STEP: 44,
  HIGH: [60, 150] as const,
  /** How far along the shore either side of the road's line (m). */
  ALONG: 650,
  /** The lanterns: strung this far in front of the shophouses, one every LANTERN m, at about
   * this height (m over the water), sagging between posts every SPAN m. */
  LANTERN_OUT: 6,
  LANTERN: 7,
  LANTERN_Z: 10,
  SPAN: 42,
  /** Clear of the road on the laps it may come back by (m of road checked). */
  CHECK: 2 * NOVA_LAP,
} as const;

export interface ShoreLantern {
  x: number;
  y: number;
  /** Height over the water (m). */
  z: number;
}

export interface ChinatownShore {
  towers: LakeTower[];
  lanterns: ShoreLantern[];
  /** Where the road starts and which way it heads: the shore faces it. */
  x0: number;
  y0: number;
  h0: number;
}

/** Whether a block of half-size (w, d) at (x, y) stands clear of the road, every metre of it out
 * to CHECK (a later lap may come back past the start). */
function clearOfAllRoad(t: Track, x: number, y: number, w: number, d: number): boolean {
  const r = Math.hypot(w, d);
  for (let s = 0; s < CHINATOWN_SHORE.CHECK; s += 20) {
    const f = frameAt(t, s);
    if (Math.hypot(x - f.x, y - f.y) - r < f.half + NOVA_LAYOUT.CLEAR + NOVA_LAYOUT.MARGIN)
      return false;
  }
  return true;
}

let shore: ChinatownShore | null = null;
/** Chinatown's shore behind the start, in world coordinates, the same every time. */
export function chinatownShore(): ChinatownShore {
  if (shore) return shore;
  const t = novaTrack();
  const C = CHINATOWN_SHORE;
  const f0 = frameAt(t, 0);
  const bx = -Math.cos(f0.h);
  const by = -Math.sin(f0.h);
  const nx = -Math.sin(f0.h);
  const ny = Math.cos(f0.h);
  /** Back `back` m behind the start, `u` m across (left positive). */
  const W = (back: number, u: number) => ({
    x: f0.x + bx * back + nx * u,
    y: f0.y + by * back + ny * u,
  });
  const towers: LakeTower[] = [];
  const lerp = (lo: number, hi: number, k: number) => lo + (hi - lo) * k;
  let k = 0;
  // The shophouses along the water's edge.
  for (let u = -C.ALONG; u <= C.ALONG; u += C.STEP, k++) {
    const r = (j: number) => hash(k + 5000, j);
    const w = 7 + r(1) * 3.5;
    const d = 7 + r(2) * 4;
    const p = W(C.FRONT + d + r(3) * (C.ROW - 2 * d), u + (r(4) - 0.5) * 4);
    if (!clearOfAllRoad(t, p.x, p.y, w, d)) continue;
    towers.push({
      a: p.x,
      b: p.y,
      w,
      d,
      h: lerp(C.LOW[0], C.LOW[1], r(5) ** 1.3),
      tone: Math.floor(r(6) * 4),
      crown: false,
      life: 'alive',
      broken: 0,
      beam: false,
    });
  }
  // The towers behind them.
  for (let back = C.FRONT + C.ROW + 30; back < C.FRONT + C.ROW + C.DEPTH; back += C.TOWER_STEP)
    for (let u = -C.ALONG; u <= C.ALONG; u += C.TOWER_STEP, k++) {
      const r = (j: number) => hash(k + 7000, j);
      if (r(0) < 0.3) continue;
      const w = 10 + r(1) * 10;
      const d = 10 + r(2) * 10;
      const p = W(back + (r(3) - 0.5) * 20, u + (r(4) - 0.5) * 24);
      if (!clearOfAllRoad(t, p.x, p.y, w, d)) continue;
      const h = lerp(C.HIGH[0], C.HIGH[1], r(5) ** 1.6);
      towers.push({
        a: p.x,
        b: p.y,
        w,
        d,
        h,
        tone: Math.floor(r(6) * 4),
        crown: h > 110 && r(7) < 0.6,
        life: 'alive',
        broken: 0,
        beam: h > 125 && r(8) < 0.3,
      });
    }
  // The lanterns, strung along the front and sagging between their posts.
  const lanterns: ShoreLantern[] = [];
  for (let u = -C.ALONG; u <= C.ALONG; u += C.LANTERN) {
    const p = W(C.FRONT - C.LANTERN_OUT, u);
    const span = (((u + C.ALONG) % C.SPAN) + C.SPAN) % C.SPAN;
    const sag = Math.sin((span / C.SPAN) * Math.PI) * 2.2;
    if (!clearOfAllRoad(t, p.x, p.y, 1, 1)) continue;
    lanterns.push({ x: p.x, y: p.y, z: C.LANTERN_Z - sag });
  }
  shore = { towers, lanterns, x0: f0.x, y0: f0.y, h0: f0.h };
  return shore;
}
