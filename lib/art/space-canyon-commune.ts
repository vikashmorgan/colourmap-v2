/**
 * The communists' ground in the canyon (docs/specs/drive-canyon-race.md, "The communists' ground"):
 * their headquarters on black domes, the abandoned launch station it all grew out of, and a district
 * of factories round the way. Asked 2026-12-29: "show me commis HQ on black domes in mine canyon",
 * "commies have factories and abandoned space launch station", "a factory area around canyon race,
 * not just mines around their HQ". The looks are components/space/canyon-commune.ts. Pure data.
 */

import { canyonEdge, type Side, wallFoot } from './space-canyon-land';

export type CommuneKind = 'hq' | 'launch' | 'factory' | 'dish';
export interface CommuneSite {
  kind: CommuneKind;
  s: number;
  side: Side;
  /** On the sand of a yard: metres from where a racer can still ride to its middle. On the rim:
   * metres back from the canyon's edge. */
  out: number;
  rim?: boolean;
  size: number;
  seed: number;
}

/** In the order you race past them. */
export const COMMUNE: CommuneSite[] = [
  { kind: 'hq', s: 1205, side: -1, out: 53, size: 1, seed: 3 },
  { kind: 'factory', s: 1470, side: -1, out: 30, rim: true, size: 1.15, seed: 2 },
  { kind: 'factory', s: 1590, side: 1, out: 40, size: 1.1, seed: 1 },
  { kind: 'factory', s: 1590, side: -1, out: 34, rim: true, size: 1.3, seed: 4 },
  { kind: 'dish', s: 1682, side: -1, out: 30, rim: true, size: 1.15, seed: 9 },
  { kind: 'launch', s: 1703, side: 1, out: 44, size: 1, seed: 5 },
  { kind: 'factory', s: 1735, side: -1, out: 36, size: 0.95, seed: 6 },
  { kind: 'dish', s: 1752, side: 1, out: 34, rim: true, size: 1.4, seed: 10 },
  { kind: 'factory', s: 1825, side: -1, out: 38, size: 1.1, seed: 7 },
  { kind: 'factory', s: 1850, side: 1, out: 30, rim: true, size: 1.2, seed: 8 },
];

/** How far from the loop's middle a site's own middle is, with its side. */
export const communeOff = (c: CommuneSite) =>
  c.side * ((c.rim ? wallFoot(c.s, c.side)[1] : canyonEdge(c.s)) + c.out);

/** Whether a place on a side is before the headquarters or the launch stand, whose sand is swept. */
export const onCommune = (s: number, side: Side) =>
  COMMUNE.some(
    (c) =>
      (c.kind === 'hq' || c.kind === 'launch') &&
      c.side === side &&
      Math.abs(s - c.s) < (c.kind === 'hq' ? 72 : 34),
  );
