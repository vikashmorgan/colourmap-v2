/**
 * The lightsaber on the ride (docs/specs/drive-lizard.md): how one hand swings it, from the saddle
 * and on foot. A cut runs from one side to the other and the next one comes back, so held Fire is one
 * unbroken figure of eight. Pure: no three.js.
 */

import { GUNS, type GunId, type Vec3 } from './space-crabs';

export const SABER = {
  name: 'Lightsaber',
  /** Seconds a cut takes, and how far into it the blade meets what is there. */
  time: 0.46,
  at: 0.5,
  /** How far from you it cuts (m), and how far round either side of where it is swung (radians). */
  reach: { saddle: 8.5, foot: 4.2 },
  wide: 1.35,
  damage: 6,
  kick: 10,
  /** How long the light is (m): longer from up in the saddle. */
  blade: { saddle: 2.5, foot: 1.7 },
} as const;

/** What you fight with: two guns, and the lightsaber for what comes close. */
export type Weapon = GunId | 'saber';
export const WEAPONS: Weapon[] = ['machine', 'ray', 'saber'];
export const nextWeapon = (w: Weapon): Weapon => WEAPONS[(WEAPONS.indexOf(w) + 1) % WEAPONS.length];
export const weaponName = (w: Weapon): string => (w === 'saber' ? SABER.name : GUNS[w].name);

/** A cut: which side it goes to (+1 your left), and seconds into it. */
export interface Cut {
  side: 1 | -1;
  t: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** From -1, wound up on one side, to 1 on the other: slow, then a whip through the middle. */
export function sweepOf(k: number): number {
  const u = clamp(k, 0, 1);
  const s = u * u * u * (u * (u * 6 - 15) + 10);
  return 2 * s - 1;
}

/** Where the arm points and where the blade points: round to the left, and down (radians). */
export interface SaberPose {
  arm: { yaw: number; tilt: number };
  blade: { yaw: number; tilt: number };
}

/** Out of a cut it hangs low behind your right side, its tip off the sand. */
const LOW: SaberPose = { arm: { yaw: -0.6, tilt: 0.75 }, blade: { yaw: -2.2, tilt: 0.12 } };

/**
 * Halfway through, arm and blade point down at what is cut (`tilt` below level); at both ends they
 * are up and out to the side. `up` is how far it has come out of its rest, 0 to 1.
 */
export function saberPose(cut: Cut | null, up: number, tilt: number): SaberPose {
  const x = cut ? cut.side * sweepOf(cut.t / SABER.time) : -1;
  const mid = 1 - x * x;
  const high = -0.45 * (1 - mid);
  const swung: SaberPose = {
    arm: { yaw: 1.05 * x, tilt: high + tilt * mid },
    blade: { yaw: 2.1 * x, tilt: high * 1.5 + (tilt + 0.12) * mid },
  };
  const mix = (a: number, b: number) => a + (b - a) * up;
  const both = (k: 'arm' | 'blade') => ({
    yaw: mix(LOW[k].yaw, swung[k].yaw),
    tilt: mix(LOW[k].tilt, swung[k].tilt),
  });
  return { arm: both('arm'), blade: both('blade') };
}

/** The way a yaw and a tilt point, with +z ahead and +x to the left. */
export const wayOf = ({ yaw, tilt }: { yaw: number; tilt: number }): Vec3 => [
  Math.sin(yaw) * Math.cos(tilt),
  -Math.sin(tilt),
  Math.cos(yaw) * Math.cos(tilt),
];
