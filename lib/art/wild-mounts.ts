/**
 * The wild snails of the dunes (docs/specs/drive-lizard.md): how a few of them wander about near
 * you, take fright and roll away in their shells until they are out of breath. How a snail itself
 * moves is snail.ts; here is what it wants. Pure: no three.js.
 */

import type { Land, RidePad, Vec2 } from './lizard-ride';
import { boostSnail, newSnail, type Snail, stepSnail } from './snail';

export interface Wild {
  id: number;
  snail: Snail;
  /** You have ridden it: it no longer runs from you, and waits where you left it. */
  tame: boolean;
  /** Rolls left in it before it is out of breath. */
  breath: number;
  /** Seconds it has not seen you. */
  calm: number;
  /** The way it means to go, and seconds until it changes its mind. */
  way: number;
  turnAt: number;
}

export const HERD = {
  count: 3,
  /** How far off they wander into the dunes round you (m). */
  near: 80,
  far: 150,
  /** Left this far behind, one turns up ahead of you again. */
  lost: 340,
  /** From this near it sees you, and rolls away; crawling it knows you behind it a little longer. */
  sees: 48,
  /** Rolls it has in it, and how long unseen gives it its breath back (s). */
  breath: 2,
  easy: 12,
} as const;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A place in the dunes, off to one side of the way you go. */
function place(land: Land, you: { pos: Vec2; yaw: number }, side: number, d: number): Vec2 {
  const a = you.yaw + side;
  return land.hold([you.pos[0] + Math.sin(a) * d, you.pos[1] + Math.cos(a) * d], 8);
}

export function newHerd(land: Land, you: { pos: Vec2; yaw: number }, rand: () => number): Wild[] {
  return Array.from({ length: HERD.count }, (_, i) => {
    const d = HERD.near + ((HERD.far - HERD.near) * i) / (HERD.count - 1);
    const way = rand() * Math.PI * 2;
    return {
      id: i + 1,
      snail: newSnail(land, place(land, you, [0.5, -0.65, 0.95][i % 3], d), way),
      tame: false,
      breath: HERD.breath,
      calm: 0,
      way,
      turnAt: 2 + rand() * 4,
    };
  });
}

/** What a wild one steers: away from you when it is afraid, else wherever it likes. */
function brain(w: Wild, d: number, away: number, land: Land, rand: () => number, dt: number) {
  const s = w.snail;
  const afraid = !w.tame && d < HERD.sees * (w.calm < 1 ? 1.5 : 1);
  w.calm = afraid ? 0 : w.calm + dt;
  if (w.calm > HERD.easy) w.breath = HERD.breath;
  w.turnAt -= dt;
  if (afraid) {
    w.way = away;
    if (w.breath > 0 && boostSnail(s)) w.breath--;
  } else if (w.turnAt <= 0) {
    w.way = wrap(w.way + (rand() - 0.5) * 2.4);
    w.turnAt = 3 + rand() * 5;
  }
  // Round what stands in its way.
  const to: Vec2 = [s.pos[0] + Math.sin(w.way) * 16, s.pos[1] + Math.cos(w.way) * 16];
  const at = land.hold(to, 4, s.y);
  if (Math.hypot(at[0] - to[0], at[1] - to[1]) > 0.5)
    w.way = Math.atan2(at[0] - s.pos[0], at[1] - s.pos[1]);
  // It keeps an eye on you while you are near, over its shoulder if it must.
  s.look = !w.tame && d < HERD.sees * 1.5 ? clamp(wrap(away + Math.PI - s.yaw), -2.2, 2.2) : 0;
  const off = wrap(w.way - s.yaw);
  const y = afraid ? 1 : w.tame ? 0 : 0.3;
  return { x: clamp(-off * 1.6, -1, 1) * (y > 0 ? 1 : 0), y, fire: false } satisfies RidePad;
}

/** One step of all of them but the one you sit on. Tells which have just seen you coming. */
export function stepHerd(
  herd: Wild[],
  you: { pos: Vec2; yaw: number },
  on: number | null,
  land: Land,
  rand: () => number,
  dt: number,
): number[] {
  const seen: number[] = [];
  for (const w of herd) {
    if (w.id === on) continue;
    const [dx, dz] = [w.snail.pos[0] - you.pos[0], w.snail.pos[1] - you.pos[1]];
    const d = Math.hypot(dx, dz);
    if (d > HERD.lost) {
      const at = place(land, you, (rand() - 0.5) * 1.6, HERD.far + rand() * 60);
      w.way = rand() * Math.PI * 2;
      w.snail = newSnail(land, at, w.way);
      Object.assign(w, { tame: false, breath: HERD.breath, calm: 1 });
      continue;
    }
    const before = w.calm;
    const pad = brain(w, d, Math.atan2(dx, dz), land, rand, dt);
    if (before >= 1 && w.calm === 0) seen.push(w.id);
    stepSnail(w.snail, land, pad, dt);
  }
  return seen;
}
