/**
 * The robots who live in the abandoned mine (docs/specs/drive-canyon-crew.md), ragged and black with
 * soot, each with a pickaxe: "And they carry like a pickaxe or something."
 */

import * as THREE from 'three';
import { follow, layBack, skirts } from '@/components/mothership/cowboy';
import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import { ease, mix, noise } from '@/components/mothership/tailor';
import { blowing, wound } from './cloth';
import { MINE, type MineHead, mineHead } from './mine-heads';
import { type Carry, carryPick } from './pickaxe';

const COAL = { base: '#38302a', worn: '#75675a', deep: '#120e0c' };
const SACK = { base: '#5c4a36', worn: '#94795a', deep: '#241a12' };
const HIDE = { base: '#4a3020', worn: '#8c6240', deep: '#1c100a' };

/** Rags round the neck. */
const rags = (b: Fitted, seed: number) =>
  wound(
    b.chest,
    b.mats,
    [
      [0.65, 0.108, 0.034, 0.03],
      [0.608, 0.146, 0.04, 0.06],
    ],
    COAL,
    seed,
  );

/** A torn cloth round the hips. */
function kilt(b: Fitted) {
  const tails = skirts(
    b.hips,
    { ...b.mats, soft: b.mats.weave },
    { ...SACK, folds: 1.4 },
    0.46,
    false,
  );
  wound(b.hips, b.mats, [[0.06, 0.196, 0.036, 0.008]], SACK, 5);
  b.drape = () => layBack(tails);
  return (t: number, w: number) => follow(tails, b.legs, t, w, 0.6);
}

/** A leather apron, scorched and torn at the hem, that gives way to the knees. */
function apron(b: Fitted) {
  wound(b.hips, b.mats, [[0.06, 0.196, 0.026, 0.008]], HIDE, 2);
  return blowing(
    b.hips,
    b.mats,
    'apron',
    (u, v, t, w) => {
      const x = u * 2 - 1;
      const low = ease(v, 0.05, 1);
      const knee = Math.max(0, -b.legs[0].group.rotation.x, -b.legs[1].group.rotation.x);
      const hem = 0.05 * noise(u * 7, 3) * ease(v, 0.8, 1);
      return new THREE.Vector3(
        x * mix(0.17, 0.2, v),
        0.075 - v * 0.56 + hem,
        mix(0.212, 0.262, ease(v, 0, 0.5)) -
          0.1 * x ** 4 -
          0.035 * x * x +
          low * (0.4 * knee + 0.008 * Math.sin(t * 1.6 - v * 4) * (1 + 2 * w)) +
          0.01 * Math.sin(u * 8 + v * 3) * low,
      );
    },
    [30, 30],
    { ...HIDE, edges: [0.03, 0, 0.05] },
  );
}

type Moves = (t: number, w: number) => void;

const miner = (
  head: MineHead,
  carry: Carry,
  wears: (b: Fitted) => Moves | undefined,
  more: RobotChoice,
): RobotChoice => ({
  own: { tone: MINE, head: (env, fine) => mineHead(head, env, fine) },
  extra: (b) => {
    const cloth = wears(b);
    const pick = carryPick(b, 1, carry);
    return (t, w) => {
      cloth?.(t, w);
      pick(t, w);
    };
  },
  hands: 'paint',
  cloth: 'dark',
  // The arms as black as the rest of him.
  look: { metal: '#3f342c', second: '#5e4a26' },
  ...more,
});

export const MINERS = {
  /** An old sack of a poncho, full of holes. */
  bucket: miner('bucket', 'stick', (b) => void rags(b, 4), {
    cloak: {
      ...SACK,
      whole: true,
      holes: [
        [0.08, 0.72, 0.034],
        [0.17, 0.9, 0.04],
        [0.42, 0.8, 0.04],
        [0.6, 0.66, 0.026],
        [0.86, 0.88, 0.05],
        [0.95, 0.6, 0.022],
        [0.32, 0.9, 0.05],
        [0.7, 0.9, 0.044],
        [0.03, 0.93, 0.03],
      ],
    },
    seed: 5.3,
    cut: 'boots',
  }),
  hardhat: miner('hardhat', 'shoulder', apron, { torso: 'motor', bare: true, cut: 'boots' }),
  canary: miner(
    'canary',
    'low',
    (b) => {
      rags(b, 9);
      return kilt(b);
    },
    { torso: 'pebble', bare: true, cut: 'straight' },
  ),
  lamp: miner(
    'lamp',
    'low',
    (b) => {
      rags(b, 14);
      return apron(b);
    },
    { torso: 'drum', bare: true, cut: 'boots' },
  ),
  candle: miner('candle', 'shoulder', (b) => void rags(b, 21), {
    cloak: {
      base: '#453a30',
      worn: '#82705a',
      deep: '#1a1410',
      whole: true,
      holes: [
        [0.13, 0.86, 0.05],
        [0.36, 0.7, 0.03],
        [0.55, 0.88, 0.05],
        [0.78, 0.8, 0.036],
        [0.91, 0.9, 0.04],
      ],
    },
    seed: 1.7,
    cut: 'straight',
  }),
  box: miner('box', 'stick', kilt, { torso: 'tortoise', bare: true, cut: 'boots' }),
} satisfies Record<string, RobotChoice>;
