/**
 * What floats round the Golden Track (docs/specs/drive-tracks.md, "The golden track in space").
 * Asked 2026-12-24: "work on the golden track and on those bubbles, domes around the golden track in
 * architectures … towers … factories … they have to be like in space so we can see the space below
 * and above".
 *
 * This file is the plan only: which station floats where on each lap, and how wide the road's own
 * floor is now that nothing lies under it. They are drawn by components/drive/gold-space-view.ts.
 */

import {
  DECK,
  frameAt,
  laneHalf,
  PIPE_TOP,
  pipeRadius,
  pointAt,
  type Track,
  twistPose,
} from './track';

/* ── The stations ──────────────────────────────────────────── */

export type SpaceKind =
  | 'isle' // a rock cut flat, a town of domes on it
  | 'bubbles' // glass and copper spheres joined by tubes
  | 'spire' // a tower that points down as well as up
  | 'works' // a factory on a raft, its tanks slung under it
  | 'wheel' // a slowly turning ring of domes
  | 'hoop' // a great copper ring the road runs through
  | 'dome'; // an open dome of ribs the road runs through

/** How far each reaches at scale 1 (m): out from its middle, up and down. */
export const SPACE_SIZE: Record<SpaceKind, { r: number; up: number; down: number }> = {
  isle: { r: 98, up: 74, down: 80 },
  bubbles: { r: 86, up: 76, down: 72 },
  spire: { r: 46, up: 215, down: 150 },
  works: { r: 92, up: 82, down: 58 },
  wheel: { r: 122, up: 122, down: 122 },
  hoop: { r: 72, up: 72, down: 72 },
  dome: { r: 146, up: 172, down: 156 },
};

export interface Station {
  id: string;
  kind: SpaceKind;
  /** Where along the road it belongs. */
  s: number;
  /** World place (m, z up), its turn about up (rad), its size. */
  x: number;
  y: number;
  z: number;
  turn: number;
  scale: number;
}

/** Whether the road runs through this one, rather than past it. */
export const isThrough = (k: SpaceKind) => k === 'hoop' || k === 'dome';

/** Air kept between a station and any road (m from the road's middle): its half width, the high
 * decks beside it, and room to fly off a banked bend and come back. */
export const CLEAR = 58;
/** Air kept over and under a road where a station stands above or below it (m). */
export const CLEAR_UP = 45;
export const CLEAR_DOWN = 22;
/** Inside a hoop or a dome nothing stands nearer the road's middle than this (m). */
export const THROUGH_CLEAR = 30;

/** How far the road may stray from the middle of one it runs through (m). */
const MIDDLE = 7;

const EVERY = 270;
/** The order they come in, so no two alike stand together. */
const ORDER: readonly SpaceKind[] = [
  'isle',
  'spire',
  'bubbles',
  'works',
  'wheel',
  'bubbles',
  'isle',
  'works',
  'spire',
];
/** How high each kind likes to float against the road (m): from, to. */
const HEIGHT: Record<SpaceKind, readonly [number, number]> = {
  isle: [-46, 6],
  bubbles: [-20, 56],
  spire: [-50, 10],
  works: [-60, -8],
  wheel: [-30, 90],
  hoop: [0, 0],
  dome: [0, 0],
};
/** Where on each lap the road runs through something: wished for here, moved on to the first place
 * that fits. */
const THROUGH: readonly (readonly [SpaceKind, number])[] = [
  ['hoop', 420],
  ['dome', 1560],
  ['hoop', 3260],
  ['hoop', 6060],
  ['dome', 8700],
  ['hoop', 9700],
  ['hoop', 10500],
];
/** At least this far along the road from one to the next (m). */
const THROUGH_APART = 600;
/** Seen through the long jumps: a station far below each gap. */
const BENEATH: readonly (readonly [SpaceKind, number])[] = [
  ['works', 1970],
  ['isle', 5630],
];
const BENEATH_DEPTH = 190;

const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return x - Math.floor(x);
};

interface Sample {
  s: number;
  x: number;
  y: number;
  z: number;
}

/** Every road within reach of a lap, a point each STEP m: the road as you ride it (round its loops
 * too) and the lanes beside them. */
const STEP = 16;
const AROUND = 1600;
function roads(t: Track, s0: number, s1: number): Sample[] {
  const out: Sample[] = [];
  for (let s = Math.max(0, s0 - AROUND); s < s1 + AROUND; s += STEP) {
    const p = twistPose(t, s, 0, 0);
    out.push({ s, x: p.x, y: p.y, z: p.z });
    const lane = t.def.bypass?.(s);
    if (lane !== null && lane !== undefined)
      out.push({ s, ...pointAt(t, s, lane), z: frameAt(t, s).e });
  }
  return out;
}

/** Whether a station keeps clear of every road: beside it, or well over or under it. */
export function clearOfRoads(o: Station, road: readonly Sample[]): boolean {
  const { r, up, down } = SPACE_SIZE[o.kind];
  const far = r * o.scale + CLEAR;
  return road.every(
    (p) =>
      Math.hypot(p.x - o.x, p.y - o.y) >= far ||
      p.z - CLEAR_DOWN >= o.z + up * o.scale ||
      p.z + CLEAR_UP <= o.z - down * o.scale,
  );
}

/** Whether the road is plain here: nothing on it that a hoop or a dome would stand in. */
function plain(t: Track, s: number): boolean {
  const d = t.def;
  const lane = d.bypass?.(s);
  return (
    !d.twist?.(s) &&
    !d.gap?.(s) &&
    !d.deck?.(s) &&
    !d.fire?.(s) &&
    !d.bridge?.(s) &&
    (lane === null || lane === undefined)
  );
}

/** Whether the road runs clean through a hoop or a dome of reach r standing at s. */
export function runsThrough(t: Track, s: number, r: number, road: readonly Sample[]): boolean {
  const lap = t.def.lap ?? 0;
  // The portal at the lap's end keeps its own place.
  if (lap && (s % lap < r + 60 || lap - (s % lap) < r + 60)) return false;
  for (let q = s - r - 40; q <= s + r + 40; q += 10) if (!plain(t, Math.max(0, q))) return false;
  const f = frameAt(t, s);
  for (const p of road) {
    const dx = p.x - f.x;
    const dy = p.y - f.y;
    const off = Math.abs(-Math.sin(f.h) * dx + Math.cos(f.h) * dy);
    if (Math.abs(p.s - s) <= r + STEP) {
      // Its own stretch: near enough straight and level to pass both openings in the middle.
      if (off > MIDDLE || Math.abs(p.z - f.e) > MIDDLE) return false;
    } else if (Math.hypot(dx, dy) < r + CLEAR && Math.abs(p.s - s) > r + CLEAR * 1.5) return false;
  }
  return true;
}

/** Where Saturn stands in the sky (lib/art/drive-shaders.ts, WORLD 5): the bearings and how high
 * (rad), rings and all. */
const SATURN_KEPT = 1300;
const SATURN = { from: -0.08, to: 0.8, low: 0.03 };
/** The first look down the track from the grid, with Saturn over its left shoulder, stays as it is
 * (asked twice: the big Saturn exactly as it was): nothing on the first lap stands before it. */
export function hidesSaturn(t: Track, o: Station): boolean {
  const f = frameAt(t, 0);
  const dx = o.x - f.x;
  const dy = o.y - f.y;
  const d = Math.hypot(dx, dy);
  const { r, up } = SPACE_SIZE[o.kind];
  const wide = Math.asin(Math.min(1, (r * o.scale) / d));
  const az = Math.atan2(dy, dx);
  return (
    az + wide > SATURN.from && az - wide < SATURN.to && (o.z + up * o.scale - f.e) / d > SATURN.low
  );
}

const laps = new WeakMap<Track, Map<number, Station[]>>();

/** The stations of one lap (0 the first), the same every time. */
export function stationsOf(t: Track, lap: number): Station[] {
  let mine = laps.get(t);
  if (!mine) {
    mine = new Map();
    laps.set(t, mine);
  }
  const kept = mine.get(lap);
  if (kept) return kept;
  const L = t.def.lap ?? 12000;
  const from = lap * L;
  const road = roads(t, from, from + L);
  const out: Station[] = [];
  const apart = (o: Station) =>
    [...(lap > 0 ? stationsOf(t, lap - 1) : []), ...out].every((b) => {
      const a = SPACE_SIZE[o.kind];
      const c = SPACE_SIZE[b.kind];
      return (
        Math.hypot(b.x - o.x, b.y - o.y) >= a.r * o.scale + c.r * b.scale + 20 ||
        o.z - a.down * o.scale > b.z + c.up * b.scale ||
        b.z - c.down * b.scale > o.z + a.up * o.scale
      );
    });
  const put = (o: Station) => {
    if (!clearOfRoads(o, road) || !apart(o)) return false;
    if (lap === 0 && o.s < SATURN_KEPT && hidesSaturn(t, o)) return false;
    out.push(o);
    return true;
  };

  THROUGH.forEach(([kind, wish], i) => {
    const r = SPACE_SIZE[kind].r;
    for (let s = from + wish; s < from + wish + 900; s += 20) {
      if (!runsThrough(t, s, r, road)) continue;
      const f = frameAt(t, s);
      const o: Station = {
        id: `${lap}t${i}`,
        kind,
        s,
        x: f.x,
        y: f.y,
        z: f.e,
        turn: f.h,
        scale: 1,
      };
      if (!apart(o) || out.some((b) => Math.abs(b.s - s) < THROUGH_APART)) continue;
      out.push(o);
      break;
    }
  });

  BENEATH.forEach(([kind, at], i) => {
    const s = from + at;
    const f = frameAt(t, s);
    put({
      id: `${lap}b${i}`,
      kind,
      s,
      x: f.x,
      y: f.y,
      z: f.e - BENEATH_DEPTH,
      turn: f.h + 0.6,
      scale: 1.1,
    });
  });

  for (let i = 0; (i + 1) * EVERY < L; i++) {
    const s = from + 150 + i * EVERY;
    const kind = ORDER[i % ORDER.length];
    const n = lap * 53 + i;
    const side = i % 2 ? 1 : -1;
    const f = frameAt(t, s);
    const scale = 0.8 + 0.45 * hash(n + 0.3);
    const [lo, hi] = HEIGHT[kind];
    const lift = lo + (hi - lo) * hash(n + 0.7);
    const near = SPACE_SIZE[kind].r * scale + CLEAR + 6 + 50 * hash(n + 0.1);
    // Beside the road where it can stand, else further out, else on the other side.
    for (let k = 0; k < 12; k++) {
      const u = (k % 2 ? -side : side) * (near + Math.floor(k / 2) * 70);
      const p = pointAt(t, s, u);
      const turn = f.h + (u > 0 ? -Math.PI / 2 : Math.PI / 2) + (hash(n + 0.9) - 0.5) * 0.9;
      if (put({ id: `${lap}s${i}`, kind, s, ...p, z: f.e + lift, turn, scale })) break;
    }
  }
  mine.set(lap, out);
  return out;
}

/** The stations to draw: those within `reach` metres of a place, on this lap and its neighbours. */
export function stationsNear(
  t: Track,
  s: number,
  at: { x: number; y: number },
  reach: number,
): Station[] {
  const L = t.def.lap ?? 12000;
  const k0 = Math.max(0, Math.floor((s - reach) / L));
  const k1 = Math.max(0, Math.floor((s + reach) / L));
  const out: Station[] = [];
  for (let k = k0; k <= k1; k++)
    for (const o of stationsOf(t, k)) if (Math.hypot(o.x - at.x, o.y - at.y) <= reach) out.push(o);
  return out;
}

/* ── The road's floor ──────────────────────────────────────── */

/** How far past the road's edge its floor goes on where nothing else holds it out (m). */
export const FLOOR_LIP = 2.6;
/** How deep the copper keel under the road is (m), and under a bridge over another road. */
export const KEEL = { DEPTH: 6, BRIDGE: 1.9 };

/**
 * How far out (m from the road's middle) its floor reaches on the side of `side` (1 left, -1 right)
 * before it ends and space begins: a little past the edge, out to the lip of a banked bend's
 * kicker, over a high deck, or over to the lane that leaves for a loop. 0: no floor at all (the
 * road has left on a loop, or a jump's gap).
 */
export function floorReach(t: Track, s: number, side: 1 | -1): number {
  const d = t.def;
  const q = Math.max(0, s);
  if (d.gap?.(q)) return 0;
  if (Math.abs(d.twist?.(q) ?? 0) > 0) return 0;
  const f = frameAt(t, q);
  if (d.bridge?.(q)) return f.half + 0.7;
  if (d.deck?.(q) === side) return f.half + DECK.OUT + 0.3;
  const lane = d.bypass?.(q);
  if (lane !== null && lane !== undefined && Math.sign(lane) === side)
    return Math.max(f.half + FLOOR_LIP, Math.abs(lane) + laneHalf(d) + 1);
  const R = pipeRadius(t, q, side);
  // The curled wall is cut to a kicker `surf` high: its lip is where the floor ends.
  const surf = Math.min(d.surf ?? R, R * 0.6);
  const lip = Math.min(R * PIPE_TOP, Math.sqrt(Math.max(0, R * R - (R - surf) ** 2)));
  // (Just inside it: past the lip there is nothing.)
  return f.half + Math.max(FLOOR_LIP, lip - 0.1);
}
