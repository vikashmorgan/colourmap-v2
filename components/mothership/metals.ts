/** The metals and the light the Rebels share (docs/specs/drive-mothership.md, "The Rebels"). */

import type * as THREE from 'three';
import type { Stuff } from '@/components/mothership/tailor';

export type Mats = Record<Stuff, THREE.Material>;
export const BRONZE = '#7a5a40';
export const DARK = '#2b211b';
export const STEEL = '#8d8074';
/** His warm orange, as a line of light. */
export const LINE = '#ff9a3c';
