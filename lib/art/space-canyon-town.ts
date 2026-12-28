/**
 * The town in the canyon (docs/specs/drive-canyon-race.md, "Where people live"): which home stands
 * where in the yards of `TOWN`, how high its terraces are, and who stands on them. Asked 2026-12-28:
 * "dark metal domes with terraces in some part of the canyon, like a zone of inhabitation, and
 * buildings inspired by the images I gave you". The looks are components/space/canyon-town.ts.
 * Heights over the dirt; pure data.
 */

import {
  besideCanyon,
  canyonAt,
  canyonEdge,
  canyonProfile,
  type Mood,
  type Side,
  type Watcher,
} from './space-canyon-land';

/** A round house of terraces under a dome; a block of old machinery people moved into; a half dome
 * out of the cliff; a thin tower with saucers. */
export type HomeKind = 'terraces' | 'works' | 'cliff' | 'spire';
export interface Home {
  kind: HomeKind;
  s: number;
  side: Side;
  /** Metres from where a racer can still ride to its nearest wall; for a cliff home, how high it
   * hangs over the dirt. */
  out: number;
  /** Half its width. */
  r: number;
  seed: number;
}

export const HOMES: Home[] = [
  // The first yards, one across from the other.
  { kind: 'spire', s: 1128, side: 1, out: 16, r: 6, seed: 3 },
  { kind: 'terraces', s: 1160, side: 1, out: 4, r: 24, seed: 11 },
  { kind: 'works', s: 1207, side: 1, out: 8, r: 20, seed: 12 },
  { kind: 'terraces', s: 1254, side: 1, out: 6, r: 20, seed: 13 },
  { kind: 'cliff', s: 1183, side: 1, out: 44, r: 13, seed: 14 },
  { kind: 'cliff', s: 1232, side: 1, out: 58, r: 11, seed: 15 },
  { kind: 'works', s: 1140, side: -1, out: 9, r: 17, seed: 21 },
  { kind: 'terraces', s: 1190, side: -1, out: 4, r: 26, seed: 22 },
  { kind: 'spire', s: 1222, side: -1, out: 20, r: 7, seed: 4 },
  { kind: 'terraces', s: 1252, side: -1, out: 8, r: 18, seed: 23 },
  { kind: 'cliff', s: 1163, side: -1, out: 50, r: 12, seed: 24 },
  { kind: 'cliff', s: 1224, side: -1, out: 40, r: 13, seed: 25 },
  // Past the bridge, the long yard across from the high road.
  { kind: 'terraces', s: 1428, side: 1, out: 5, r: 22, seed: 31 },
  { kind: 'spire', s: 1456, side: 1, out: 22, r: 6, seed: 5 },
  { kind: 'terraces', s: 1490, side: 1, out: 4, r: 28, seed: 32 },
  { kind: 'works', s: 1545, side: 1, out: 7, r: 22, seed: 33 },
  { kind: 'terraces', s: 1600, side: 1, out: 6, r: 21, seed: 34 },
  { kind: 'cliff', s: 1452, side: 1, out: 46, r: 13, seed: 35 },
  { kind: 'cliff', s: 1520, side: 1, out: 60, r: 12, seed: 36 },
  { kind: 'cliff', s: 1575, side: 1, out: 42, r: 14, seed: 37 },
];

/** How far from the loop's middle a home on the ground stands. */
export const homeOff = (h: Home) => h.side * (canyonEdge(h.s) + h.out + h.r * 1.12);

/** The decks of a house of terraces: how far they reach and how high they lie, the lowest first. */
export const decksOf = (r: number): { r: number; y: number }[] =>
  [1, 0.8, 0.6].map((k, i) => ({ r: r * (k + 0.1), y: 1.5 + r * 0.34 * (i + 1) }));

const hash = (i: number, j: number) => {
  const v = Math.sin(i * 91.7 + j * 47.3) * 43758.5453;
  return v - Math.floor(v);
};

/** The people of the town, on their terraces, without rifles. */
export const TOWNSFOLK: Watcher[] = HOMES.filter((h) => h.kind === 'terraces').flatMap((h) => {
  const [x, z] = besideCanyon(h.s, homeOff(h));
  const ground = canyonProfile(h.s, homeOff(h));
  // Toward the way.
  const face = canyonAt(h.s).yaw - (h.side * Math.PI) / 2;
  return decksOf(h.r).flatMap((d, i) =>
    Array.from({ length: 2 - (i % 2) }, (_, k): Watcher => {
      const roll = hash(h.seed, i * 3 + k);
      const a = face + (k ? 1 : -1) * (0.25 + 0.75 * hash(h.seed + 5, i + k));
      const out = d.r - 1.3;
      const mood: Mood = roll < 0.4 ? 'wave' : roll < 0.7 ? 'cheer' : 'lean';
      return {
        at: [x + Math.sin(a) * out, ground + d.y, z + Math.cos(a) * out],
        yaw: a,
        mood,
        armed: false,
        look: hash(h.seed, 40 + i + k),
        beat: hash(h.seed, 60 + i + k),
      };
    }),
  );
});
