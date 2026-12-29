/**
 * Eclipse's head (docs/specs/drive-blade.md): the hammerhead of the robot heads in black, one red neon
 * bar for eyes. Asked 2026-12-29: "Don't make that eclipse head, boss"; then, of four, "Hammer".
 */

import * as THREE from 'three';
import { type Recipe, robotHead } from '@/components/robots/head';

export const HAMMER: Recipe = {
  skull: 'hammer',
  face: 'neonBar',
  neck: 'bellows',
  tone: {
    plate: '#231d1e',
    second: '#0f0c0d',
    dark: '#0a0808',
    trim: '#5a4a40',
    pad: '#1a1212',
    light: '#ff2a1a',
    painted: false,
  },
};
/** Robot heads are built life-size; this body wears its own bigger, its middle this far over the neck (m). */
const SCALE = 1.75;
const MIDDLE = 0.25;

export function rivalHead(env: THREE.Texture | null, fine = true): THREE.Group {
  const { group } = robotHead(HAMMER, env, fine);
  group.scale.setScalar(SCALE);
  group.position.y = MIDDLE;
  return new THREE.Group().add(group);
}
