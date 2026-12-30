/**
 * How what comes at you takes a hit (docs/specs/drive-combat.md, "Every hit is seen"): the whole of it
 * goes along with the shot or the blow, and stands as before a moment later (lib/art/combat.ts). Men
 * bend in the back and the neck too: reelOf() is for them.
 */

import * as THREE from 'three';
import { flinch } from '@/lib/art/combat';
import { type Foe, type FoeKind, likeCrab } from '@/lib/art/lizard-ride';

/** How far the body bends: forward (+) or back, and to his right (+) or left. */
export function reelOf(c: Pick<Foe, 'struck' | 'sent' | 'yaw' | 'state'>): [number, number] {
  if (c.struck === undefined || c.state === 'pop') return [0, 0];
  const k = flinch(c.struck);
  const way = (c.sent ?? 0) - c.yaw;
  return [k * Math.cos(way), -k * Math.sin(way)];
}

/** How far each kind is tipped over (radians); the others by how heavy they are. */
const TIPS: Partial<Record<FoeKind, number>> = {
  nest: 0,
  scorpion: 0.16,
  lizardman: 0.1,
  chief: 0.03,
  scavenger: 0.1,
  gunner: 0.12,
  treads: 0.05,
  warlord: 0.05,
};
const still = new WeakMap<THREE.Object3D, THREE.Quaternion>();

/** Before a body is drawn again: it stands as it stood before the last tip(). */
export function upright(g: THREE.Object3D) {
  const q = still.get(g);
  if (q) g.quaternion.copy(q);
  still.delete(g);
}

/** Tips a drawn body over, away from what hit it. */
export function tip(g: THREE.Object3D, c: Pick<Foe, 'kind' | 'struck' | 'sent' | 'state'>) {
  if (c.struck === undefined || c.state === 'pop') return;
  const k = flinch(c.struck) * (TIPS[c.kind] ?? (likeCrab(c.kind) === 'brute' ? 0.2 : 0.45));
  if (k < 0.002) return;
  still.set(g, g.quaternion.clone());
  const [s, z] = [Math.sin(c.sent ?? 0), Math.cos(c.sent ?? 0)];
  g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(z, 0, -s), k));
}
