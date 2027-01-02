/**
 * What the aliens' things on the way share (docs/specs/drive-camp-race.md): where everybody rides, how
 * far you have come, and the colours that wake as you do.
 */

import * as THREE from 'three';
import { hueAt, WHEEL } from '@/lib/art/camp-land';
import { GROVE } from '@/lib/art/camp-race';

/** How many riders they feel. */
export const RIDERS = 5;
const DEEP = WHEEL.map((c) => {
  const hsl = { h: 0, s: 0, l: 0 };
  const k = new THREE.Color(c);
  k.getHSL(hsl);
  // Deeper than on paper: it is light.
  return k.setHSL(hsl.h, Math.min(1, hsl.s * 1.35), hsl.l * 0.72);
});
/** The colour a turn `u` round the wheel, as light. */
export function colourAt(u: number, out = new THREE.Color()): THREE.Color {
  const k = (((u % 1) + 1) % 1) * DEEP.length;
  const i = Math.floor(k);
  return out.copy(DEEP[i]).lerp(DEEP[(i + 1) % DEEP.length], k - i);
}

export class Wake {
  readonly uT = { value: 0 };
  /** Everybody on the way: x, z, the way he goes, how fast (0 to 1). You are the first. */
  readonly uRide = { value: Array.from({ length: RIDERS }, () => new THREE.Vector4(0, 0, 0, 0)) };
  /** How far along this round you are (m), and how awake it all stays since your first round. */
  readonly uYou = { value: new THREE.Vector2(-9999, 0) };

  get all() {
    const { uT, uRide, uYou } = this;
    return { uT, uRide, uYou };
  }
}

const f = (n: number) => n.toFixed(4);
/** `wheelAt(u)`, `hueAt(s)`, and the uniforms of Wake. */
export const WAKE_GLSL = `
  uniform float uT; uniform vec4 uRide[${RIDERS}]; uniform vec2 uYou;
  vec3 wheelAt(float u){ vec3 w[${DEEP.length}]; ${DEEP.map((c, i) => `w[${i}] = vec3(${f(c.r)}, ${f(c.g)}, ${f(c.b)});`).join(' ')}
    float k = fract(u) * ${DEEP.length}.0; vec3 o = vec3(0.0);
    for (int i = 0; i < ${DEEP.length}; i++) { float d = abs(k - float(i)); d = min(d, ${DEEP.length}.0 - d); o += w[i] * max(0.0, 1.0 - d); } return o; }
  float hueAt(float s){ return (s - ${f(GROVE.from)}) * ${f(hueAt(GROVE.from + 1) - hueAt(GROVE.from))} + ${f(hueAt(GROVE.from))}; }
  // 1 where you have been, a moment after you; it sinks back slowly behind you.
  float woken(float s){ float d = uYou.x - s; float a = smoothstep(-16.0, 5.0, d) * (0.5 + 0.5 * exp(-max(d, 0.0) / 120.0)); return max(a, 0.42 * uYou.y); }
`;
export const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
