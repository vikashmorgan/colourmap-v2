/**
 * The Garage (docs/specs/garage.md): the turntable's motion. Pure: no three.js, no DOM.
 *
 * Asked for 2026-11-19: "a space to design your car or spaceship, like a dope space garage, with a
 * circle raised in the middle of the room and the spaceship or car or bike on top; you can rotate
 * the circle and check your ride." Drag turns the platform; let go and it keeps turning, slowing to
 * a slow idle spin (it never stops dead, so the ride always shows off).
 */

/** The idle spin (rad/s), how fast a fling fades back to it (1/s), and the fastest fling. */
export const SPIN = { idle: 0.18, settle: 1.6, max: 9 };
/** How far one pixel of drag turns the platform (rad). */
export const DRAG_TURN = 0.008;
/** The camera's tilt range (rad above level) and distance range (m). */
export const TILT = { min: 0.04, max: 0.7, start: 0.15 };
export const ZOOM = { min: 7, max: 18, start: 11 };

export interface Turntable {
  angle: number;
  /** rad/s */
  speed: number;
  /** A finger or the mouse on it: it follows the drag and does not spin by itself. */
  held: boolean;
}

export const newTurntable = (): Turntable => ({ angle: 0, speed: SPIN.idle, held: false });

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A drag of dx pixels over dt seconds: turns it, and sets the speed it will be flung at. */
export function dragTurn(t: Turntable, dx: number, dt: number): Turntable {
  const turn = dx * DRAG_TURN;
  const speed = dt > 0 ? clamp(turn / dt, -SPIN.max, SPIN.max) : t.speed;
  return { angle: t.angle + turn, speed, held: true };
}

/** One frame: held, it stays; let go, it carries on and eases back to the idle spin. */
export function stepTurntable(t: Turntable, dt: number): Turntable {
  if (t.held) return t;
  const target = Math.sign(t.speed || 1) * SPIN.idle;
  const speed = target + (t.speed - target) * Math.exp(-SPIN.settle * dt);
  return { ...t, angle: t.angle + speed * dt, speed };
}

export const tiltBy = (tilt: number, dy: number): number =>
  clamp(tilt + dy * 0.004, TILT.min, TILT.max);
export const zoomBy = (dist: number, wheel: number): number =>
  clamp(dist * Math.exp(wheel * 0.001), ZOOM.min, ZOOM.max);

/**
 * How the camera frames the ride on a screen w×h whose bottom `cover` pixels are under the build
 * panel (2026-12-17, on a phone "the menu blocks the view … push the menu below and the ship a bit
 * above"). The ride is centred in the part of the screen left free (`shiftY`, the pixels to lift
 * the picture by), and on a narrow screen the camera steps back until a ride about RIDE_HALF
 * metres either side of its middle fits across the width. `top`: pixels at the top kept for the
 * title, so the ride sits between the title and the panel.
 */
export const RIDE_HALF = 4.4;
export function framing(
  w: number,
  h: number,
  cover = 0,
  top = 0,
): { fov: number; distScale: number; shiftY: number } {
  const aspect = w / Math.max(1, h);
  const fov = aspect < 1 ? 50 : 36;
  const across = Math.tan(((fov / 2) * Math.PI) / 180) * aspect * ZOOM.start;
  return {
    fov,
    distScale: Math.max(1, RIDE_HALF / across),
    shiftY: cover > 0 ? (clamp(cover, 0, h * 0.6) - clamp(top, 0, h * 0.2)) / 2 : 0,
  };
}

/**
 * The flamethrowers round the Garage floor (2026-12-17: "you could also have like fires around …
 * a bit flamethrowers around that create that cool context for the garage … for decoration, but it
 * has to look cool"). They stand behind and beside the ride, never between it and the camera
 * (angles in degrees round the platform from the camera's side, radius in metres).
 */
export const TORCHES = { angles: [68, 112, 158, 202, 248, 292], radius: 7.3 };

/**
 * Torch `i`'s flame at time t (s) with the rev at `rev` (0 idle, 1 held): a small licking pilot
 * flame at rest; revving, a tall roaring jet, each torch a little out of step with the others.
 */
export function torchFlame(rev: number, t: number, i: number): { len: number; power: number } {
  const r = clamp(rev, 0, 1);
  const flicker = 0.5 * Math.sin(t * 11 + i * 1.7) + 0.5 * Math.sin(t * 17.3 + i * 2.9);
  return {
    len: 0.55 + 2.9 * r ** 1.5 + flicker * (0.07 + 0.25 * r),
    power: 0.5 + 0.7 * r,
  };
}
