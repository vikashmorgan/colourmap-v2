/**
 * The fallen ring (docs/specs/drive-space.md, "Round 30: one world"): the wreck of a colossal
 * copper ring ship, standing half sunk in the empty dunes north of the fight. It is the one thing
 * you see from everywhere over Mars, it frames the moon, and you can fly through it.
 */

import type { MarsSolid } from './mars-city';

/** Its middle, its radius and how thick its band is (m), how high its middle stands, and the way
 * its axis faces (about up): straight at the middle of the fight. */
export const FALLEN_RING = { x: -1110, z: 3420, r: 560, thick: 46, y: 300, yaw: -0.314 };

/** The gap where it broke, as angles round the ring (0 east, a quarter turn up). */
export const RING_GAP: [number, number] = [0.62, 1.02];

/**
 * The orange moon behind it: its middle in the world and its radius (m). From the dunes south-east of
 * the ring, where you ride and fight, it hangs whole inside the band, clear of both its arms.
 */
export const MARS_MOON = { at: [-3400, 920, 7400] as [number, number, number], r: 1080 };

/** A place on the ring at angle `a`, `out` from its middle line, in the world (floor at 0). */
export function onRing(a: number, out = 0): [number, number, number] {
  const f = FALLEN_RING;
  const q = Math.cos(a) * (f.r + out);
  return [f.x + q * Math.cos(f.yaw), f.y + Math.sin(a) * (f.r + out), f.z - q * Math.sin(f.yaw)];
}

/** Whether angle `a` falls in the gap. */
export function inGap(a: number): boolean {
  const t = Math.PI * 2;
  const u = ((a % t) + t) % t;
  return u > RING_GAP[0] && u < RING_GAP[1];
}

/** A row of balls along the band, where it stands clear of the sand. */
export function ringSolids(ground: number): MarsSolid[] {
  const out: MarsSolid[] = [];
  const n = 96;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const [x, y, z] = onRing(a);
    if (inGap(a) || y < -FALLEN_RING.thick) continue;
    out.push({ kind: 'ball', pos: [x, ground + y, z], r: FALLEN_RING.thick, tag: 'ring' });
  }
  return out;
}
