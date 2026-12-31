/**
 * The frames that hold the old mine up (docs/specs/drive-canyon-race.md, "Held together"): where each
 * stands along the cave, what it is made of, and how orderly the lamps and tubes hang there. Asked
 * 2026-12-28: "wooden or metallic structures that hold the cave together, the mines together, like
 * you have in actual mines"; the lights "can be loose at some point, but it's cool to have a bit of
 * structure". Pure data; the looks are components/space/canyon-frames.ts.
 */

import { CAVE, EXIT, SKYLIGHTS } from './space-canyon-land';

export type FrameKind = 'steel' | 'timber';
export interface MineFrame {
  s: number;
  kind: FrameKind;
  /** Metres its left foot stands ahead of its right one: none is straight across. */
  skew: number;
  /** Its middle has come down and hangs. */
  broken: boolean;
}
export interface FrameRun {
  kind: FrameKind;
  from: number;
  to: number;
  every: number;
}

/** Steel where you come in and through the two tunnels, timber after them, a few old timbers in the
 * working mine, and steel again on the way out. The yellow hall has none. */
export const FRAME_RUNS: FrameRun[] = [
  { kind: 'steel', from: CAVE.from + 26, to: 4332, every: 15 },
  { kind: 'timber', from: 4346, to: 4438, every: 11.5 },
  { kind: 'timber', from: 4500, to: 4720, every: 44 },
  { kind: 'steel', from: 5122, to: EXIT.from - 8, every: 16 },
];

const runOf = (s: number) => FRAME_RUNS.find((r) => s >= r.from - 0.5 && s <= r.to + 0.5);

export const FRAMES: MineFrame[] = FRAME_RUNS.flatMap((r, k) =>
  Array.from({ length: Math.floor((r.to - r.from) / r.every + 1e-6) + 1 }, (_, i): MineFrame => {
    const s = r.from + i * r.every;
    return {
      s,
      kind: r.kind,
      skew: (i % 2 ? 1 : -1) * (1 + ((i * 7 + k * 3) % 4) * 0.5),
      broken: (k === 1 && i === 7) || (k === 2 && i === 2),
    };
  }),
);

/** The frame that comes next in the same row close by, for what runs from one to the other. */
export function nextFrame(i: number): MineFrame | null {
  const [a, b] = [FRAMES[i], FRAMES[i + 1]];
  return b && b.s - a.s < 20 && runOf(a.s) === runOf(b.s) ? b : null;
}

const smooth = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** Where frames stand close enough to keep everything in line: steel and timber as one, then the way
 * out. */
const ORDERLY = [
  { from: FRAME_RUNS[0].from, to: FRAME_RUNS[1].to },
  { from: FRAME_RUNS[3].from, to: FRAME_RUNS[3].to },
];

/** How orderly lamps and tubes hang at a place: 1 clamped to the frames, 0 loose. */
export const orderAt = (s: number): number =>
  Math.max(
    ...ORDERLY.map((r) => smooth(r.from - 34, r.from - 8, s) * smooth(r.to + 12, r.to - 26, s)),
  );

/** Whether a place lies under a hole in the roof, where nothing may shut out the sun. */
export const underSky = (s: number, off: number) =>
  SKYLIGHTS.some((h) => Math.hypot(h.s - s, h.off - off) < h.r + 6);
