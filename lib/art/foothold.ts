/**
 * Where a rider or a walker can really stand (docs/specs/drive-lizard.md, "Never stuck"). Between two
 * solid things each would push you into the other, up and down their sides many times a second. Here
 * all of them are asked together; with no room between them you stay where you stood, and if there is
 * no room there either you slide down to the nearest free ground. Pure: no three.js.
 */

import type { Land, Vec2 } from './lizard-ride';

/** The fastest you slide off something you came down on (m/s). */
export const SLIDE = 14;
/** How often two things may hand you to each other before there is no room between them. */
const TURNS = 5;
const STILL = 0.02;
/** How far round free ground is looked for (m). */
const LOOK = 30;
const GRID = 1.5;

const apart = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Something round that stands on the sand and narrows to its top, so that what lands on it slides
 * down its side. */
export interface Cone {
  pos: Vec2;
  r: number;
  y: number;
  high: number;
}

/** The same land with these on it. */
export function withCones(land: Land, cones: Cone[]): Land {
  if (cones.length === 0) return land;
  return {
    floor: land.floor,
    hold(p, r, y) {
      let at = p;
      for (const c of cones) {
        const up = Math.max(0, (y ?? c.y) - c.y) / c.high;
        const wide = (c.r + r) * (1 - up);
        const d = apart(at, c.pos);
        if (d >= wide) continue;
        const [x, z]: Vec2 = d > 1e-3 ? [(at[0] - c.pos[0]) / d, (at[1] - c.pos[1]) / d] : [1, 0];
        at = [c.pos[0] + x * wide, c.pos[1] + z * wide];
      }
      return land.hold(at, r, y);
    },
  };
}

/** How it moves: in the air at a height, climbing (it stands on top of whatever bears it), or walking
 * (no rock face is low enough to stand on). */
export type Gait = number | 'climbs' | 'walks';

const heightAt = (land: Land, gait: Gait, p: Vec2) =>
  gait === 'climbs' ? land.floor(...p) : gait === 'walks' ? undefined : gait;

const isFree = (land: Land, p: Vec2, r: number, gait: Gait) =>
  apart(land.hold(p, r, heightAt(land, gait, p)), p) < STILL;

/** Out of everything solid at once, or null when there is no room. */
function clear(land: Land, p: Vec2, r: number, gait: Gait): Vec2 | null {
  let at = p;
  for (let i = 0; i < TURNS; i++) {
    const next = land.hold(at, r, heightAt(land, gait, at));
    if (apart(next, at) < STILL) return next;
    at = next;
  }
  return null;
}

/** The nearest free ground, and rather down than up. It is picked from the same spots and by the same
 * measure wherever you are on the way there, so you never turn back half way. */
function wayOut(land: Land, from: Vec2, r: number, gait: Gait): Vec2 | null {
  const n = Math.ceil(LOOK / GRID);
  const [i0, j0] = [Math.round(from[0] / GRID), Math.round(from[1] / GRID)];
  const spots: { at: Vec2; cost: number }[] = [];
  for (let j = -n; j <= n; j++)
    for (let i = -n; i <= n; i++) {
      const at: Vec2 = [(i0 + i) * GRID, (j0 + j) * GRID];
      const d = apart(at, from);
      if (d <= LOOK) spots.push({ at, cost: d + 1.5 * land.floor(...at) });
    }
  spots.sort((a, b) => a.cost - b.cost);
  return spots.find(({ at }) => isFree(land, at, r, gait))?.at ?? null;
}

/** A push that sends you back is no way round: you would only come again. */
const back = (from: Vec2, to: Vec2, next: Vec2) =>
  apart(next, to) > STILL &&
  (next[0] - from[0]) * (to[0] - from[0]) + (next[1] - from[1]) * (to[1] - from[1]) <= 0;

/** One step from `from` toward `to` for something `r` wide. */
export function settle(land: Land, from: Vec2, to: Vec2, r: number, dt: number, gait: Gait): Vec2 {
  const room = apart(from, to) + SLIDE * dt;
  const next = clear(land, to, r, gait);
  let out = next;
  if (typeof gait === 'number') {
    // In the air it falls on, and slides once it is down: never shoved up onto what it fell past.
    if (next && apart(next, to) > STILL && land.floor(...next) > gait) return from;
  } else if (!isFree(land, from, r, gait)) out = wayOut(land, from, r, gait);
  else if (next && (apart(from, next) > room || back(from, to, next))) return from;
  if (out && out === next && apart(from, next) <= room) return next;
  if (!out) return from;
  const k = Math.min(1, (SLIDE * dt) / apart(from, out));
  return [from[0] + (out[0] - from[0]) * k, from[1] + (out[1] - from[1]) * k];
}
