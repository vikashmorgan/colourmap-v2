/**
 * Who you fight as with the light blade (docs/specs/drive-blade.md, "Who you fight as"): any robot the
 * robot builder can make. Kept on this device, apart from the robot you built.
 */

import { type RobotBuild, toBuild } from '@/lib/art/robot-build';
import { loadRobot } from '@/lib/my-robot';

export const FIGHTER_KEY = 'drive.blade.robot';

/** Its parts in one order, so that two of the same robot read the same. */
const spelled = (b: RobotBuild) =>
  JSON.stringify(Object.entries(toBuild(b)).sort(([a], [z]) => (a < z ? -1 : 1)));

/** The other robot you chose last, or undefined while you fight as your own. */
export function lastFighter(): RobotBuild | undefined {
  try {
    const kept: unknown = JSON.parse(window.localStorage.getItem(FIGHTER_KEY) ?? 'null');
    if (kept && typeof kept === 'object' && !Array.isArray(kept)) return toBuild(kept);
  } catch {
    // Storage is closed, or what is in it is not ours: you go as yourself.
  }
  return undefined;
}

/** Who fights: the one you chose last, or your own robot. */
export const loadFighter = (): RobotBuild => lastFighter() ?? loadRobot();

/** Your own robot is not copied: the fight goes on following it. False when this browser keeps nothing. */
export function keepFighter(build: RobotBuild): boolean {
  try {
    if (spelled(build) === spelled(loadRobot())) window.localStorage.removeItem(FIGHTER_KEY);
    else window.localStorage.setItem(FIGHTER_KEY, JSON.stringify(build));
    return true;
  } catch {
    return false;
  }
}
