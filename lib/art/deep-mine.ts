/**
 * The Deep Mine and the harvest terraces on Mars, as plain shapes. Asked 2026-12-24: "a deep mining
 * town in Mars … huge like craters going down", with the ore "part of the design … first it blends
 * with the sand and there's a progressive transition", and, as a place of its own, "rice terraces
 * with the liquid where they're harvesting the liquid". Measured from the desert floor (y 0), each
 * place round its own middle. Pure: no three.js.
 */

type V3 = [number, number, number];
const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const step = (a: number, b: number, v: number) => ease(clamp((v - a) / (b - a)));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const chanceAt = (i: number, j = 0, k = 0) => {
  const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Soft noise, 0 to 1. */
export function soft(x: number, y: number, z = 0): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)];
  const row = (b: number, c: number) => mix(chanceAt(i, b, c), chanceAt(i + 1, b, c), u);
  return mix(mix(row(j, k), row(j + 1, k), v), mix(row(j, k + 1), row(j + 1, k + 1), v), w);
}
/** The short way round from one angle to another. */
const turn = (a: number, b: number) => Math.abs(((((a - b) % TAU) + TAU * 1.5) % TAU) - Math.PI);

/* ── The mine ──────────────────────────────────────────────── */

/**
 * Where it lies, its rim's radius, how far out the ground turns to ore, how deep it goes, the
 * radius of its floor, and how many times the haul road winds down.
 */
export const MINE = { x: -3050, z: 2250, r: 560, out: 880, deep: 430, floor: 168, turns: 5 };
/** The pool of liquid at the bottom: its radius and its level. */
export const POOL = { r: 132, y: -MINE.deep + 7 };
/** The share of each turn that is level road; the rest is wall. */
const ROAD = 0.34;
/** Where a river of sand runs in over the edge, right down to the floor. */
export const SANDFALL = 1.45;
/** Where the great wheel cuts: the road is broken there and the wall is one raw face. */
export const FACE = 3.02;

/** Rows down the pit, as places along the winding road: whole numbers are a wall's foot. */
export function mineRows(): number[] {
  const one = [0, 0.02, 0.17, 0.32, 0.34, 0.36, 0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.9, 0.96, 0.99];
  const out: number[] = [];
  for (let k = 0; k <= MINE.turns; k++) for (const f of one) out.push(k + f);
  return [...out, MINE.turns + 1];
}

/** How much of the ground at an angle and a depth (0 rim, 1 floor) is the river of sand. */
export const sandAt = (a: number, u: number) =>
  step(0.1, -0.09, turn(a, SANDFALL) - 0.2 - 0.2 * u * u - 0.12 * (soft(u * 5, 3.3) - 0.5));
export const faceAt = (a: number) => step(0.42, 0.24, turn(a, FACE));

/** A point of the pit's side: at angle `a`, `q` turns down the road counted from its start. */
export function mineAt(a: number, q: number): { p: V3; u: number; wall: number } {
  const { r, floor, deep, turns } = MINE;
  const s = a / TAU;
  const u = clamp((q - s) / turns);
  const at = u * turns + s;
  const f = at - Math.floor(at);
  const onWall = clamp((f - ROAD) / (1 - ROAD));
  const sand = sandAt(a, u);
  // The steps fade out at the very rim and floor, under the sand, and on the wheel's own face.
  const k = step(0, 0.09, u) * step(1, 0.95, u) * (1 - sand) * (1 - 0.72 * faceAt(a));
  const down = u * turns + k * (onWall - f);
  const inward = u * turns + k * ((f < ROAD ? (f / ROAD) * 0.62 : 0.62 + onWall * 0.38) - f);
  const y = -deep * (down / turns) * (1 - 0.1 * sand * Math.sin(u * Math.PI));
  let rad = r - (r - floor) * (inward / turns);
  // The whole pit is a worn round, never a drawn circle.
  const [cx, cz] = [Math.cos(a), Math.sin(a)];
  rad *= 1 + 0.045 * Math.sin(a * 2 + 0.6) + 0.03 * Math.sin(a * 3 + 2.1) + 0.012 * Math.sin(a * 7);
  // Walls stand in broad buttresses with gullies between; ledges of hard rock run through them.
  const wall = Math.min(1, 4 * onWall * (1 - onWall) + (1 - k) * 0.8) * (1 - sand);
  const big = soft(cx * 7 + 9, cz * 7 + 9, y * 0.006) - 0.5;
  const gully = Math.abs(soft(cx * 19 + 30, cz * 19 + 30, y * 0.008) - 0.5) * 2;
  const bed = soft(y * 0.075 + 60, 2) - 0.5;
  rad +=
    wall *
    (34 * big + 13 * (gully - 0.3) + 11 * bed + 5 * (soft(cx * 60, cz * 60, y * 0.05) - 0.5));
  rad += sand * 9 * Math.sin(a * 23 + u * 9) * u * (1 - u);
  return { p: [cx * rad, y, cz * rad], u, wall };
}

/** A place on the haul road: the middle of its level, `turns` down from the rim at that angle. */
export function roadAt(a: number, k: number, across = 0.17): V3 {
  const n = (((a % TAU) + TAU) % TAU) / TAU;
  return mineAt(n * TAU, k + (n < across ? 0 : 1) + across).p;
}

/** The ground round the pit: how high it lies, and how much of it is ore (0 sand, 1 all metal). */
export function apronAt(a: number, r: number): { y: number; ore: number } {
  const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
  const u = clamp((MINE.out - r) / (MINE.out - MINE.r));
  const n = soft(x * 0.006 + 20, z * 0.006 + 20) * 0.65 + soft(x * 0.02, z * 0.02, 5) * 0.35;
  const ore =
    clamp(1.25 * u + 1.1 * (n - 0.5) * step(0, 0.4, u) - 0.12) * (1 - 0.85 * sandAt(a, 0));
  // Plates of ore lift out of the sand toward the rim, each a slab tipped to one side.
  const plate = Math.max(0, soft(x * 0.017 + 7, z * 0.017, 2) - 0.45) * step(0.45, 0.8, ore);
  const y =
    0.4 + 16 * step(0.55, 0.92, u) * step(1.02, 0.93, u) * n + 17 * plate * step(1, 0.93, u);
  return { y: u <= 0.001 ? -3 : y * step(0, 0.06, u), ore };
}

/* ── The harvest terraces ──────────────────────────────────── */

/** Where the hill stands, its size, how far out its sand runs, how high it is, how many steps. */
export const HARVEST = { x: -3200, z: 1060, r: 520, out: 770, high: 124, levels: 19 };
/** How wide the crown is, where the liquid comes up. */
export const CROWN = 66;

/** Which way round the hill is terraced (1), and where it stays plain sand and rock (0). */
export const tilled = (a: number) => step(1.95, 1.5, turn(a, 0.42) + 0.22 * Math.sin(a * 5 + 1));

/** How far out step k ends at an angle: long bays and noses that shift from step to step. */
function plain(a: number, k: number): number {
  const u = k / HARVEST.levels;
  // The hill runs out long toward the sun and the mine, and falls off short behind.
  const long = 0.76 + 0.3 * Math.cos(a - 0.42) + 0.1 * Math.cos(2 * a + 0.9);
  const wave =
    0.17 * Math.sin(a * 3 + 0.8 + u * 2.3) +
    0.12 * Math.sin(a * 5 - 1.2 + u * 4.2) +
    0.055 * Math.sin(a * 9 + 2 - u * 5.4) +
    0.018 * Math.sin(a * 17 + u * 7);
  return CROWN + (HARVEST.r * long - CROWN) * u ** 0.94 * (1 + wave * step(0, 0.35, u));
}
/** The narrowest a step gets (m). */
const NARROW = 7;
/** Every step's outer edge at an angle, from the crown down. */
export function edges(a: number): number[] {
  const out = [CROWN];
  for (let k = 1; k <= HARVEST.levels; k++) out.push(Math.max(plain(a, k), out[k - 1] + NARROW));
  return out;
}
/** How high step k lies: 0 is the crown. */
export const levelOf = (k: number) => HARVEST.high * (1 - k / (HARVEST.levels + 0.35));

/** Which pool of step k lies at an angle, and how near its wall is (0 at it, in metres). */
export function poolAt(a: number, k: number, r: number): { id: number; wall: number } {
  const n = Math.max(
    3,
    Math.round((TAU * (CROWN + (HARVEST.r - CROWN) * (k / HARVEST.levels))) / 96),
  );
  const v = (a / TAU) * n + chanceAt(k, 3) + 0.22 * Math.sin(a * 4 + k);
  const i = Math.floor(v);
  const f = v - i;
  return { id: ((i % n) + n) % n, wall: (Math.min(f, 1 - f) / n) * TAU * r };
}
