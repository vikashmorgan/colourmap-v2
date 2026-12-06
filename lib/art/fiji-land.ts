/**
 * Drive: Fiji's land road (docs/specs/drive-fiji.md, "Beach, jungle and the volcano"). On the island
 * the glass gives way to ground (2026-12-06: "an earthly road for when you are on the island",
 * "some parts of the road made of sand, some parts of earth, with a jungle part"): a sand beach
 * out of the tunnel, packed earth, the jungle's dark leaf-strewn earth, and sand again down to the
 * lava jump. Pure: where each surface is, and its colours; components/drive/track-view.ts draws a
 * whole chunk solid when it lies on land, so each stretch begins and ends on a chunk's edge.
 */

import { LAP, lapX } from './fiji-volcano';

export type FijiSurface = 'sand' | 'earth' | 'jungle';

/** The chunk the road is drawn in (m): track-view.ts CHUNK. */
export const LAND_CHUNK = 120;

/** The land stretches of each lap (lap m), in order. */
export const SURFACES: readonly { from: number; to: number; kind: FijiSurface }[] = [
  { from: 8640, to: 8880, kind: 'sand' },
  { from: 8880, to: 9480, kind: 'earth' },
  { from: 9480, to: 10440, kind: 'jungle' },
  { from: 10440, to: 10920, kind: 'sand' },
];

/** The surface at s, or null where the road is glass. */
export function surfaceAt(s: number): FijiSurface | null {
  const x = lapX(s);
  for (const z of SURFACES) if (x >= z.from && x < z.to) return z.kind;
  return null;
}

/** Whether the chunk from s0 is drawn as solid ground. */
export function landChunk(s0: number): boolean {
  return surfaceAt(s0 + LAND_CHUNK / 2) !== null;
}

/** Each surface's colour (linear RGB): its road, worn where the wheels run, and its verge. */
export const SURFACE_COLOUR: Record<FijiSurface, { road: [number, number, number]; worn: number }> =
  {
    sand: { road: [1, 0.92, 0.72], worn: 0.12 },
    earth: { road: [0.66, 0.45, 0.28], worn: 0.3 },
    jungle: { road: [0.46, 0.31, 0.18], worn: 0.25 },
  };

/** How far (m) one land surface's colour blends into the next. */
export const BLEND = 40;

/** The road's colour at s, u (sRGB-ish 0–1 before the view's gamma), `n` a 0–1 noise: the surface,
 * blended into its neighbour near a boundary, darker in the wheel ruts. Null on glass. */
export function landColour(s: number, u: number, n: number): [number, number, number] | null {
  const here = surfaceAt(s);
  if (!here) return null;
  const x = lapX(s);
  const i = SURFACES.findIndex((z) => x >= z.from && x < z.to);
  let col = SURFACE_COLOUR[here].road;
  const z = SURFACES[i];
  const next = SURFACES[i + 1];
  if (next && next.from === z.to && z.to - x < BLEND) {
    const k = 0.5 * (1 - (z.to - x) / BLEND);
    col = mix(col, SURFACE_COLOUR[next.kind].road, k);
  }
  const prev = SURFACES[i - 1];
  if (prev && prev.to === z.from && x - z.from < BLEND) {
    const k = 0.5 * (1 - (x - z.from) / BLEND);
    col = mix(col, SURFACE_COLOUR[prev.kind].road, k);
  }
  const rut = Math.max(
    Math.exp(-(((Math.abs(u) - 3.4) / 1) ** 2)),
    Math.exp(-(((Math.abs(u) - 8.4) / 1) ** 2)),
  );
  const worn = 1 - SURFACE_COLOUR[here].worn * rut;
  const grain = 0.88 + 0.24 * n;
  return col.map((v) => v * worn * grain) as [number, number, number];
}

const mix = (a: [number, number, number], b: [number, number, number], k: number) =>
  a.map((v, j) => v + (b[j] - v) * k) as [number, number, number];

/** The lap is a whole number of chunks, so the land stretches start on a chunk's edge every lap. */
export const LAP_IN_CHUNKS = LAP / LAND_CHUNK;
