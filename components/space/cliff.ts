/**
 * Mars cliffs in layered blocks (docs/specs/drive-space.md, "Round 23: the copper cliff city").
 * Asked 2026-12-24 of the old smooth wall: "this part weakest of all", and "Mars parts like that" of
 * the split rock with its glowing ore.
 *
 * A slab is walked round its foot and up its face. Both walks step at real edges: buttresses with
 * dark cracks between them along it, hard and soft beds up it. So the rock breaks where rock would,
 * and the points go only where there is an edge to draw. Sand lies piled against the foot.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bakeLight, type Shade, type Spill } from './copper';
import { chance } from './mars-land';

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

interface Buttress {
  u0: number;
  u1: number;
  out: number;
  top: number;
}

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

function buttresses(long: number, seed: number): Buttress[] {
  const r = chance(seed);
  const out: Buttress[] = [];
  for (let u = 0; u < long; ) {
    const w = 34 + r() * r() * 120;
    const u1 = long - (u + w) < 34 ? long : u + w;
    out.push({ u0: u, u1, out: -30 * r() ** 1.5, top: 0.8 + 0.2 * r() });
    u = u1;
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
  const layers = beds(s.high, s.seed);
  const walls = buttresses(long, s.seed + 1);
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
  const cols = walls.flatMap((b, i) => {
    const back = b.u0 > 2 * ws + ls + 3 * turn;
    return steps(b.u0, b.u1, back ? (s.back ?? 60) : 12).map((u, k, all) => ({
      u,
      b,
      i,
      crack: k === 0 || k === all.length - 1,
    }));
  });
  const rows = layers.flatMap((bed, i) =>
    steps(bed.y0, bed.y1, 13).map((y, k, all) => ({
      y,
      i,
      lip: k === 0 || k === all.length - 1,
    })),
  );
  // Every block (one bed of one buttress) stands a little out or in of its own.
  const block = new Map<number, number>();
  const own = (i: number, j: number) => {
    const k = i * 100 + j;
    let v = block.get(k);
    if (v === undefined) {
      v = (r() - 0.5) * 13;
      block.set(k, v);
    }
    return v;
  };
  const r2 = (i: number) => Math.abs((Math.sin(i * 91.7 + s.seed) * 43758.5) % 1);
  /** A soft bed runs deep in one buttress and not at all in the next, so no line runs right along. */
  const worn = (i: number, j: number) =>
    layers[j].out * (layers[j].out < 0 ? 1.9 * r2(i * 7.3 + j) : 1);
  const pos: number[] = [];
  const near: number[] = [];
  const ore: number[] = [];
  const mid: [number, number] = [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2];
  for (const { y, i: j, lip } of rows)
    for (const { u, b, i, crack } of cols) {
      const [x, z, nx, nz] = foot(u);
      const up = y / s.high;
      // How squarely this place looks into the canyon.
      const cut = !s.ore
        ? 0
        : s.ore === 'both'
          ? Math.abs(nz)
          : Math.max(0, s.ore === 'z0' ? -nz : nz);
      const inOut =
        b.out * (0.4 + up * 0.8) +
        worn(i, j) +
        own(i, j) -
        30 * up * up +
        // The whole wall wanders: bays and headlands.
        13 * Math.sin(u * 0.0088 + s.seed) +
        7 * Math.sin(u * 0.027) -
        10 -
        (crack ? 13 : 0) -
        (lip ? 2 : 0) +
        5 * Math.sin(u * 0.16 + y * 0.07) * Math.sin(y * 0.13 - u * 0.05) +
        (r() - 0.5) * 5 +
        // A wide foot, its slope steepening toward the top.
        (s.flare ?? 0) * (1 - up) ** 1.7;
      // The sand: a slope against the foot, higher in some bays than in others.
      const pile = 30 + 22 * Math.sin(u * 0.013 + s.seed) + 12 * Math.sin(u * 0.041);
      const sand = y < pile && nx > -0.5 ? (pile - y) * 1.5 - 14 : -999;
      const d = Math.max(inOut * (1 - 0.4 * cut), sand);
      // Beds lie bent and broken: each buttress has slipped a little against the next.
      const slip = ((r2(i) - 0.5) * 26 + 16 * Math.sin(u * 0.007)) * Math.min(1, up * 4) * (1 - up);
      pos.push(x + nx * d, Math.min(y + slip, s.high * b.top) + (r() - 0.5) * 2.4, z + nz * d);
      near.push(
        sand > inOut ? 1 : (crack ? 0.22 : 1) * (worn(i, j) < -6 ? 0.5 : 1) * (lip ? 0.76 : 1),
      );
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
  const parts = [g];
  // Fallen blocks on the sand before the face, big ones close in.
  for (let i = 0; i < boulders; i++) {
    const out = 34 + 150 * r() * r();
    const size = (5 + 20 * r() ** 3) * (1.2 - out / 260);
    const rock = new THREE.BoxGeometry(size * 1.5, size, size * 1.2, 2, 2, 2);
    const p = rock.attributes.position;
    const [a, b, c] = [r() * 9, r() * 9, r() * 9];
    for (let k = 0; k < p.count; k++) {
      const [x, y, z] = [p.getX(k), p.getY(k), p.getZ(k)];
      const m =
        0.84 + 0.17 * Math.sin(x * 0.9 + a) * Math.sin(y * 1.3 + b) + 0.09 * Math.sin(z + c);
      p.setXYZ(k, x * m, y * m, z * m);
    }
    rock.rotateY(a);
    rock.rotateX((b - 4.5) * 0.12);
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
    rock.computeVertexNormals();
    rock.deleteAttribute('uv');
    bakeLight(rock, sun, [], []);
    parts.push(rock);
  }
  const all = mergeGeometries(parts) as THREE.BufferGeometry;
  all.setAttribute(
    'uv',
    new THREE.BufferAttribute(new Float32Array(all.attributes.position.count * 2), 2),
  );
  return all;
}
