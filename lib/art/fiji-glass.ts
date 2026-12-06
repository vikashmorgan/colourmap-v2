/**
 * Drive: Fiji's glass road in three designs (2026-12-06: "improve the blue track's esthetic;
 * potentially three different versions of the blue track, one more futuristic with light trails on
 * the side … place different track designs in different blue track segments").
 *
 * - lagoon: the first, pale aqua glass with the water's shimmer in it, warm glowing lines.
 * - neon: futuristic: deep indigo glass, cyan edges and magenta dashes, and light trails racing
 *   along both sides (components/drive/track-view.ts draws them).
 * - pearl: mother-of-pearl: milky glass with soft iridescent bands, gold lines.
 *
 * Pure: which design each stretch is, and its colours (sRGB-ish 0–1, the view applies gamma).
 */

import { LAND_CHUNK } from './fiji-land';
import { lapX } from './fiji-volcano';

export type GlassStyle = 'lagoon' | 'neon' | 'pearl';

/** The designs along each lap (lap m, on chunk edges); lagoon everywhere else. */
export const GLASS_STYLES: readonly { from: number; to: number; style: GlassStyle }[] = [
  { from: 1800, to: 3960, style: 'neon' },
  { from: 3960, to: 5640, style: 'pearl' },
  { from: 10920, to: 11280, style: 'neon' },
];

/** The design at s. */
export function glassStyleAt(s: number): GlassStyle {
  const x = lapX(s);
  for (const z of GLASS_STYLES) if (x >= z.from && x < z.to) return z.style;
  return 'lagoon';
}

/** The design a chunk from s0 is drawn in. */
export function glassChunkStyle(s0: number): GlassStyle {
  return glassStyleAt(s0 + LAND_CHUNK / 2);
}

type C3 = [number, number, number];

/** Each design's lines (linear, over 1 to bloom): the edge lines and the dashes; and whether light
 * trails run along its sides. */
export const GLASS_LINES: Record<GlassStyle, { edge: C3; dash: C3; trails: boolean }> = {
  lagoon: { edge: [1.7, 1.35, 0.9], dash: [0.9, 1.25, 1.3], trails: false },
  neon: { edge: [0.35, 1.6, 2.4], dash: [2.1, 0.35, 1.6], trails: true },
  pearl: { edge: [1.9, 1.45, 0.7], dash: [1.5, 1.05, 1.35], trails: false },
};

/** The light trails: their length of repeat (m), speed (m/s) and colours (linear, to bloom). */
export const TRAILS = {
  EVERY: 24,
  SPEED: 70,
  CYAN: [0.4, 1.9, 2.8] as C3,
  PINK: [2.6, 0.5, 2.0] as C3,
};

/** The road's colour at s, u in design `style`: `lane` the main road's half (m), `shimmer` and `n`
 * 0–1 noises. The aprons past the lane stay a warm glass in every design, so the road reads. */
export function glassColour(
  style: GlassStyle,
  s: number,
  u: number,
  lane: number,
  shimmer: number,
  n: number,
): C3 {
  const apron = Math.abs(u) > lane;
  if (style === 'neon') {
    if (apron) return [0.28 + 0.03 * n, 0.2 + 0.03 * n, 0.45 + 0.04 * n];
    // Deep indigo, a faint scan of lighter bands every 8 m.
    const scan = Math.max(0, Math.cos((s / 8) * Math.PI * 2)) ** 8;
    return [
      0.1 + 0.04 * shimmer + 0.05 * scan,
      0.16 + 0.05 * shimmer + 0.08 * scan,
      0.42 + 0.06 * shimmer + 0.1 * scan,
    ];
  }
  if (style === 'pearl') {
    if (apron) return [0.95 + 0.03 * n, 0.88 + 0.03 * n, 0.82 + 0.03 * n];
    // Milky white, washed through with pink, aqua and lilac bands that drift across.
    const a = s / 15 + u / 7;
    const k = 0.2;
    return [
      0.86 + k * Math.sin(a) + 0.03 * shimmer,
      0.86 + k * Math.sin(a + 2.1) + 0.03 * shimmer,
      0.9 + k * Math.sin(a + 4.2) + 0.03 * shimmer,
    ];
  }
  if (apron) return [0.9 + 0.04 * n, 0.8 + 0.04 * n, 0.68 + 0.03 * n];
  return [0.5 + 0.06 * shimmer, 0.86 + 0.05 * shimmer, 0.9 + 0.04 * shimmer];
}
