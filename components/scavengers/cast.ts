/**
 * The Scavengers (docs/specs/drive-scavengers.md), the wild robots of every planet. Named by Vikash,
 * 2026-12-28: "It's going to be scavengers … the wild people going crazy." Each is a robot of the pack
 * (components/robots, rebel-robot.ts) in what it tore off others: `buildRebel(c.kind, env, c.choice, fine)`.
 */

import * as THREE from 'three';
import { wound } from '@/components/canyon/cloth';
import type { Part } from '@/components/mothership/rebel-cast';
import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import { bead, hang, pipe, ring, type Site } from '@/components/robots/kit';
import { kilt, type Moves, type Stance, shut, stance, stolenArm, streamer, wield } from './body';
import { PAINT, SCAVENGER_HEADS, type ScavengerName } from './heads';
import { rusty } from './rust';
import { chain, hatch, tyre } from './scrap';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SACK = { base: '#6a5238', worn: '#a58a62', deep: '#2a1d12' };
export const COAL = { base: '#3a322b', worn: '#7c6c5a', deep: '#14100d' };
export const BLOOD = { base: '#6a2c22', worn: '#a8644c', deep: '#280e0a' };

const on = (b: Fitted, g: THREE.Group): Site => ({ ...b.site, g });

/** Everything he wears and does, in order: the stance first, then what follows from it. */
export const all =
  (...moves: (Moves | undefined)[]): Moves =>
  (t, w) => {
    for (const m of moves) m?.(t, w);
  };

/** A piece of tyre over a shoulder. */
function shoulderTyre(b: Fitted, i: 0 | 1) {
  const side = i ? -1 : 1;
  const at = hang(b.chest, V(side * 0.3, 0.47, 0));
  at.rotation.set(0, Math.PI / 2, 0);
  const turned = hang(at, V(0, 0, 0));
  turned.rotation.z = -0.12;
  tyre(b.site, b.mats, turned, 0.15, 0.062, Math.PI * 1.08);
}

export const scavenger = (
  own: NonNullable<RobotChoice['own']>,
  how: Stance,
  wears: (b: Fitted) => Moves,
  more: RobotChoice,
): Part => ({
  kind: 'robot-plain',
  choice: {
    own,
    extra: (b) => {
      const bend = stance(b, how);
      return all(bend, wears(b));
    },
    hands: 'paint',
    bare: true,
    ...more,
  },
  manner: { sway: 1.5, arms: 1.4, lean: 1.8, late: how.late },
});

export const own = (name: ScavengerName) => ({
  tone: PAINT[name],
  head: (env: THREE.Texture | null, fine: boolean) => SCAVENGER_HEADS[name](PAINT[name], env, fine),
});

/** Treads in his clothes: the tyre round his neck, the chain across him, and rust all over. */
export function treadsRags(b: Fitted): Moves {
  b.root.scale.multiplyScalar(1.17);
  const collar = hang(b.chest, V(0, 0.585, 0.015));
  collar.rotation.x = Math.PI / 2 + 0.2;
  tyre(b.site, b.mats, collar, 0.205, 0.062);
  const g = hang(b.chest, V(0, 0, 0));
  // A chain across him, over one shoulder and under the other arm.
  chain(
    on(b, g),
    g,
    [V(0.2, 0.5, 0.12), V(0.1, 0.4, 0.225), V(-0.04, 0.26, 0.24), V(-0.17, 0.12, 0.2)],
    0.05,
  );
  const cloth = kilt(b, COAL, 0.44);
  wound(b.hips, b.mats, [[0.06, 0.2, 0.04, 0.008]], COAL, 2);
  rusty(b.root);
  return cloth;
}

export const SCAVENGERS: Record<ScavengerName, Part> = {
  /** The fast one, who runs at you first. */
  sawtooth: scavenger(
    own('sawtooth'),
    { crouch: 0.34, hunch: 0.34, wide: 0.13, tilt: 0.1, late: 0.4 },
    (b) => {
      shoulderTyre(b, 0);
      const cloth = kilt(b, BLOOD, 0.5);
      wound(b.hips, b.mats, [[0.06, 0.196, 0.036, 0.008]], SACK, 5);
      const arm = wield(b, 1, 'saw', {
        arm: [-0.75, 0.42, -1.15],
        way: [-0.25, 1, 0.35],
        edge: [-1, 0, 0.35],
        grip: 0.3,
      });
      stolenArm(b, 0, '#a89a7c');
      return all(cloth, arm, free(b, 0, [-0.35, 0.5, -0.9]));
    },
    { torso: 'twin', cut: 'boots', cloth: 'dark' },
  ),
  /** The big one. */
  treads: scavenger(
    own('treads'),
    { crouch: 0.22, hunch: 0.26, wide: 0.17, tilt: 0, late: 3.7 },
    (b) => {
      const cloth = treadsRags(b);
      const arm = wield(b, 1, 'maul', {
        arm: [-0.35, 0.42, -1.75],
        way: [-0.32, 1, -0.55],
        edge: [0, 0, 1],
        grip: 0.32,
      });
      stolenArm(b, 0, '#9a6c2c');
      return all(cloth, arm, free(b, 0, [-0.12, 0.46, -0.55]));
    },
    { torso: 'motor', cut: 'boots', cloth: 'sand' },
  ),
  /** The one with the shield. */
  hubcap: scavenger(
    own('hubcap'),
    { crouch: 0.3, hunch: 0.24, wide: 0.15, tilt: -0.16, late: 6.1 },
    (b) => {
      wound(
        b.chest,
        b.mats,
        [
          [0.655, 0.11, 0.034, 0.03],
          [0.61, 0.15, 0.04, 0.07],
        ],
        COAL,
        8,
      );
      const cloth = kilt(b, SACK, 0.4);
      wound(b.hips, b.mats, [[0.06, 0.196, 0.034, 0.008]], BLOOD, 6);
      const arm = wield(b, 1, 'cleaver', {
        arm: [-0.55, 0.7, -1.25],
        way: [-0.45, 1, 0.25],
        edge: [-1, 0, 0.3],
        grip: 0.11,
      });
      // Strapped to the forearm, its face to you.
      const fist = shut(b, 0);
      const shield = new THREE.Group();
      hatch(on(b, shield), shield);
      b.root.add(shield);
      const at = V(0, 0, 0);
      const arms = free(b, 0, [-0.72, 0.3, -1.05]);
      stolenArm(b, 0, '#4a6058');
      return all(cloth, arm, arms, () => {
        b.root.updateWorldMatrix(true, true);
        b.root.worldToLocal(fist.localToWorld(at.set(0, 0.032, 0)));
        shield.position.copy(at).add(V(0.02, 0.02, 0.1));
        shield.rotation.set(-0.12, 0.34, 0.2);
      });
    },
    { torso: 'drum', cut: 'straight', cloth: 'striped' },
  ),
  /** The one who wakes the others up. */
  siren: scavenger(
    own('siren'),
    { crouch: 0.2, hunch: 0.12, wide: 0.12, tilt: 0.08, late: 9.3 },
    (b) => {
      const flies = [
        streamer(b, b.chest, V(0.17, 0.56, -0.12), [0.75, 0.13], BLOOD, 1),
        streamer(b, b.chest, V(-0.12, 0.57, -0.14), [0.95, 0.16], SACK, 4),
      ];
      wound(b.chest, b.mats, [[0.6, 0.15, 0.044, 0.06]], BLOOD, 14);
      // A length of chain in each hand, for the noise and for you.
      const chains = ([0, 1] as const).map((i) => {
        const fist = shut(b, i);
        const g = hang(b.root, V(0, 0, 0));
        chain(on(b, g), g, [V(0, 0.05, 0), V(0, -0.2, 0), V(0, -0.5, 0)], 0.042);
        const hook = hang(g, V(0, -0.52, 0));
        pipe(
          b.site,
          hook,
          [
            V(0, 0.02, 0),
            V(0, -0.05, 0),
            V(0.035, -0.1, 0),
            V(0.075, -0.075, 0),
            V(0.08, -0.03, 0),
          ],
          0.0095,
          b.site.p.worn('#9a8f82', false, 0.35),
        );
        const at = V(0, 0, 0);
        return (t: number) => {
          b.root.updateWorldMatrix(true, true);
          b.root.worldToLocal(fist.localToWorld(at.set(0, 0.032, 0)));
          g.position.copy(at);
          g.rotation.set(0.16 * Math.sin(t * 2.6 + i * 2), 0, 0.22 * Math.sin(t * 2.1 + i));
        };
      });
      stolenArm(b, 1, '#7a3a28');
      return all(
        ...flies,
        free(b, 0, [-0.5, 1.05, -1.0]),
        free(b, 1, [-0.45, 0.95, -1.15]),
        ...chains,
      );
    },
    { torso: 'coin', cut: 'boots', cloth: 'striped' },
  ),
  /** Who keeps the eyes of the robots they took apart, on a string. */
  magpie: scavenger(
    own('magpie'),
    { crouch: 0.26, hunch: 0.3, wide: 0.13, tilt: 0.2, late: 12.6 },
    (b) => {
      const g = hang(b.chest, V(0, 0, 0));
      const s = on(b, g);
      const { p, t } = s;
      const string = Array.from({ length: 9 }, (_, i) => {
        const x = (i / 8) * 2 - 1;
        return V(
          x * (0.09 + 0.05 * (1 - x * x)),
          0.59 - 0.245 * (1 - x * x),
          0.06 + 0.185 * (1 - x * x) ** 0.6,
        );
      });
      pipe(s, g, string, 0.004, p.pad(t.pad));
      string.slice(1, -1).forEach((at, i) => {
        const r = [0.02, 0.03, 0.024, 0.036, 0.022, 0.031, 0.02][i];
        const o = hang(g, at.clone().add(V(0, -r * 0.9, 0.008)), V(at.x * 2, 0.1, 1));
        ring(s, o, r, r * 0.2, 0, p.worn(i % 2 ? t.trim : '#7d7063'));
        bead(s, o, r * 0.94, V(0, 0, -r * 0.35), p.black());
      });
      // Poles on the back, with a rag on each.
      const flies: Moves[] = [];
      for (const [x, y, wear, seed] of [
        [0.13, 1.22, BLOOD, 2],
        [-0.15, 1.05, SACK, 7],
      ] as const) {
        const top = V(x * 1.7, y, -0.3);
        pipe(s, g, [V(x, 0.12, -0.2), V(x * 1.2, 0.6, -0.23), top], 0.009, p.worn('#6b5f55'));
        flies.push(streamer(b, b.chest, top, [0.55, 0.15], wear, seed));
      }
      for (const y of [0.2, 0.42])
        pipe(s, g, [V(-0.17, y, -0.21), V(0.17, y, -0.21)], 0.008, p.worn('#6b5f55'));
      const cloth = kilt(b, SACK, 0.62);
      wound(b.hips, b.mats, [[0.06, 0.196, 0.036, 0.008]], BLOOD, 11);
      const arm = wield(b, 1, 'harpoon', {
        arm: [-0.3, 0.42, -1.3],
        way: [0.16, 1, 0.12],
        edge: [1, 0, 0],
        grip: 0.84,
      });
      stolenArm(b, 0, '#7a3a28');
      return all(...flies, cloth, arm, free(b, 0, [-0.5, 0.5, -1.2]));
    },
    { torso: 'pebble', cut: 'straight', cloth: 'dark' },
  ),
};

/** An arm with nothing in it, out from the body, ready to grab. */
export function free(b: Fitted, i: 0 | 1, [fore, out, elbow]: [number, number, number]): Moves {
  const { group, low } = b.arms[i];
  return (t, w) => {
    group.rotation.x = fore + 0.06 * Math.sin(t * 2.7 + i * 2) + 0.7 * w * group.rotation.x;
    group.rotation.z = (i ? -1 : 1) * (out + 0.04 * Math.sin(t * 1.9 + i));
    low.rotation.x = elbow + 0.08 * Math.sin(t * 3.3 + i);
  };
}
