/**
 * How the robot detective walks (docs/specs/drive-mothership.md, "The robot detective"): the feet,
 * the knees and the tails of the open coat, as plain numbers. Metres before scaling, angles in
 * radians, forward positive.
 */

/** Metres a second at a full `walk` of 1, in the hangar and on foot on Mars. */
export const TOP_SPEED = 6;

/** Hip to knee and knee to ankle. */
export const LEGS: [number, number] = [0.435, 0.405];
/** The ankle's height with the foot flat. */
export const ANKLE = 0.1;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A pace: how far one cycle of two steps carries, how much of it each foot is down, how much a run. */
export interface Pace {
  stride: number;
  stance: number;
  run: number;
}

/** The pace for a speed (m/s, before scaling): short and heavy when slow, long when he runs. */
export function paceAt(speed: number): Pace {
  const run = ease(1.6, 3.2, speed);
  return {
    stride: Math.min(2.4, 0.76 + 0.4 * speed),
    stance: mix(0.62, 0.38, run),
    run,
  };
}

/** The feet land less far in front of him than they leave behind. */
const BEHIND = 0.06;
/** How far the foot tips as the heel lands and as the toes leave. */
const HEEL = -0.3;
const TOE = 0.62;

export interface Foot {
  forward: number;
  up: number;
  /** Toes down is positive. */
  tip: number;
}

/** Where an ankle is at `u` (0 its heel lands, 1 it lands again). Rolls from the heel to the ball. */
export function footAt(u: number, pace: Pace): Foot {
  const reach = (pace.stride * pace.stance) / 2;
  let [forward, up, tip] = [0, 0, 0];
  if (u < pace.stance) {
    const k = u / pace.stance;
    forward = mix(reach, -reach, k) - BEHIND;
    tip = HEEL * (1 - ease(0, 0.16, k)) + TOE * ease(0.62, 1, k) ** 1.4;
  } else {
    const k = (u - pace.stance) / (1 - pace.stance);
    forward = mix(-reach, reach, k - Math.sin(k * Math.PI * 2) * 0.09) - BEHIND;
    up = mix(0.065, 0.2, pace.run) * Math.sin(Math.PI * k) ** 1.3;
    tip = mix(TOE, HEEL, ease(0, 0.72, k));
  }
  // The foot turns about the ball when the heel is up, about the heel when the toes are.
  const pivot = tip > 0 ? 0.125 : -0.055;
  const [c, s] = [Math.cos(tip), Math.sin(tip)];
  return {
    forward: forward + pivot - pivot * c + ANKLE * s,
    up: up + pivot * s + ANKLE * c,
    tip,
  };
}

/** The thigh and the shin (from straight down, forward positive) that put the ankle there. */
export function legAt(forward: number, down: number): { thigh: number; shin: number } {
  const [a, b] = LEGS;
  const far = Math.min((a + b) * 0.999, Math.max(0.2, Math.hypot(forward, down)));
  const to = Math.atan2(forward, down);
  const thigh = to + Math.acos((a * a + far * far - b * b) / (2 * a * far));
  const knee = Math.PI - Math.acos((a * a + b * b - far * far) / (2 * a * b));
  return { thigh, shin: thigh - knee };
}

/** Where round the waist each of the six coat tails hangs: 0 the back, + his left. */
export const TAILS = [-125, -75, -25, 25, 75, 125].map((a) => (a * Math.PI) / 180);

/**
 * How one tail hangs: its upper half, and its lower half on from there. The leg in front pushes the
 * front of the coat; the leg behind lifts the back just enough to lie on the calf. `blow` streams it
 * backwards.
 */
export function tailAt(around: number, thigh: number, shin: number, blow: number) {
  const front = clamp((0.1 - Math.cos(around)) * 1.5);
  const back = clamp((Math.cos(around) + 0.35) * 1.2);
  const wind = blow * (0.5 + Math.max(0, Math.cos(around)));
  const high = front * Math.max(0, thigh) * 1.05 + back * Math.min(0, thigh) * 1.1 - wind;
  let low: number;
  if (front > 0.4) low = front * Math.max(0, thigh) * 0.6 - wind;
  else {
    const calf = LEGS[0] * Math.sin(-thigh) + 0.2 * Math.sin(-shin) + 0.1;
    const lift = Math.min(0.75, clamp((calf - 0.17 + 0.37 * Math.sin(high)) / 0.36));
    low = Math.min(high * 0.8, -back * Math.asin(lift)) - wind * 0.5;
  }
  return { high, low: low - high };
}
