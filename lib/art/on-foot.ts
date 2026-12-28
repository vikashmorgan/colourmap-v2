/**
 * How fast you go on foot (docs/specs/drive-mothership.md, "Your walk and your sprint"), the same
 * wherever you walk: the hangar, the towns, the desert. Asked 2026-12-27: "if you run for a long time,
 * it runs faster … after a few seconds of moving, he accelerates". You set off at a walk; keep going
 * and you work up to a sprint. Letting go, backing away or meeting a wall starts it again.
 */

import type { Roll } from './roll';

/** Whoever goes on foot. `going`: seconds they have kept it up; without it they have just set off. */
export interface OnFoot {
  speed: number;
  going?: number;
  /** The roll they are in (roll.ts), and seconds on their feet since the last. */
  roll?: Roll | null;
  rested?: number;
}

/** Seconds you walk before you speed up, with Run held or the stick pushed all the way, and how long
 * it then takes to be at full speed. */
export const SPRINT = { after: 2.4, held: 0.8, build: 1.8 };
/** Pushed less than this, you stay at a walk. */
const PUSHED = 0.6;

/** The speed you want now (m/s), forwards. Call it once a step: it counts how long you have gone. */
export function paceOf(
  who: OnFoot,
  pad: { y: number; run?: boolean },
  top: { walk: number; run: number },
  dt: number,
): number {
  if (pad.y < PUSHED) {
    who.going = 0;
    return Math.max(0, pad.y) * top.walk;
  }
  // Stopped by hand, in a talk or a film, you set off anew.
  const kept = who.speed > 0.4 ? (who.going ?? 0) : Math.min(who.going ?? 0, 0.3);
  const faster = pad.run && kept < SPRINT.after ? SPRINT.after / SPRINT.held : 1;
  who.going = kept + dt * faster;
  const k = Math.min(1, (who.going - SPRINT.after) / SPRINT.build);
  const up = k > 0 ? k * k * (3 - 2 * k) : 0;
  return pad.y * (top.walk + (top.run - top.walk) * up);
}

/** Something stopped you short: you set off again from a walk. */
export function brokeStride(who: OnFoot) {
  who.going = 0;
}
