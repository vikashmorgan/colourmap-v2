/**
 * Mars cliffs in long layers (docs/specs/drive-space.md, "Round 23: the copper cliff city" and
 * "Round 29"). Asked 2026-12-24 of the old smooth wall: "this part weakest of all"; then of the same
 * wall cut in blocks: "it's too divided. I need something more coherent … from left to right, as long
 * stripes, like a geological structure. Maybe with a bit of diagonal".
 *
 * A slab is walked round its foot and up its face. Every bed runs the whole way round it, hard ones
 * standing out as ledges, soft ones worn back under them, all dipping the same way. Bays, headlands
 * and shallow gullies bend the beds and never cut them. Sand lies piled against the foot.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bakeLight, rockShape, type Shade, type Spill } from './copper';
import { chance } from './mars-land';
import { BEDDED, noMoss } from './mars-rock';

export interface Slab {
  /** The footprint: from x0 (back) to x1 (the face), z0 to z1. */
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  high: number;
  seed: number;
  /** Which end (z0, z1 or both) is cut open on ore, if any. */
  ore?: 'z0' | 'z1' | 'both';
  /** The end a way runs past, so hardly any sand lies against it. */
  way?: 'z0' | 'z1';
  /** How round its corners are (m): half its width makes a drum. */
  round?: number;
  /** How much wider it is at the foot than at the top (0: straight up). */
  flare?: number;
  /** Bent round a circle: the face (x1) stands `bend` from the middle, z runs round it. */
  bend?: number;
  /** How far apart the points of its back stand (m); the back is seldom seen. */
  back?: number;
  /** A band up the face cut open on ore, by how far round it is (0..1) and how wide. */
  seam?: [number, number];
}

interface Bed {
  y0: number;
  y1: number;
  /** How far the bed stands out: hard beds do, soft ones are worn back. */
  out: number;
}

/** One pile of beds under all of Mars, so a layer carries on from one cliff to the next. */
const STRATA = 41;

/** How far the beds have sunk at a place (m): a long gentle dip with a slow swell in it. */
export const dip = (x: number, z: number) =>
  0.062 * z - 0.03 * x + 15 * Math.sin(z * 0.0042 + 1) + 5 * Math.sin(z * 0.013 + x * 0.006);

/** Beds from the floor to the top, thick and thin, hard and soft by turns. */
export function beds(high: number, seed: number): Bed[] {
  const r = chance(seed);
  const out: Bed[] = [];
  for (let y = 0, i = 0; y < high; i++) {
    const soft = i % 3 === 1;
    const y1 = high - y < 34 ? high : Math.min(high, y + (soft ? 10 + r() * 14 : 24 + r() * 46));
    out.push({ y0: y, y1, out: (soft ? -11 : 3) + (r() - 0.5) * 7 });
    y = y1;
  }
  return out;
}

/** Points along a run that has an edge at each end: close by the edges, spread between. */
function steps(a: number, b: number, gap: number): number[] {
  const n = Math.max(1, Math.round((b - a) / gap));
  const e = Math.min(1.6, (b - a) * 0.12);
  return Array.from({ length: n + 1 }, (_, i) => a + e + ((b - a - 2 * e) * i) / n);
}

/** Wraps a point of a straight slab round the circle its face stands on. */
function bent(s: Slab, radius: number, p: number[], i: number) {
  const far = radius + p[i] - s.x1;
  const a = p[i + 2] / radius;
  p[i] = Math.cos(a) * far;
  p[i + 2] = Math.sin(a) * far;
}

/** One slab of cliff standing on y = 0, its light worked out. */
export function cliffSlab(
  s: Slab,
  sun: THREE.Vector3,
  shades: Shade[],
  spills: Spill[],
  boulders = 0,
): THREE.BufferGeometry {
  const [w, l] = [s.x1 - s.x0, s.z1 - s.z0];
  // The footprint's corners are round, so the rock turns them and never folds.
  const R = s.round ?? Math.min(34, w / 3);
  const turn = (Math.PI / 2) * R;
  const [ws, ls] = [w - 2 * R, l - 2 * R];
  const long = 2 * (ws + ls) + 4 * turn;
  const r = chance(s.seed + 5);
  // The dip lifts and drops the beds, so the pile is cut thick enough to show at both ends.
  const [cx, cz] = [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2];
  const sunk = (x: number, z: number) => dip(x, z) - dip(cx, cz);
  const layers = beds(s.high, STRATA);
  /** A place on the footprint, and which way it faces: end z0, the face, end z1, the back. */
  const foot = (u0: number): [number, number, number, number] => {
    let u = u0;
    const sides: [number, number, number, number, number][] = [
      [s.x0 + R, s.z0, ws, 0, -1],
      [s.x1, s.z0 + R, ls, 1, 0],
      [s.x1 - R, s.z1, ws, 0, 1],
      [s.x0, s.z1 - R, ls, -1, 0],
    ];
    for (const [x, z, len, nx, nz] of sides) {
      // Along a side, one walks a quarter turn round from the way it faces.
      if (u <= len) return [x - nz * u, z + nx * u, nx, nz];
      u -= len;
      if (u <= turn) {
        const t = u / R;
        const [c, d] = [Math.cos(t), Math.sin(t)];
        const [mx, mz] = [nx * c - nz * d, nz * c + nx * d];
        return [x - nz * len + (mx - nx) * R, z + nx * len + (mz - nz) * R, mx, mz];
      }
      u -= turn;
    }
    return [s.x0 + R, s.z0, 0, -1];
  };
  const seen = 2 * ws + ls + 3 * turn;
  const cols = [...steps(0, seen, 12), ...(long - seen > 1 ? steps(seen, long, s.back ?? 60) : [])];
  const rows = layers.flatMap((bed, i) =>
    steps(bed.y0, bed.y1, 13).map((y, k, all) => ({
      y,
      i,
      lip: k === 0 || k === all.length - 1,
    })),
  );
  /** A slow wander along the wall, the same all the way up: 0 to 1. */
  const slow = (u: number, long1: number, k: number) =>
    0.5 + 0.5 * Math.sin((u / long1) * Math.PI * 2 + s.seed * 1.7 + k * 2.4);
  /** A ledge swells and thins along its bed, but never stops. */
  const worn = (u: number, j: number) =>
    layers[j].out *
    (0.55 + 0.6 * slow(u, 260 + 40 * (j % 5), j)) *
    (layers[j].out < 0 ? 1.35 : 1.2);
  const pos: number[] = [];
  const near: number[] = [];
  const bed: number[] = [];
  const ore: number[] = [];
  const mid: [number, number] = [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2];
  for (const { y, i: j, lip } of rows)
    for (const u of cols) {
      const [x, z, nx, nz] = foot(u);
      const up = y / s.high;
      // How squarely this place looks into the canyon.
      const cut = !s.ore
        ? 0
        : s.ore === 'both'
          ? Math.abs(nz)
          : Math.max(0, s.ore === 'z0' ? -nz : nz);
      // Gullies: shallow, wide, and only where two slow waves meet.
      const gully = Math.max(0, slow(u, 310, 1) * slow(u, 97, 2) - 0.62) / 0.38;
      const inOut =
        worn(u, j) -
        22 -
        30 * up * up +
        // The whole wall wanders: bays and headlands.
        13 * Math.sin(u * 0.0088 + s.seed) +
        7 * Math.sin(u * 0.027) -
        20 * gully * (0.4 + 0.6 * up) -
        (lip ? 2 : 0) +
        // Worn faces: long low swells that lie along the bed.
        3 * Math.sin(u * 0.043 + y * 0.21) * Math.sin(y * 0.13 + j) +
        (r() - 0.5) * 3 +
        // A wide foot, its slope steepening toward the top.
        (s.flare ?? 0) * (1 - up) ** 1.7;
      // The sand: a slope against the foot, higher in some bays than in others.
      const past = s.way ? Math.max(0, s.way === 'z0' ? -nz : nz) : 0;
      const pile =
        (46 + 13 * Math.sin(u * 0.013 + s.seed) + 6 * Math.sin(u * 0.041)) * (1 - 0.72 * past);
      const sand = y < pile && nx > -0.5 ? (pile - y) * 1.5 - 14 : -999;
      const rock = inOut * (1 - 0.4 * cut);
      // The slope runs up onto the rock in a curve, with no step where it ends.
      const meet = Math.max(0, 1 - Math.abs(rock - sand) / 26);
      const d = Math.max(rock, sand) + 6.5 * meet * meet;
      // The dip moves every bed together, held still at the floor and at the rim.
      const lean = sunk(x, z) * Math.min(1, up * 5) * Math.min(1, (1 - up) * 5);
      const rim = s.high * (0.9 + 0.1 * slow(u, 420, 3));
      pos.push(x + nx * d, Math.min(y + lean, rim) + (r() - 0.5) * 1.2, z + nz * d);
      near.push(
        sand > inOut ? 1 : (layers[j].out < 0 ? 0.5 : 1) * (lip ? 0.72 : 1) * (1 - 0.5 * gully),
      );
      bed.push(-(BEDDED + y), Math.min(1, Math.max(0, (sand - inOut) / 6 + 0.5)));
      const [e0, e1] = [Math.abs(z - s.z0), Math.abs(z - s.z1)];
      const end = s.ore === 'both' ? Math.min(e0, e1) : s.ore === 'z0' ? e0 : e1;
      const deep = s.ore ? Math.max(cut, nx > 0 ? 0.85 * (1 - end / 150) : 0) : 0;
      const seam = s.seam
        ? Math.max(0, 1 - Math.abs(u / long - s.seam[0] - 0.02 * Math.sin(y * 0.03)) / s.seam[1])
        : 0;
      const open = Math.max(deep, Math.min(1, seam * 1.6));
      ore.push(sand > inOut ? 0 : Math.max(0, open) * Math.min(1, Math.max(0, (y - 24) / 40)));
    }
  // The top: the rim, then in to a line down the middle, so the cap is closed.
  const n = cols.length;
  const lastRow = (rows.length - 1) * n;
  for (const k of [0.25, 0.7, 1])
    for (let c = 0; c < n; c++) {
      const i = (lastRow + c) * 3;
      const z = Math.min(s.z1 - w / 2, Math.max(s.z0 + w / 2, pos[i + 2]));
      pos.push(
        pos[i] + (mid[0] - pos[i]) * k,
        pos[i + 1] + (s.high * 0.93 - pos[i + 1]) * Math.min(1, k * 1.6),
        pos[i + 2] + (z - pos[i + 2]) * k,
      );
      near.push(1);
      bed.push(-(BEDDED + s.high), 0);
      ore.push(0);
    }
  const index: number[] = [];
  for (let j = 0; j < rows.length + 2; j++)
    for (let c = 0; c < n; c++) {
      const [a, b] = [j * n + c, j * n + ((c + 1) % n)];
      index.push(a, a + n, b, b, a + n, b + n);
    }
  if (s.bend !== undefined) for (let i = 0; i < pos.length; i += 3) bent(s, s.bend, pos, i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  bakeLight(g, sun, shades, spills, (i) => ore[i]);
  const bake = g.attributes.aBake;
  for (let i = 0; i < near.length; i++) {
    bake.setX(i, bake.getX(i) * near[i]);
    bake.setY(i, bake.getY(i) * (0.35 + 0.65 * near[i]));
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(bed, 2));
  const parts = [g];
  // Fallen blocks on the sand before the face, big ones close in.
  for (let i = 0; i < boulders; i++) {
    const out = 34 + 150 * r() * r();
    const size = (5 + 20 * r() ** 3) * (1.2 - out / 260);
    // Broken off the face: the wall's own stone, one side sheared flat.
    const cut = new THREE.Vector3(r() - 0.5, 0.4 + r() * 0.6, r() - 0.5).normalize();
    const { geo: rock } = rockShape(
      {
        r: size * 0.8,
        seed: Math.floor(r() * 900),
        shape: [1.25, 0.8, 1],
        cuts: [{ n: cut, h: size * 0.5 }],
      },
      size > 11 ? 4 : 2,
    );
    const along = r();
    const spot = [s.x1 + (s.flare ?? 0) + out, size * 0.3, s.z0 + along * l];
    if (s.bend !== undefined) bent(s, s.bend, spot, 0);
    else if (s.round) {
      // Round a drum, they lie all the way round.
      const far = w / 2 + (s.flare ?? 0) + out;
      spot[0] = mid[0] + Math.cos(along * Math.PI * 2) * far;
      spot[2] = mid[1] + Math.sin(along * Math.PI * 2) * (far + (l - w) / 2);
    }
    rock.translate(spot[0], spot[1], spot[2]);
    bakeLight(rock, sun, [], []);
    noMoss(rock);
    parts.push(rock);
  }
  return mergeGeometries(parts) as THREE.BufferGeometry;
}
