/**
 * Nova City round its road (lib/art/nova-city.ts, docs/specs/drive-nova-city.md step 2), drawn:
 * the towers ruin to life, the works with their smoke, fire, wheels and plasma, the pipes over the
 * road, the dark water the city stands in with everything mirrored in it, and the Nova core over
 * the closing spiral. Built from the lake city's pieces (lake-city-view.ts), in chunks of road
 * placed relative to the camera like the track's own.
 */

import * as THREE from 'three';
import { LAKE_CITY } from '@/lib/art/lake-city';
import {
  CHINATOWN_SHORE,
  chinatownShore,
  type NovaPipe,
  novaCore,
  novaCoreThreads,
  novaPipesBetween,
  novaTowersBetween,
  novaWorksBetween,
} from '@/lib/art/nova-city';
import {
  beam,
  glowMaterial,
  Mesh,
  novaMesh,
  type P3,
  tower,
  type V3,
  works,
} from './lake-city-view';

/** Road per chunk of city (m). */
export const NOVA_CHUNK = 640;
/** How far the dark water reaches past the city's furthest blocks (m). */
const WATER_PAST = 120;
const WATER: V3 = [0.004, 0.006, 0.016];
/** The pipes over the road: rust below, dark above; a warm lamp under each. */
const PIPE_RUST: V3 = [0.12, 0.045, 0.018];
const PIPE_TOP: V3 = [0.045, 0.018, 0.014];
const PIPE_LAMP: V3 = [1.5, 0.62, 0.2];
/** The mirror's share of the light (as the lake city's). */
const MIRROR = 0.38;

export interface NovaMats {
  water: THREE.Material;
  body: THREE.Material;
  lit: THREE.Material;
}

/** A pipe over the road, its legs down to the water each side, a lamp hung under its middle. */
function overPipe(p: NovaPipe, P: P3, body: Mesh, lit: Mesh) {
  const L = LAKE_CITY.LEVEL;
  const dx = p.x1 - p.x0;
  const dy = p.y1 - p.y0;
  const len = Math.hypot(dx, dy) || 1;
  // Across the pipe, flat.
  const nx = (-dy / len) * p.r;
  const ny = (dx / len) * p.r;
  const z = (h: number) => h;
  for (const m of [1, -1]) {
    const k = m > 0 ? 1 : MIRROR;
    const dim = (c: V3): V3 => [c[0] * k, c[1] * k, c[2] * k];
    // Mirrored about the water.
    const Z = (h: number) => (m > 0 ? z(h) : 2 * L - z(h));
    for (const [a0, b0, za, a1, b1, zb] of [
      [nx, ny, p.r, -nx, -ny, p.r],
      [nx, ny, -p.r, -nx, -ny, -p.r],
      [nx, ny, -p.r, nx, ny, p.r],
      [-nx, -ny, -p.r, -nx, -ny, p.r],
    ]) {
      body.shade(
        P(p.x0 + a0, p.y0 + b0, Z(p.z + za)),
        P(p.x1 + a0, p.y1 + b0, Z(p.z + za)),
        P(p.x1 + a1, p.y1 + b1, Z(p.z + zb)),
        P(p.x0 + a1, p.y0 + b1, Z(p.z + zb)),
        dim(PIPE_RUST),
        dim(PIPE_TOP),
      );
    }
    // Its legs, from the water up to it, each end.
    for (const [x, y] of [
      [p.x0, p.y0],
      [p.x1, p.y1],
    ]) {
      const w = p.r * 1.2;
      for (const [ax, ay] of [
        [w, 0],
        [0, w],
      ]) {
        body.shade(
          P(x - ax, y - ay, Z(L)),
          P(x + ax, y + ay, Z(L)),
          P(x + ax, y + ay, Z(p.z)),
          P(x - ax, y - ay, Z(p.z)),
          dim(PIPE_RUST),
          dim(PIPE_TOP),
        );
      }
    }
    // A warm lamp under its middle, lighting the road as you pass beneath.
    const mx = (p.x0 + p.x1) / 2;
    const my = (p.y0 + p.y1) / 2;
    const lw = 2.2;
    lit.quad(
      P(mx - nx - (dx / len) * lw, my - ny - (dy / len) * lw, Z(p.z - p.r - 0.05)),
      P(mx + nx - (dx / len) * lw, my + ny - (dy / len) * lw, Z(p.z - p.r - 0.05)),
      P(mx + nx + (dx / len) * lw, my + ny + (dy / len) * lw, Z(p.z - p.r - 0.05)),
      P(mx - nx + (dx / len) * lw, my - ny + (dy / len) * lw, Z(p.z - p.r - 0.05)),
      dim(PIPE_LAMP),
    );
  }
}

/**
 * The city round the road from `from` to `to` (m), its geometry relative to (ax, ay) in the world
 * (place the group at (ax − ox, 0, −(ay − oy))).
 */
export function buildNovaChunk(
  from: number,
  to: number,
  ax: number,
  ay: number,
  mats: NovaMats,
): THREE.Group {
  const P: P3 = (a, b, h) => [a - ax, h, -(b - ay)];
  const body = new Mesh();
  const lit = new Mesh();
  const glow = new Mesh();
  const towers = novaTowersBetween(from, to);
  const factories = novaWorksBetween(from, to);
  // Seeds for each piece's own variation, from where it stands (the same every build).
  const seed = (a: number, b: number) => Math.floor(Math.abs(a * 0.37 + b * 0.73)) % 100000;
  for (const t of towers) {
    const i = seed(t.a, t.b);
    tower(t, i, P, body, lit);
    if (t.beam) beam(t, i, P, glow);
  }
  for (const f of factories) works(f, seed(f.a, f.b), P, body, lit, glow);
  for (const p of novaPipesBetween(from, to)) overPipe(p, P, body, lit);
  const g = new THREE.Group();
  // The dark water the city stands in, under all of it, so it all shows mirrored.
  const xs = [...towers.map((t) => t.a), ...factories.map((f) => f.a)];
  const ys = [...towers.map((t) => t.b), ...factories.map((f) => f.b)];
  if (xs.length > 0) {
    const water = new Mesh();
    const L = LAKE_CITY.LEVEL;
    const x0 = Math.min(...xs) - WATER_PAST;
    const x1 = Math.max(...xs) + WATER_PAST;
    const y0 = Math.min(...ys) - WATER_PAST;
    const y1 = Math.max(...ys) + WATER_PAST;
    water.quad(P(x0, y0, L), P(x1, y0, L), P(x1, y1, L), P(x0, y1, L), WATER);
    const wm = new THREE.Mesh(water.geometry(), mats.water);
    wm.renderOrder = 2;
    g.add(wm);
  }
  g.add(new THREE.Mesh(body.geometry(), mats.body), new THREE.Mesh(lit.geometry(), mats.lit));
  const haze = new THREE.Mesh(glow.geometry(), glowMaterial());
  haze.renderOrder = 3;
  g.add(haze);
  return g;
}

/**
 * Lap `lap`'s Nova core over its closing spiral, with its threads to the living towers round it,
 * its geometry relative to its own middle (x, y). It beats on the shared material (pulseNova).
 */
export function buildNovaCore(lap: number): { group: THREE.Group; x: number; y: number } {
  const c = novaCore(lap);
  const P: P3 = (a, b, h) => [a - c.x, h, -(b - c.y)];
  const g = new THREE.Group();
  g.add(novaMesh({ a: c.x, b: c.y, z: c.z - LAKE_CITY.LEVEL }, novaCoreThreads(lap), P));
  return { group: g, x: c.x, y: c.y };
}

/** Chinatown's own lights across the water (linear, bright): lantern red, gold, jade, rose. */
export const CHINATOWN_TONES: V3[] = [
  [1.7, 0.3, 0.12],
  [1.6, 1.05, 0.4],
  [0.35, 1.3, 0.8],
  [1.6, 0.55, 0.6],
];
const LANTERN: V3 = [2.2, 0.38, 0.12];
/** Its glow in the haze over the shore: warm red at the water. */
const SHORE_GLOW: V3 = [0.22, 0.05, 0.03];

/**
 * Chinatown behind the crossing's start (lib/art/nova-city.ts, chinatownShore; step 6): its
 * shophouses and towers in Chinatown's lights, a neon sign up the front of many shophouses, the
 * red lanterns along the water, a red haze over it all, and the dark water between, everything
 * mirrored. Its geometry is relative to the start (x0, y0): place the group at (x0 − ox, 0, −(y0 − oy)).
 */
export function buildChinatownShore(mats: NovaMats): { group: THREE.Group; x: number; y: number } {
  const c = chinatownShore();
  const C = CHINATOWN_SHORE;
  const L = LAKE_CITY.LEVEL;
  const P: P3 = (a, b, h) => [a - c.x0, h, -(b - c.y0)];
  const fx = Math.cos(c.h0);
  const fy = Math.sin(c.h0);
  const nx = -fy;
  const ny = fx;
  /** Back `back` m behind the start, `u` across it, at height z (absolute). */
  const W = (back: number, u: number, z: number): V3 =>
    P(c.x0 - fx * back + nx * u, c.y0 - fy * back + ny * u, z);
  const body = new Mesh();
  const lit = new Mesh();
  const glow = new Mesh();
  c.towers.forEach((t, i) => {
    tower(t, i + 31000, P, body, lit, CHINATOWN_TONES);
    if (t.beam) beam(t, i + 31000, P, glow);
    // A neon sign up the front of the low ones, facing the road across the water.
    if (t.h <= C.LOW[1] && i % 3 !== 2) {
      const out = Math.max(t.w, t.d) + 0.6;
      const tone = CHINATOWN_TONES[(i * 7) % CHINATOWN_TONES.length];
      for (const m of [1, -1]) {
        const k = m > 0 ? 1.3 : MIRROR;
        const Z = (h: number) => L + m * h;
        const sx = t.a + fx * out;
        const sy = t.b + fy * out;
        lit.quad(
          P(sx - nx * 1.1, sy - ny * 1.1, Z(t.h * 0.3)),
          P(sx + nx * 1.1, sy + ny * 1.1, Z(t.h * 0.3)),
          P(sx + nx * 1.1, sy + ny * 1.1, Z(t.h * 0.85)),
          P(sx - nx * 1.1, sy - ny * 1.1, Z(t.h * 0.85)),
          [tone[0] * k, tone[1] * k, tone[2] * k],
        );
      }
    }
  });
  // The lanterns: two crossed squares each, and their mirror.
  for (const l of c.lanterns) {
    for (const m of [1, -1]) {
      const k = m > 0 ? 1 : MIRROR;
      const col: V3 = [LANTERN[0] * k, LANTERN[1] * k, LANTERN[2] * k];
      const z0 = L + m * (l.z - 0.6);
      const z1 = L + m * (l.z + 0.6);
      lit.quad(
        P(l.x - nx * 0.5, l.y - ny * 0.5, z0),
        P(l.x + nx * 0.5, l.y + ny * 0.5, z0),
        P(l.x + nx * 0.5, l.y + ny * 0.5, z1),
        P(l.x - nx * 0.5, l.y - ny * 0.5, z1),
        col,
      );
      lit.quad(
        P(l.x - fx * 0.5, l.y - fy * 0.5, z0),
        P(l.x + fx * 0.5, l.y + fy * 0.5, z0),
        P(l.x + fx * 0.5, l.y + fy * 0.5, z1),
        P(l.x - fx * 0.5, l.y - fy * 0.5, z1),
        col,
      );
    }
  }
  // The red haze over the shore, and its mirror.
  const far = C.FRONT + C.ROW + C.DEPTH;
  for (const back of [C.FRONT + C.ROW, far]) {
    glow.shade(
      W(back, -C.ALONG, L),
      W(back, C.ALONG, L),
      W(back, C.ALONG, L + 220),
      W(back, -C.ALONG, L + 220),
      SHORE_GLOW,
      [0, 0, 0],
    );
    glow.shade(
      W(back, -C.ALONG, L),
      W(back, C.ALONG, L),
      W(back, C.ALONG, L - 90),
      W(back, -C.ALONG, L - 90),
      SHORE_GLOW.map((v) => v * MIRROR) as V3,
      [0, 0, 0],
    );
  }
  const g = new THREE.Group();
  // The dark water from just behind the start to past the shore.
  const water = new Mesh();
  const wide = C.ALONG + 300;
  water.quad(
    W(20, -wide, L),
    W(20, wide, L),
    W(far + WATER_PAST, wide, L),
    W(far + WATER_PAST, -wide, L),
    WATER,
  );
  const wm = new THREE.Mesh(water.geometry(), mats.water);
  wm.renderOrder = 2;
  g.add(wm);
  g.add(new THREE.Mesh(body.geometry(), mats.body), new THREE.Mesh(lit.geometry(), mats.lit));
  const haze = new THREE.Mesh(glow.geometry(), glowMaterial());
  haze.renderOrder = 3;
  g.add(haze);
  return { group: g, x: c.x0, y: c.y0 };
}
