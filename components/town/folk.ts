/**
 * Who lives in the Rebel town (docs/specs/drive-towns.md, "People"): each with a head, a paint and
 * clothes of their own. Asked 2026-12-27: "a lot of the same cowboys, so we can decorate them with
 * cool rebel robots … the ones with the paint heads, a bit more angular shapes"; ponchos "just beige";
 * paint "more like yellow … or like ochre … White can be part of it", round ears with antennas. The
 * heads are numbers 23 to 34 of components/robots/recipes.ts.
 */

import type { RobotChoice } from '@/components/mothership/rebel-robot';
import type { RobotKind } from '@/components/mothership/rebels';
import type { Recipe } from '@/components/robots/head';
import { HEADS } from '@/components/robots/recipes';
import type { Manner } from '@/lib/art/carriage';

export interface Folk {
  name: string;
  kind: RobotKind;
  choice: RobotChoice;
  /** Their own way of standing and walking. */
  manner: Partial<Manner>;
  /** Dances slowly where they stand about (lib/art/alien-dance.ts). Nobody in a poncho: raised arms
   * come through it. */
  dances?: boolean;
}

/** One of the numbered heads. */
const head = (id: number): Recipe => {
  const found = HEADS.find((h) => h.id === id);
  if (!found) throw new Error(`No head ${id}`);
  return found;
};

export const FOLK: readonly Folk[] = [
  {
    name: 'hammer',
    kind: 'robot-plain',
    choice: {
      head: { ...head(24), tone: 'green' },
      crate: true,
      bare: true,
      hands: true,
      cut: 'boots',
      cloth: 'ochre',
    },
    manner: { sway: 1.2, arms: 1.1, late: 1.3 },
  },
  {
    name: 'yellow anvil',
    kind: 'robot-plain',
    choice: {
      head: head(33),
      poncho: 'beige',
      hands: true,
      seed: 1.7,
      cloth: 'dark',
    },
    manner: { sway: 0.9, arms: 0.9, late: 4.1 },
  },
  // The aliens of the town (asked 2026-12-30: "and some in the rebels town").
  {
    name: 'pineapple',
    kind: 'robot-plain',
    choice: { alien: 'pine', groovy: 'sheepskin', cut: 'boots', cloth: 'jeans' },
    manner: { sway: 1.3, arms: 1.2, late: 28.6 },
    dances: true,
  },
  {
    name: 'white anvil',
    kind: 'robot-tall',
    choice: {
      head: head(25),
      body: 'shield',
      hands: true,
    },
    manner: { sway: 1.35, arms: 1, late: 7.7 },
  },
  {
    name: 'sand poncho',
    kind: 'robot-lone',
    choice: {
      head: head(28),
      poncho: 'sand',
      seed: 4.2,
      cut: 'boots',
      cloth: 'dark',
    },
    manner: { sway: 1.1, arms: 0.8, late: 11 },
  },
  {
    name: 'one eye',
    kind: 'robot-plain',
    choice: { alien: 'trio', groovy: 'swirl', cut: 'boots', cloth: 'sand' },
    manner: { sway: 1.2, arms: 1.3, late: 31.9 },
    dances: true,
  },
  {
    name: 'two lines',
    kind: 'robot-plain',
    choice: {
      head: head(31),
      crate: true,
      bare: true,
      hands: true,
      cloth: 'sand',
    },
    manner: { sway: 1.3, arms: 1.2, late: 14.5 },
  },
  {
    name: 'dusty poncho',
    kind: 'robot-tall',
    choice: {
      head: { ...head(27), face: 'lone' },
      poncho: 'dust',
      hands: true,
      seed: 7.9,
      cloth: 'striped',
      cut: 'boots',
    },
    manner: { sway: 1, arms: 1, late: 18.2 },
  },
  {
    name: 'red roots',
    kind: 'robot-tall',
    choice: { alien: 'roots', poncho: 'sand', seed: 13.1, cut: 'boots', cloth: 'dark' },
    manner: { sway: 1.05, arms: 0.9, late: 35.2 },
  },
  {
    name: 'green crate',
    kind: 'robot-swept',
    choice: {
      head: head(26),
      crate: true,
      hands: true,
    },
    manner: { sway: 1.15, arms: 0.9, late: 21 },
  },
  {
    name: 'banded poncho',
    kind: 'robot-plain',
    choice: {
      head: head(34),
      poncho: 'banded',
      seed: 10.4,
      cloth: 'sand',
    },
    manner: { sway: 0.95, arms: 1, late: 25.3 },
  },
];
