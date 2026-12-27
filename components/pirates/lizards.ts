/**
 * The robot lizards among the pirates (docs/specs/drive-pirates.md). Asked 2026-12-26: "biped robo
 * lizards. Are part of the pirates' and some of them have cool jackets"; "they can also have no
 * jackets as we have now". The same two bodies as in the light blade fights: Skarn in black crocodile
 * with a fur collar, Vesk in a long coat of old burgundy hide, slit for the tail, and Grit in bare
 * copper.
 */

import * as THREE from 'three';
import { buildHand, buildHilt, turnHand } from '@/components/blade/hands';
import {
  dressLizard,
  type LizardKind,
  lizardLimb,
  lizardMats,
  lizardPad,
} from '@/components/blade/lizard-man';
import { furMaterial, furOn } from '@/components/dali/fur';
import { skinOf, smooth, V } from '@/components/dali/solids';
import { ARM, bend, HIP_JOINT, LEG, SOLE } from '@/components/mothership/lantern-suit';
import type { PirateId } from '@/lib/art/pirates';
import type { Made } from './crew';
import { type Arm, type Cut, jacket, roomFor } from './jacket';
import { hide, type Leather } from './leather';
import { C, mesh, type Paint } from './paint';
import { RIFLE, rayRifle } from './rifle';

export type LizardPirate = Extract<PirateId, 'skarn' | 'vesk' | 'grit'>;

interface Dress {
  body: LizardKind;
  size: number;
  /** How low it stands in its knees (m), and how far it leans forward (radians). */
  low: number;
  lean: number;
  /** Its ankles and which way the feet point. */
  feet: [[number, number, number], [number, number, number]];
  /** Where each fist is, and what runs through it. */
  hands: { at: [number, number, number]; along: [number, number, number] }[];
  holds?: 'rifle' | 'hilt';
  coat?: {
    cut: Cut;
    leather: Leather;
    tones: [string, string, string];
    lining: string;
    fur: boolean;
  };
}

const HIP = 0.95;
const UP = V(0, 1, 0);

const DRESS: Record<LizardPirate, Dress> = {
  skarn: {
    body: 'drifter',
    size: 1.12,
    low: 0.04,
    lean: 0.03,
    feet: [
      [0.24, 0.08, 0.5],
      [-0.22, -0.05, -0.35],
    ],
    hands: [
      { at: [0.45, 0.92, 0.16], along: [0.1, 0.35, 1] },
      { at: [-0.45, 0.92, 0.16], along: [-0.1, 0.35, 1] },
    ],
    coat: {
      leather: 'croc',
      tones: ['#1c1614', '#4a3a30', '#0c0908'],
      lining: '#5a1a14',
      fur: true,
      cut: {
        hem: 0.9,
        flare: 0,
        deep: 0.84,
        arm: 1.12,
        wide: [
          [0.285, 0.9],
          [0.272, 1.0],
          [0.268, 1.12],
          [0.284, 1.28],
          [0.284, 1.42],
          [0.25, 1.53],
          [0.17, 1.6],
          [0.13, 1.63],
        ],
        gap: (y) => 0.62 + 0.14 * smooth(1.2, 1.6, y) + 0.16 * smooth(1.05, 0.9, y),
        sleeve: 0.012,
        collar: 0.05,
      },
    },
  },
  vesk: {
    body: 'sneak',
    size: 1.1,
    low: 0.05,
    lean: 0.05,
    feet: [
      [0.17, -0.06, 0.35],
      [-0.2, 0.12, -0.3],
    ],
    hands: [
      { at: [0.36, 0.9, 0.12], along: [0.1, 0.4, 1] },
      { at: [-0.46, 1.12, 0.26], along: [0, 1, 0] },
    ],
    holds: 'rifle',
    coat: {
      leather: 'worn',
      tones: ['#451713', '#8a4a38', '#1e0c0a'],
      lining: '#2a1c16',
      fur: false,
      cut: {
        hem: 0.36,
        flare: 1,
        deep: 0.82,
        arm: 0.98,
        vent: 1.08,
        wide: [
          [0.36, 0.35],
          [0.325, 0.6],
          [0.275, 0.84],
          [0.238, 1.04],
          [0.236, 1.2],
          [0.246, 1.34],
          [0.25, 1.45],
          [0.232, 1.55],
          [0.165, 1.605],
          [0.13, 1.63],
        ],
        gap: (y) => 0.55 + 0.14 * smooth(1.2, 1.6, y) + 0.34 * smooth(1.0, 0.4, y),
        sleeve: 0.014,
        collar: 0.12,
      },
    },
  },
  grit: {
    body: 'sneak',
    size: 1.04,
    low: 0.13,
    lean: 0.24,
    feet: [
      [0.24, -0.12, 0.5],
      [-0.2, 0.2, -0.25],
    ],
    hands: [
      { at: [0.42, 0.88, 0.3], along: [0.2, 0.3, 1] },
      { at: [-0.4, 0.94, 0.36], along: [-0.45, -0.35, 0.8] },
    ],
    holds: 'hilt',
  },
};

/** Lays a part built along +y from its middle between two points. */
function lay(part: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  part.position.copy(a).add(b).multiplyScalar(0.5);
  part.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
}

/** A roll of pale fur on the collar. */
function ruff(p: Paint, g: THREE.Group): THREE.Mesh {
  const round = (x: number, y: number, z: number) => {
    const a = Math.abs(Math.atan2(x, z));
    const high = 1.62 + 0.045 * smooth(0.7, 2.4, a);
    return Math.max(Math.hypot(Math.hypot(x / 1.12, z / 1.04) - 0.178, y - high) - 0.05, 0.62 - a);
  };
  const skin = skinOf(round, [-0.3, 1.5, -0.3], [0.3, 1.78, 0.3], p.cell(0.012), () =>
    C('#4a3222'),
  );
  const [root, tip] = ['#24160f', '#cfa778'].map(C);
  const hair = furOn(
    skin,
    {
      count: 12000,
      long: (_q, r) => 0.075 * (0.5 + 0.7 * r),
      tint: (_q, u) => root.clone().lerp(tip, smooth(0.15, 0.9, u)),
      lay: (_q, n) => V(n.x * 0.8, -0.5, n.z * 0.8),
      wide: 0.003,
      lift: 0.9,
      seed: 9,
    },
    p.fine,
  );
  mesh(skin, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), g);
  const fur = mesh(hair, furMaterial(p.env), g);
  fur.userData.moving = true;
  return fur;
}

export function buildLizardPirate(p: Paint, kind: LizardPirate): Made {
  const d = DRESS[kind];
  const m = lizardMats(p.env);
  const [legs, top, chest, hips] = [0, 1, 2, 3].map(() => new THREE.Group());
  const hip = HIP - d.low;
  hips.position.y = hip;
  // The chest leans from the waist; a coat is cut for one that stands at HIP.
  chest.position.y = hip;
  chest.rotation.x = d.lean;
  const { head, skull, tail } = dressLizard(m, d.body, chest, hips, p.env, false);
  // Its jaw hangs a little open.
  skull.pose(0, 0.14, 1);
  legs.add(hips);
  top.add(chest);
  for (const l of tail.links) l.userData.moving = true;
  chest.updateMatrix();

  const shanks: THREE.Object3D[] = [];
  d.feet.forEach(([x, z, yaw], i) => {
    const s = i ? -1 : 1;
    const from = V(s * HIP_JOINT[0], hip + HIP_JOINT[1], 0);
    const ankle = V(x, SOLE, z);
    const knee = bend(from, ankle, LEG[0], LEG[1], V(Math.sin(yaw), 0, Math.cos(yaw)));
    const { parts } = lizardLimb(m, d.body, true);
    lay(parts[0], from, knee);
    parts[1].position.copy(knee);
    lay(parts[2], ankle, knee);
    parts[3].position.copy(ankle);
    parts[3].rotation.y = yaw;
    legs.add(...parts);
    shanks.push(...parts);
  });

  const arms = d.hands.map(({ at, along }, i): Arm => {
    const s = i ? -1 : 1;
    const from = V(s * 0.255, 0.48, 0).applyMatrix4(chest.matrix);
    const palm = V(...at);
    const way = V(...along).normalize();
    const back = from.clone().sub(palm);
    back.addScaledVector(way, -0.8 * back.dot(way)).setLength(0.07);
    const wrist = palm.clone().add(back);
    const elbow = bend(from, wrist, ARM[0], ARM[1], V(s * 0.7, -0.3, -0.7));
    const { parts } = lizardLimb(m, d.body, false);
    lay(parts[0], from, elbow);
    parts[1].position.copy(elbow);
    lay(parts[2], wrist, elbow);
    parts[3].position.copy(wrist);
    const fist = buildHand(m, s, 0.96);
    turnHand(fist.group, palm, way, wrist);
    top.add(...parts, fist.group);
    if (i === 1 && d.holds) {
      const held = d.holds === 'rifle' ? rayRifle(p) : buildHilt(m, false);
      held.quaternion.setFromUnitVectors(UP, way);
      held.position.copy(palm);
      // The rifle stands on the floor, held by its barrel.
      if (d.holds === 'rifle') held.position.y = RIFLE.butt;
      top.add(held);
    }
    // The sleeve ends short of the wrist, so the copper shows.
    return [from, elbow, elbow.clone().lerp(wrist, 0.62)];
  });

  const hair: THREE.Mesh[] = [];
  if (d.coat) {
    const { cut, leather, tones, lining, fur } = d.coat;
    const sewn = new THREE.Group();
    jacket(
      sewn,
      p,
      cut,
      {
        skin: hide(leather, p, ...tones),
        lining: new THREE.MeshStandardMaterial({
          color: lining,
          roughness: 0.85,
          side: THREE.DoubleSide,
        }),
        trim: p.metal('#1d120e', 0.1, 0.5),
      },
      arms,
      roomFor(shanks),
    );
    if (fur) hair.push(ruff(p, sewn));
    top.add(sewn);
  } else {
    for (const s of [-1, 1]) {
      const pad = lizardPad(m, d.body);
      pad.position.set(s * 0.27, 0.49, 0);
      pad.rotation.z = -s * 0.35;
      chest.add(pad);
    }
  }
  const neck = new THREE.Group();
  neck.userData.moving = true;
  neck.position.set(0, 0.58, 0).applyMatrix4(chest.matrix);
  neck.add(head);
  return {
    legs,
    top,
    head: neck,
    turn: 0.7,
    hair,
    size: d.size,
    live(dt) {
      tail.step(dt, 0, 0, 0, 0);
    },
  };
}
