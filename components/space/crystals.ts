/**
 * Draws a crystal (lib/art/crystals.ts). One mesh and one drawing however many shards it has: every
 * face is kept in a small texture, so the shader can follow a ray through the crystal, let it bounce
 * inside, and see one shard mirrored in the next.
 */

import * as THREE from 'three';
import {
  type CrystalLook,
  type CrystalShape,
  crystalShards,
  faceCorners,
  MAX_FACES,
  MAX_SHARDS,
  type Shard,
} from '@/lib/art/crystals';
import { AIR, AIR_GLSL } from './mars-air';

/** Texture columns: the faces, then the ball round the shard, then how many faces it has. */
const WIDE = MAX_FACES + 2;

export function crystalGeometry(shards: Shard[]): {
  geo: THREE.BufferGeometry;
  faces: THREE.DataTexture;
} {
  const pos: number[] = [];
  const nor: number[] = [];
  const own: number[] = [];
  const data = new Float32Array(WIDE * MAX_SHARDS * 4);
  shards.forEach((shard, s) => {
    const corners = faceCorners(shard);
    const all = corners.flat();
    const mid = [0, 1, 2].map((m) => all.reduce((t, p) => t + p[m], 0) / all.length);
    const r = Math.max(...all.map((p) => Math.hypot(p[0] - mid[0], p[1] - mid[1], p[2] - mid[2])));
    let n = 0;
    corners.forEach((ring, f) => {
      if (!ring.length) return;
      data.set(shard[f], (s * WIDE + n) * 4);
      for (let i = 1; i < ring.length - 1; i++)
        for (const p of [ring[0], ring[i], ring[i + 1]]) {
          pos.push(...p);
          nor.push(shard[f][0], shard[f][1], shard[f][2]);
          own.push(s, n);
        }
      n++;
    });
    data.set([mid[0], mid[1], mid[2], r], (s * WIDE + MAX_FACES) * 4);
    data.set([n, 0, 0, 0], (s * WIDE + MAX_FACES + 1) * 4);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('aOwn', new THREE.Float32BufferAttribute(own, 2));
  const faces = new THREE.DataTexture(data, WIDE, MAX_SHARDS, THREE.RGBAFormat, THREE.FloatType);
  faces.needsUpdate = true;
  return { geo, faces };
}

const FRAG = /* glsl */ `
precision highp float; precision highp int;
uniform sampler2D uFaces; uniform int uCount; uniform float uT;
uniform vec3 uRoot, uTip, uRock, uGlow;
uniform float uClear, uRough, uLines, uCrust, uPatina, uFilm, uMilk, uPower;
varying vec3 vP; varying vec3 vN; varying vec3 vW; flat varying ivec2 vOwn; flat varying mat3 vTurn; flat varying vec3 vEye; varying float vHigh;
#include <fog_pars_fragment>
#ifdef AIR
${AIR_GLSL}
#else
uniform vec3 uSun;
#endif

float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return noise(p)*0.5 + noise(p*2.1+7.1)*0.27 + noise(p*4.3+3.7)*0.15 + noise(p*8.7+1.3)*0.08; }

vec4 face(int s, int i){ return texelFetch(uFaces, ivec2(i, s), 0); }

// One soft lamp panel facing the crystal: direction, its two half-sizes, how soft its rim is.
float panel(vec3 d, vec3 at, float w, float h, float soft){
  vec3 x = normalize(cross(vec3(0.0,1.0,0.0), at)); vec3 y = cross(at, x);
  float f = dot(d, at); if (f <= 0.05) return 0.0;
  vec2 q = abs(vec2(dot(d,x), dot(d,y)) / f) - vec2(w,h);
  return (1.0 - smoothstep(-soft, soft, q.x)) * (1.0 - smoothstep(-soft, soft, q.y));
}
// What the crystal sees round it: big soft lamps where the sun is, and either dark space with a red
// light from below, or the Mars sky over lit sand.
vec3 space(vec3 o, float rough){
  vec3 d = normalize(vTurn * o);
  float s = 0.05 + rough * 0.7;
  float dim = 1.0 / (1.0 + rough * 2.0);
  vec3 key = normalize(uSun + vec3(0.0, 0.12, 0.0));
  vec3 side = normalize(vec3(-key.z, 0.12, key.x) + key * 0.25);
#ifdef AIR
  float az = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(uSun.xz)); az *= az;
  vec3 c = mix(mix(vec3(0.15,0.045,0.02), vec3(0.62,0.25,0.09), az), vec3(0.035,0.013,0.010), 1.0 - exp(-max(d.y, 0.0) * 3.2));
  c = mix(c, vec3(0.20,0.065,0.026) * (0.7 + 0.5 * az), smoothstep(0.03, -0.05, d.y));
  c += vec3(1.0,0.78,0.52) * (1.7 + 1.1 * sin(d.x * 5.0 + d.y * 7.0)) * dim * panel(d, key, 0.42, 0.55, s);
  c += vec3(1.0,0.74,0.50) * 1.2 * dim * panel(d, side, 0.16, 1.1, s);
  c += vec3(0.62,0.48,0.38) * 0.4 * dim * panel(d, normalize(vec3(-key.x, 0.75, -key.z)), 0.7, 0.32, s * 2.0);
  c += vec3(1.0,0.60,0.32) * 0.8 * dim * panel(d, -side, 0.22, 0.8, s);
#else
  vec3 c = mix(vec3(0.030,0.016,0.010), vec3(0.016,0.018,0.026), smoothstep(-0.2, 0.7, d.y));
  c += vec3(0.40,0.20,0.11) * smoothstep(0.1, -1.0, d.y) * 0.8;
  c += vec3(0.30,0.16,0.08) * pow(max(0.0, 1.0 - abs(d.y + 0.05)), 5.0) * (0.5 + 0.5 * sin(atan(d.z, d.x) * 3.0 + 1.0));
  c += vec3(1.0,0.87,0.69) * (1.9 + 1.5 * sin(d.x * 5.0 + d.y * 7.0)) * dim * panel(d, key, 0.42, 0.55, s);
  c += vec3(1.0,0.72,0.44) * 1.9 * dim * panel(d, side, 0.16, 1.1, s);
  c += vec3(0.42,0.60,0.78) * 0.85 * dim * panel(d, normalize(vec3(-key.x, 0.75, -key.z)), 0.7, 0.32, s * 2.0);
  c += vec3(1.0,0.62,0.34) * 1.1 * dim * panel(d, -side, 0.22, 0.8, s);
  c += vec3(0.52,0.44,0.36) * 0.42 * dim * smoothstep(0.25, 1.0, dot(d, normalize(key * vec3(-0.3,0.0,1.0) + side))) * (0.45 + 0.55 * sin(d.y * 9.0 + d.x * 4.0));
#endif
  return c;
}

// Where a ray first meets any other shard (or -1).
float meet(vec3 ro, vec3 rd, int skip, out vec3 n, out int who){
  float best = 1e9; who = -1; n = vec3(0.0);
#ifndef SOLO
  return -1.0;
#endif
  for (int s = 0; s < ${MAX_SHARDS}; s++) {
    if (s >= uCount) break;
    if (s == skip) continue;
    vec4 ball = face(s, ${MAX_FACES}); vec3 oc = ball.xyz - ro; float b = dot(oc, rd);
    float far2 = dot(oc, oc) - b * b;
    if (far2 > ball.w * ball.w || b < -ball.w || b - ball.w > best) continue;
    int k = int(face(s, ${MAX_FACES + 1}).x);
    float a = -1e9, z = 1e9; vec3 m = vec3(0.0);
    for (int i = 0; i < ${MAX_FACES}; i++) {
      if (i >= k) break;
      vec4 f = face(s, i); float dn = dot(f.xyz, rd); float gap = f.w - dot(f.xyz, ro);
      if (abs(dn) < 1e-6) { if (gap < 0.0) { a = 1.0; z = 0.0; break; } continue; }
      float t = gap / dn;
      if (dn < 0.0) { if (t > a) { a = t; m = f.xyz; } } else z = min(z, t);
      if (a > z) break;
    }
    if (a < z && a > 1e-3 && a < best) { best = a; n = m; who = s; }
  }
  return who < 0 ? -1.0 : best;
}

vec3 tone(vec3 p){ return mix(uRoot, uTip, smoothstep(0.12, 0.95, length(p * vec3(1.0,0.9,1.0)))); }
vec3 film(float x){ return vec3(0.62,0.50,0.46) + vec3(0.34,0.27,0.30) * cos(6.2832 * (x + vec3(0.0, 0.30, 0.55))); }
float fres(float c){ return pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }

vec3 metalOf(vec3 p, vec3 n, float c){
  vec3 m = tone(p);
  float t = 0.55 * length(p) + 0.35 * c + 0.22 * fbm(p * 2.5) + 0.12 * dot(n, vec3(0.3,0.7,0.5));
  return mix(m, mix(m, film(t * 1.15), 0.85), uFilm);
}

// Light inside: strongest along the heart of the shard, breathing slowly.
float heart(vec3 p, int s){
  vec4 b = face(s, ${MAX_FACES}); float d = length(p) ;
  float own = length(p - b.xyz) / max(b.w, 0.001);
  float mist = 0.45 + 1.1 * fbm(p * 5.0 + vec3(0.0, uT * 0.05, 0.0));
  return (0.85 * exp(-own * own * 5.0) + 0.8 * exp(-d * d * 7.0)) * mist * (0.93 + 0.07 * sin(uT * 0.9 - d * 3.0));
}

vec3 clearStone(vec3 p, vec3 n, vec3 rd, int s){
  const float IOR = 1.62;
  vec3 col = vec3(0.0); vec3 left = vec3(1.0);
  vec3 d = refract(rd, n, 1.0 / IOR); vec3 q = p;
  int k = int(face(s, ${MAX_FACES + 1}).x);
  for (int j = 0; j < BOUNCES; j++) {
    float t = 1e9; vec3 m = vec3(0.0,1.0,0.0);
    for (int i = 0; i < ${MAX_FACES}; i++) {
      if (i >= k) break;
      vec4 f = face(s, i); float dn = dot(f.xyz, d);
      if (dn > 1e-5) { float u = (f.w - dot(f.xyz, q)) / dn; if (u < t) { t = u; m = f.xyz; } }
    }
    t = max(t, 0.0);
    vec3 mid = q + d * t * 0.5; vec3 tint = tone(mid);
    // Mist and inner light gathered on the way, then what the stone keeps for itself.
    if (j < 3) {
      float veil = smoothstep(0.42, 0.75, fbm(mid * vec3(4.0,2.2,4.0) + 3.0));
      float got = 1.0 - exp(-t * (0.5 + 3.0 * veil) * uMilk);
      col += left * got * tint * (0.42 + 0.75 * max(0.0, dot(normalize(vTurn * mid + 0.001), uSun)));
      left *= 1.0 - got * 0.7;
      if (uPower > 0.0) col += left * uGlow * uPower * t * 0.62 * (heart(q + d * t * 0.25, s) + heart(mid, s) + heart(q + d * t * 0.75, s));
    }
    left *= exp(-(1.0 - tint) * t * 3.4) * mix(vec3(1.0), tint, 0.38);
    q += d * t;
    vec3 back = reflect(d, -m);
    vec3 o = refract(d, -m, IOR);
    float f = 1.0;
    if (dot(o, o) > 0.0) {
      f = 0.055 + 0.945 * fres(dot(o, m));
      vec3 hn; int who; float hit = j < 2 ? meet(q + m * 1e-3, o, s, hn, who) : -1.0;
      vec3 seen;
      if (hit > 0.0) { vec3 hp = q + o * hit; seen = tone(hp) * (0.5 * space(refract(o, hn, 0.75), 0.3) + 0.6 * space(reflect(o, hn), 0.1)) + uGlow * uPower * heart(hp, who) * 0.6; }
      else { // A little of the prism: red and blue leave at slightly different angles.
        vec3 r = refract(d, -m, IOR - 0.035), b = refract(d, -m, IOR + 0.035);
        seen = space(o, 0.04);
        if (dot(r,r) > 0.0) seen.r = space(r, 0.04).r;
        if (dot(b,b) > 0.0) seen.b = space(b, 0.04).b;
      }
      col += left * (1.0 - f) * seen;
    }
    left *= f; d = back;
    if (max(left.r, max(left.g, left.b)) < 0.02) break;
  }
  return col + left * tone(q) * 0.12;
}

void finish(vec3 col){
#ifdef AIR
  // Sand lies against its foot.
  float blown = vHigh + 0.05 - 0.13 * noise(vW * 0.21) - 0.05 * noise(vW * 0.9);
  if (blown < 0.03) {
    vec3 sn = normalize(vTurn * vN * vec3(0.5) + vec3(0.0, 0.8, 0.0));
    col = mix(vec3(0.50,0.21,0.095) * (0.22 + 1.5 * max(0.0, dot(sn, uSun))), col, smoothstep(-0.01, 0.03, blown));
  }
#endif
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
#ifdef AIR
  gl_FragColor.rgb = marsAir(gl_FragColor.rgb, vW);
#endif
}

void main(){
  vec3 p = vP; vec3 n = normalize(vN); vec3 rd = normalize(p - vEye); int s = vOwn.x;
#ifdef FAR
  // Far off: the colour, the sky in each face and the glow, and nothing followed inside.
  float fc = max(0.0, -dot(n, rd)); vec3 far1 = space(reflect(rd, n), uRough + 0.15);
  float deep = uCount > 3 ? mix(0.5, 1.0, smoothstep(0.1, 0.55, length(p))) : 1.0;
  float day = max(0.0, dot(vTurn * n, uSun));
#ifndef AIR
  // In space there is no lit sky to fill it, so a clear one stays as dark as it is up close.
  if (uClear > 0.5) day *= 0.3;
#endif
  float facet = 0.62 + 0.38 * dot(vTurn * n, normalize(vec3(uSun.x, 0.8, uSun.z))) + 0.12 * sin(float(vOwn.y) * 4.0 + float(s));
  vec3 fcol;
  if (uClear > 0.5) fcol = tone(p) * (0.75 * space(refract(rd, n, 0.62), 0.4) + 0.10 + 0.28 * day) * deep + far1 * (0.055 + 0.945 * fres(fc)) + tone(p) * tone(p) * (0.1 + 0.4 * day) + uGlow * uPower * (0.12 + 0.5 * heart(p, s)) * facet;
  else fcol = metalOf(p, n, fc) * (far1 + 0.02 + 0.10 * day) * deep;
  float held = smoothstep(0.0, 0.3, 0.95 * (1.0 - length(p)) + 0.02 - (1.0 - uCrust) * 0.72) * step(0.001, uCrust);
  fcol = mix(fcol, uRock * (0.5 + 0.5 * noise(p * 6.0)) * (day * vec3(2.4,2.1,1.8) + vec3(0.22,0.15,0.11)), held);
  finish(fcol); return;
#endif
  // Rubbed edges: near an edge the face leans toward its neighbour and catches the light.
  float edge = 1e9; vec3 nb = n; int k = int(face(s, ${MAX_FACES + 1}).x);
  for (int i = 0; i < ${MAX_FACES}; i++) {
    if (i >= k) break; if (i == vOwn.y) continue;
    vec4 f = face(s, i); float c = dot(f.xyz, n);
    float g = (f.w - dot(f.xyz, p)) / max(0.15, sqrt(max(0.0, 1.0 - c * c)));
    if (g < edge) { edge = g; nb = f.xyz; }
  }
  float px = length(fwidth(p));
  float wide = max(0.009, px * 1.1);
  float rim = 1.0 - smoothstep(0.0, wide, edge);
  vec3 flatN = n;
  n = normalize(n + nb * rim * 0.4);

  // Growth: fine lines one way across each face, broken into steps, and a faint waviness.
  vec3 side = normalize(cross(n, abs(n.y) < 0.8 ? vec3(0.0,1.0,0.0) : vec3(1.0,0.0,0.0)));
  if (vOwn.y % 2 == 0) side = cross(flatN, side);
  float across = dot(p, side); float step1 = noise(vec3(across * 22.0, float(vOwn.y) * 7.0, float(s)));
  float fine = noise(vec3(across * 170.0, float(vOwn.y) * 3.0, dot(p, cross(flatN, side)) * 0.5));
  float seen = 1.0 - smoothstep(0.004, 0.02, px);
  n = normalize(n + side * ((floor(step1 * 5.0) / 5.0 - 0.4) * 0.09 + (fine - 0.5) * 0.045 * seen) * uLines
    + (vec3(noise(p * 3.1), noise(p * 3.1 + 5.0), noise(p * 3.1 + 9.0)) - 0.5) * 0.07);
  if (dot(n, -rd) < 0.02) n = normalize(n - rd * (0.02 + dot(n, rd)));

  float c = dot(n, -rd); vec3 r = reflect(rd, n);
  vec3 off = p + flatN * 2e-3;
  vec3 hn; int who; float hit = meet(off, r, s, hn, who);
  vec3 sky;
  if (hit > 0.0) {
    vec3 hp = off + r * hit; vec3 again = space(reflect(r, hn), uRough + 0.05);
    sky = uClear > 0.5 ? tone(hp) * again * 0.6 + uGlow * uPower * heart(hp, who) * 0.8 : metalOf(hp, hn, 0.6) * again * 0.85;
  } else sky = space(r, uRough);

  vec3 sun = uSun * vTurn; vec3 sn; int sw;
  float lit = meet(off, sun, s, sn, sw) > 0.0 ? 0.0 : 1.0;
  // Close to the heart of a cluster little light gets in.
  float open = uCount > 3 ? mix(0.5, 1.0, smoothstep(0.1, 0.55, length(p))) : 1.0;

  vec3 col;
  if (uClear > 0.5) {
    float f = 0.055 + 0.945 * fres(c);
#ifdef AIR
    // The low sun shines through them, so they stand bright on the sand.
    float thru = 0.5 + 0.5 * dot(n, -sun); float hot = pow(max(0.0, dot(vTurn * rd, uSun)), 3.0);
    vec3 warm = tone(p) * tone(p) * (0.16 + 0.34 * thru * smoothstep(0.0, 0.7, length(p)) + 0.5 * lit * max(0.0, dot(n, sun)) + 0.8 * hot);
#else
    vec3 warm = tone(p) * tone(p) * 0.05;
#endif
    col = warm + clearStone(p, n, rd, s) * mix(open, 1.0, 0.5) * (1.0 - f) * 1.45 + sky * f + rim * tone(p) * (0.03 + 0.25 * lit * max(0.0, dot(n, sun)));
  } else {
    vec3 m = metalOf(p, flatN, c);
    m += (1.0 - m) * fres(c) * 0.8;
    float worn = 0.86 + 0.28 * fbm(p * 7.0);
    col = m * sky * open * worn + m * 0.05 * open;
#ifdef AIR
    col += m * open * (vec3(0.05,0.03,0.02) + vec3(0.13,0.09,0.06) * lit * max(0.0, dot(n, sun)));
#endif
    col += rim * m * (0.02 + 0.55 * lit * max(0.0, dot(n, sun)) * smoothstep(0.3, 0.7, noise(p * 9.0))) * open;
    col += m * lit * pow(max(0.0, dot(r, sun)), mix(260.0, 24.0, uRough * 2.0)) * 1.2;
  }
  // Old copper's green, in the hollows and in runs down the faces.
  if (uPatina > 0.0) {
    float g = fbm(p * vec3(5.0,2.0,5.0) + 11.0) * 0.75 + 0.35 * (1.0 - smoothstep(0.2, 0.95, length(p))) - rim * 0.35;
    float a = smoothstep(0.42, 0.60, g + 0.12 * (fbm(p * 24.0) - 0.5)) * uPatina;
    vec3 gr = mix(vec3(0.07,0.27,0.21), vec3(0.32,0.58,0.42), fbm(p * 13.0 + 2.0) * 1.2);
    vec3 dry = gr * (lit * max(0.0, dot(flatN, sun)) * vec3(1.5,1.32,1.08) + vec3(0.17,0.14,0.13)) * open + sky * 0.03;
    col = mix(col, dry, a * 0.92);
  }
  // Mars rock still holding on, thickest at the root.
  if (uCrust > 0.0) {
    float d = 1.0 - smoothstep(0.0, 1.0, length(p));
    float g = fbm(p * 4.2 + 2.0) + 0.95 * d - 0.42 + 0.2 * (fbm(p * 19.0) - 0.5);
    float a = smoothstep(0.0, 0.035, g - (1.0 - uCrust) * 0.72);
    float e = 0.012; vec3 q = p * 14.0; float h0 = fbm(q);
    vec3 bump = vec3(fbm(q + vec3(e*14.0,0,0)), fbm(q + vec3(0,e*14.0,0)), fbm(q + vec3(0,0,e*14.0))) - h0;
    vec3 rn = normalize(flatN - bump * 4.5);
    vec3 stone = uRock * (0.25 + 1.2 * fbm(p * 6.0 + 4.0)) * (0.55 + 0.9 * h0); stone = mix(stone, vec3(0.52,0.33,0.19), smoothstep(0.5,0.72,fbm(p * 3.0 + 8.0)) * 0.6);
    vec3 dry = stone * (lit * max(0.0, dot(rn, sun)) * vec3(2.5,2.25,1.9) + vec3(0.22,0.15,0.11)) * mix(open, 1.0, 0.4);
    dry += uGlow * uPower * 0.1;
    col = mix(col, dry, a);
  }
  finish(col);
}`;

const VERT = /* glsl */ `
attribute vec2 aOwn; varying vec3 vP; varying vec3 vN; varying vec3 vW; flat varying ivec2 vOwn; flat varying mat3 vTurn; flat varying vec3 vEye; varying float vHigh; uniform float uFoot;
#include <fog_pars_vertex>
void main(){
  vP = position; vN = normal; vOwn = ivec2(aOwn + 0.5);
  mat4 at = modelMatrix;
  #ifdef USE_INSTANCING
    at = at * instanceMatrix;
  #endif
  // The eye and the way it is turned, seen from the crystal's own space.
  mat3 m = mat3(at); float big = length(m[0]);
  vTurn = m / big;
  vEye = (cameraPosition - at[3].xyz) * vTurn / big;
  vec4 world = at * vec4(position, 1.0); vW = world.xyz;
  // How high over the ground it stands on, in its own sizes.
  vHigh = (world.y - at[3].y) / big + uFoot;
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

/** How closely a crystal is drawn: alone and mirrored in itself, one of many, or far away. */
export type CrystalDetail = 'solo' | 'near' | 'far';

const TIME = { value: 0 };
/** One slow breath for every glowing crystal. */
export function stepCrystals(t: number) {
  TIME.value = t;
}

/** Where the light comes from when nothing says otherwise. */
const STUDIO_SUN = new THREE.Vector3(-0.52, 0.62, 0.587);

/** A crystal's surface, for one shape's faces. `air`: it stands on Mars, in its light and
 * dust. `foot`: how far its root is over the ground, in its own sizes (left out: it floats). */
export function crystalSkin(
  faces: THREE.DataTexture,
  count: number,
  look: CrystalLook,
  o: {
    detail?: CrystalDetail;
    air?: boolean;
    sun?: THREE.Vector3;
    fog?: boolean;
    foot?: number;
  } = {},
): THREE.ShaderMaterial {
  const { detail = 'near', air = false, sun = STUDIO_SUN, fog = false, foot = 99 } = o;
  const defines: Record<string, string | number> = { BOUNCES: detail === 'solo' ? 6 : 4 };
  if (detail === 'solo') defines.SOLO = 1;
  if (detail === 'far') defines.FAR = 1;
  if (air) defines.AIR = 1;
  const mat = new THREE.ShaderMaterial({
    defines,
    fog,
    uniforms: {
      ...(fog ? THREE.UniformsUtils.clone(THREE.UniformsLib.fog) : {}),
      ...(air ? AIR : { uSun: { value: sun } }),
      uFaces: { value: faces },
      uCount: { value: count },
      uFoot: { value: foot },
      uT: TIME,
      uRoot: { value: new THREE.Color() },
      uTip: { value: new THREE.Color() },
      uRock: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uClear: { value: 0 },
      uRough: { value: 0 },
      uLines: { value: 0 },
      uCrust: { value: 0 },
      uPatina: { value: 0 },
      uFilm: { value: 0 },
      uMilk: { value: 0 },
      uPower: { value: 0 },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
  });
  setCrystalLook(mat, look);
  return mat;
}

export function setCrystalLook(mat: THREE.ShaderMaterial, l: CrystalLook) {
  const u = mat.uniforms;
  u.uRoot.value.set(l.root);
  u.uTip.value.set(l.tip);
  u.uRock.value.set(l.rock);
  u.uGlow.value.set(l.glow);
  u.uClear.value = l.clear ? 1 : 0;
  u.uRough.value = l.rough;
  u.uLines.value = l.lines;
  u.uCrust.value = l.crust;
  u.uPatina.value = l.patina;
  u.uFilm.value = l.film;
  u.uMilk.value = l.milk;
  u.uPower.value = l.power;
}

export interface Crystal {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  setLook(look: CrystalLook): void;
  dispose(): void;
}

/** One crystal on its own, drawn as closely as it goes: for a room, a pod, or a picture. */
export function crystal(shape: CrystalShape, look: CrystalLook): Crystal {
  const shards = crystalShards(shape);
  const { geo, faces } = crystalGeometry(shards);
  const mesh = new THREE.Mesh(geo, crystalSkin(faces, shards.length, look, { detail: 'solo' }));
  return {
    mesh,
    setLook: (l) => setCrystalLook(mesh.material, l),
    dispose() {
      geo.dispose();
      faces.dispose();
      mesh.material.dispose();
    },
  };
}
