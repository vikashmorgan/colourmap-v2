/**
 * Cactus brawlers (docs/specs/drive-arena.md): an enemy type asked for 2026-12-17, "a cactus puncher
 * dude with sunglasses". Original designs: walking cacti on short legs who fight bare-fisted, with
 * a boxer's guard, wrapped knuckles, shades and a flower on top. The model is
 * components/drive/cactus.ts.
 */

export type CactusShape = 'saguaro' | 'barrel';
export type CactusShades = 'aviator' | 'round' | 'visor';

export interface CactusSpec {
  id: string;
  name: string;
  role: string;
  shape: CactusShape;
  skin: string;
  /** Spines and knuckle wraps. */
  spine: string;
  wrap: string;
  flower: string;
  shades: CactusShades;
  /** Lens colour: dark glass or a mirror tint. */
  lens: string;
  /** Standing height in metres. */
  height: number;
}

export const CACTI: CactusSpec[] = [
  {
    id: 'sol',
    name: 'Sol',
    role: 'Tall saguaro boxer: long jabs, a big right hand.',
    shape: 'saguaro',
    skin: '#4f9a48',
    spine: '#f0e2c0',
    wrap: '#c8402a',
    flower: '#f06aa0',
    shades: 'aviator',
    lens: '#c08a30',
    height: 2.0,
  },
  {
    id: 'burr',
    name: 'Burr',
    role: 'Short round barrel cactus: hard to knock back, heavy hooks.',
    shape: 'barrel',
    skin: '#5a9c4e',
    spine: '#f4d27a',
    wrap: '#e8dcc0',
    flower: '#f2b830',
    shades: 'round',
    lens: '#1a1410',
    height: 1.45,
  },
  {
    id: 'thorn',
    name: 'Thorn',
    role: 'Lean desert brawler in a mirror visor: quick, never stops moving.',
    shape: 'saguaro',
    skin: '#3f8a5a',
    spine: '#e8e0d0',
    wrap: '#2a2a30',
    flower: '#f07a3a',
    shades: 'visor',
    lens: '#6ab0d8',
    height: 1.8,
  },
];

export function cactusById(id: string): CactusSpec {
  return CACTI.find((c) => c.id === id) ?? CACTI[0];
}

/** Joint angles for a punch, radians, added over a boxer's guard. */
export interface PunchPose {
  shoulder: number;
  elbow: number;
  /** Body turn into the punch. */
  twist: number;
  lean: number;
}

/**
 * A hook as strike goes 0 → 1: the elbow stays bent near a right angle and the fist swings round
 * from the side in a flat arc, the whole body turning through it. `swing` is the shoulder's turn
 * about the vertical, radians, toward the middle.
 */
export interface HookPose extends PunchPose {
  swing: number;
}

export function hookPose(strike: number): HookPose {
  const s = Math.max(0, Math.min(1, strike));
  const wind = s < 0.4 ? s / 0.4 : 1 - (s - 0.4) / 0.6;
  const drive = s < 0.4 ? 0 : Math.sin(((s - 0.4) / 0.6) * Math.PI);
  return {
    shoulder: -0.25 * drive,
    elbow: 0.55 * drive - 0.2 * wind,
    twist: 0.6 * wind - 0.9 * drive,
    lean: 0.15 * drive,
    swing: -0.5 * wind + 1.1 * drive,
  };
}

/**
 * A punch as strike goes 0 → 1: the fist draws back over the first 40% (elbow tucked, body turned
 * away), then drives straight out with the shoulder behind it and the arm locking straight.
 */
export function punchPose(strike: number): PunchPose {
  const s = Math.max(0, Math.min(1, strike));
  const wind = s < 0.4 ? s / 0.4 : 1 - (s - 0.4) / 0.6;
  const drive = s < 0.4 ? 0 : Math.sin(((s - 0.4) / 0.6) * Math.PI);
  return {
    shoulder: 0.35 * wind - 0.55 * drive,
    elbow: -0.5 * wind + 1.6 * drive,
    twist: 0.4 * wind - 0.6 * drive,
    lean: 0.25 * drive,
  };
}
