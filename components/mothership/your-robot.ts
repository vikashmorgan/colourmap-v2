/**
 * The robot you play (docs/specs/drive-mothership.md, "Your robot"): the one you built in the robot
 * builder, whole, on the bones everybody else walks on. Until you build one it is the yellow robot.
 *
 *   const body = yourBody(env, fine);         // like rebelRobot(), with all he carries
 *   const flow = yourCape(body, env, fine);   // once he stands: null, or the last call of each frame
 */

import type * as THREE from 'three';
import type { Dressed } from '@/components/mothership/cowboy';
import { wearCape } from '@/components/mothership/rebel-cape';
import { bodyOf, toneOf, wearOf } from '@/components/robot-builder/body';
import type { MainCape } from '@/lib/art/main-cape';
import { DYES, hexOf, isCape, type RobotBuild } from '@/lib/art/robot-build';
import { loadRobot } from '@/lib/my-robot';

/** `cape`: another than the one he was built with. */
export function yourBuild(cape?: MainCape): RobotBuild {
  const b = loadRobot();
  if (cape === undefined || (cape === 'none' && !isCape(b.back))) return b;
  return { ...b, back: cape };
}

export const yourBody = (env: THREE.Texture | null, fine = true, b = yourBuild()): Dressed =>
  bodyOf(b, env, fine);

export const yourCape = (
  body: Dressed,
  env: THREE.Texture | null,
  fine = true,
  b = yourBuild(),
): ReturnType<typeof wearCape> | null =>
  isCape(b.back)
    ? wearCape(body, b.back, env, toneOf(b), fine, wearOf(hexOf(DYES, b.capeDye)))
    : null;
