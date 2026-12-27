/** A miner's pickaxe, and three ways to carry it (docs/specs/drive-canyon-crew.md). */

import * as THREE from 'three';
import { frameHand } from '@/components/mothership/rebel-hands';
import type { Fitted } from '@/components/mothership/rebel-robot';
import { mix, sheet } from '@/components/mothership/tailor';
import { mesh } from '@/components/pirates/paint';
import { bar, hang, pipe, ring, type Site, turned } from '@/components/robots/kit';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** How long its handle is (m). */
export const LONG = 1.02;

/** Its handle goes from 0, 0, 0 along +z to the head, whose points are at +x and -x. */
export function pickaxe({ p, t }: Pick<Site, 'p' | 't'>): THREE.Group {
  const g = new THREE.Group();
  const s = { p, t, g };
  const wood = p.pad('#6b4a2c');
  // Old ash: thicker at both ends, and a cloth wound where the hands go.
  turned(
    s,
    g,
    [
      [0, 0],
      [0.019, 0.002],
      [0.0205, 0.03],
      [0.0155, 0.12],
      [0.0145, 0.5],
      [0.017, 0.8],
      [0.021, LONG],
      [0, LONG + 0.004],
    ],
    wood,
    20,
  );
  for (let i = 0; i < 9; i++) ring(s, g, 0.0165, 0.0055, 0.13 + i * 0.0105, p.pad('#4b3a2a'));
  const iron = p.worn('#6d6259', false, 0.5);
  const head = hang(g, V(0, 0, LONG - 0.045));
  bar(s, head, 0.031, -0.032, 0.036, p.worn(t.dark), 20);
  // Two horns that bow back to the hand: one to a point, one to a narrow blade.
  for (const x of [-1, 1]) {
    const horn = (u: number, v: number) => {
      const k = v * 0.31;
      const a = u * Math.PI * 2;
      const tip = x > 0 ? [0.003, 0.003] : [0.004, 0.02];
      const deep = mix(0.03, tip[0], v ** 1.25);
      const wide = mix(0.02, tip[1], v ** 1.1);
      // Forged square, not round.
      const [c, n] = [Math.cos(a), Math.sin(a)].map((q) => Math.sign(q) * Math.abs(q) ** 0.5);
      return V(x * (0.012 + k), n * wide, c * deep - 0.95 * k * k);
    };
    mesh(sheet(horn, [p.n(24), p.n(30)], { base: '#ffffff' }, true), iron, g).position.z =
      LONG - 0.045;
  }
  pipe(s, head, [V(0, -0.024, 0.036), V(0, 0.024, 0.036)], 0.004, iron);
  return g;
}

/** On the shoulder, stood on the floor like a stick, or hanging low from the hand. */
export type Carry = 'shoulder' | 'stick' | 'low';

/** How the arm is: its shoulder forward and out, its elbow, and how much of its swing is left walking. */
const ARMS: Record<Carry, [fore: number, out: number, elbow: number, swing: number]> = {
  shoulder: [-0.5, 0.16, -1.95, 0.15],
  stick: [-0.22, 0.26, -0.34, 0.35],
  low: [0.02, 0.16, -0.12, 0.6],
};

/** Puts a pickaxe in a hand: 0 its left, 1 its right. Gives back what keeps it there. */
export function carryPick(b: Fitted, i: 0 | 1, how: Carry) {
  const side = i ? -1 : 1;
  const arm = b.arms[i];
  const fist = frameHand(arm, side, b.mats, b.look.metal, 0.95);
  const pick = pickaxe(b.site);
  pick.userData.part = 'pickaxe';
  b.root.add(pick);
  const [fore, out, elbow, swing] = ARMS[how];
  const [at, to] = [V(0, 0, 0), V(0, 0, 0)];
  const [z, x, y] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  const turn = new THREE.Matrix4();
  return (_: number, w: number) => {
    const { group, low } = arm;
    group.rotation.x = fore + swing * w * group.rotation.x;
    group.rotation.z = side * out;
    low.rotation.x = elbow;
    b.root.updateWorldMatrix(true, true);
    b.root.worldToLocal(fist.localToWorld(at.set(0, 0.032, 0)));
    let grip = 0.2;
    if (how === 'shoulder') {
      // Over the shoulder, on the cloth.
      b.root.worldToLocal(b.chest.localToWorld(to.set(side * 0.27, 0.6, -0.04)));
      z.subVectors(to, at).normalize();
      x.set(0, 1, 0);
    } else if (how === 'stick') {
      z.set(side * 0.05, 1, -0.04).normalize();
      grip = Math.min(LONG - 0.12, at.y / z.y);
      x.set(1, 0, 0.35);
    } else {
      z.set(side * 0.04, -0.28, 1).normalize();
      grip = LONG * 0.62;
      x.set(0, 1, 0);
    }
    x.addScaledVector(z, -x.dot(z)).normalize();
    y.crossVectors(z, x);
    pick.quaternion.setFromRotationMatrix(turn.makeBasis(x, y, z));
    pick.position.copy(at).addScaledVector(z, -grip);
  };
}
