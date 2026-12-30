/**
 * The space mode's sound (docs/specs/drive-space.md, "Round 13: sound" and "Round 26: real
 * sounds"). components/space/sound.ts plays it from recordings.
 *
 * Pure: what each battle event sounds like, how loud and from which side, as heard from your ship,
 * and how your engine hums at a speed. The view plays it.
 */

import { type BattleEvent, BOOST, CRUISE, type RallyNews, type Vec3 } from './space';

/** What is heard only down in the canyon's mine (lib/art/space-canyon-sound.ts). */
export type MineKind = 'drip' | 'creak' | 'chain' | 'pick' | 'siren' | 'blast';

export type CueKind =
  | 'laser'
  | 'cannon'
  | 'spread'
  | 'laserFoe'
  | 'echo'
  | 'lance'
  | 'nova'
  | 'freeze'
  | 'shock'
  | 'shockwave'
  | 'laserAlly'
  | 'hit'
  | 'hitYou'
  | 'boom'
  | 'bigBoom'
  | 'bump'
  | 'sonic'
  | 'warp'
  | 'chime'
  | 'radio'
  | 'jam'
  | MineKind;

export interface Cue {
  kind: CueKind;
  /** 0 to 1. */
  gain: number;
  /** -1 (left) to 1 (right). */
  pan: number;
  /** 1 = as made; lower is deeper. */
  pitch: number;
  /** How far off it is, 0 (here) to 1 (the edge of hearing): the further, the duller. */
  far?: number;
}

/** Where you hear from: your ship. */
export interface Ear {
  pos: Vec3;
  /** Your heading round the up axis (0 = +z), as the rules keep it. */
  yaw: number;
}

/** Beyond this (metres) a sound is lost in the dark. */
export const HEAR = 1400;
/** How far a sound carries before it halves. */
const NEAR = 160;

/** How loud a sound `d` metres away is, 1 close by down to 0 at HEAR; `reach` carries it further. */
export function falloff(d: number, reach = 1): number {
  const r = d / reach;
  if (r >= HEAR) return 0;
  const k = 1 / (1 + (r / NEAR) ** 2);
  // Fades to nothing at the edge rather than stopping short.
  return k * Math.min(1, (HEAR - r) / (HEAR * 0.25));
}

/** Which side a sound comes from, -1 left to 1 right, as you face. */
export function panOf(ear: Ear, at: Vec3): number {
  const dx = at[0] - ear.pos[0];
  const dz = at[2] - ear.pos[2];
  if (Math.hypot(dx, dz) < 1) return 0;
  // Your right, with yaw 0 facing +z, is -x.
  const right = -Math.cos(ear.yaw) * dx + Math.sin(ear.yaw) * dz;
  const ahead = Math.sin(ear.yaw) * dx + Math.cos(ear.yaw) * dz;
  return Math.max(-1, Math.min(1, right / Math.hypot(right, ahead)));
}

const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A sound at a place in the battle, or null when it is too far to hear. */
function at(ear: Ear, pos: Vec3, kind: CueKind, gain: number, reach = 1, pitch = 1): Cue | null {
  const d = dist(ear.pos, pos);
  const g = gain * falloff(d, reach);
  if (g < 0.01) return null;
  return { kind, gain: g, pan: panOf(ear, pos), pitch, far: Math.min(1, d / (HEAR * reach)) };
}

/** A sound in your own cockpit: full, centred. */
const own = (kind: CueKind, gain: number, pitch = 1): Cue => ({ kind, gain, pan: 0, pitch });

/** The Mars Rally's sounds: the count, the flag, a gate, a lap, a landing, the lake, the fires. */
function rallyCue(what: RallyNews): Cue | null {
  if (what === 'count') return own('radio', 0.45, 0.8);
  if (what === 'go') return own('sonic', 0.6);
  if (what === 'gate') return own('chime', 0.25, 1.2);
  if (what === 'lap' || what === 'finish' || what === 'pit') return own('chime', 0.5);
  if (what === 'lost') return own('jam', 0.3);
  if (what === 'hot') return own('chime', 0.25, 0.8);
  if (what === 'hop') return own('sonic', 0.18, 1.5);
  if (what === 'grind') return own('chime', 0.25, 0.7);
  if (what === 'swing') return own('sonic', 0.3, 1.1);
  if (what === 'flip') return own('jam', 0.35, 0.8);
  if (what === 'beat') return own('cannon', 0.22, 1.9);
  if (what === 'blast') return own('boom', 0.2, 1.4);
  if (what === 'light') return own('bigBoom', 0.5, 0.72);
  if (what === 'wall') return own('sonic', 0.5, 0.75);
  return own('bump', what === 'land' ? 0.45 : 0.25, what === 'land' ? 0.8 : 1.3);
}

/** What an event sounds like from your ship, or null for one with no sound. */
export function cueFor(e: BattleEvent, ear: Ear): Cue | null {
  switch (e.type) {
    case 'shot':
      if (e.player) {
        if (e.look === 'twin') return own('cannon', 0.5);
        if (e.look === 'spread') return own('spread', 0.5);
        if (e.look === 'stasis') return own('freeze', 0.5);
        if (e.look === 'echo') return own('echo', 0.3);
        if (e.look === 'lance') return own('lance', 0.6);
        if (e.look === 'nova') return own('nova', 0.6);
        if (e.look === 'shock') return own('shock', 0.55);
        return own('laser', 0.45);
      }
      return at(ear, e.pos, e.side === 'raider' ? 'laserFoe' : 'laserAlly', 0.4);
    case 'hit':
      // A pirate's hit right on you is felt, not only heard.
      if (e.side === 'raider' && dist(ear.pos, e.pos) < 20) return own('hitYou', 0.8);
      // An Echo ray hums as it burns; it does not ping on every beat.
      if (e.look === 'echo') return null;
      return at(ear, e.pos, 'hit', 0.55);
    case 'boom':
      if (e.big) return at(ear, e.pos, 'bigBoom', 1, 5);
      return at(
        ear,
        e.pos,
        'boom',
        e.kind === 'sputnik' ? 0.55 : 0.8,
        2,
        e.kind === 'sputnik' ? 1.3 : 1,
      );
    case 'shockwave':
      return own('shockwave', 1);
    case 'charged':
      return own('chime', 0.6, 0.75);
    case 'wreck':
      return e.player ? own('bigBoom', 1, 0.9) : null;
    case 'blast':
      return at(ear, e.pos, 'boom', e.far ? 0.5 : 0.8, e.far ? 4 : 2, e.far ? 0.7 : 1);
    case 'mine':
      return e.you ? own('boom', 1) : at(ear, e.pos, 'boom', 0.8, 2);
    case 'target':
      return at(ear, e.pos, 'bigBoom', 0.9, 4, 1.1);
    case 'vent':
      return at(ear, e.pos, 'boom', 0.9, 3, 0.8);
    case 'bump':
      return own('bump', 0.7);
    case 'sonic':
      return own('sonic', 0.8);
    case 'warp':
      return own('warp', 0.8);
    case 'drive':
      return e.on ? own('warp', 0.6, 0.6) : null;
    case 'hoop':
      return own('chime', 0.5);
    case 'repair':
    case 'fixed':
      return own('chime', 0.4, 0.8);
    case 'streak':
      return own('chime', 0.35, 1 + Math.min(4, e.count) * 0.12);
    case 'radio':
      return own('radio', 0.35);
    case 'rally':
      return rallyCue(e.what);
    case 'boarders':
      return e.what === 'off'
        ? own('chime', 0.4, 0.9)
        : e.what === 'on'
          ? own('bump', 0.6, 1.3)
          : null;
    case 'bite':
      return own('bump', 0.35, 1.9);
    case 'jammed':
      return own('jam', 0.5);
    default:
      return null;
  }
}

export interface EngineTone {
  /** The hum's base frequency, Hz. */
  freq: number;
  /** The hum's loudness, 0 to 1. */
  gain: number;
  /** The deep rumble under it (the boost), 0 to 1. */
  rumble: number;
}

/** Your engine at a speed: a low hum that rises with speed and roars under boost. */
export function engineTone(speed: number, boost: boolean, alive = true): EngineTone {
  if (!alive) return { freq: 40, gain: 0, rumble: 0 };
  const u = Math.max(0, Math.min(1.6, speed / BOOST));
  return {
    freq: 42 + 38 * u,
    gain: 0.1 + 0.12 * Math.min(1, speed / CRUISE),
    rumble: boost ? 0.5 : 0.08 + 0.12 * u,
  };
}
