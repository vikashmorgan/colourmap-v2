/**
 * Machinery on springs, for the mines of Mars. Asked 2026-12-24: "stuff that's pumping up and down,
 * comme avec des ressorts … so that looks mechanic with wheels". Rams that press down on great coils,
 * gears that mesh, burners and chimneys. Each part is given to a Forge; what moves reads the
 * planet's breath (lib/art/mars-breath.ts).
 */

import * as THREE from 'three';
import { breath } from '@/lib/art/mars-breath';
import type { Forge, Paint } from './copper';
import { porthole } from './flat-domes';

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A coil spring standing on y: `turns` of wire `t` thick, `r` out from the middle. */
export function coil(f: Forge, r: number, h: number, turns: number, t: number, paint: Paint) {
  const n = turns * (f.coarse ? 7 : 16);
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * turns * TAU;
    return V(Math.cos(a) * r, (i / n) * h, Math.sin(a) * r);
  });
  const line = new THREE.CatmullRomCurve3(pts);
  f.add(new THREE.TubeGeometry(line, n, t, f.coarse ? 4 : 8, false), paint);
}

/* ── The ram ───────────────────────────────────────────────── */

/** A ram's spring at rest (m), for a ram of size 1; pressed, it is PRESSED of that. */
export const COIL = 40;
export const PRESSED = 0.5;
/** How long the spring is (1: at rest): a breath in lifts it, a breath out presses it. */
export const ramAt = (t: number, lag = 0) => PRESSED + (1 - PRESSED) * breath(t, lag);

/** What stands still: a bed, four posts, and the beam they carry, with its lamp. */
export function ramFrame(f: Forge, s: number) {
  f.box([44 * s, 6 * s, 44 * s], [0, 0, 0], 'burnt', { taper: 0.92, plate: 9 });
  f.hoop(17 * s, 1.1 * s, 6.4 * s, 'neon', 0, TAU, 36);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      f.shaft([2 * s, 1.7 * s, 84 * s], [17 * s * x, 5 * s, 17 * s * z], 'burnt', { seg: 12 });
      f.shaft([3 * s, 3 * s, 3 * s], [17 * s * x, 87 * s, 17 * s * z], 'sand', { seg: 14 });
    }
  f.box([42 * s, 5 * s, 9 * s], [0, 82 * s, 0], 'copper', { plate: 8 });
  f.box([9 * s, 5 * s, 42 * s], [0, 82 * s, 0], 'copper', { plate: 8 });
  f.shaft([7 * s, 6 * s, 9 * s], [0, 85 * s, 0], 'sand', { seg: 20 });
  f.lamp(0, 14 * s, 0, 60 * s, 1.3, 16 * s);
}
/** The spring, standing from 0: scale it in y by ramAt. */
export function ramSpring(f: Forge, s: number) {
  coil(f, 12.5 * s, COIL * s, 6, 1.7 * s, 'sand');
}
/** The weight that rides on it: a drum with its windows, a yoke on the posts, and a rod above. */
export function ramHead(f: Forge, s: number) {
  f.shaft([15 * s, 15 * s, 3 * s], [0, 0, 0], 'burnt', { seg: 32 });
  f.shaft([14 * s, 13 * s, 15 * s], [0, 3 * s, 0], 'copper', { seg: 32, plate: 7 });
  f.hoop(14.2 * s, 0.8 * s, 6 * s, 'neon', 0, TAU, 36);
  f.round(8, () => f.at(13.7 * s, 11 * s, 0, 0, () => porthole(f, 2.2 * s)));
  f.box([42 * s, 3 * s, 5 * s], [0, 0, 0], 'sand');
  f.box([5 * s, 3 * s, 42 * s], [0, 0, 0], 'sand');
  f.shaft([4 * s, 4 * s, 44 * s], [0, 18 * s, 0], 'iron', { seg: 16 });
  f.shaft([5.4 * s, 5.4 * s, 2 * s], [0, 60 * s, 0], 'sand', { seg: 16 });
}

/* ── Gears ─────────────────────────────────────────────────── */

/** Teeth on a gear of radius r: the same size on every one, so any two mesh. */
export const teethOf = (r: number) => Math.round((TAU * r) / 9);

/** A gear standing in the x/y plane, its middle at 0. */
export function gear(f: Forge, r: number, deep: number) {
  const up = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);
  f.at(0, 0, 0, up, () => {
    f.hoop(r * 0.88, r * 0.09, 0, 'copper', 0, TAU, 48);
    for (const s of [-1, 1]) f.hoop(r * 0.8, r * 0.022, s * deep * 0.42, 'neon', 0, TAU, 44);
    f.shaft([r * 0.24, r * 0.24, deep * 1.5], [0, -deep * 0.75, 0], 'burnt', { seg: 22 });
    f.shaft([r * 0.13, r * 0.13, deep * 1.9], [0, -deep * 0.95, 0], 'sand', { seg: 16 });
  });
  const n = teethOf(r);
  const turned = (a: number) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a);
  for (let i = 0; i < 6; i++)
    f.at(0, 0, 0, turned((i / 6) * TAU), () =>
      f.box([r * 0.7, r * 0.12, deep * 0.6], [r * 0.5, -r * 0.06, 0], 'burnt'),
    );
  for (let i = 0; i < n; i++)
    f.at(0, 0, 0, turned((i / n) * TAU - Math.PI / 2), () =>
      f.box([4.6, r * 0.2, deep], [0, r * 0.86, 0], 'sand', { taper: 0.62 }),
    );
}

/** Where each gear of a row along +x stands, each touching the next. */
export function gearRow(radii: number[]): number[] {
  const out = [0];
  for (let i = 1; i < radii.length; i++) out.push(out[i - 1] + radii[i - 1] + radii[i]);
  return out;
}
/** How far round each gear of a row is when the first stands at `first`: tooth always in gap. */
export function gearTurns(radii: number[], first: number): number[] {
  const out = [first];
  for (let i = 1; i < radii.length; i++) {
    const [n, m] = [teethOf(radii[i - 1]), teethOf(radii[i])];
    out.push(Math.PI - ((out[i - 1] + Math.PI / n) * n) / m);
  }
  return out;
}
/** The first gear's angle at a moment: always on, surging as the planet breathes in. */
export const drive = (t: number, lag = 0) => t * 0.3 + 0.4 * breath(t, lag);

/* ── Fire's own ironwork ───────────────────────────────────── */

/** A burner: a wide copper bowl on a foot. Fire stands in it at BOWL of its size. */
export const BOWL = 0.62;
export function burner(f: Forge, r: number) {
  f.shaft([r * 0.72, r * 0.46, r * 0.4], [0, -r * 0.1, 0], 'burnt', { seg: 22 });
  f.turned(
    [
      [r * 0.42, r * 0.28],
      [r * 0.86, r * 0.46],
      [r * 1.06, r * 0.78],
      [r * 1.06, r * 0.78],
      [r * 0.94, r * 0.8],
      [r * 0.6, r * 0.56],
      [r * 0.05, r * 0.5],
    ],
    [0, 0, 0],
    'copper',
    { seg: 28, plate: r * 0.3 },
  );
  f.hoop(r * 1.05, r * 0.05, r * 0.8, 'sand', 0, TAU, 32);
  f.lamp(0, r * 1.6, 0, r * 7, 1.5, 0);
}

/** A chimney: a tall flared stack in bands, windows at its waist, a crown the fire comes out of. */
export function chimney(f: Forge, r: number, h: number) {
  f.turned(
    [
      [r * 1.7, -4],
      [r * 1.55, h * 0.06],
      [r * 1.05, h * 0.24],
      [r * 0.86, h * 0.6],
      [r * 0.86, h * 0.9],
      [r * 1.12, h * 0.985],
      [r * 1.12, h * 0.985],
      [r * 1.0, h],
      [r * 0.7, h * 0.985],
      [r * 0.62, h * 0.9],
    ],
    [0, 0, 0],
    'copper',
    { seg: 30, plate: r * 0.6 },
  );
  for (const [k, w] of [
    [0.24, 1.08],
    [0.42, 0.98],
    [0.6, 0.9],
  ])
    f.hoop(r * w, r * 0.07, h * k, 'sand', 0, TAU, 32);
  f.hoop(r * 1.13, r * 0.05, h * 0.985, 'neon', 0, TAU, 32);
  f.round(6, () => f.at(r * 1.33, h * 0.14, 0, 0, () => porthole(f, r * 0.2)));
  // Ribs from its foot, and a pipe up its side.
  f.round(4, () => f.bar(V(r * 2.3, 0, 0), V(r * 0.95, h * 0.4, 0), r * 0.13, 'burnt'));
  f.pipe(
    [
      [r * 2.2, 2, r * 0.7],
      [r * 1.25, h * 0.3, r * 0.5],
      [r * 1.0, h * 0.8, r * 0.4],
    ],
    r * 0.12,
    'iron',
  );
  f.lamp(0, h + r, 0, h * 0.7, 1.8, 0);
}
/** The collar that rides up and down a chimney's neck on its spring, pumping the fire. */
export const COLLAR = { from: 0.62, coil: 0.2 };
export function collarSpring(f: Forge, r: number, h: number) {
  coil(f, r * 1.12, h * COLLAR.coil, 6, r * 0.085, 'sand');
}
export function collar(f: Forge, r: number) {
  f.shaft([r * 1.42, r * 1.42, r * 0.5], [0, 0, 0], 'burnt', { seg: 28, plate: r * 0.4 });
  f.hoop(r * 1.44, r * 0.07, r * 0.25, 'neon', 0, TAU, 32);
  f.round(4, () => f.box([r * 0.5, r * 0.3, r * 0.3], [r * 1.55, r * 0.1, 0], 'sand'));
}
