/**
 * Mars, step 1 toward the Rebel world (docs/specs/drive-game.md, world 8, "The Rebel world").
 *
 * Asked 2026-12-19, with four pictures (space/inspiration/round5/rebel-world-*): desert radio-dish
 * arrays under a huge orange moon, landed ship hulks before dusty towers, a domed city with ships
 * skimming the sand, a long-winged ship over an orange planet. "Progressively turn Mars into the
 * Rebel world, so the racing and space games merge."
 *
 * This first step adds three things to Mars: rows of radio dishes, Rebel carriers landed half in
 * the sand (the same hulls you fly beside in Space, with the Rebel emblem), and a huge orange moon
 * low over the dunes. Pure placement and footprints; mars.ts keeps only the ones that stand clear,
 * and the meshes are in components/drive/rebel-world-view.ts.
 */

import type { Solid } from './mars-wrecks';

/** A field of radio dishes in rows, all turned the same way to the sky. */
export interface DishArray {
  x: number;
  y: number;
  /** Which way the rows run (rad, counter-clockwise from east). */
  h: number;
  rows: number;
  cols: number;
  /** Seed for each dish's small tilt. */
  seed: number;
}

/** A Rebel carrier landed on the dunes: nose down a little, sunk in the sand. */
export interface LandedHulk {
  x: number;
  y: number;
  /** Heading of its nose (rad, counter-clockwise from east). */
  h: number;
  /** How the model is drawn: the Wing carrier or the Ark. */
  model: 'wing' | 'ark';
  /** Its roll (rad) and how deep it sits in the sand (m). */
  roll: number;
  sink: number;
}

/** A dish: its stand's radius (solid), its height to the dish's hub, the dish's radius. */
export const DISH = { stand: 3, hub: 16, r: 10, gap: 40 };
/** A landed hulk: its length on the ground (m), the radius of its hull solids, their top. */
export const HULK = { L: 230, r: 22, top: 38, scale: 0.6 };

/** Where they may go: mars.ts keeps the ones clear of the start, the line, stations and rocks. */
export const DISH_ARRAY_DEFS: DishArray[] = [
  { x: 650, y: 0, h: Math.PI / 2, rows: 3, cols: 4, seed: 3 },
  { x: 720, y: 480, h: 0.4, rows: 2, cols: 4, seed: 7 },
];

export const HULK_DEFS: LandedHulk[] = [
  { x: 750, y: -300, h: 2.2, model: 'wing', roll: 0.12, sink: 5 },
  { x: 300, y: 760, h: 0.7, model: 'ark', roll: -0.08, sink: 6 },
];

/** The ones that stand (filled by mars.ts). */
export const DISH_ARRAYS: DishArray[] = [];
export const LANDED_HULKS: LandedHulk[] = [];

/** Each dish's foot in an array, in rows along its heading. */
export function dishSpots(a: DishArray): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const ax = Math.cos(a.h);
  const ay = Math.sin(a.h);
  for (let r = 0; r < a.rows; r++) {
    for (let c = 0; c < a.cols; c++) {
      const u = (c - (a.cols - 1) / 2) * DISH.gap;
      const v = (r - (a.rows - 1) / 2) * DISH.gap;
      out.push({ x: a.x + ax * u - ay * v, y: a.y + ay * u + ax * v });
    }
  }
  return out;
}

/** How far an array reaches from its middle (for keeping it clear of the rest). */
export function dishReach(a: DishArray): number {
  return (Math.hypot(a.cols - 1, a.rows - 1) / 2) * DISH.gap + DISH.r;
}

/** You flow round each dish's stand. */
export function dishSolids(a: DishArray): Solid[] {
  return dishSpots(a).map((p) => ({ x: p.x, y: p.y, r: DISH.stand, top: DISH.hub }));
}

/** You flow round a landed hulk: a row of circles down its spine. */
export function hulkSolids(h: LandedHulk): Solid[] {
  const out: Solid[] = [];
  for (let u = -HULK.L / 2; u <= HULK.L / 2; u += HULK.r) {
    out.push({
      x: h.x + Math.cos(h.h) * u,
      y: h.y + Math.sin(h.h) * u,
      r: HULK.r,
      top: HULK.top - h.sink,
    });
  }
  return out;
}

/**
 * The orange moon: always the same place in the sky as you drive (it is that far away), low over
 * the dunes ahead-left of the start, huge. Inside the view's far plane (9 km).
 */
export const REBEL_MOON = {
  /** Bearing from you (rad, counter-clockwise from east), height and distance (m), radius (m). */
  az: Math.PI / 2 + 0.3,
  alt: 750,
  dist: 7200,
  r: 1150,
};

/** The moon's place relative to you, in the view's axes (x east, y up, z south). */
export function moonOffset(): [number, number, number] {
  const m = REBEL_MOON;
  return [Math.cos(m.az) * m.dist, m.alt, -Math.sin(m.az) * m.dist];
}
