/**
 * The other lines of the two Mars races (docs/specs/drive-canyon-race.md, "Several lines"): old pipes
 * you ride along the top of and high roads of planks. Each comes up out of the sand, runs beside the
 * way or over it, and ends in the air. Asked 2026-12-28: "SSX games for ride feeling, flow", "tracks
 * and lines and side options". They are ground for whoever is on top of them and nothing for whoever
 * rides under or beside. Pure.
 */

/** `ship` is a road through a piece of the broken mothership (space-canyon-ship.ts). */
export type DeckKind = 'pipe' | 'road' | 'ship';
export interface Deck {
  id: string;
  kind: DeckKind;
  /** Where along the loop it comes out of the sand and where it ends. */
  from: number;
  to: number;
  /** Metres beside the loop's middle (+ is its left) at its start and its end. */
  off: [number, number];
  /** How high over the sand it gets (m). */
  high: number;
  /** How far it comes down again before its end (m), and how far it swings from side to side. */
  fall?: number;
  sway?: number;
  /** The side whose wall you can ride right up: the outside of its bend (+1 left, -1 right). */
  wall?: 1 | -1;
}
/** What a deck needs to know of its track. */
export interface DeckLand {
  length: number;
  on(x: number, z: number): { s: number; off: number };
  at(s: number): { x: number; z: number; yaw: number };
  floor(x: number, z: number): number;
}

/** Half the width you can ride on, and how thick it is. */
export const DECK_HALF: Record<DeckKind, number> = { pipe: 2.6, road: 7, ship: 17 };
export const PIPE_R = 2.2;
/** Metres it takes to climb out of the sand. */
export const DECK_RAMP = 85;
/** Where it comes out of the sand it catches you from this much further to each side (m), less and
 * less over so many metres: at 450 km/h nobody hits a pipe by its own width. A road is wide enough
 * already, and must not swallow who rides past it. */
export const CATCH: Record<DeckKind, number> = { pipe: 8, road: 3, ship: 3 };
const CATCH_FOR = 45;

export const CANYON_DECKS: Deck[] = [
  { id: 'old pipe', kind: 'pipe', from: 392, to: 610, off: [34, 42], high: 9 },
  { id: 'town road', kind: 'road', from: 1085, to: 1285, off: [-40, -38], high: 13 },
  { id: 'long pipe', kind: 'pipe', from: 1905, to: 2055, off: [32, 40], high: 9 },
  {
    id: 'ship stern',
    kind: 'ship',
    from: 2210,
    to: 2618,
    off: [-37, -29],
    high: 10,
    fall: 7.5,
    sway: 4,
    wall: -1,
  },
  {
    id: 'ship bow',
    kind: 'ship',
    from: 2690,
    to: 3006,
    off: [-17, -20],
    high: 8,
    fall: 5.5,
    sway: 3,
    wall: -1,
  },
  { id: 'grave pipe', kind: 'pipe', from: 3016, to: 3180, off: [-54, -50], high: 12 },
  { id: 'mine road', kind: 'road', from: 4492, to: 4710, off: [-36, -40], high: 10 },
  { id: 'west pipe', kind: 'pipe', from: 6370, to: 6516, off: [-28, -31], high: 10 },
  { id: 'last road', kind: 'road', from: 7240, to: 7430, off: [-36, -32], high: 12 },
];

export const RALLY_DECKS: Deck[] = [
  { id: 'works pipe', kind: 'pipe', from: 1080, to: 1330, off: [34, 42], high: 9 },
  { id: 'east road', kind: 'road', from: 2560, to: 2790, off: [-36, -44], high: 12 },
  {
    id: 'plain wreck',
    kind: 'ship',
    from: 2815,
    to: 3135,
    off: [24, 21],
    high: 12,
    fall: 6,
    sway: 4,
    wall: 1,
  },
  { id: 'hill pipe', kind: 'pipe', from: 3640, to: 3900, off: [-34, -42], high: 10 },
  { id: 'high road', kind: 'road', from: 4060, to: 4300, off: [36, 44], high: 13 },
  {
    id: 'far wreck',
    kind: 'ship',
    from: 4800,
    to: 5085,
    off: [22, 25],
    high: 12,
    fall: 6,
    sway: 4,
    wall: 1,
  },
  { id: 'long pipe', kind: 'pipe', from: 6300, to: 6540, off: [-34, -42], high: 10 },
  { id: 'home road', kind: 'road', from: 7030, to: 7260, off: [36, 42], high: 12 },
];

const smooth = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** How far beside the loop's middle a deck runs at a place along it. */
export const deckOff = (d: Deck, s: number) =>
  mix(d.off[0], d.off[1], smooth(d.from, d.to, s)) +
  (d.sway ?? 0) *
    Math.sin(((s - d.from) / (d.to - d.from)) * Math.PI * 3) *
    smooth(d.from, d.from + DECK_RAMP, s);

/** Half how wide the round of the ship's floor is drawn. Asked 2026-12-28: "make the floor curving
 * down … so that I can use more like tilt and freeride feelings". */
const BOWL = 19;
/** How much of its bowl the ship's floor has at a place along it: its ramp begins flat. */
export const bowled = (d: Deck, s: number) =>
  d.kind === 'ship' ? smooth(d.from + 18, d.from + 66, s) : 0;
/** The round of the wall on the outside of a bend: half as wide, and how high it would go. Asked
 * 2026-12-28: "when the curve is going to the left, I need to go on the right side higher up". */
const WALL = { wide: 21, high: 22 };
/** How far from its middle that wall still holds you. */
export const WALL_HALF = 20.6;
/** Half the width you can ride on, on the side `away` is. */
export const deckHalf = (d: Deck, away: number) =>
  d.wall && away * d.wall > 0 ? WALL_HALF : DECK_HALF[d.kind];
/** How far over its middle a deck lies `away` metres to the side: nothing, but in the ship, whose floor
 * goes up both walls. */
export function deckRise(d: Deck, s: number, away: number): number {
  const k = bowled(d, s);
  if (k === 0) return 0;
  if (d.wall && away * d.wall > 0) {
    const u = Math.min(WALL_HALF, Math.abs(away)) / WALL.wide;
    return k * WALL.high * (1 - Math.sqrt(1 - u * u));
  }
  const a = Math.min(BOWL * 0.96, Math.abs(away));
  return k * (BOWL - Math.sqrt(BOWL * BOWL - a * a));
}

/** The top of a deck over the desert floor. It climbs, swells a little, and kicks up at its end:
 * never level. */
export function deckTop(land: DeckLand, d: Deck, s: number): [number, number, number] {
  const off = deckOff(d, s);
  const p = land.at(s);
  const [x, z] = [p.x + Math.cos(p.yaw) * off, p.z - Math.sin(p.yaw) * off];
  // Evened out, so it does not copy each bump of the sand under it.
  let ground = 0;
  for (const k of [-24, -12, 0, 12, 24]) {
    const q = land.at(s + k);
    ground += land.floor(q.x + Math.cos(q.yaw) * off, q.z - Math.sin(q.yaw) * off) / 5;
  }
  const up = smooth(d.from, d.from + DECK_RAMP, s);
  const swell = (d.fall ? 1.9 : 1.3) * Math.sin((s - d.from) * 0.045) * up;
  const kick = (d.fall ? 2.4 : 3.2) * smooth(d.to - 34, d.to, s);
  const down = (d.fall ?? 0) * smooth(d.from + DECK_RAMP, d.to - 30, s);
  return [x, mix(ground - 0.8, ground + d.high, up) - down + swell + kick, z];
}

export interface OnDeck {
  deck: Deck;
  /** Its top there, over the desert floor. */
  top: number;
  /** Metres from its middle, + to the left. */
  away: number;
}

/** The deck a place at height `y` (over the desert floor) stands on or falls onto, if there is one:
 * `reach` is how far under its top you may be and still be lifted onto it. */
export function deckUnder(
  land: DeckLand,
  decks: readonly Deck[],
  x: number,
  y: number,
  z: number,
  reach = 1.6,
): OnDeck | null {
  if (!decks.length) return null;
  const { s, off } = land.on(x, z);
  for (const deck of decks) {
    if (s < deck.from || s > deck.to) continue;
    const away = off - deckOff(deck, s);
    const wider = CATCH[deck.kind] * (1 - smooth(deck.from, deck.from + CATCH_FOR, s));
    if (Math.abs(away) > deckHalf(deck, away) + wider) continue;
    const middle = deckTop(land, deck, s)[1];
    // Up a round wall it lifts you from any height over its middle.
    if (y >= middle - reach) return { deck, top: middle + deckRise(deck, s, away), away };
  }
  return null;
}

/** How high a deck lies over the desert floor at a place on it or a little beside it. */
export function deckAt(land: DeckLand, d: Deck, x: number, z: number): number {
  const { s, off } = land.on(x, z);
  const on = Math.max(d.from, Math.min(d.to, s));
  return deckTop(land, d, on)[1] + deckRise(d, on, off - deckOff(d, on));
}
