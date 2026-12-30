/**
 * What the shooting on the way up to the radio tower sounds like (docs/specs/drive-radio-tower.md):
 * which recording each moment plays, how loud, how high and from which side. Pure.
 */

import type { Vec2 } from './blade-duel';
import { PUNCHES } from './combat';
import type { CoverEvent, CoverFight, RobotKind } from './cover-fight';

export type CoverSound =
  | 'gun'
  | 'laser'
  | 'big'
  | 'thump'
  | 'slide'
  | 'swing'
  | 'fist'
  | 'hums'
  | 'opens'
  | 'armed'
  | 'drum'
  | 'rifle'
  | 'chip'
  | 'metal'
  | 'broke'
  | 'fell'
  | 'hurt'
  | 'cover'
  | 'fill'
  | 'leap'
  | 'land'
  | 'freeze'
  | 'thaw'
  | 'pick'
  | 'wake'
  | 'clear';

export interface CoverCue {
  kind: CoverSound;
  gain: number;
  pitch: number;
  /** -1 left, 1 right of where you look. */
  pan: number;
}

/** How loud something is from here, and from which side. */
function heard(d: CoverFight, at: Vec2, gain: number): { gain: number; pan: number } {
  const [dx, dz] = [at[0] - d.you.pos[0], at[1] - d.you.pos[1]];
  const far = Math.hypot(dx, dz);
  const { yaw } = d.you.aim;
  const right = -Math.cos(yaw) * dx + Math.sin(yaw) * dz;
  return {
    gain: gain / (1 + (far / 16) ** 2),
    pan: Math.max(-1, Math.min(1, right / Math.max(6, far))),
  };
}

const own = (kind: CoverSound, gain: number, pitch = 1): CoverCue => ({
  kind,
  gain,
  pitch,
  pan: 0,
});

export function coverCue(e: CoverEvent, d: CoverFight): CoverCue | null {
  // In the long second everything is lower and slower.
  const slow = d.second ? 0.72 : 1;
  const who = (id: number) => d.robots.find((r) => r.id === id);
  const at = (kind: CoverSound, pos: Vec2, gain: number, pitch = 1): CoverCue => ({
    kind,
    pitch: pitch * slow,
    ...heard(d, pos, gain),
  });
  switch (e.type) {
    case 'shot':
      if (e.big) return own('big', 0.75, 0.75);
      // The laser is lighter, and there are many of them.
      return d.you.gun === 'laser' ? own('laser', 0.3, 1.25 * slow) : own('gun', 0.62, slow);
    case 'bolt': {
      const by = d.bolts.find((b) => b.id === e.id)?.by;
      const kind: RobotKind | undefined = by === undefined ? undefined : who(by)?.kind;
      return at(kind === 'hat' ? 'rifle' : 'drum', [e.from[0], e.from[2]], 1);
    }
    case 'chip':
      return at('chip', [e.at[0], e.at[2]], 0.5, 1.2);
    case 'hit':
      // The thump of a strong one: deep, and near.
      if (e.big || (e.fist && d.you.fists.n === PUNCHES.length - 1)) return own('thump', 0.8, 0.7);
      if (e.fist) return at('fist', [e.at[0], e.at[2]], 1.2, e.broke ? 0.8 : 1);
      return at(e.broke ? 'broke' : 'metal', [e.at[0], e.at[2]], 1.3);
    case 'crash': {
      const r = who(e.id);
      const big = r?.kind === 'boxer' || r?.kind === 'boss';
      return r ? at('fell', [e.at[0], e.at[2]], big ? 2 : 1.5, big ? 0.72 : 1) : null;
    }
    case 'leap': {
      const r = who(e.id);
      return r ? at('leap', r.pos, 1, r.kind === 'boxer' ? 0.75 : 1.1) : null;
    }
    case 'land': {
      const r = who(e.id);
      return r ? at('land', r.pos, 1, r.kind === 'boxer' ? 0.8 : 1.1) : null;
    }
    case 'slide':
      return own('slide', 0.45, 0.6);
    case 'swing':
      return own('swing', 0.4, 1.3);
    case 'hums':
      return own('hums', 0.4);
    case 'opens':
      return own('opens', 0.6, 0.7);
    case 'armed':
      return own('armed', 0.6);
    case 'hurt':
      return own('hurt', 0.8);
    case 'cover':
      return own('cover', 0.4);
    case 'fill':
      return own('fill', 0.35);
    case 'freeze':
      return own(e.on ? 'freeze' : 'thaw', 0.7);
    case 'pick':
      return own('pick', 0.4, 0.9 + e.n * 0.12);
    case 'stage':
    case 'call':
      return own('wake', 0.5);
    case 'clear':
      return own('clear', 0.5);
    default:
      return null;
  }
}
