/**
 * The plan of the robot lounge in the Rebel town (docs/specs/drive-towns.md, "The lounge"). Pure: how
 * the tent hangs in the crashed dome, where it is torn open, what stands in the way of the light, and
 * so how far the sun's beams and the lamp's reach. Everything is in the lounge's own space: y up, the
 * door toward +x, metres, for people 3 m tall.
 */

export type P3 = readonly [number, number, number];

/** The room: how far out its wall stands and how high, half the door's width, and its height. */
export const ROOM = { r: 11.4, wall: 4.3, door: 1.9, lintel: 3.9 } as const;
/** The tent: tied to the wall at `out`, `low`, and to a ring at `ring`, `high`; in this many cloths. */
export const TENT = { out: 11, low: 4.35, ring: 1.15, high: 8.5, cloths: 16 } as const;
/** Eight arches on eight columns: how far out, and the hole in each (a horseshoe: a round over a
 * narrower door). */
export const ARCH = {
  r: 7.5,
  n: 8,
  column: 0.44,
  top: 5,
  thick: 0.36,
  round: 1.85,
  mid: 2.75,
  leg: 1.5,
};
/** The lamp's middle. */
export const LAMP: P3 = [0, 4.75, 0];
/** Toward the sun as it comes in here: behind whoever enters, and a little to one side. */
export const SUN: P3 = unit([-0.5, 0.74, 0.45]);
/** The square of floor the sun's picture covers (m), and how many points it is wide. */
export const SUN_MAP = { wide: 34, n: 512 } as const;
export const LAMP_MAP = { w: 256, h: 128, far: 14 } as const;

function unit([x, y, z]: P3): P3 {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** How high the tent hangs over a place on the floor: taut at its seams, bellied down between. */
export function tentAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const k = clamp((r - TENT.ring) / (TENT.out - TENT.ring));
  const seam = Math.abs(Math.sin((Math.atan2(z, x) * TENT.cloths) / 2));
  const belly = 0.62 * seam ** 0.8 * Math.sin(Math.PI * k ** 0.8) * k;
  return TENT.high - (TENT.high - TENT.low) * (1 - (1 - k) ** 1.45) - belly;
}

/** The highest a camera may be over a place (m): under the tent, the arches and the way in's own roof.
 * Where there is no roof, as high as it likes. */
export function roofAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (x > ROOM.r - 1.2 && x < 17 && Math.abs(z) < ROOM.door + 0.5) return ROOM.lintel - 0.35;
  if (r > ROOM.r) return Number.POSITIVE_INFINITY;
  // Down to the crown of the arches as it goes through the ring of them.
  const ring = Math.max(0, 1.6 - Math.abs(r - ARCH.r * 0.96)) / 1.6;
  return Math.min(tentAt(x, z) - 0.45, ARCH.mid + ARCH.round - 0.6 + 6 * (1 - ring) ** 2);
}

/** Where the tent is open: a line out from the ring at angle `a`, between two radii, `w` wide. */
const TEARS = [
  { a: 1.52, from: 3.4, to: 8.6, w: 0.34 },
  { a: 1.96, from: 2.2, to: 7.2, w: 0.7 },
  { a: 2.36, from: 3, to: 9.4, w: 0.44 },
  { a: 2.76, from: 1.9, to: 6, w: 0.6 },
  { a: 3.3, from: 4.4, to: 8.4, w: 0.3 },
  { a: 0.8, from: 5, to: 7.6, w: 0.3 },
] as const;

/** How open the tent is over a place, 0 to 1. */
export function tornAt(x: number, z: number): number {
  let open = 0;
  for (const [i, t] of TEARS.entries()) {
    const along = x * Math.cos(t.a) + z * Math.sin(t.a);
    if (along < t.from - 0.5 || along > t.to + 0.5) continue;
    const off = -x * Math.sin(t.a) + z * Math.cos(t.a);
    const k = clamp((along - t.from) / (t.to - t.from));
    // Wide in the middle and pointed at its ends, with a ragged edge, and stitched across here and there.
    const wide =
      (t.w / 2) *
      Math.sqrt(Math.sin(Math.PI * k)) *
      (1 + 0.28 * Math.sin(along * 5.1 + i) + 0.16 * Math.sin(along * 12.7 + i * 3));
    const stitch = smooth(0.09, 0.16, Math.abs(((along * 0.62 + i * 0.37) % 1) - 0.5));
    open = Math.max(open, smooth(0.05, -0.05, Math.abs(off) - wide) * stitch);
  }
  return open;
}

/** Something that stands in the light: an upright cylinder, a box turned about up, or a rounded bar. */
export type Solid =
  | { kind: 'post'; x: number; z: number; r: number; y0: number; y1: number }
  | { kind: 'box'; at: P3; half: P3; turn: number }
  | { kind: 'bar'; a: P3; b: P3; r: number };

function far(s: Solid, x: number, y: number, z: number): number {
  if (s.kind === 'post') {
    const d = Math.hypot(x - s.x, z - s.z) - s.r;
    return Math.max(d, y - s.y1, s.y0 - y);
  }
  if (s.kind === 'box') {
    const [c, n] = [Math.cos(s.turn), Math.sin(s.turn)];
    const [dx, dz] = [x - s.at[0], z - s.at[2]];
    const a = Math.abs(dx * c - dz * n) - s.half[0];
    const b = Math.abs(y - s.at[1]) - s.half[1];
    const e = Math.abs(dx * n + dz * c) - s.half[2];
    return (
      Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(e, 0)) + Math.min(0, Math.max(a, b, e))
    );
  }
  const d = [s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]];
  const p = [x - s.a[0], y - s.a[1], z - s.a[2]];
  const k = clamp((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2));
  return Math.hypot(p[0] - d[0] * k, p[1] - d[1] * k, p[2] - d[2] * k) - s.r;
}

/** How far the ring of arches is from a place. */
export function archesFar(x: number, y: number, z: number): number {
  const step = (Math.PI * 2) / ARCH.n;
  const a = Math.atan2(z, x);
  const mid = Math.round(a / step) * step;
  const out = x * Math.cos(mid) + z * Math.sin(mid) - ARCH.r * Math.cos(step / 2);
  const side = -x * Math.sin(mid) + z * Math.cos(mid);
  const hole = Math.min(
    Math.hypot(side, y - ARCH.mid) - ARCH.round,
    Math.max(Math.abs(side) - ARCH.leg, y - ARCH.mid),
  );
  return Math.max(Math.abs(out) - ARCH.thick / 2, y - ARCH.top, -hole);
}

/** How far from a place the nearest thing is that stands in the light. */
export function nearestSolid(solids: readonly Solid[], x: number, y: number, z: number): number {
  let d = archesFar(x, y, z);
  for (const s of solids) d = Math.min(d, far(s, x, y, z));
  return d;
}

/**
 * The sun through the tears, drawn on the floor: for each point, how much light falls along the ray
 * that ends there, and the height at which something stops it. Two numbers a point.
 */
export function sunPicture(solids: readonly Solid[]): Float32Array {
  const { n, wide } = SUN_MAP;
  const out = new Float32Array(n * n * 2);
  const [sx, sz] = [SUN[0] / SUN[1], SUN[2] / SUN[1]];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [x, z] = [((i + 0.5) / n - 0.5) * wide, ((j + 0.5) / n - 0.5) * wide];
      // Up along the ray to the tent.
      let [lo, hi] = [3, TENT.high + 0.5];
      if (Math.hypot(x + sx * lo, z + sz * lo) > TENT.out + 1) continue;
      for (let k = 0; k < 16; k++) {
        const y = (lo + hi) / 2;
        if (y < tentAt(x + sx * y, z + sz * y)) lo = y;
        else hi = y;
      }
      const top = hi;
      const [tx, tz] = [x + sx * top, z + sz * top];
      if (Math.hypot(tx, tz) > TENT.out) continue;
      const light = tornAt(tx, tz);
      if (light < 0.01) continue;
      // And down again to whatever it falls on first.
      let y = top - 0.1;
      while (y > 0) {
        const d = nearestSolid(solids, x + sx * y, y, z + sz * y);
        if (d < 0.02) break;
        y -= Math.max(0.03, d * SUN[1]);
      }
      out[(j * n + i) * 2] = light;
      out[(j * n + i) * 2 + 1] = Math.max(0, y);
    }
  return out;
}

/** How far the lamp's light gets, each way from it (u round it, v from straight down to straight up). */
export function lampPicture(solids: readonly Solid[]): Float32Array {
  const { w, h, far: most } = LAMP_MAP;
  const out = new Float32Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const a = ((i + 0.5) / w) * Math.PI * 2 - Math.PI;
      const e = ((j + 0.5) / h - 0.5) * Math.PI;
      const [dx, dy, dz] = [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)];
      let t = 1.1;
      while (t < most) {
        const d = nearestSolid(solids, LAMP[0] + dx * t, LAMP[1] + dy * t, LAMP[2] + dz * t);
        if (d < 0.02) break;
        t += Math.max(0.03, d);
      }
      out[j * w + i] = Math.min(t, most);
    }
  return out;
}
