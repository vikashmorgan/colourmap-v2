/**
 * How Mars breathes. Asked 2026-12-24: "a breathing feeling … the pulse goes deeper than just 1 or 2
 * layers, it goes deep. Maybe it can be softer in some parts … it's all breathing with a certain
 * pattern. Like the planet is breathing". One pattern for the whole planet: fires, machines, lakes
 * and the glow in the rock all read it, off the world's one clock. Pure: no three.js.
 */

/** Breaths a second: the beat the ore, the cracks and the magma already keep. */
export const BREATH_RATE = 0.16;
/** The share of a breath that is drawn in; the rest is let out, slower. */
export const BREATH_IN = 0.38;
/** How far a breath travels in a second through the ground (m): later the further from the liquid. */
export const BREATH_SPEED = 36;
/** Every how many breaths comes a deep one, and how deep the shallowest is beside it. */
export const DEEP_EVERY = 4;
const SHALLOW = 0.62;

const ease = (t: number) => t * t * (3 - 2 * t);

/** The breath at a moment (s), 0 out to 1 full, for something that breathes `lag` seconds later. */
export function breath(t: number, lag = 0): number {
  const v = (t - lag) * BREATH_RATE;
  const u = v - Math.floor(v);
  const swell = u < BREATH_IN ? ease(u / BREATH_IN) : ease((1 - u) / (1 - BREATH_IN));
  // Measured from breath to breath, so it only changes while the chest is empty.
  const deep = 0.5 + 0.5 * Math.cos((Math.floor(v) / DEEP_EVERY) * Math.PI * 2);
  return swell * (SHALLOW + (1 - SHALLOW) * deep);
}

/** The same breath for a shader: marsBreath(t, lag). */
export const BREATH_GLSL = `
  float marsBreath(float t, float lag){
    float v = (t - lag) * ${BREATH_RATE.toFixed(3)}; float u = fract(v);
    float s = u < ${BREATH_IN.toFixed(3)} ? u / ${BREATH_IN.toFixed(3)} : (1.0 - u) / ${(1 - BREATH_IN).toFixed(3)};
    return s * s * (3.0 - 2.0 * s) * mix(${SHALLOW.toFixed(3)}, 1.0, 0.5 + 0.5 * cos(floor(v) * ${((Math.PI * 2) / DEEP_EVERY).toFixed(5)}));
  }`;
