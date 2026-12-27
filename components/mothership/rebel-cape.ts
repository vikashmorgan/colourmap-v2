/**
 * A cape on somebody who walks, runs and rides through the game (docs/specs/drive-mothership.md, "His
 * cape"). The cloth is components/robots/cape.ts; here it gets its dye, and the wind of its owner's own
 * speed and turns, so that it streams at a run and falls when he stands.
 */

import * as THREE from 'three';
import type { Dressed } from '@/components/mothership/cowboy';
import { stuffs, type Wear } from '@/components/mothership/tailor';
import { buildCape, type CapeKind, type Weather } from '@/components/robots/cape';
import { shop, type Tone } from '@/components/robots/kit';

const BURGUNDY = { base: '#5a2a26', worn: '#936850', deep: '#231110' };
const SAND = { base: '#a98d68', worn: '#bea074', deep: '#3b3024' };
const BROWN = { base: '#4a3a2c', worn: '#8a7153', deep: '#1e1710' };
const DYE: Record<CapeKind, typeof BURGUNDY> = {
  cape: BURGUNDY,
  halfcape: BURGUNDY,
  sidecape: BURGUNDY,
  splitcape: BROWN,
  torncape: SAND,
  greatcape: BURGUNDY,
  hoodcape: BROWN,
  stripedcape: BURGUNDY,
};
/** The air on Mars is never quite still, and never blows it off him (m/s). */
const [BREEZE, STORM] = [1.2, 11];

/** What it falls on behind somebody astride (his own space): the back of the animal, round at its sides. */
export const saddle = (x: number) => 0.83 - 2.2 * Math.max(0, Math.abs(x) - 0.36);

/** Puts it on, once its owner stands. Gives back what moves it: call it last, after the pose. */
export function wearCape(
  body: Dressed,
  kind: CapeKind,
  env: THREE.Texture | null,
  tone: Tone,
  fine: boolean,
  /** Its cloth, in place of the one each kind has. */
  dye: Wear = DYE[kind],
) {
  const site = { p: shop(env, fine, tone.chrome), t: tone };
  const cape = buildCape(kind, site, body, dye, stuffs(env).weave);
  cape.mesh.castShadow = cape.mesh.receiveShadow = true;
  const at = new THREE.Vector3();
  const was = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  let yaw: number | null = null;
  let speed = 0;
  return (dt: number, floor?: Weather['floor']) => {
    if (dt <= 0) return;
    const { root } = body;
    root.updateWorldMatrix(true, false);
    at.setFromMatrixPosition(root.matrixWorld);
    ahead.setFromMatrixColumn(root.matrixWorld, 2);
    const size = ahead.length() || 1;
    ahead.divideScalar(size);
    const now = Math.atan2(ahead.x, ahead.z);
    const turn = yaw === null ? 0 : Math.atan2(Math.sin(now - yaw), Math.cos(now - yaw));
    const gone = yaw === null ? 0 : was.subVectors(at, was).dot(ahead) / size / dt;
    yaw = now;
    was.copy(at);
    speed += (THREE.MathUtils.clamp(gone, -2, STORM) - speed) * (1 - Math.exp(-dt * 5));
    const wind = Math.min(STORM, BREEZE + speed * 1.2);
    cape.go(Math.min(dt, 0.1), { wind, spin: turn, floor });
  };
}
