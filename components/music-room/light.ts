/**
 * What everything liquid in the music room shares (docs/specs/drive-music-room.md): the time, what each
 * alien has played in the last seconds, the colours of the wheel, and the light of the hall as a mirror
 * sees it. The floor, the instruments and the vault all read the same few pictures, so a note is seen
 * in all of them at once.
 */

import * as THREE from 'three';
import { type Jam, LOOP, PARTS, WHEEL } from '@/lib/art/alien-jam';
import { heightOf, STANDS } from '@/lib/art/music-room';

/** How many moments are kept, and how long each is (s). */
const KEPT = 128;
const MOMENT = 1 / 32;
const ROWS = PARTS.length + 1;
const AROUND = 96;
/** The ribs of the vault, and as many windows between them. */
export const RIBS = 24;

const half = THREE.DataUtils.toHalfFloat;
const picture = (w: number, h: number, round: boolean) => {
  const t = new THREE.DataTexture(
    new Uint16Array(w * h * 4),
    w,
    h,
    THREE.RGBAFormat,
    THREE.HalfFloatType,
  );
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = round ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
};
const COLOURS = WHEEL.map((c) => new THREE.Color(c));
/** The colour of the wheel `u` of the way round (0 to 1), as light. Deeper than on paper: it glows. */
export function colourAt(u: number): THREE.Color {
  const k = (((u % 1) + 1) % 1) * COLOURS.length;
  const i = Math.floor(k);
  const c = COLOURS[i].clone().lerp(COLOURS[(i + 1) % COLOURS.length], k - i);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  return c.setHSL(hsl.h, Math.min(1, hsl.s * 1.25), hsl.l * 0.86);
}

export class Shine {
  readonly uT = { value: 0 };
  /** Row 0 the heart, then one row for everybody: how loud, how fresh, how high. */
  readonly uPast = { value: picture(KEPT, ROWS, false) };
  /** The light all round the hall now, and the wheel at rest. */
  readonly uRing = { value: picture(AROUND, 1, true) };
  readonly uWheel = { value: picture(AROUND, 1, true) };
  readonly uLit = { value: LOOP.map(() => 0) };
  readonly uHeart = { value: 0 };
  /** How far round the loop is, 0 to 1. */
  readonly uRound = { value: 0 };
  private past = new Float32Array(KEPT * ROWS * 3);
  private since = 0;

  constructor() {
    const d = this.uWheel.value.image.data as unknown as Uint16Array;
    for (let i = 0; i < AROUND; i++) {
      const c = colourAt((i + 0.5) / AROUND);
      d.set([half(c.r), half(c.g), half(c.b), half(1)], i * 4);
    }
  }

  get all() {
    const { uT, uPast, uRing, uWheel, uLit, uHeart, uRound } = this;
    return { uT, uPast, uRing, uWheel, uLit, uHeart, uRound };
  }

  update(jam: Jam, dt: number) {
    this.uT.value += dt;
    this.uHeart.value = jam.heart;
    this.uRound.value = jam.round;
    for (const i of LOOP.keys()) this.uLit.value[i] = jam.lit[i];
    this.since += dt;
    const steps = Math.min(KEPT, Math.floor(this.since / MOMENT));
    if (steps) {
      this.since -= steps * MOMENT;
      const row = KEPT * 3;
      for (let r = 0; r < ROWS; r++) {
        const from = r * row;
        this.past.copyWithin(from + steps * 3, from, from + row - steps * 3);
        const p = r ? jam.playing[r - 1] : null;
        const now = p ? [p.level, p.hit, heightOf(r - 1, p.midi)] : [jam.heart, jam.heart, 0];
        for (let k = 0; k < steps; k++) this.past.set(now, from + k * 3);
      }
      const d = this.uPast.value.image.data as unknown as Uint16Array;
      for (let i = 0; i < KEPT * ROWS; i++)
        for (let k = 0; k < 3; k++) d[i * 4 + k] = half(this.past[i * 3 + k]);
      this.uPast.value.needsUpdate = true;
    }
    const d = this.uRing.value.image.data as unknown as Uint16Array;
    for (let i = 0; i < AROUND; i++) {
      const u = (i + 0.5) / AROUND;
      let k = 0.26 + 0.5 * jam.playing[PARTS.length - 1].level ** 2 + 0.07 * jam.heart;
      const s = u * LOOP.length - 0.5;
      const [a, b] = [Math.floor(s), Math.floor(s) + 1];
      const f = s - a;
      const n = LOOP.length;
      k += 0.5 * (jam.lit[(a + n) % n] * (1 - f) + jam.lit[b % n] * f);
      for (const [j, { deg }] of STANDS.entries()) {
        const far = Math.abs(((u - deg / 360 + 1.5) % 1) - 0.5);
        k += jam.playing[j].level * 1.5 * Math.exp(-((far / 0.05) ** 2));
      }
      const c = colourAt(u);
      d.set([half(c.r * k), half(c.g * k), half(c.b * k), half(k)], i * 4);
    }
    this.uRing.value.needsUpdate = true;
  }

  dispose() {
    for (const u of [this.uPast, this.uRing, this.uWheel]) u.value.dispose();
  }
}

/** `past(row, age)`: loud, fresh, high, `age` seconds ago. `hall(d)`: what a mirror sees in that
 * direction. Both need the uniforms of Shine. */
export const LIGHT = `
  uniform float uT; uniform sampler2D uPast; uniform sampler2D uRing; uniform sampler2D uWheel; uniform float uLit[${LOOP.length}]; uniform float uHeart; uniform float uRound;
  vec3 past(float row, float age){ return texture2D(uPast, vec2(clamp(age / ${(KEPT * MOMENT).toFixed(2)}, 0.0, 1.0) + ${(0.5 / KEPT).toFixed(5)}, (row + 0.5) / ${ROWS}.0)).rgb; }
  float roundOf(vec2 p){ return atan(p.x, -p.y) / 6.2831853; }
  vec3 wheelAt(float u){ return texture2D(uWheel, vec2(u, 0.5)).rgb; }
  vec3 ringAt(float u){ return texture2D(uRing, vec2(u, 0.5)).rgb; }
  // Tall windows like petals, a smaller one over every gap, and a bright crown.
  float petal(float u, float n, float off, float el, float lo, float hi, float wide){
    float k = clamp((el - lo) / (hi - lo), 0.0, 1.0); float w = wide * pow(sin(3.14159 * pow(k, 0.72)), 0.8);
    float s = abs(fract(u * n + off) - 0.5); return pow(smoothstep(w, w * 0.02, s), 0.8) * step(lo, el) * step(el, hi); }
  vec3 hall(vec3 d){
    float u = roundOf(d.xz); vec3 c = ringAt(u); float el = d.y;
    vec3 o = vec3(0.010, 0.006, 0.012) + c * 0.05 * smoothstep(-0.1, 0.5, el);
    o += c * (1.05 * petal(u, ${RIBS}.0, 0.0, el, 0.10, 0.70, 0.30) + 0.9 * petal(u, ${RIBS}.0, 0.5, el, 0.62, 0.86, 0.24));
    o += mix(vec3(1.0, 0.72, 0.46), c, 0.6) * (0.28 + 0.4 * uHeart) * smoothstep(0.022, 0.0, abs(el - 0.94));
    return mix(o, c * 0.16, smoothstep(0.02, -0.25, el)); }
`;

/** A liquid metal, black in itself: it shows the hall, and a film of colours runs over its edges. */
export const MERCURY = `
  vec3 mercury(vec3 p, vec3 n, vec3 v, vec3 tint, float lit){
    float f = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.6); vec3 r = reflect(-v, n);
    vec3 film = wheelAt(roundOf(p.xz) + 0.34 * f + 0.10 * n.y + 0.02 * uT);
    vec3 c = hall(r) * mix(vec3(0.72), vec3(1.25), f);
    c += film * (0.03 + 0.30 * f) + tint * lit * (0.10 + 0.55 * f);
    // Two soft lamps, so that it is round on every side.
    c += vec3(1.0, 0.86, 0.70) * pow(max(dot(r, normalize(vec3(0.25, 0.9, 0.35))), 0.0), 90.0) * 1.8;
    c += vec3(0.62, 0.66, 1.0) * pow(max(dot(r, normalize(vec3(-0.5, 0.35, 0.8))), 0.0), 40.0) * 0.5;
    return c; }
`;
export const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
