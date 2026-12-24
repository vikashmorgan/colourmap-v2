/**
 * The crystal meteorites (docs/specs/drive-space.md, "Round 26: the crystals"): each one whole
 * crystal, as big as a station, turning slowly in space. Asked 2026-12-24: "They would only be cool
 * as entire meteorites of one crystal. Big". Plain data; components/space/crystal-land.ts draws them.
 */

import type { CrystalShape } from './crystals';
import type { Rock, Vec3 } from './space';
import { type CrystalSpot, crystalSolids } from './space-crystals';

export interface CrystalMeteor extends CrystalSpot {
  shape: Extract<CrystalShape, 'meteor' | 'boulder'>;
  /** How fast it turns about its long axis (radians a second). What is solid lies on that axis. */
  turn: number;
}

export const CRYSTAL_METEORS: CrystalMeteor[] = [
  {
    shape: 'meteor',
    look: 'whole-gold',
    at: [950, 520, -1980],
    size: 240,
    up: [0.75, 0.6, 0.35],
    spin: 0.4,
    turn: 0.012,
  },
  {
    shape: 'boulder',
    look: 'whole-red',
    at: [-1050, 420, 1050],
    size: 330,
    up: [-0.4, 1, 0.3],
    spin: 1.1,
    turn: -0.008,
  },
  {
    shape: 'meteor',
    look: 'whole-amber',
    at: [1350, -420, 1650],
    size: 300,
    up: [-0.5, 0.8, -0.5],
    spin: 2.2,
    turn: 0.009,
  },
  {
    shape: 'boulder',
    look: 'whole-blue',
    at: [2050, 900, 1000],
    size: 230,
    up: [0.5, 1, -0.2],
    spin: 0.2,
    turn: 0.011,
  },
];

/** What you bump into on them, as still rocks. */
export const meteorSolids = (): Rock[] =>
  crystalSolids(CRYSTAL_METEORS, 0).flatMap((s) =>
    s.kind === 'ball' ? [{ pos: s.pos, r: s.r, shape: 0, spin: [0, 0] as [number, number] }] : [],
  );

/** Whether a rock of radius r at p stays out of them. */
export const clearOfMeteors = (p: Vec3, r: number) =>
  CRYSTAL_METEORS.every(
    (m) => Math.hypot(p[0] - m.at[0], p[1] - m.at[1], p[2] - m.at[2]) > m.size * 1.3 + r + 30,
  );
