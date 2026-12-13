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
