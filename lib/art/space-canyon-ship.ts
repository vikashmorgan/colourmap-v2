/**
 * The way through the broken mothership (docs/specs/drive-canyon-race.md, "Through the broken ship").
 * Its middle fell in two pieces along the way, under the halves that lie on the walls: a ramp leads
 * up into the first, you ride its hull and jump out of its torn end into the second. Asked
 * 2026-12-28, picked from ideas out of his pictures; then: "The tunnel u showed me round windows
 * could b the shipwreck", so sun falls slantwise through round holes in it. Where the hulls and their
 * windows are, and how they keep you in or out. Pure; the looks are components/space/canyon-ship.ts.
 *
 * A hull's own measures: `way` metres along it, `left` of its middle, `up` over it.
 */

import { CANYON_DECKS, type Deck, type DeckLand, deckOff, deckTop } from './race-decks';
import { CANYON_LENGTH, canyonAt, canyonFloor, onCanyon, type Spot3 } from './space-canyon-land';

const LAND: DeckLand = {
  length: CANYON_LENGTH,
  at: canyonAt,
  on: onCanyon,
  floor: (x, z) => canyonFloor(x, z) ?? 0,
};

/** Half as wide as a hull is, how high its middle lies over the deck you ride, how far up the ramp it
 * begins, and how far to each side of its middle it lets you be: further on the wall of its bend (m). */
export const HULL = { r: 22, lift: 14, ramp: 56, free: 15.5, high: 20 };
/** How far under the deck you may be and still count as on it (m). */
const SILL = 5;

export interface Hull {
  id: string;
  deck: Deck;
  /** The track it lies on, and the side of it that stays open to pass it on the sand. */
  land: DeckLand;
  pass: 1 | -1;
  /** Where along the loop it begins, and how long it is. */
  from: number;
  long: number;
}
/** The hulls over a track's ship decks: the Mars Rally has its own (space-rally-ship.ts). */
export const hullsOn = (decks: Deck[], land: DeckLand, pass: 1 | -1): Hull[] =>
  decks
    .filter((d) => d.kind === 'ship')
    .map((deck) => ({
      id: deck.id,
      deck,
      land,
      pass,
      from: deck.from + HULL.ramp,
      long: deck.to + 7 - deck.from - HULL.ramp,
    }));
export const HULLS: Hull[] = hullsOn(CANYON_DECKS, LAND, 1);

/** Round windows in a line along a hull: how far round it from its left side (radians), metres from
 * one to the next, and half their width. */
export interface Row {
  round: number;
  every: number;
  r: number;
}
/** Hatches along its back that the sun falls through, and portholes down both sides. */
export const ROWS: Row[] = [
  { round: Math.PI / 2, every: 25, r: 4.4 },
  { round: 0.12, every: 12.5, r: 2.6 },
  { round: Math.PI - 0.12, every: 12.5, r: 2.6 },
];
/** The middles of a row's windows along a hull. */
export const windowsOf = (h: Hull, row: Row) =>
  Array.from({ length: Math.floor(h.long / row.every) }, (_, i) => (i + 0.5) * row.every);

/** Portholes on the outside of its bend that somebody has closed with planks and scrap, so that the
 * wall can be ridden over. Asked 2026-12-28: "a few windows … blocked by wood … or just metal
 * scraps, so that people can ride a bit higher on the sides". */
export const isClosed = (h: Hull, row: Row, way: number) =>
  h.deck.wall === (Math.cos(row.round) > 0.5 ? 1 : Math.cos(row.round) < -0.5 ? -1 : 0) &&
  way > h.long * 0.3 &&
  way < h.long * 0.7;

/** The middle of a hull at a place along it, over the desert floor, and the way it runs. */
export function hullMiddle(h: Hull, way: number): { at: Spot3; yaw: number } {
  const s = h.from + way;
  // Past the end of its deck it goes on as it was.
  const [x, y, z] = deckTop(h.land, h.deck, Math.min(s, h.deck.to));
  const { yaw } = h.land.at(s);
  const on = Math.max(0, s - h.deck.to);
  return { at: [x + Math.sin(yaw) * on, y + HULL.lift, z + Math.cos(yaw) * on], yaw };
}
/** From a hull's own measures to a place over the desert floor. */
export function hullAt(h: Hull, way: number, left: number, up: number): Spot3 {
  const { at, yaw } = hullMiddle(h, way);
  return [at[0] + Math.cos(yaw) * left, at[1] + up, at[2] - Math.sin(yaw) * left];
}

/** The hull a place along the loop is beside or in, `more` metres past its ends too. */
const hullBy = (hulls: Hull[], s: number, more = 0) =>
  hulls.find((h) => {
    const at = round(h, s);
    return at > h.from - more && at < h.from + h.long + more;
  });
const round = ({ land }: Hull, s: number) => ((s % land.length) + land.length) % land.length;

/** Whether a place at a height over the desert floor is inside a hull. */
export function inHull(s: number, off: number, y: number): boolean {
  const h = hullBy(HULLS, s);
  if (!h) return false;
  const away = off - deckOff(h.deck, round(h, s));
  if (Math.abs(away) > HULL.r) return false;
  return Math.hypot(away, y - hullMiddle(h, round(h, s) - h.from).at[1]) < HULL.r;
}

/** Where the hulls let somebody `r` wide be: along inside when they ride its deck, round the outside
 * when they do not, and the way they push; null when they do not touch. `y` over the desert floor. */
export function shipHold(
  x: number,
  z: number,
  r: number,
  y: number,
  hulls = HULLS,
): { x: number; z: number; nx: number; nz: number; soft?: boolean } | null {
  const { s, off } = hulls[0].land.on(x, z);
  const h = hullBy(hulls, s, HULL.r + r);
  if (!h) return null;
  const away = off - deckOff(h.deck, s);
  if (Math.abs(away) > HULL.r + r) return null;
  const { yaw } = h.land.at(s);
  const push = (along: number, side: number, by: number) => {
    const nx = along * Math.sin(yaw) + side * Math.cos(yaw);
    const nz = along * Math.cos(yaw) - side * Math.sin(yaw);
    return { x: x + nx * by, z: z + nz * by, nx, nz };
  };
  const top = deckTop(h.land, h.deck, Math.max(h.deck.from, Math.min(h.deck.to, s)))[1];
  if (y > top + HULL.lift + HULL.r) return null;
  const outer = away * (h.deck.wall ?? 0) > 0;
  if (y > top - SILL && Math.abs(away) < HULL.r - (outer ? 0.5 : 3)) {
    const over = Math.abs(away) - (outer ? HULL.high : HULL.free);
    // Past its torn ends there is no wall to hold you.
    if (over <= 0 || s < h.from || s > h.deck.to) return null;
    // High on its round wall you only turn: it costs nothing.
    return { ...push(0, -Math.sign(away), over), soft: true };
  }
  // From outside it is round at both ends, so nobody meets it flat.
  const ds = s - Math.max(h.from + HULL.r, Math.min(h.deck.to - HULL.r, s));
  const d = Math.hypot(ds, away);
  const near = HULL.r + r;
  if (d >= near) return null;
  return d > 0.01 ? push(ds / d, away / d, near - d) : push(-1, 0, near);
}

/** Where to be beside the loop's middle to pass the hulls on the sand, for somebody who would like
 * to be at `off`: on their open side. */
export function shipLine(s: number, off: number, hulls = HULLS): number {
  let out = off;
  for (const h of hulls) {
    const at = round(h, s);
    const away = Math.max(h.from - at, at - h.from - h.long);
    // Early, so they pick that side of the rock fin before it too.
    if (away > 260) continue;
    const k = Math.min(1, (260 - away) / 55);
    const clear =
      deckOff(h.deck, Math.max(h.deck.from, Math.min(h.deck.to, at))) + h.pass * (HULL.r + 14);
    if ((clear - out) * h.pass > 0) out += (clear - out) * k * k * (3 - 2 * k);
  }
  return out;
}
