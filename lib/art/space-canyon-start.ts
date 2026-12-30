/**
 * The little place at the start of the Canyon Race (docs/specs/drive-canyon-race.md, "The start"):
 * shops in orange light round the mine's shack, and the old racers' saloon. Asked 2026-12-28: "Small
 * shop orange light and cluster at start of race improve. Old racers Saloon", and yes to "worn helmets
 * on the wall, faded race posters, bikes parked outside, and retired racers watching you line up".
 * Where each stands and who is there. Pure; the looks are components/space/canyon-start.ts.
 */

import {
  besideCanyon,
  CANYON_START,
  canyonAt,
  canyonEdge,
  canyonProfile,
  type Mood,
  type Side,
  type Watcher,
} from './space-canyon-land';

/** The saloon: just before the shack, where everybody lines up. */
export const SALOON = {
  s: CANYON_START + 87,
  side: 1 as Side,
  out: 13,
  /** How far it reaches back and ahead along the way, how high its porch is, and its deck over that. */
  long: 47,
  floor: 0.6,
  /** It stands this much over the yard, so you see its bar from the way. */
  lift: 2.6,
  up: 8.4,
};

/** The round houses beside it, toward the grid. */
export const ROUNDS = { s: CANYON_START + 25, side: 1 as Side, out: 12.5 };

export interface Shop {
  s: number;
  side: Side;
  /** Metres from where a racer can still ride to its counter. */
  out: number;
  wide: number;
  /** In Russian: parts, petrol, soup, tins, lamps, tea, repairs, radio. */
  sign: string;
  /** A water tank on stilts over a van, a small round tower, or an old van or truck; else a hut. */
  kind?: 'tank' | 'round' | 'van' | 'truck';
  seed: number;
}
export const SHOPS: Shop[] = [
  { s: CANYON_START + 55, side: 1, out: 12, wide: 14, sign: 'ДЕТАЛИ', kind: 'round', seed: 5 },
  { s: CANYON_START + 119, side: 1, out: 7, wide: 8, sign: 'БЕНЗИН', seed: 6 },
  { s: CANYON_START + 23, side: -1, out: 9.5, wide: 9, sign: 'СУП', kind: 'van', seed: 7 },
  { s: CANYON_START + 36, side: -1, out: 11, wide: 8, sign: 'БАНКИ', seed: 8 },
  { s: CANYON_START + 54, side: -1, out: 10, wide: 9, sign: 'ЛАМПЫ', kind: 'truck', seed: 10 },
  { s: CANYON_START + 72, side: -1, out: 13, wide: 15, sign: 'ЧАЙ', kind: 'tank', seed: 11 },
  { s: CANYON_START + 89, side: -1, out: 9, wide: 9, sign: 'РЕМОНТ', seed: 12 },
  { s: CANYON_START + 105, side: -1, out: 9, wide: 10, sign: 'РАДИО', seed: 9 },
];
/** The lookout on its rock, past the last shop. */
export const LOOKOUT = { s: CANYON_START + 122, side: -1 as Side, out: 12 };
export const shopOff = (p: { s: number; side: Side; out: number }) =>
  p.side * (canyonEdge(p.s) + p.out);

/** The bikes left outside: along the way, metres out from where one can ride, and their old paint. */
export const PARKED: { s: number; side: Side; out: number; colour: string; turn: number }[] = [
  [71, 1, 3.6, '#8c2f22', 0.5],
  [66.5, 1, 3.4, '#c08a3a', 0.42],
  [75.5, 1, 3.7, '#4d5a50', 0.55],
  [98, 1, 3.4, '#b9a888', 0.45],
  [102.5, 1, 3.6, '#3a2c28', 0.6],
  [29.5, -1, 3.2, '#8c5a2a', -0.3],
  [82, -1, 3.2, '#6e2a20', -0.4],
].map(([d, side, out, colour, turn]) => ({
  s: CANYON_START + (d as number),
  side: side as Side,
  out: out as number,
  colour: colour as string,
  turn: turn as number,
}));

/** The retired racers and the shops' people: on the saloon's porch and its balcony, and about. */
export const REGULARS: Watcher[] = (() => {
  const base = canyonProfile(SALOON.s, 0);
  const out: Watcher[] = [];
  const stand = (s: number, side: Side, off: number, y: number, mood: Mood, i: number) => {
    const [x, z] = besideCanyon(s, side * off);
    out.push({
      at: [x, y, z],
      // Toward the riders lining up.
      yaw: canyonAt(s).yaw - (side * Math.PI) / 2 - side * 0.45 + 0.5 * Math.sin(i * 2.7),
      mood,
      armed: false,
      look: (i * 0.377) % 1,
      beat: (i * 0.618) % 1,
    });
  };
  const front = canyonEdge(SALOON.s) + SALOON.out;
  const porch = base + 1 + SALOON.lift + SALOON.floor;
  const moods: Mood[] = ['lean', 'wave', 'lean', 'cheer', 'lean', 'wave'];
  // Down on the porch and by the sofa, and up on the deck over the bar.
  [-18, -14.5, -7.6, -3.4, 1.2, 5].forEach((z, i) => {
    stand(SALOON.s + z, 1, front - 3.6, porch, moods[i], i);
  });
  [-8.6, -4.6, 0.8, 5.6, 10.4, 16].forEach((z, i) => {
    stand(SALOON.s + z, 1, front + 1.4, porch + SALOON.up, moods[5 - i], 9 + i);
  });
  SHOPS.forEach((p, i) => {
    const off = canyonEdge(p.s) + p.out - (p.kind ? 7.5 : 5);
    stand(
      p.s + 2.6,
      p.side,
      off,
      canyonProfile(p.s + 2.6, p.side * off),
      i % 3 ? 'lean' : 'wave',
      20 + i,
    );
  });
  return out;
})();
