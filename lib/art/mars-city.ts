/*
 * The Rebel city on Mars, below the fight over Mars (docs/specs/drive-space.md, "Mars: the
 * gigafactories and the dome city"). Asked 2026-12-21: "on Mars, you need to build those
 * gigafactories … the shape of the factories that were in the city app … super big towers … towers
 * in the dust", "big tubes and pipelines … that industrial kind of Warhammer feel … factories with
 * smoke, those atomic factories", "pass through them with the ship, or the big bridges on top so
 * you can pass through and below", and "domes that have light inside them … connect to bigger
 * domes with bubbles … in the air … tubes going around, connecting roads".
 *
 * Everything here is data, measured from the desert floor (y 0), so the view and the collision
 * share one plan. Pure: no three.js.
 */

import { desertTownSolids } from './desert-town';
import { eggSolids } from './mars-eggs';
import { formationSolids } from './mars-formations';
import { magmaSolids } from './mars-magma';
import { oasisSolids } from './mars-oasis';
import { railSolids } from './mars-rail';
import { ringSolids } from './mars-ring';
import { MARS_SHIPS, marsShipSolids } from './mars-ships';
import { marsTownSolids } from './mars-towns';
import { worksSolid } from './pulse-works';
import type { Vec3 } from './space';
import { marsCrystalSolids } from './space-crystals';

/** A solid you cannot fly through: a box, a standing column, or a ball. */
export type MarsSolid =
  | { kind: 'box'; min: Vec3; max: Vec3; tag: string }
  | { kind: 'column'; x: number; z: number; r: number; y0: number; y1: number; tag: string }
  | { kind: 'ball'; pos: Vec3; r: number; tag: string };

/** The City app's five tower designs, built huge in the dust. */
export type MarsTowerKind = 'twist' | 'setback' | 'tubes' | 'diagrid' | 'blade';
export interface MarsTower {
  kind: MarsTowerKind;
  x: number;
  z: number;
  /** Half its width across x and z, and its height. */
  hx: number;
  hz: number;
  h: number;
}

/** A hall of the pulse factory: a copper vault, or the pump house. */
export type MarsHallKind = 'vault' | 'pumps';
export interface MarsHall {
  kind: MarsHallKind;
  min: Vec3;
  max: Vec3;
}

/** The gate in the works: two legs and a deck, the reactor on it, over a gap you fly through. */
export interface MarsArch {
  /** The gap's middle on the floor; you fly through it along x. */
  x: number;
  z: number;
  /** The gap's half width (along z), its height, and how deep it runs (along x). */
  half: number;
  high: number;
  depth: number;
  /** The deck over the gap. */
  deck: number;
}

/**
 * The great gates (asked 2026-12-22: "big arcs or huge like gates … made of stone, and the metallic
 * gate … a thing I can pass through"): standing rings in the open desert west of the dish fields,
 * one of each make, in a row you can thread at speed.
 */
export type MarsGateKind = 'stone' | 'forged' | 'metal';
export interface MarsGate {
  kind: MarsGateKind;
  /** Where its foot stands on the floor. */
  x: number;
  z: number;
  /** The way you fly through it, as a yaw (0 is along +z). */
  yaw: number;
  /** The opening's radius, and how thick the ring is around it. */
  r: number;
  thick: number;
}

export const MARS_GATES: MarsGate[] = [
  { kind: 'stone', x: -1500, z: -1150, yaw: -0.12, r: 64, thick: 22 },
  { kind: 'forged', x: -1610, z: -350, yaw: 0, r: 58, thick: 16 },
  { kind: 'metal', x: -1510, z: 450, yaw: 0.14, r: 54, thick: 10 },
];

/** How high a gate's opening sits: the ring stands on a foot of rock. */
export const GATE_FOOT = 16;
export const gateCentre = (g: MarsGate, ground: number): Vec3 => [
  g.x,
  ground + GATE_FOOT + g.thick + g.r,
  g.z,
];

/** A gate's ring as balls round the opening, and its foot as a column: the middle stays open. */
export function gateSolids(g: MarsGate, ground: number): MarsSolid[] {
  const c = gateCentre(g, ground);
  const R = g.r + g.thick / 2;
  const n = Math.ceil((Math.PI * 2 * R) / (g.thick * 0.8));
  const out: MarsSolid[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    // The ring stands across the way through: its sideways is along x after the turn by yaw.
    const side = Math.cos(a) * R;
    out.push({
      kind: 'ball',
      pos: [c[0] + side * Math.cos(g.yaw), c[1] + Math.sin(a) * R, c[2] - side * Math.sin(g.yaw)],
      r: g.thick / 2,
      tag: `gate-${g.kind}`,
    });
  }
  out.push({
    kind: 'column',
    x: g.x,
    z: g.z,
    r: g.thick * 1.2,
    y0: ground,
    y1: ground + GATE_FOOT + g.thick * 0.5,
    tag: `gate-${g.kind}`,
  });
  return out;
}

/** A bridge: a deck between two points at a height, on pillars, to fly under and over. */
export interface MarsBridge {
  from: [number, number];
  to: [number, number];
  y: number;
  /** Half its width, its thickness. */
  half: number;
  thick: number;
  /** Pillars every this many metres (0: none, it hangs between towers). */
  every: number;
}

/** A pipeline on trestles: straight runs at a height. */
export interface MarsPipe {
  from: Vec3;
  to: Vec3;
  r: number;
}

/** An atomic plant's cooling tower, breathing steam. */
export interface MarsCooler {
  x: number;
  z: number;
  r: number;
  h: number;
}

/** A glass dome lit from inside, on the floor (its middle on the floor). */
export interface MarsDome {
  x: number;
  z: number;
  r: number;
}

/** A floating bubble with the same light inside, high over a dome. */
export interface MarsBubble {
  pos: Vec3;
  r: number;
}

/** The works: the arch, the halls, the cooling towers, the pipes, the towers and their bridges. */
export const MARS_ARCH: MarsArch = { x: 950, z: 0, half: 45, high: 120, depth: 140, deck: 34 };

export const MARS_HALLS: MarsHall[] = [
  // The great vault beside the gate, and a long one beyond it.
  { kind: 'vault', min: [876, 0, -236], max: [1024, 134, -82] },
  { kind: 'vault', min: [1080, 0, -520], max: [1420, 90, -420] },
  // The pump house: three pumps whose pistons rise and fall.
  { kind: 'pumps', min: [700, 0, -470], max: [820, 70, -330] },
];

export const MARS_COOLERS: MarsCooler[] = [
  { x: 1260, z: -250, r: 75, h: 240 },
  { x: 1420, z: -120, r: 65, h: 210 },
  { x: 1240, z: 110, r: 70, h: 225 },
];

export const MARS_TOWERS: MarsTower[] = [
  { kind: 'twist', x: 1650, z: 320, hx: 48, hz: 48, h: 640 },
  { kind: 'setback', x: 1820, z: 40, hx: 65, hz: 65, h: 560 },
  { kind: 'tubes', x: 1640, z: -430, hx: 55, hz: 55, h: 480 },
  { kind: 'diagrid', x: 1980, z: -260, hx: 50, hz: 50, h: 720 },
  { kind: 'blade', x: 1500, z: 640, hx: 22, hz: 90, h: 600 },
  // The second row, deeper in the dust, so the skyline has depth.
  { kind: 'setback', x: 2230, z: 330, hx: 72, hz: 72, h: 820 },
  { kind: 'twist', x: 2360, z: -90, hx: 60, hz: 60, h: 960 },
  { kind: 'tubes', x: 2060, z: 640, hx: 58, hz: 58, h: 610 },
  { kind: 'blade', x: 2280, z: -560, hx: 24, hz: 100, h: 740 },
];

/** A city block at the towers' feet: a box standing on the floor, streets all round it. */
export interface MarsBlock {
  x: number;
  z: number;
  hx: number;
  hz: number;
  h: number;
}

/** The street grid the blocks stand on: where it starts, how far apart, and how wide its streets. */
export const MARS_STREETS = { x0: 1480, x1: 2440, z0: -760, z1: 800, step: 96, street: 34 };

/**
 * The city grown (asked 2026-12-22: "develop the city … that mix of like rocks and structures and
 * glass"): glass skyways high between towers, by index in MARS_TOWERS, and a rock house south of the
 * works: a crag with rooms cut into it (components/space/rock-house.ts).
 */
export const MARS_SKYWAYS: { a: number; b: number; y: number }[] = [
  { a: 1, b: 0, y: 380 },
  { a: 3, b: 1, y: 300 },
  { a: 6, b: 5, y: 540 },
];
export const SKYWAY_HALF = 8;

export function skywayEnds(w: { a: number; b: number; y: number }): [Vec3, Vec3] {
  const A = MARS_TOWERS[w.a];
  const B = MARS_TOWERS[w.b];
  return [
    [A.x, w.y, A.z],
    [B.x, w.y, B.z],
  ];
}

export const MARS_OUTCROP = { x: 1100, z: -900, hx: 130, hz: 90, h: 190, dome: 48 };

export const MARS_BRIDGES: MarsBridge[] = [
  // A viaduct from its own drum at the works (VIADUCT_HEAD) into the Twist: fly under it, or over.
  { from: [1006, 300], to: [1650, 300], y: 150, half: 16, thick: 12, every: 140 },
  // A sky bridge hung between the Twist and the Setback.
  { from: [1650, 320], to: [1820, 40], y: 330, half: 14, thick: 10, every: 0 },
  // And one between the Setback and the Diagrid, higher still.
  { from: [1820, 40], to: [1980, -260], y: 470, half: 12, thick: 10, every: 0 },
];

export const MARS_PIPES: MarsPipe[] = [
  // From the foundry to the cooling towers, low, on trestles.
  { from: [1020, 60, 140], to: [1240, 60, 140], r: 9 },
  { from: [1020, 45, -140], to: [1260, 45, -140], r: 8 },
  // Along the towers' line, high, a big pipe bridge.
  { from: [1260, 200, -250], to: [1640, 200, -430], r: 11 },
  { from: [1420, 120, -120], to: [1820, 120, 40], r: 10 },
];

/** The dome city, out toward the moon: golden domes linked by tubes, golden balls floating above. */
export const MARS_DOMES: MarsDome[] = [
  { x: 150, z: 1320, r: 220 },
  { x: -170, z: 1150, r: 130 },
  { x: 430, z: 1140, r: 120 },
  { x: -60, z: 1640, r: 140 },
  { x: 410, z: 1600, r: 110 },
];

/** How high the wall of windows at a dome's foot stands, against how wide the dome is. */
export const DOME_FLOOR = 0.24;

export const MARS_BUBBLES: MarsBubble[] = [
  { pos: [150, 430, 1320], r: 70 },
  { pos: [-170, 300, 1150], r: 45 },
  { pos: [430, 330, 1140], r: 40 },
  { pos: [380, 390, 1580], r: 55 },
  { pos: [-60, 470, 1610], r: 35 },
];

/** Which domes the tubes join (by number), and each bubble's own dome below it. */
export const MARS_TUBE_LINKS: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [1, 3],
  [2, 4],
];

/** The distance from a point on the floor to a run from a to b. */
function runGap(x: number, z: number, a: [number, number], b: [number, number]): number {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u);
}

/**
 * The blocks round the towers' feet: one to a square of the street grid, taller toward the big
 * towers, some squares left open. None stands under a bridge or a pipe, or against a tower or a
 * works, so every way through stays open.
 */
export const MARS_BLOCKS: MarsBlock[] = (() => {
  const out: MarsBlock[] = [];
  const s = MARS_STREETS;
  let seed = 97;
  const r = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let x = s.x0; x <= s.x1; x += s.step) {
    for (let z = s.z0; z <= s.z1; z += s.step) {
      const [open, w, d, tall] = [r(), r(), r(), r()];
      if (open < 0.24) continue;
      const hx = ((s.step - s.street) / 2) * (0.7 + 0.3 * w);
      const hz = ((s.step - s.street) / 2) * (0.7 + 0.3 * d);
      const reach = Math.hypot(hx, hz) + 14;
      const near = Math.min(...MARS_TOWERS.map((t) => Math.hypot(t.x - x, t.z - z)));
      if (
        MARS_TOWERS.some(
          (t) => Math.abs(t.x - x) < t.hx + hx + 16 && Math.abs(t.z - z) < t.hz + hz + 16,
        )
      )
        continue;
      if (MARS_COOLERS.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + reach)) continue;
      if (
        MARS_HALLS.some(
          (h) =>
            x + hx + 16 > h.min[0] &&
            x - hx - 16 < h.max[0] &&
            z + hz + 16 > h.min[2] &&
            z - hz - 16 < h.max[2],
        )
      )
        continue;
      if (MARS_BRIDGES.some((b) => runGap(x, z, b.from, b.to) < b.half + reach)) continue;
      if (
        MARS_PIPES.some(
          (p) => runGap(x, z, [p.from[0], p.from[2]], [p.to[0], p.to[2]]) < p.r + reach,
        )
      )
        continue;
      out.push({ x, z, hx, hz, h: 26 + 60 * tall ** 2 + 110 * Math.exp(-near / 170) });
    }
  }
  return out;
})();

/** The pieces of a bridge: its deck as a box run along its line (boxes along x or z, or
 * stepped along a slant), and its pillars. */
function bridgeSolids(b: MarsBridge, ground: number): MarsSolid[] {
  const out: MarsSolid[] = [];
  const [x0, z0] = b.from;
  const [x1, z1] = b.to;
  const l = Math.hypot(x1 - x0, z1 - z0);
  // A slanted deck is held as short boxes along it, so the gaps round it stay open.
  const n = Math.max(1, Math.ceil(l / 30));
  for (let i = 0; i < n; i++) {
    const a = i / n;
    const c = (i + 1) / n;
    const xa = x0 + (x1 - x0) * a;
    const xc = x0 + (x1 - x0) * c;
    const za = z0 + (z1 - z0) * a;
    const zc = z0 + (z1 - z0) * c;
    out.push({
      kind: 'box',
      min: [Math.min(xa, xc) - b.half, ground + b.y - b.thick / 2, Math.min(za, zc) - b.half],
      max: [Math.max(xa, xc) + b.half, ground + b.y + b.thick / 2, Math.max(za, zc) + b.half],
      tag: 'bridge',
    });
  }
  if (b.every > 0) {
    for (let d = b.every; d < l - 1; d += b.every) {
      out.push({
        kind: 'column',
        x: x0 + ((x1 - x0) * d) / l,
        z: z0 + ((z1 - z0) * d) / l,
        r: 8,
        y0: ground,
        y1: ground + b.y,
        tag: 'pillar',
      });
    }
  }
  return out;
}

/** A pipe as short boxes along its run, and the trestle legs under the low ones. */
function pipeSolids(p: MarsPipe, ground: number): MarsSolid[] {
  const out: MarsSolid[] = [];
  const l = Math.hypot(p.to[0] - p.from[0], p.to[2] - p.from[2]);
  const n = Math.max(1, Math.ceil(l / 30));
  for (let i = 0; i < n; i++) {
    const a = i / n;
    const c = (i + 1) / n;
    const xa = p.from[0] + (p.to[0] - p.from[0]) * a;
    const xc = p.from[0] + (p.to[0] - p.from[0]) * c;
    const za = p.from[2] + (p.to[2] - p.from[2]) * a;
    const zc = p.from[2] + (p.to[2] - p.from[2]) * c;
    const y = ground + p.from[1] + (p.to[1] - p.from[1]) * (a + c) * 0.5;
    out.push({
      kind: 'box',
      min: [Math.min(xa, xc) - p.r, y - p.r, Math.min(za, zc) - p.r],
      max: [Math.max(xa, xc) + p.r, y + p.r, Math.max(za, zc) + p.r],
      tag: 'pipe',
    });
  }
  return out;
}

/** Where a pipe's trestle legs stand (every 60 m along it). */
export function pipeLegs(p: MarsPipe): [number, number][] {
  const l = Math.hypot(p.to[0] - p.from[0], p.to[2] - p.from[2]);
  const out: [number, number][] = [];
  for (let d = 30; d < l; d += 60) {
    out.push([
      p.from[0] + ((p.to[0] - p.from[0]) * d) / l,
      p.from[2] + ((p.to[2] - p.from[2]) * d) / l,
    ]);
  }
  return out;
}

/** Every solid of the city, at the floor's height `ground`. */
export function marsCitySolids(ground: number): MarsSolid[] {
  const out: MarsSolid[] = [];
  const a = MARS_ARCH;
  // The deck over the arch's gap.
  out.push({
    kind: 'box',
    min: [a.x - a.depth / 2, ground + a.high, a.z - a.half],
    max: [a.x + a.depth / 2, ground + a.high + a.deck, a.z + a.half],
    tag: 'arch',
  });
  for (const h of MARS_HALLS) {
    out.push({
      kind: 'box',
      min: [h.min[0], ground + h.min[1], h.min[2]],
      max: [h.max[0], ground + h.max[1], h.max[2]],
      tag: h.kind,
    });
  }
  for (const c of MARS_COOLERS) {
    out.push({
      kind: 'column',
      x: c.x,
      z: c.z,
      r: c.r * 0.86,
      y0: ground,
      y1: ground + c.h,
      tag: 'cooler',
    });
  }
  for (const t of MARS_TOWERS) {
    out.push({
      kind: 'box',
      min: [t.x - t.hx, ground, t.z - t.hz],
      max: [t.x + t.hx, ground + t.h, t.z + t.hz],
      tag: t.kind,
    });
  }
  for (const b of MARS_BLOCKS) {
    out.push({
      kind: 'box',
      min: [b.x - b.hx, ground, b.z - b.hz],
      max: [b.x + b.hx, ground + b.h, b.z + b.hz],
      tag: 'block',
    });
  }
  for (const b of MARS_BRIDGES) out.push(...bridgeSolids(b, ground));
  for (const p of MARS_PIPES) out.push(...pipeSolids(p, ground));
  for (const d of MARS_DOMES) {
    out.push({ kind: 'ball', pos: [d.x, ground, d.z], r: d.r, tag: 'dome' });
    // The wall of windows round its foot stands a little proud of the ball.
    out.push({
      kind: 'column',
      x: d.x,
      z: d.z,
      r: d.r * 1.06,
      y0: ground,
      y1: ground + d.r * DOME_FLOOR,
      tag: 'dome-floor',
    });
  }
  for (const b of MARS_BUBBLES) {
    out.push({ kind: 'ball', pos: [b.pos[0], ground + b.pos[1], b.pos[2]], r: b.r, tag: 'bubble' });
  }
  for (const g of MARS_GATES) out.push(...gateSolids(g, ground));
  for (const w of MARS_SKYWAYS) {
    // A skyway as a row of balls between the towers it joins.
    const [p, q] = skywayEnds(w);
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[2] - p[2]) / SKYWAY_HALF);
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      out.push({
        kind: 'ball',
        pos: [p[0] + (q[0] - p[0]) * u, ground + w.y, p[2] + (q[2] - p[2]) * u],
        r: SKYWAY_HALF,
        tag: 'skyway',
      });
    }
  }
  const o = MARS_OUTCROP;
  out.push({
    kind: 'box',
    min: [o.x - o.hx, ground, o.z - o.hz],
    max: [o.x + o.hx, ground + o.h, o.z + o.hz],
    tag: 'outcrop',
  });
  out.push({
    kind: 'ball',
    pos: [o.x, ground + o.h * 0.93, o.z],
    r: o.dome,
    tag: 'outcrop-dome',
  });
  out.push(...marsTownSolids(ground));
  out.push(...magmaSolids(ground), ...worksSolid(ground, MARS_ARCH));
  out.push(...marsCrystalSolids(ground));
  for (const s of MARS_SHIPS) out.push(...marsShipSolids(s, ground));
  out.push(...formationSolids(ground));
  out.push(...ringSolids(ground));
  out.push(...oasisSolids(ground), ...desertTownSolids(ground));
  out.push(...railSolids(ground), ...eggSolids(ground));
  return out;
}

/** Whether a point is inside a solid grown by `pad`. */
export function insideSolid(s: MarsSolid, p: Vec3, pad = 0): boolean {
  if (s.kind === 'box') {
    return (
      p[0] > s.min[0] - pad &&
      p[0] < s.max[0] + pad &&
      p[1] > s.min[1] - pad &&
      p[1] < s.max[1] + pad &&
      p[2] > s.min[2] - pad &&
      p[2] < s.max[2] + pad
    );
  }
  if (s.kind === 'column') {
    return p[1] > s.y0 - pad && p[1] < s.y1 + pad && Math.hypot(p[0] - s.x, p[2] - s.z) < s.r + pad;
  }
  return Math.hypot(p[0] - s.pos[0], p[1] - s.pos[1], p[2] - s.pos[2]) < s.r + pad;
}

/** Where to put a point that is inside a solid (grown by `pad`): out by the nearest face. Null
 * when it is not inside. */
export function pushOut(s: MarsSolid, p: Vec3, pad: number): Vec3 | null {
  if (!insideSolid(s, p, pad)) return null;
  if (s.kind === 'box') {
    const moves: Vec3[] = [
      [s.min[0] - pad - 0.5, p[1], p[2]],
      [s.max[0] + pad + 0.5, p[1], p[2]],
      [p[0], s.min[1] - pad - 0.5, p[2]],
      [p[0], s.max[1] + pad + 0.5, p[2]],
      [p[0], p[1], s.min[2] - pad - 0.5],
      [p[0], p[1], s.max[2] + pad + 0.5],
    ];
    let best = moves[0];
    let bestD = Number.POSITIVE_INFINITY;
    for (const m of moves) {
      const d = Math.abs(m[0] - p[0]) + Math.abs(m[1] - p[1]) + Math.abs(m[2] - p[2]);
      if (d < bestD) {
        bestD = d;
        best = m;
      }
    }
    return best;
  }
  if (s.kind === 'column') {
    const dx = p[0] - s.x;
    const dz = p[2] - s.z;
    const l = Math.hypot(dx, dz);
    const side = s.r + pad + 0.5 - l;
    const top = s.y1 + pad + 0.5 - p[1];
    if (top < side) return [p[0], s.y1 + pad + 0.5, p[2]];
    const k = l > 1e-6 ? (s.r + pad + 0.5) / l : 1;
    return l > 1e-6 ? [s.x + dx * k, p[1], s.z + dz * k] : [s.x + s.r + pad + 0.5, p[1], s.z];
  }
  const d: Vec3 = [p[0] - s.pos[0], p[1] - s.pos[1], p[2] - s.pos[2]];
  const l = Math.hypot(d[0], d[1], d[2]) || 1;
  const k = (s.r + pad + 0.5) / l;
  return [s.pos[0] + d[0] * k, s.pos[1] + d[1] * k, s.pos[2] + d[2] * k];
}

/** The first solid on a straight line ahead from p along unit f, within `ahead` metres. */
export function solidAhead(
  solids: MarsSolid[],
  p: Vec3,
  f: Vec3,
  ahead: number,
  pad: number,
): MarsSolid | null {
  for (let d = 20; d <= ahead; d += 20) {
    const q: Vec3 = [p[0] + f[0] * d, p[1] + f[1] * d, p[2] + f[2] * d];
    for (const s of solids) if (insideSolid(s, q, pad)) return s;
  }
  return null;
}
