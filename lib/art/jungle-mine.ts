/**
 * The great mine on the jungle side of Mars (docs/specs/drive-space.md, "The jungle side"). Asked
 * 2026-12-24: "very deep mines and very huge mines, with whole ecosystems in them … massive caverns
 * with light effects … stuff moving up, stuff moving down … comme des funiculaires". A round mouth
 * in the forest floor opens into a cavern twice as wide and 600 m deep, with a lake of the red at
 * the bottom. In metres from the mine's own middle, heights from its lip (down is less). Pure.
 */

import { type House, shapeFor } from './jungle-city';
import { dice, LEDGES } from './jungle-land';
import type { Vec3 } from './space';

const TAU = Math.PI * 2;

/** The six inclined tubes: from under the lip down to the bank by the lake, a wagon up as one goes
 * down. Then how many seconds a trip takes. */
export const LIFTS: { a: number; top: Vec3; foot: Vec3 }[] = Array.from({ length: 6 }, (_, i) => {
  const a = (i / 6) * TAU + Math.PI / 6;
  const at = (r: number, y: number): Vec3 => [Math.cos(a) * r, y, Math.sin(a) * r];
  return { a, top: at(262, 26), foot: at(372, -560) };
});
export const TRIP = 25;
/** How far down (0 top, 1 foot) a lift's wagon is; the other wagon of the pair is the other way. */
export function wagonAt(t: number, i: number): number {
  const u = t / TRIP + i * 0.37;
  const there = u - Math.floor(u / 2) * 2;
  // Waits at each end, then goes, easing out and in.
  const k = Math.min(1, Math.max(0, ((there % 1) - 0.12) / 0.76));
  const e = k * k * (3 - 2 * k);
  return there < 1 ? e : 1 - e;
}

/** The mine town: rows of houses against the rock on every ledge, thick by the lifts. */
export const MINE_HOUSES: House[] = (() => {
  const r = dice(1207);
  const out: House[] = [];
  LEDGES.forEach((l, k) => {
    for (const [d, floors] of [
      [l.wall - 9, 3],
      [l.wall - 25, 1.7],
    ]) {
      const n = Math.round((TAU * d) / 13.5);
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.3 * r()) / n) * TAU;
        // Six quarters to a ledge, turned a little from the ledge above.
        const crowd = 0.5 + 0.5 * Math.cos(6 * (a - Math.PI / 6) + k * 0.7);
        if (r() > 0.12 + 1.05 * crowd ** 1.4) continue;
        const up = 1 + Math.floor(r() * floors * (0.4 + crowd));
        for (let f = 0; f < up; f++)
          out.push({
            x: Math.cos(a) * (d + f * 1.5),
            y: l.y + f * 10.2,
            z: Math.sin(a) * (d + f * 1.5),
            turn: -Math.PI / 2 - a,
            s: 0.86 + 0.22 * r(),
            tall: 0.9 + 0.3 * r(),
            kind: shapeFor(r(), k % 2 === 0),
            tint: r(),
          });
      }
    }
  });
  return out;
})();

/** Fires: a ring of great bowls round the lake, and the chimneys' mouths. */
export const BOWLS = Array.from({ length: 12 }, (_, i) => {
  const a = ((i + 0.5) / 12) * TAU;
  return { x: Math.cos(a) * 286, z: Math.sin(a) * 286, r: 13 };
});
export const STACKS = Array.from({ length: 6 }, (_, i) => {
  const a = (i / 6) * TAU;
  return { x: Math.cos(a) * 408, z: Math.sin(a) * 408, r: 13, h: 150 + (i % 2) * 34 };
});
/** The rams on springs, round the great wheel in the middle of the lake. */
export const RAMS = Array.from({ length: 6 }, (_, i) => {
  const a = ((i + 0.5) / 6) * TAU;
  return { x: Math.cos(a) * 128, z: Math.sin(a) * 128, a };
});
