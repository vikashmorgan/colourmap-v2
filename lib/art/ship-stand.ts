/**
 * The stand your ship turns on in the start menu (docs/specs/drive-space.md, "Round 40"). Asked
 * 2026-12-25: "a good start menu where I can spin ship full way also a bit up down rotations".
 *
 * A drag spins it all the way round and tips it a little; let go and it runs on, then settles and
 * goes back to turning slowly by itself. Pure: the scene poses the ship, the menu sends the drags.
 */

export interface ShipStand {
  /** Turned about its height, any number of times round; 0 shows its back. */
  yaw: number;
  /** Tipped toward you (radians): above 0 you see more of its top. */
  pitch: number;
  /** How fast it is still running on (radians a second). */
  spin: number;
  held: boolean;
  /** Seconds since you let go. */
  rest: number;
  /** A side it is asked to show and stay at, until you turn it yourself. */
  face: number | null;
}

/** Radians per pixel dragged: a swipe across a phone is most of a turn. */
export const DRAG_TURN = 0.012;
export const PITCH_MAX = 0.6;
/** Where it rests: tipped a little toward you, so you see its wings and not only its edge. */
export const PITCH_REST = 0.3;
/** The slow turn when nobody touches it, and how long it waits before it starts again. */
export const IDLE_TURN = 0.5;
export const REST_S = 3;
const SPIN_MAX = 9;

export const newStand = (): ShipStand => ({
  yaw: 0,
  pitch: PITCH_REST,
  spin: 0,
  held: false,
  rest: REST_S,
  face: null,
});

const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));

/** Your finger moved this many pixels in `dt` seconds. */
export function dragStand(s: ShipStand, dx: number, dy: number, dt: number) {
  s.held = true;
  s.face = null;
  s.rest = 0;
  const turn = dx * DRAG_TURN;
  s.yaw += turn;
  s.pitch = clamp(s.pitch + dy * DRAG_TURN * 0.6, PITCH_MAX);
  s.spin += (clamp(turn / Math.max(dt, 0.004), SPIN_MAX) - s.spin) * 0.5;
}

export function releaseStand(s: ShipStand) {
  s.held = false;
  s.rest = 0;
}

/** Turns to one side and stays there; null lets it turn again. */
export function faceStand(s: ShipStand, yaw: number | null) {
  s.face = yaw;
  s.spin = 0;
  s.rest = yaw === null ? REST_S : 0;
}

export function stepStand(s: ShipStand, dt: number) {
  if (s.held) {
    // Held still, it does not fly off when you let go.
    s.spin *= Math.exp(-dt * 12);
    return;
  }
  const ease = 1 - Math.exp(-dt * 5);
  if (s.face !== null) {
    const off = Math.atan2(Math.sin(s.face - s.yaw), Math.cos(s.face - s.yaw));
    s.yaw += off * ease;
    s.pitch += (PITCH_REST - s.pitch) * ease;
    return;
  }
  s.rest += dt;
  s.yaw += s.spin * dt;
  if (s.rest < REST_S) {
    s.spin *= Math.exp(-dt * 1.8);
    return;
  }
  s.spin += (IDLE_TURN - s.spin) * (1 - Math.exp(-dt * 1.5));
  s.pitch += (PITCH_REST - s.pitch) * (1 - Math.exp(-dt * 1.5));
}
