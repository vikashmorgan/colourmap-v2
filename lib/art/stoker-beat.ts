/**
 * The beat a steam robot walks along the wall of the old mine (docs/specs/drive-canyon-crew.md): he
 * stands at his place, walks off, stands and looks round there, and walks back. Pure.
 */

import { besideCanyon, canyonAt, canyonProfile, onCanyon, type Post } from './space-canyon-land';

/** How far he goes (m), how long he stands at each end, and how long he takes to turn (s). */
export const BEAT = { far: 9, stands: 13, turns: 1.6 };
const ease = (v: number) => {
  const u = Math.max(0, Math.min(1, v));
  return u * u * (3 - 2 * u);
};

export interface BeatNow {
  /** How far along the way he is from his place (m). */
  along: number;
  /** How far round he is turned from looking at the way (0) to walking up it (1) or down it (-1). */
  turned: number;
  /** 0 standing, 1 walking. */
  walk: number;
}

/** Where he is on his beat at second `t`, at `pace` metres a second. */
export function beatAt(t: number, pace: number): BeatNow {
  const { far, stands, turns } = BEAT;
  const goes = far / pace;
  const half = stands + turns * 2 + goes;
  const u = ((t % (half * 2)) + half * 2) % (half * 2);
  const back = u >= half;
  const v = (back ? u - half : u) - stands;
  const gone = Math.max(0, Math.min(1, (v - turns) / goes));
  const turned = ease(v / turns) * ease((half - stands - v) / turns);
  // His feet move while he turns too.
  const walk = v <= 0 ? 0 : Math.min(1, v / 0.35, (half - stands - v) / 0.35);
  return { along: far * (back ? 1 - gone : gone), turned: back ? -turned : turned, walk };
}

/** The same, on the ground of the canyon beside `post`: where he stands and which way he faces. */
export function onBeat(post: Post, now: BeatNow): { at: [number, number, number]; yaw: number } {
  const home = onCanyon(post.at[0], post.at[2]);
  const s = home.s + now.along;
  const [x, z] = besideCanyon(s, home.off);
  const up = canyonAt(s).yaw + (now.turned < 0 ? Math.PI : 0);
  const round = Math.atan2(Math.sin(up - post.yaw), Math.cos(up - post.yaw));
  return {
    at: now.along === 0 ? post.at : [x, canyonProfile(s, home.off), z],
    yaw: post.yaw + round * Math.abs(now.turned),
  };
}
