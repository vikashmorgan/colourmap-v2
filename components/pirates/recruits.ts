/**
 * Three new robots for the crew (docs/specs/drive-pirates.md). Asked 2026-12-26: "U can make more
 * robots for the pirates". Bragg, who breaks things; Fathom, who works outside in a padded suit; and
 * Splint, who is only rods. Feet at y 0, facing +z; they stand and walk like the captain.
 */

import * as THREE from 'three';
import { letGo } from '@/components/dali/solids';
import { bones, type Dressed } from '@/components/mothership/cowboy';
import { pirateLeg } from '@/components/mothership/rebel-robot';
import { TROUSERS, trousers } from '@/components/mothership/rebel-trousers';
import { stuffs } from '@/components/mothership/tailor';
import type { CaptainView } from './captain';
import { coarsen } from './coarse';
import { gait, PACE, STRIDE } from './gait';
import { buildHead, type HeadKind, type Tone } from './heads';
import { join, paints } from './paint';
import { rayRifle } from './rifle';
import { RIG_LEGS, rigHips } from './rig-legs';
import { RIG_TONES, type RigKind, wearRig } from './rigs';

export const RECRUITS = ['bragg', 'fathom', 'splint'] as const;
export type RecruitId = (typeof RECRUITS)[number];

interface Look {
  rig: RigKind;
  head: HeadKind;
  tone: Tone;
  /** Where his head sits on his chest, and how big it is. */
  at: [number, number, number];
  big: number;
  size: number;
  hips: number;
  legs: 'heavy' | 'thin' | 'dressed';
  /** How far his arms hang out, and how far he bows. */
  out: number;
  bow: number;
}
export const LOOKS: Record<RecruitId, Look> = {
  bragg: {
    rig: 'breaker',
    head: 'regent',
    tone: { plate: '#8a4a26', dark: '#2c221c', trim: '#a08468' },
    at: [0, 0.675, 0.12],
    big: 0.98,
    size: 1.24,
    hips: 0.155,
    legs: 'heavy',
    out: 0.14,
    bow: 0.12,
  },
  fathom: {
    rig: 'diver',
    head: 'visor',
    tone: { plate: '#8b7a66', dark: '#2f2620', trim: '#b0834a' },
    at: [0, 0.805, 0.015],
    big: 1.16,
    size: 1.1,
    hips: 0.178,
    legs: 'dressed',
    out: 0.07,
    bow: 0,
  },
  splint: {
    rig: 'rods',
    head: 'aerials',
    tone: { plate: '#4f6152', dark: '#2a2a24', trim: '#9a8a70' },
    at: [0, 0.755, 0.085],
    big: 1.0,
    size: 1.14,
    hips: 0.12,
    legs: 'thin',
    out: 0.0,
    bow: 0.3,
  },
};

/** How big a cell of him is on a phone (m); his head has its own. */
const CELL = 0.011;
const inside = (o: THREE.Object3D, of: THREE.Object3D) => {
  let up: THREE.Object3D | null = o;
  while (up && up !== of) up = up.parent;
  return up === of;
};

/** One of them unarmed, on bones anybody can move: the walk below, or the saddle of a bike. */
export function recruitBody(id: RecruitId, env: THREE.Texture | null, fine = true) {
  const look = LOOKS[id];
  const t = RIG_TONES[look.rig];
  const mats = stuffs(env);
  const b = bones();
  const [, fist] = wearRig(look.rig, b, mats);
  rigHips(b.hips, mats, t, look.hips, look.legs === 'dressed');
  // The arms of a wide chest hang further out.
  if (look.rig === 'breaker') for (const arm of b.arms) arm.group.position.x *= 1.24;
  if (look.legs === 'dressed') trousers(b.hips, b.legs, mats, 'boots', TROUSERS.dark);
  ([1, -1] as const).forEach((s, i) => {
    if (look.legs === 'dressed') pirateLeg(b.legs[i], s, mats, TROUSERS.dark);
    else RIG_LEGS[look.legs](b.legs[i], s, mats, t);
  });
  b.head.position.set(...look.at);
  const p = paints(env, fine);
  const head = buildHead(look.head, p, look.tone);
  head.scale.setScalar(look.big);
  b.head.add(join(head));
  b.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || inside(o, b.head)) return;
    if (!fine) o.geometry = coarsen(o.geometry, CELL);
    o.geometry.deleteAttribute('part');
  });
  b.root.scale.setScalar(look.size);
  return { b, fist, p, mats };
}

export function buildRecruit(
  id: RecruitId,
  env: THREE.Texture | null,
  fine = true,
  /** With the long ray rifle in his right hand. */
  armed = false,
): Omit<CaptainView, 'thin'> {
  const look = LOOKS[id];
  const { b, fist, p } = recruitBody(id, env, fine);
  if (armed) {
    const gun = join(rayRifle(p));
    // Low in front of him, whatever the size of his hand.
    gun.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0.12, -0.42, 0.9).normalize(),
    );
    gun.scale.setScalar(0.95 / b.arms[1].tip.scale.x);
    fist.add(gun);
  }
  const group = new THREE.Group();
  group.userData.pirate = id;
  group.add(b.root);
  // He has no coat, so nothing of it moves.
  const none = new THREE.Group();
  const move = gait({ ...b, fist } as Dressed, [new THREE.Group(), new THREE.Group()], none);
  let [was, rounds, w, faced, gone] = [0, 0, 0, 0, 0];
  return {
    group,
    gone: () => gone,
    update(at, walk = 0, turn = 0) {
      const dt = Math.min(0.1, Math.max(0, at - was));
      was = at;
      w += (walk - w) * (1 - Math.exp(-4 * dt));
      gone += dt * w * STRIDE * PACE * look.size;
      rounds += dt * PACE * (w > 0.02 ? 1 : 0);
      faced += (THREE.MathUtils.clamp(turn, -0.6, 0.6) - faced) * (1 - Math.exp(-3 * dt));
      move(at, rounds, w, dt, faced);
      b.chest.rotation.x += look.bow;
      b.head.rotation.x -= look.bow * 0.8;
      b.arms.forEach((arm, i) => {
        arm.group.rotation.x -= look.bow;
        arm.group.rotation.z += (i ? -1 : 1) * look.out;
        arm.low.rotation.z -= (i ? -1 : 1) * look.out * 0.8;
      });
    },
    dispose: () => letGo(group),
  };
}
