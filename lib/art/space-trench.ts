/**
 * The trench run (round 10, asked 2026-12-21: "giant motherships … a trench run"): a deep channel
 * cut down the pirate dreadnought's spine, from amidships to the reactor vents at its stern. Down
 * in it the big guns can't see you; small wall guns can. At its end the vents: hits there in the
 * last stage of the mission do VENT_X times the damage.
 *
 * Plain numbers, no imports of the battle's values (lib/art/space.ts uses these).
 */

type V3 = [number, number, number];

/** The trench in shares of the hull's half length: from z0 (amidships) back to z1 (the vents). */
export const TRENCH = { z0: -0.05, z1: -0.9, half: 0.028, floor: 0.09, top: 0.16 };
/** The vents at the trench's end: how near a hit must land, and how much harder it bites. */
export const VENT_RADIUS = 60;
export const VENT_X = 3;
/** The wall guns: how many down each wall, their reach, bite and pace. */
export const TRENCH_GUNS = 6;
export const TRENCH_GUN_RANGE = 320;
export const TRENCH_GUN_DMG = 5;
export const TRENCH_GUN_COOL = 1.6;
/** Brushing a wall below its top: pushed back in, and this much hull. */
export const WALL_SCRAPE = 4;

interface Hull {
  pos: V3;
  yaw: number;
  half: number;
}

/** A point in the hull's frame: metres along (+ to the prow), across (+ to its left) and up. */
export function hullFrame(m: Hull, p: V3): { along: number; across: number; up: number } {
  const fx = Math.sin(m.yaw);
  const fz = Math.cos(m.yaw);
  const dx = p[0] - m.pos[0];
  const dz = p[2] - m.pos[2];
  return { along: dx * fx + dz * fz, across: dx * fz - dz * fx, up: p[1] - m.pos[1] };
}

/** A point from the hull's frame back to the world. */
export function fromHull(m: Hull, along: number, across: number, up: number): V3 {
  const fx = Math.sin(m.yaw);
  const fz = Math.cos(m.yaw);
  return [m.pos[0] + fx * along + fz * across, m.pos[1] + up, m.pos[2] + fz * along - fx * across];
}

/** Whether the trench's length covers this point (and it is between floor and a little above). */
function alongTrench(m: Hull, along: number): boolean {
  return along <= TRENCH.z0 * m.half && along >= TRENCH.z1 * m.half;
}

/** Inside the trench: between its walls, above its floor, below its top (plus a little air). */
export function inTrench(m: Hull, p: V3, air = 6): boolean {
  const f = hullFrame(m, p);
  return (
    alongTrench(m, f.along) &&
    Math.abs(f.across) < TRENCH.half * m.half &&
    f.up > TRENCH.floor * m.half - 2 &&
    f.up < TRENCH.top * m.half + air
  );
}

/**
 * Keeps a ship from slipping through a wall: below the walls' top and just past one, it is put
 * back inside. True when it scraped.
 */
export function wallScrape(m: Hull, p: V3): V3 | null {
  const f = hullFrame(m, p);
  const w = TRENCH.half * m.half;
  if (!alongTrench(m, f.along)) return null;
  if (f.up < TRENCH.floor * m.half || f.up > TRENCH.top * m.half) return null;
  const a = Math.abs(f.across);
  if (a < w - 2 || a > w + 10) return null;
  return fromHull(m, f.along, Math.sign(f.across) * (w - 3), f.up);
}

/** The vents at the trench's end, a little above its floor. */
export function ventOf(m: Hull): V3 {
  return fromHull(m, TRENCH.z1 * m.half + 20, 0, TRENCH.floor * m.half + 14);
}

/** Where the wall guns sit: along both walls' tops, evenly down the trench. */
export function trenchGuns(m: Hull): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < TRENCH_GUNS; i++) {
    const u = (i + 0.5) / TRENCH_GUNS;
    const along = (TRENCH.z0 + (TRENCH.z1 - TRENCH.z0) * u) * m.half;
    const side = i % 2 === 0 ? 1 : -1;
    out.push(fromHull(m, along, side * TRENCH.half * m.half, TRENCH.top * m.half + 3));
  }
  return out;
}
