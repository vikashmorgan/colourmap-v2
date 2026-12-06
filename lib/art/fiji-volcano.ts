/**
 * Drive: Fiji's island and volcano (docs/specs/drive-fiji.md, steps 4 and 5). Out of the
 * aquarium tunnel the road climbs a beach onto a jungle island (ISLAND), jumps from its end over
 * lava, and runs into the volcano: a hollow cone round the spiral (lib/art/tracks/fiji.json's
 * `spiral` at 11350 m: three rising turns), its central column of fire shooting up out of the crater. The volcano
 * erupts: smoke, lava bombs arcing over the road, glowing flows down its flanks. Pure: where
 * things are; components/drive/fiji-volcano-view.ts draws them.
 */

import { FIJI_SEA, heightAt, pointAt, type Track } from './track';
import { spiralRadius } from './track-data';

/** The lap (m): the island and volcano come round once in each. */
export const LAP = 14760;

/** The island's stretch of the lap (m along it): from the tunnel's mouth to the lava jump. */
export const ISLAND = { FROM: 8430, TO: 10930, FADE: 70 };

/** The spiral round the column (as in fiji.json), and the cone: its radius at the sea and at the
 * crater (m), and its height over the sea (m). */
export const VOLCANO = {
  SPIRAL: { at: 11350, length: 2625, turns: 3, side: 'left' as const, climb: 54, descent: 700 },
  BASE: 330,
  TOP: 90,
  HIGH: 240,
  /** No cone within this far (m) of the road below its height + PORTAL_UP: the road's ways in
   * and out through the wall. */
  PORTAL: 26,
  PORTAL_UP: 18,
};

/** Where s sits in its lap (m from the lap's start). */
export function lapX(s: number): number {
  return ((s % LAP) + LAP) % LAP;
}

/** Which lap s is in. */
export function lapOf(s: number): number {
  return Math.floor(s / LAP);
}

/** The cone's radius at h m over the sea (m): straight sides from the sea to the crater. */
export function coneRadius(h: number): number {
  const k = Math.min(1, Math.max(0, h / VOLCANO.HIGH));
  return VOLCANO.BASE + (VOLCANO.TOP - VOLCANO.BASE) * k;
}

/** The middle of lap `lap`'s volcano in the game plane: the spiral's centre. */
export function volcanoCentre(track: Track, lap: number): { x: number; y: number } {
  const sp = VOLCANO.SPIRAL;
  const R = spiralRadius(sp);
  return pointAt(track, lap * LAP + sp.at + sp.length / 2, sp.side === 'left' ? R : -R);
}

/** The island's ground at `out` m beyond the road's edge, where that edge stands `edge` m over
 * the sea, `fade` (0–1) how much of the island stands there (its ends sink into the sea): just
 * under the road at its edge, falling away to the beach and under the water. */
export function islandGround(edge: number, out: number, fade = 1): number {
  const top = edge - 0.8;
  const W = 40 + 3 * Math.max(0, top);
  const k = Math.min(1, Math.max(0, out / W));
  const h = top * (1 - k * k * (3 - 2 * k));
  return Math.max(-1.5, h * fade - (1 - fade) * 1.5);
}

/** How much of the island stands at s (0 outside it, easing in and out at its ends). */
export function islandFade(s: number): number {
  const x = lapX(s);
  if (x < ISLAND.FROM || x > ISLAND.TO) return 0;
  const e = Math.min(x - ISLAND.FROM, ISLAND.TO - x) / ISLAND.FADE;
  const k = Math.min(1, e);
  return k * k * (3 - 2 * k);
}

/** The road's edge's height over the sea at s on `side` (1 left, -1 right). */
export function edgeOverSea(track: Track, s: number, side: 1 | -1): number {
  return heightAt(track, s, side * track.def.half(s)) - FIJI_SEA;
}

/** Ballistic lava bombs: how many fly at once, how long each flight is (s), how far out they land
 * (m from the centre), and the pull that brings them down (m/s², slower than life so they read). */
export const BOMBS = { N: 14, T_MIN: 6, T_MAX: 9, LAND_MIN: 150, LAND_MAX: 520, G: 7 };

const hash = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + 0.5) * 43758.5453;
  return v - Math.floor(v);
};

/** Bomb i at time t: where it is from the volcano's centre (x, y in the game plane, z over the
 * sea, m), and how far through its flight (0–1). Each flies from the crater on its own arc, again
 * and again, a new heading each time. */
export function bombAt(i: number, t: number): { x: number; y: number; z: number; k: number } {
  const T = BOMBS.T_MIN + (BOMBS.T_MAX - BOMBS.T_MIN) * hash(i, 0);
  const phase = t / T + hash(i, 1);
  const n = Math.floor(phase);
  const k = phase - n;
  const a = hash(i, n + 2) * Math.PI * 2;
  const land = BOMBS.LAND_MIN + (BOMBS.LAND_MAX - BOMBS.LAND_MIN) * hash(i, n + 7);
  const tt = k * T;
  // Up from the crater, down to the sea at `land` m out: vz chosen to land at z = 0 at T.
  const vz = (0.5 * BOMBS.G * T * T - VOLCANO.HIGH) / T;
  const r = VOLCANO.TOP * 0.4 + (land - VOLCANO.TOP * 0.4) * k;
  return {
    x: Math.cos(a) * r,
    y: Math.sin(a) * r,
    z: VOLCANO.HIGH + vz * tt - 0.5 * BOMBS.G * tt * tt,
    k,
  };
}

/** The highest a bomb ever flies over the sea (m). */
export function bombApex(): number {
  let top = 0;
  for (const T of [BOMBS.T_MIN, BOMBS.T_MAX]) {
    const vz = (0.5 * BOMBS.G * T * T - VOLCANO.HIGH) / T;
    top = Math.max(top, VOLCANO.HIGH + Math.max(0, vz) ** 2 / (2 * BOMBS.G));
  }
  return top;
}
