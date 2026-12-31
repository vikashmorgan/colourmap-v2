/**
 * Robots who push carts of ore along the way of the Canyon Race and hurry them aside as you come
 * (docs/specs/drive-canyon-race.md, "Carts in the way"). Asked 2026-12-29: "more robots pushing
 * cartwheels out of the way. They really give the mining vibes." Pure; the looks are
 * components/space/canyon-carts.ts.
 */

import { besideCanyon, canyonAt, canyonHalf, canyonProfile, SPLITS } from './space-canyon-land';

/** A mine cart, a hand cart on two great spoked wheels, a wheelbarrow. */
export type CartKind = 'tub' | 'hand' | 'barrow';
export interface Pusher {
  s: number;
  /** Where he works, beside the middle of the way (m, + left). */
  off: number;
  kind: CartKind;
  /** His own beat, 0 to 1. */
  beat: number;
}

/** In twos and threes: most in the old mine, some in the canyon and by the town. None by the start,
 * which has its own show, in the yellow hall or in the dark passage. */
export const PUSHERS: Pusher[] = (
  [
    [872, 12, 'hand'],
    [890, -14, 'tub'],
    [985, -10, 'barrow'],
    [1006, 13, 'tub'],
    [1500, 9, 'hand'],
    [1524, -12, 'barrow'],
    [1965, 14, 'tub'],
    [3226, -12, 'hand'],
    [3250, 13, 'tub'],
    [3852, 11, 'hand'],
    [3878, -12, 'tub'],
    [4145, 26, 'tub'],
    [4162, 17, 'hand'],
    [4186, 12, 'barrow'],
    [4210, 23, 'hand'],
    [4320, 24, 'tub'],
    [4368, 10, 'hand'],
    [4390, 24, 'tub'],
    [4412, 9, 'barrow'],
    [4460, 20, 'tub'],
    [4482, 24, 'hand'],
    [4512, 12, 'tub'],
    [4534, 20, 'barrow'],
    [4582, 17, 'hand'],
    [4638, 17, 'tub'],
    [4660, 25, 'barrow'],
    [4682, 18, 'hand'],
    [4736, 9, 'tub'],
    [4752, -12, 'hand'],
    [5142, -10, 'tub'],
    [5166, 11, 'hand'],
    [6420, -9, 'tub'],
    [6446, 10, 'hand'],
    [7154, 12, 'barrow'],
    [7176, -11, 'tub'],
    [7290, 9, 'hand'],
  ] as const
).map(([s, off, kind], i) => ({ s, off, kind, beat: (i * 0.618) % 1 }));

/** How far to and fro along the way he pushes (m to each side), and how fast (m/s). */
const REACH = 7;
const PACE = 2.4;
/** How fast he runs from you, and goes back to work after (m/s). */
const RUN = 24;
const BACK = 4.5;
/** He starts to run when you are this near before him, and stays aside until you are past (m). */
export const NEAR = { before: 115, after: 20 };
/** He stands at least this far from the middle then, and this far from where you ride (m). */
const ASIDE = 18;
export const ROOM = 12;

/** Which way he runs, + out to his own side: whichever does not take him across before you. */
export const runsOut = (p: Pusher, you: number): boolean =>
  Math.sign(p.off) * you <= Math.abs(p.off);

/** Where he runs to: out past where you ride, or in toward the middle when you ride high on his side. */
export function awayFrom(p: Pusher, you: number, out = runsOut(p, you)): number {
  const side = Math.sign(p.off);
  if (out) return side * Math.min(canyonHalf(p.s) - 1, Math.max(ASIDE, side * you + ROOM));
  const wall = SPLITS.find((c) => p.s > c.from - 20 && p.s < c.to + 20);
  const least = wall ? side * wall.off + wall.half + 3 : -ASIDE;
  return side * Math.max(least, Math.min(Math.abs(p.off), side * you - ROOM) - 6);
}

export interface PusherNow {
  /** Seconds he has pushed. */
  gone: number;
  /** Where he is beside the middle of the way (m), and where he is off to. */
  off: number;
  to: number;
  /** Whether he went out to his own side. */
  out: boolean;
  /** At work, running from you, or standing aside until you are past. */
  does: 'works' | 'runs' | 'waits' | 'returns';
  /** Metres his wheels have rolled. */
  rolled: number;
  /** Where he faces. */
  yaw: number;
}

/** To and fro: where along his reach he is (-1 to 1), and which way he goes. */
function toAndFro(p: Pusher, gone: number): { at: number; dir: 1 | -1 } {
  const u = ((((gone * PACE) / (4 * REACH) + p.beat) % 1) + 1) % 1;
  return u < 0.5 ? { at: u * 4 - 1, dir: 1 } : { at: 3 - u * 4, dir: -1 };
}

export function atPush(p: Pusher): PusherNow {
  const along = canyonAt(p.s).yaw;
  const yaw = toAndFro(p, 0).dir > 0 ? along : along + Math.PI;
  return { gone: 0, off: p.off, to: p.off, out: true, does: 'works', rolled: 0, yaw };
}

/** Moves him on. `you`: how far before you he is and how far beside the middle you ride (m), or null
 * when nobody races by. */
export function stepPusher(
  p: Pusher,
  now: PusherNow,
  you: { ahead: number; off: number } | null,
  dt: number,
) {
  const scared = !!you && you.ahead < NEAR.before && you.ahead > -NEAR.after;
  if (you && scared) {
    if (now.does === 'works' || now.does === 'returns') now.out = runsOut(p, you.off);
    // He watches you as you come, and not any more once you are beside him.
    if (you.ahead > 0) now.to = awayFrom(p, you.off, now.out);
  }
  if (!scared) now.to = p.off;
  const far = now.to - now.off;
  const step = Math.min(Math.abs(far), (scared ? RUN : BACK) * dt);
  now.off += Math.sign(far) * step;
  const there = Math.abs(far) - step < 0.05;
  now.does = scared ? (there ? 'waits' : 'runs') : there ? 'works' : 'returns';
  if (now.does === 'works') now.gone += dt;
  now.rolled += now.does === 'works' ? PACE * dt : step;
  const along = canyonAt(p.s).yaw;
  let face = now.yaw;
  if (now.does === 'works') face = toAndFro(p, now.gone).dir > 0 ? along : along + Math.PI;
  else if (now.does !== 'waits') face = along + (Math.sign(far) * Math.PI) / 2;
  const turn = Math.atan2(Math.sin(face - now.yaw), Math.cos(face - now.yaw));
  // Quick on his feet when he runs, slow round the bend with a full cart.
  now.yaw += turn * Math.min(1, dt * (scared ? 11 : 2.2));
}

/** Where he is now, over the desert floor. */
export function pusherAt(p: Pusher, now: PusherNow): [number, number, number] {
  const s = p.s + REACH * toAndFro(p, now.gone).at;
  const [x, z] = besideCanyon(s, now.off);
  return [x, canyonProfile(s, now.off), z];
}
