/**
 * What a blade fight sounds like (docs/specs/drive-blade.md): which recording each moment plays, how
 * loud, how high and from which side; and how a blade's hum bends as it moves. Pure.
 */

import type { DuelEvent, Vec2 } from './blade-duel';
import { isFinish, isKick, type MoveId } from './blade-moves';

export type BladeSound =
  | 'swing'
  | 'clash'
  | 'parry'
  | 'hit'
  | 'slice'
  | 'push'
  | 'fly'
  | 'flip'
  | 'land'
  | 'slam'
  | 'ignite'
  | 'wake'
  | 'ring'
  | 'sand'
  | 'bell'
  | 'jet'
  | 'beam'
  | 'clock'
  | 'dark'
  | 'blaze'
  | 'storm'
  | 'danger'
  | 'great';

/** What each place's power sounds like; the recording runs from the call, its warning included. */
export const CALLS: Record<string, BladeSound> = {
  'Ring fall': 'ring',
  'Sand wall': 'sand',
  Bell: 'bell',
  'Red jet': 'jet',
  Moonbeam: 'beam',
  'Soft clock': 'clock',
  Nightfall: 'dark',
  Wildfire: 'blaze',
  'Cave-in': 'sand',
  'Storm call': 'storm',
};

export interface BladeCue {
  kind: BladeSound;
  gain: number;
  pitch: number;
  pan: number;
}

/** -1 (left) to 1 (right) of where the camera looks. */
export function sideOf(ear: { pos: Vec2; view: number }, at: Vec2): number {
  const dx = at[0] - ear.pos[0];
  const dz = at[1] - ear.pos[1];
  const right = -Math.cos(ear.view) * dx + Math.sin(ear.view) * dz;
  return Math.max(-1, Math.min(1, right / 6));
}

/** The great swings sound deeper. */
const LONG = new Set<MoveId>([
  'whirl',
  'comet',
  'spin',
  'reap',
  'throw',
  'hammer',
  'scythe',
  'moonfall',
  'cyclone',
  'quiet',
  'petal',
  'butterfly',
]);

/** Up the five-note scale, one step for each blow turned back in a row. */
const STEPS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];
const climb = (streak: number) => STEPS[Math.max(0, Math.min(STEPS.length, streak) - 1)];

export function bladeCue(e: DuelEvent, ear: { pos: Vec2; view: number }): BladeCue | null {
  const own = (kind: BladeSound, gain: number, pitch = 1): BladeCue => ({
    kind,
    gain,
    pitch,
    pan: 0,
  });
  switch (e.type) {
    case 'swing': {
      const long = LONG.has(e.move) || isFinish(e.move);
      const mine = e.id === 0;
      return own('swing', mine ? 0.7 : 0.5, (long ? 0.75 : 1) * (mine ? 1 : 0.82));
    }
    case 'clash':
      if (e.air) return { ...own('parry', 1, 0.7), pan: sideOf(ear, e.pos) };
      // Blows turned back one after the other climb, a step of the scale each.
      return {
        ...own(e.parry ? 'parry' : 'clash', e.parry ? 0.9 : 0.75, climb(e.streak ?? 1)),
        pan: sideOf(ear, e.pos),
      };
    case 'hit':
      // A sole on a chest plate: a thud, no light in it.
      if (isKick(e.move)) return { ...own('slam', 0.8, 1.5), pan: sideOf(ear, e.pos) };
      return {
        ...own('hit', e.heavy ? 0.9 : 0.6, e.heavy ? 0.85 : 1.05),
        pan: sideOf(ear, e.pos),
      };
    case 'slice': {
      const small = e.kind === 'scuttler' || e.kind === 'mason';
      return own('slice', small ? 0.65 : 0.95, small ? 1.15 : 0.9);
    }
    case 'push':
      return own('push', e.id === 0 ? 0.9 : 0.7, e.id === 0 ? 1 : 0.85);
    case 'fly':
      return own('fly', 0.5 + Math.min(0.4, e.count * 0.1));
    case 'jump':
      return own('flip', e.id === 0 ? 0.5 : 0.35, 1 + e.turns * 0.12);
    case 'land':
      return own('land', e.id === 0 ? 0.4 : 0.3);
    case 'burst':
      return own('slam', e.r > 4 ? 1 : 0.6, e.r > 4 ? 0.9 : 1.2);
    case 'lock':
      return own('clash', 0.9, 0.8);
    case 'grind':
      return own('clash', 0.9, 0.65);
    case 'unlock':
      return own('slam', 0.9, e.won ? 1.1 : 0.85);
    // The shaft goes with a crack, higher than a body does.
    case 'snapped':
      return own('slice', 0.9, 1.4);
    case 'break':
      return own('parry', 0.6, 0.7);
    case 'stage':
      return own('ignite', 0.6, 0.9);
    case 'phase':
      return own('ignite', 0.9, 0.7);
    // A wall of earth coming down, then something small breaking out of its bud.
    case 'open':
      return own('slam', 0.8, 0.7);
    case 'hatch':
      return { ...own('slam', 0.4, 1.5), pan: sideOf(ear, e.pos) };
    case 'power':
      return own(CALLS[e.name] ?? 'wake', 1);
    // Only what no guard holds has this sound: you know it without looking.
    case 'tell':
      return e.red ? own('danger', 0.85) : null;
    case 'dodge':
      return e.red ? own('swing', 0.6, 0.6) : null;
    case 'combo':
      return own('great', 0.9);
    case 'early':
      return own('swing', 0.55, 0.9 + e.n * 0.12);
    case 'pulse':
      return own('slam', 1, 0.8);
    case 'sand':
      return own('push', 0.7, 1.5);
    default:
      return null;
  }
}

/** A blade's hum while its tip runs at `speed` m/s: it rises and swells as it sweeps past. */
export function humOf(speed: number): { gain: number; pitch: number } {
  const u = Math.min(1, speed / 32);
  return { gain: 0.1 + 0.34 * u, pitch: 1 + 0.75 * u };
}
