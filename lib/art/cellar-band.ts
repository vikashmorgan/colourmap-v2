/**
 * What the band in the cellar plays (docs/specs/drive-jazz-bars.md): a slow swing in D minor, three times
 * round twelve bars. The recording and these notes come from the same score, so hands and breath are
 * always where the sound is. Each note: when it begins (s), how long, which one (MIDI).
 */

export const TUNE = {
  file: '/sounds/bars/cellar-band.mp3',
  loop: 86.4,
  lead: 0.5,
  beat: 0.6,
} as const;

type Note = readonly [at: number, long: number, note: number];
const SAX: readonly Note[] = [
  [0, 0.36, 69],
  [0.4, 0.2, 72],
  [0.6, 0.84, 74],
  [1.6, 0.2, 72],
  [1.8, 0.42, 69],
  [4, 0.2, 65],
  [4.2, 0.2, 67],
  [4.6, 0.2, 68],
  [4.8, 0.36, 69],
  [5.2, 0.2, 72],
  [5.4, 0.84, 74],
  [6.4, 0.2, 77],
  [6.6, 0.42, 74],
  [7.2, 1.32, 72],
  [9.6, 0.36, 70],
  [10, 0.2, 74],
  [10.2, 0.84, 77],
  [11.2, 0.2, 74],
  [11.4, 0.42, 70],
  [13.6, 0.2, 65],
  [13.8, 0.2, 67],
  [14.2, 0.2, 68],
  [14.4, 0.36, 69],
  [14.8, 0.2, 72],
  [15, 1.14, 74],
  [16.8, 0.2, 72],
  [17.2, 0.2, 69],
  [17.4, 0.36, 67],
  [18, 0.72, 65],
  [19.2, 0.36, 70],
  [19.6, 0.2, 74],
  [19.8, 0.54, 77],
  [20.4, 0.36, 76],
  [20.8, 0.2, 74],
  [21, 0.36, 70],
  [21.6, 0.36, 73],
  [22, 0.2, 70],
  [22.2, 0.54, 69],
  [22.8, 0.36, 67],
  [23.4, 0.36, 64],
  [24, 1.56, 62],
  [27.6, 0.2, 57],
  [28, 0.2, 60],
  [28.2, 0.2, 61],
  [28.6, 0.2, 64],
  [58.2, 0.2, 74],
  [58.6, 0.2, 77],
  [58.8, 0.9, 81],
  [60, 0.2, 79],
  [60.4, 0.2, 77],
  [60.6, 0.2, 74],
  [61, 0.2, 72],
  [61.2, 0.36, 74],
  [61.8, 0.2, 69],
  [62.2, 0.2, 72],
  [62.4, 0.2, 74],
  [62.8, 0.2, 72],
  [63, 0.2, 69],
  [63.4, 0.2, 68],
  [63.6, 0.72, 67],
  [65.4, 0.2, 65],
  [65.8, 0.2, 66],
  [66, 0.9, 69],
  [67.2, 0.2, 70],
  [67.6, 0.2, 74],
  [67.8, 0.2, 77],
  [68.2, 0.2, 79],
  [68.4, 1.02, 82],
  [70.2, 0.2, 79],
  [70.6, 0.2, 77],
  [70.8, 0.36, 74],
  [71.4, 0.36, 70],
  [72, 1.56, 69],
  [75.6, 0.2, 65],
  [76, 0.2, 67],
  [76.2, 0.2, 68],
  [76.6, 0.2, 69],
  [76.8, 0.36, 70],
  [77.2, 0.2, 74],
  [77.4, 0.54, 77],
  [78, 0.36, 76],
  [78.4, 0.2, 74],
  [78.6, 0.36, 70],
  [79.2, 0.36, 73],
  [79.6, 0.2, 70],
  [79.8, 0.54, 69],
  [80.4, 0.36, 67],
  [81, 0.36, 64],
  [81.6, 1.56, 62],
  [85.2, 0.2, 57],
  [85.6, 0.2, 60],
  [85.8, 0.2, 61],
  [86.2, 0.2, 64],
];
const STEEL: readonly Note[] = [
  [28.8, 0.9, 69],
  [30, 0.36, 72],
  [30.6, 1.08, 74],
  [32.4, 0.36, 72],
  [33, 0.36, 69],
  [33.6, 0.96, 65],
  [34.8, 1.08, 62],
  [38.4, 0.9, 70],
  [39.6, 0.36, 74],
  [40.2, 1.02, 74],
  [41.7, 0.36, 70],
  [42.3, 0.72, 67],
];
const ELECTRIC: readonly Note[] = [
  [43.6, 0.72, 74],
  [44.4, 0.2, 72],
  [44.8, 0.2, 69],
  [45, 0.54, 67],
  [46.2, 0.2, 65],
  [46.6, 0.2, 67],
  [46.8, 0.9, 69],
  [48, 0.36, 70],
  [48.4, 0.2, 74],
  [48.6, 1.08, 79],
  [49.8, 0.36, 76],
  [50.4, 0.36, 73],
  [51, 0.36, 70],
  [51.6, 0.84, 69],
  [52.8, 1.56, 74],
  [56.4, 0.2, 69],
  [56.8, 0.2, 67],
  [57, 0.36, 64],
];

/** The note that sounds now, and the last one before it. */
function sounding(part: readonly Note[], t: number): { note: Note | null; last: Note | null } {
  let last: Note | null = null;
  for (const n of part) {
    if (n[0] > t) break;
    last = n;
  }
  return { note: last && t < last[0] + last[1] ? last : null, last };
}
/** Which keys are down for a note: more of them the lower it is, as on the horn itself. */
const keysOf = (note: number) => {
  const down = 6 - ((((note - 58) % 12) + 12) % 12) * 0.5;
  return Array.from({ length: 6 }, (_, i) => (i < down ? 1 : 0));
};

export interface Hands {
  t: number;
  level: number;
  breath?: number;
  keys?: number[];
  fret?: number;
  strum?: number;
  lids?: number;
  /** How long a beat is (s), for their feet. */
  beat: number;
  /** The horn out of his mouth while the others play, 0 to 1. */
  rest?: number;
  /** The picking arm thrown up before a long note, 0 to 1. */
  swing?: number;
}
const smooth = (a: number, b: number, v: number) => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** How far he has taken the horn from his mouth: only in a long pause, and back in good time. */
function resting(t: number): number {
  const next = SAX.find((n) => n[0] > t)?.[0] ?? TUNE.loop;
  const { last } = sounding(SAX, t);
  if (!last || next - last[0] < 8) return 0;
  return smooth(0.8, 2.2, t - last[0] - last[1]) * smooth(0.5, 2, next - t);
}
/** His arm goes up before a note that will ring, and is down again on it. */
function throwing(part: readonly Note[], t: number): number {
  const next = part.find((n) => n[0] > t);
  if (!next || next[1] < 1.4) return 0;
  const to = next[0] - t;
  return smooth(0.55, 0.3, to) * smooth(0, 0.16, to);
}
const swell = (n: Note, t: number) => Math.min(1, (t - n[0]) / 0.06, (n[0] + n[1] - t) / 0.1);

/** Everybody at `t` seconds into the tune. */
export function bandAt(seconds: number): Record<'solace' | 'delta' | 'afro', Hands> {
  const t = ((seconds % TUNE.loop) + TUNE.loop) % TUNE.loop;
  const blows = sounding(SAX, t);
  const solo = blows.last && t - blows.last[0] < 3;
  const { beat } = TUNE;
  const beats = t / beat;
  const guitar = (part: readonly Note[], open: number): Hands => {
    const { note, last } = sounding(part, t);
    // Between his own notes he keeps time, softly, on the second and the fourth.
    const time = 0.5 * Math.sin(Math.PI * beats);
    if (!last || t - last[0] > 2.5)
      return { t: seconds, level: 0.2, fret: 5, strum: time, lids: 0.5, beat };
    const since = t - last[0];
    return {
      t: seconds,
      level: note ? 0.9 : 0.35,
      fret: Math.max(1, Math.min(14, last[2] - open)),
      strum: Math.exp(-since * 9) * 1.8 - 0.8 + 0.2 * time,
      lids: note ? 0.75 : 0.5,
      beat,
    };
  };
  return {
    solace: {
      t: seconds,
      level: blows.note ? 0.9 * Math.max(0, swell(blows.note, t)) : 0,
      breath: 0.5 + 0.4 * Math.cos((beats * Math.PI) / 4),
      keys: keysOf(blows.last?.[2] ?? 62),
      lids: solo ? 0.92 : 0.6,
      beat,
      rest: resting(t),
    },
    delta: guitar(STEEL, 62),
    afro: { ...guitar(ELECTRIC, 62), swing: throwing(ELECTRIC, t) },
  };
}
