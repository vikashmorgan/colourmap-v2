/**
 * Drive: the picture's last touches before the output (docs/specs/drive-game.md, "Camera and
 * feel" and Mars's "Vintage Mars"). One screen pass after the bloom:
 *
 * - The G-force mask (every world): the edges darken and blur a little with a hard turn, and
 *   pulse softly on a hit (lib/art/g-force.ts).
 * - The lens in a turn (every world, 2026-11-30): a slight sideways smear the way you turn, most at
 *   the edges, with a faint colour fringe.
 * - Mars's old photograph: rounded dark-brown edges with a soft blur (2026-11-23: "the whole
 *   screen should have some darker brown blur on edges rounded. like old photographs").
 * - Old film (Mars, through the fire tunnels): sepia, beige highlights, a little contrast and a
 *   gentle grain that drifts slowly, never flickers.
 * - The water city's graded look (lib/art/water-look.ts): Vintage black and white with a soft grain,
 *   or Mist's one warm tone from dark sepia to amber; the hottest coloured lights (the ship's
 *   thrusters, a gate burning) keep some of their colour.
 * - The old-TV glitch near the radioactive lakes: soft scan lines and a slow sideways drift of
 *   bands, growing with the radiation; every motion under 1 Hz.
 *
 * Off (skipped) when none of them shows.
 */

import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { type Grade, VINTAGE } from '@/lib/art/water-look';

export interface VintageLevels {
  /** Mars's brown rounded edges (0 elsewhere). */
  vintage: number;
  /** Old film, 0 Mars to 1 sepia. */
  sepia: number;
  /** The lakes' TV glitch. */
  glitch: number;
  /** The G-force mask. */
  g: number;
  /** The lens in a turn, signed with it (+ left; lib/art/g-force.ts `lensBlur`). */
  lens?: number;
  /** The water city's graded look, 0 off to 1 full (lib/art/water-look.ts `mistLevel`). */
  mist?: number;
  /** Which graded look (Vintage when left out). */
  grade?: Grade;
}

const FRAGMENT = /* glsl */ `
uniform sampler2D tDiffuse;
uniform vec2 uRes;
uniform float uTime;
uniform float uVintage;
uniform float uSepia;
uniform float uGlitch;
uniform float uG;
uniform float uLens;
uniform float uMist;
uniform vec3 uMistShadow;
uniform vec3 uMistLight;
uniform float uMistKeep;
uniform float uMistHot;
uniform float uMistGrain;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// How near the rounded frame a point is: 0 well inside, 1 at the edge.
float frame(vec2 uv, float inset, float round) {
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  vec2 q = abs(uv - 0.5) * asp;
  vec2 box = 0.5 * asp - inset;
  vec2 d = max(q - box + round, 0.0);
  return length(d) / round;
}

void main() {
  vec2 uv = vUv;
  // The glitch: bands of rows drift sideways slowly (well under 1 Hz), more with the radiation.
  if (uGlitch > 0.001) {
    float band = floor(uv.y * 18.0);
    float drift = sin(uTime * 0.7 + band * 1.7) * sin(uTime * 0.23 + band * 0.9);
    uv.x += drift * 0.006 * uGlitch;
  }
  vec3 col = texture2D(tDiffuse, uv).rgb;

  // The lens in a turn: a slight smear sideways the way you turn, nothing at the middle, most at the
  // edges, its red and blue parting a hair (a lens's fringe).
  if (abs(uLens) > 0.003) {
    float edge = smoothstep(0.08, 0.75, length((vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0)));
    float amt = uLens * edge;
    vec2 dir = vec2(-1.0, 0.0) * amt * 0.012;
    vec3 acc = col;
    for (int i = 1; i <= 5; i++) {
      float k = float(i) / 5.0;
      acc += texture2D(tDiffuse, uv + dir * k).rgb;
    }
    col = acc / 6.0;
    float fr = abs(amt) * 0.0025;
    col.r = mix(col.r, texture2D(tDiffuse, uv + vec2(fr, 0.0)).r, 0.5);
    col.b = mix(col.b, texture2D(tDiffuse, uv - vec2(fr, 0.0)).b, 0.5);
  }

  // Edges: the brown photograph and the G mask share one rounded frame, blurred toward the middle.
  float edgeV = smoothstep(0.15, 1.0, frame(vUv, 0.0, 0.42)) * uVintage;
  float edgeG = smoothstep(0.25, 1.0, frame(vUv, 0.02, 0.5)) * uG;
  float blur = max(edgeV * 0.8, edgeG);
  if (blur > 0.01) {
    vec2 toMid = (vec2(0.5) - vUv);
    vec3 acc = col;
    for (int i = 1; i <= 4; i++) {
      float k = float(i) * 3.5 * blur;
      acc += texture2D(tDiffuse, uv + toMid * 0.004 * k).rgb;
      acc += texture2D(tDiffuse, uv + vec2(toMid.y, -toMid.x) * 0.002 * k).rgb;
    }
    col = mix(col, acc / 9.0, clamp(blur * 1.4, 0.0, 1.0));
  }
  col = mix(col, vec3(0.16, 0.085, 0.045) * 0.6, edgeV * 0.75);
  col *= 1.0 - edgeG * 0.75;

  // Old film: sepia, beige highlights, a little contrast, a gentle grain stepping twice a second at most.
  if (uSepia > 0.001) {
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    // Pressed into 0..1, then an S curve for the old print's contrast (deep shadows, creamy lights).
    float k = 1.0 - exp(-2.4 * l);
    k = k * k * (3.0 - 2.0 * k);
    vec3 sep = mix(vec3(0.035, 0.02, 0.012), vec3(0.95, 0.8, 0.56), k);
    vec2 gp = floor(vUv * uRes / 1.5) + floor(vec2(uTime * 2.0, uTime * 1.3)) * 17.0;
    float grain = (hash(gp) - 0.5) * 0.06;
    col = mix(col, sep * (1.0 + grain), uSepia);
  }

  // The graded look: one tone from shadow to light (silver for Vintage, warm amber for Mist), a
  // breath of the colour kept; the hottest coloured lights (thrusters, a burning gate) keep some of
  // theirs, so the ship still reads as itself; Vintage adds a soft grain that steps slowly.
  if (uMist > 0.001) {
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    float k = 1.0 - exp(-1.6 * l);
    k = k * k * (3.0 - 2.0 * k);
    vec3 tone = mix(uMistShadow, uMistLight, k);
    float hi = max(col.r, max(col.g, col.b));
    float sat = hi > 0.0 ? (hi - min(col.r, min(col.g, col.b))) / hi : 0.0;
    float hot = smoothstep(0.45, 0.8, sat) * smoothstep(0.75, 1.5, hi);
    float keep = mix(uMistKeep, uMistHot, hot);
    if (uMistGrain > 0.0) {
      vec2 gp = floor(vUv * uRes / 1.5) + floor(vec2(uTime * 2.0, uTime * 1.3)) * 17.0;
      tone *= 1.0 + (hash(gp) - 0.5) * uMistGrain;
    }
    col = mix(col, mix(tone, col, keep), uMist);
  }

  // The TV: soft scan lines, still, and a faint green cast at the strongest.
  if (uGlitch > 0.001) {
    float scan = 0.5 + 0.5 * sin(vUv.y * uRes.y * 1.5708);
    col *= 1.0 - uGlitch * 0.22 * scan;
    col = mix(col, col * vec3(0.9, 1.08, 0.86), uGlitch * 0.5);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

export function makeVintagePass(): ShaderPass & {
  set(l: VintageLevels, t: number, w: number, h: number): void;
} {
  const pass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uRes: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uVintage: { value: 0 },
      uSepia: { value: 0 },
      uGlitch: { value: 0 },
      uG: { value: 0 },
      uLens: { value: 0 },
      uMist: { value: 0 },
      uMistShadow: { value: new THREE.Vector3(...VINTAGE.SHADOW) },
      uMistLight: { value: new THREE.Vector3(...VINTAGE.LIGHT) },
      uMistKeep: { value: VINTAGE.KEEP },
      uMistHot: { value: VINTAGE.HOT },
      uMistGrain: { value: VINTAGE.GRAIN },
    },
    vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
    fragmentShader: FRAGMENT,
  }) as ShaderPass & { set(l: VintageLevels, t: number, w: number, h: number): void };
  pass.set = (l, t, w, h) => {
    const u = pass.uniforms;
    u.uVintage.value = l.vintage;
    u.uSepia.value = l.sepia;
    u.uGlitch.value = l.glitch;
    u.uG.value = l.g;
    u.uLens.value = l.lens ?? 0;
    u.uMist.value = l.mist ?? 0;
    const g = l.grade ?? VINTAGE;
    (u.uMistShadow.value as THREE.Vector3).set(...g.SHADOW);
    (u.uMistLight.value as THREE.Vector3).set(...g.LIGHT);
    u.uMistKeep.value = g.KEEP;
    u.uMistHot.value = g.HOT;
    u.uMistGrain.value = g.GRAIN;
    u.uTime.value = t;
    (u.uRes.value as THREE.Vector2).set(w, h);
    pass.enabled =
      l.vintage > 0.001 ||
      l.sepia > 0.001 ||
      l.glitch > 0.001 ||
      l.g > 0.003 ||
      Math.abs(l.lens ?? 0) > 0.003 ||
      (l.mist ?? 0) > 0.001;
  };
  pass.enabled = false;
  return pass;
}
