/**
 * Drive: Fiji under the sea (docs/specs/drive-fiji.md, step 3, "Aquarium tunnel and Atlantis").
 * Past the third jump the road sinks under the water (four -30 m bumps from 6380 m in
 * lib/art/tracks/fiji.json, a flat floor about 2 km long since 2026-12-06: "make underwater
 * tunnels much longer"), in a glass tube. Round it: schools of fish, a few
 * sharks gliding wide, and the domes of Atlantis on the sea floor, lit from inside. Pure: where
 * things are; components/drive/fiji-sea-view.ts draws them.
 */

import { deckGap } from './fiji-islands';
import { LAP } from './fiji-volcano';
import { FIJI_SEA, heightAt, pointAt, type Track } from './track';

/** The tube: its roof's height over the road (m), the glowing ribs' spacing (m), and how far the
 * roof may stand out of the water where the tube begins (m: the entry arch). */
export const TUBE = { H: 9, RIB: 12, OUT: 3 };

/** The sea floor (m, the same datum as the road): 34 m under the surface. */
export const SEA_FLOOR = FIJI_SEA - 34;

/** The deep (2026-12-06: "make it go deeper, all the way to deeper parts of the ocean where it gets
 * darker"): mid-tunnel the road plunges another DROP m (a bump in lib/art/tracks/fiji.json, at AT,
 * HALF m either side) into a trench whose floor falls FLOOR times as far. DARK: from how deep (m
 * under the surface) the light starts to go, and by how deep it is all but black. */
export const TRENCH = { AT: 7355, HALF: 820, DROP: 55, FLOOR: 1.3, DARK: [22, 62] as const };

/** How far the trench has dropped at lap position s (m, 0 outside it). */
export function trenchDrop(s: number): number {
  const x = ((((s % LAP) + LAP) % LAP) - TRENCH.AT) / TRENCH.HALF;
  return Math.abs(x) >= 1 ? 0 : (TRENCH.DROP * (1 + Math.cos(Math.PI * x))) / 2;
}

/** The sea floor's height at s (m): level, but for the trench. */
export function floorAt(s: number): number {
  return SEA_FLOOR - TRENCH.FLOOR * trenchDrop(s);
}

/** How dark the deep is, `depth` m under the surface: 0 in the light, 1 in the black. */
export function darkAt(depth: number): number {
  const [a, b] = TRENCH.DARK;
  const k = Math.min(1, Math.max(0, (depth - a) / (b - a)));
  return k * k * (3 - 2 * k);
}

/** A creature of light in the dark (2026-12-06: "underwater jellyfish or animals made of
 * phosphorescent light in the darkness"): where (s along, u across, depth m under the surface),
 * which kind, its hue (0–1) and size (m). */
export interface Glow {
  s: number;
  u: number;
  depth: number;
  kind: 'jelly' | 'string' | 'spark';
  hue: number;
  size: number;
}

/** A small hash, 0–1, the same everywhere. */
function h01(a: number, b: number): number {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** How far creatures keep from the tube's side (m past the road's half) and from its roof (m). */
export const GLOW_CLEAR = { SIDE: 8, ROOF: 4 };

/** The creatures, through the dark part of the trench: on both sides of the tube and over it, more
 * the deeper it goes. The road is `roadZ(s)` m high there. */
export function glowsFor(roadZ: (s: number) => number, half: number): Glow[] {
  const out: Glow[] = [];
  const kinds: Glow['kind'][] = ['jelly', 'jelly', 'string', 'spark'];
  for (let s = TRENCH.AT - TRENCH.HALF; s <= TRENCH.AT + TRENCH.HALF; s += 9) {
    const i = Math.round(s);
    const road = FIJI_SEA - roadZ(s);
    if (darkAt(road) < 0.2 || h01(i, 1) > 0.25 + 0.6 * darkAt(road)) continue;
    const kind = kinds[Math.floor(h01(i, 2) * kinds.length)];
    const side = h01(i, 3) < 0.5 ? -1 : 1;
    const over = h01(i, 4) < 0.25;
    const u = over
      ? (h01(i, 5) - 0.5) * half * 1.6
      : side * (half + GLOW_CLEAR.SIDE + h01(i, 5) * 55);
    // Over the tube: above its roof; aside: anywhere from near the floor to well up.
    const top = road - TUBE.H - GLOW_CLEAR.ROOF;
    const depth = over
      ? Math.max(8, top - h01(i, 6) * 18)
      : Math.min(FIJI_SEA - floorAt(s) - 4, Math.max(8, road - 10 + (h01(i, 6) - 0.5) * 40));
    out.push({
      s,
      u,
      depth,
      kind,
      hue: [0.5, 0.55, 0.82, 0.92, 0.33][Math.floor(h01(i, 7) * 5)],
      size: kind === 'jelly' ? 1.2 + h01(i, 8) * 2.6 : 0.6 + h01(i, 8) * 1.2,
    });
  }
  return out;
}

/** The stretch of each lap where the sea life is (m along it), round the road's time under water. */
export const DEEP = { FROM: 5700, TO: 8750, LAP };

/** How deep the road's middle is under the surface at s (m; negative: above it). */
export function roadDepth(track: Track, s: number): number {
  return FIJI_SEA - heightAt(track, Math.max(0, s), 0);
}

/** Whether the tube covers the road where it is `depth` m under the surface. */
export function tubeOn(depth: number): boolean {
  return depth > TUBE.H - TUBE.OUT;
}

/** Where s sits in its lap's deep stretch (m from DEEP.FROM), or null outside it (with `pad` m to
 * spare either side). */
export function inDeep(s: number, pad = 0): number | null {
  const x = (((s - DEEP.FROM) % DEEP.LAP) + DEEP.LAP) % DEEP.LAP;
  if (x <= DEEP.TO - DEEP.FROM + pad) return x;
  if (x >= DEEP.LAP - pad) return x - DEEP.LAP;
  return null;
}

/** One dome of Atlantis: where along and across the road, its radius (m). */
export interface Dome {
  s: number;
  u: number;
  r: number;
}

/** The domes, along the first lap's deep stretch, alternating sides, set well back. */
export const DOMES: readonly Dome[] = [
  { s: 5860, u: -95, r: 26 },
  { s: 6000, u: 120, r: 34 },
  { s: 6150, u: -150, r: 40 },
  { s: 6300, u: 85, r: 22 },
  { s: 6420, u: -80, r: 20 },
  { s: 6560, u: 140, r: 30 },
  { s: 6800, u: -110, r: 32 },
  { s: 7050, u: 95, r: 24 },
  { s: 7320, u: -140, r: 44 },
  { s: 7600, u: 125, r: 36 },
  { s: 7880, u: -90, r: 22 },
  { s: 8150, u: 105, r: 28 },
];

/** A school of fish: its centre (s, u along and across, its depth under the surface), how wide it
 * circles (m), how many, how fast (m/s), and its colour (0–1, the view's palette). Sharks are
 * schools of a few, circling wide and slow. */
export interface School {
  s: number;
  u: number;
  depth: number;
  r: number;
  n: number;
  speed: number;
  hue: number;
  shark?: boolean;
}

export const SCHOOLS: readonly School[] = [
  { s: 5930, u: 38, depth: 9, r: 8, n: 36, speed: 4, hue: 0.1 },
  { s: 6040, u: -40, depth: 14, r: 10, n: 44, speed: 5, hue: 0.55 },
  { s: 6130, u: 42, depth: 18, r: 12, n: 50, speed: 4.5, hue: 0.8 },
  { s: 6230, u: -39, depth: 22, r: 9, n: 40, speed: 6, hue: 0.3 },
  { s: 6330, u: 37, depth: 16, r: 7, n: 30, speed: 5, hue: 0.95 },
  { s: 6470, u: -40, depth: 12, r: 10, n: 40, speed: 4, hue: 0.62 },
  { s: 6100, u: -70, depth: 20, r: 26, n: 2, speed: 7, hue: 0, shark: true },
  { s: 6380, u: 64, depth: 18, r: 24, n: 2, speed: 6, hue: 0, shark: true },
  // The tunnel's longer floor (2026-12-06).
  { s: 6700, u: 40, depth: 14, r: 9, n: 40, speed: 5, hue: 0.45 },
  { s: 6950, u: -38, depth: 18, r: 11, n: 46, speed: 4.5, hue: 0.15 },
  { s: 7200, u: 41, depth: 20, r: 10, n: 44, speed: 5.5, hue: 0.7 },
  { s: 7450, u: -42, depth: 16, r: 12, n: 50, speed: 4, hue: 0.9 },
  { s: 7700, u: 39, depth: 22, r: 8, n: 34, speed: 6, hue: 0.25 },
  { s: 7950, u: -40, depth: 15, r: 10, n: 40, speed: 5, hue: 0.58 },
  { s: 8200, u: 38, depth: 12, r: 9, n: 38, speed: 4.5, hue: 0.05 },
  { s: 7100, u: 72, depth: 20, r: 28, n: 2, speed: 7, hue: 0, shark: true },
  { s: 7900, u: -66, depth: 19, r: 25, n: 3, speed: 6, hue: 0, shark: true },
];

/** The most a fish strays from its school's circle (m): across, and up or down. */
export const STRAY = { OUT: 2.5, UP: 2 };

/** Where fish i of a school is at time t: its offset from the school's centre (game-plane x, y and
 * height, m) and its heading (rad). Each swims round the circle at the school's pace, spread
 * along it, weaving a little. */
export function fishAt(
  school: School,
  i: number,
  t: number,
): { dx: number; dy: number; dz: number; h: number } {
  const k = i / school.n;
  const w = school.speed / school.r;
  const a = t * w + k * Math.PI * 2 * (school.shark ? 1 : 0.6) + Math.sin(i * 12.9898) * 0.4;
  const rr = school.r + Math.sin(t * 0.9 + i * 1.7) * STRAY.OUT * (school.shark ? 0.3 : 1);
  const dz = Math.sin(t * 0.7 + i * 2.3) * STRAY.UP * (school.shark ? 0.5 : 1);
  return { dx: Math.cos(a) * rr, dy: Math.sin(a) * rr, dz, h: a + Math.PI / 2 };
}

/** A school's or dome's centre in the game plane for lap `lap` (m), and its height. */
export function placeAt(
  track: Track,
  lap: number,
  s: number,
  u: number,
  z: number,
): { x: number; y: number; z: number } {
  const p = pointAt(track, s + lap * DEEP.LAP, u);
  return { x: p.x, y: p.y, z };
}

/** How near a centre at (s, u) in lap `lap` comes to the road's deck anywhere along that lap's
 * deep stretch (m). The road's bends don't repeat lap to lap (only its rises do), so the view
 * checks each lap and leaves out what would come too near. */
export function clearOfDeck(track: Track, lap: number, s: number, u: number): number {
  const o = lap * DEEP.LAP;
  const p = pointAt(track, s + o, u);
  return deckGap(track, p.x, p.y, DEEP.FROM - 400 + o, DEEP.TO + 400 + o);
}
