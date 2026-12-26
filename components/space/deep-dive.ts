/**
 * The deep dive: the ride behind every gate (docs/specs/drive-space.md, "The deep dive"). You fall
 * nose first down a real shaft, your ship in front of you the whole way. One ledge winds down its wall
 * with things growing up from it, roots cross it, sand or water pours down beside you, and far
 * below there is always something still deeper. Its plan is `lib/art/deep-dive.ts`.
 *
 * It is a small scene of its own, drawn over the world: the world shows round its mouth as you fall in
 * and through its open bottom as you fall out. The shaft repeats every LAP metres, each piece moving
 * itself to the lap you are in, so nothing is built while you ride.
 */

import * as THREE from 'three';
import {
  bendAt,
  COIL,
  DIVE_TIME,
  fallAt,
  type Ground,
  LAP,
  ledgeAt,
  ledgeDepth,
  middleAt,
  openAt,
  SHAFT_DEEP,
  wallAt,
} from '@/lib/art/deep-dive';
import {
  across,
  broadLeaf,
  cap,
  crystal,
  dice,
  fern,
  grass,
  hanging,
  ink,
  rock,
} from './deep-dive-growth';

const TAU = Math.PI * 2;
/** How far down you can see. */
const SIGHT = 640;
/** From here above the open bottom the world behind it starts to show. */
const DAWN = 460;

/** The light waiting at the bottom, by where you come out. */
export const OUT_LIGHT = { space: '#c98a5a', mars: '#ffc27a', jungle: '#e6d98c' } as const;

const uniforms = () => ({
  uT: { value: 0 },
  uAt: { value: 0 },
  uBottom: { value: SHAFT_DEEP },
  uTurn: { value: 0 },
  uOpen: { value: 0 },
  uGround: { value: new THREE.Vector2() },
  uLamp: { value: new THREE.Vector3() },
  uOut: { value: ink(OUT_LIGHT.mars) },
});

/** What every piece of the shaft shares: its bend, its two grounds, its light and its depth. */
const COMMON = `
  uniform float uT; uniform float uAt; uniform float uBottom; uniform float uTurn; uniform float uOpen; uniform vec2 uGround; uniform vec3 uLamp; uniform vec3 uOut;
  // 0 in earth, 1 in jungle, at a depth.
  float groundAt(float d){ return mix(uGround.x, uGround.y, smoothstep(uTurn - 170.0, uTurn + 170.0, d)); }
  float ease(float x){ x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
  vec2 middleAt(float d){
    float z = d * ${(TAU / LAP).toFixed(8)}; float k = ease((d - 20.0) / 240.0) * ease((uBottom - d - 60.0) / 320.0);
    return k * vec2(15.0 * sin(2.0 * z) + 4.0 * sin(5.0 * z + 1.0), 11.0 * sin(3.0 * z + 0.8) + 4.0 * sin(4.0 * z + 2.0));
  }`;

const LIGHT = `
  float hash(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float noise(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  // The slow light that runs down the shaft ahead of you.
  float pulseAt(float d){ float x = (d - uAt - 1000.0 * fract(uT * 0.34) + 60.0) / 46.0; return exp(-x * x); }
  vec3 deepColour(float g){ return mix(vec3(0.125, 0.050, 0.026), vec3(0.052, 0.074, 0.040), g); }
  // Day from the mouth, your ship's own lamp, the last light at the bottom, then the dark.
  vec3 inShaft(vec3 c, vec3 glow, vec3 n, vec3 p, float shade){
    float d = -p.y; float g = groundAt(d); vec3 eye = normalize(cameraPosition - p); float far = max(d - uAt, 0.0);
    vec3 toLamp = uLamp - p; float r2 = dot(toLamp, toLamp);
    float lamp = max(dot(n, normalize(toLamp)), 0.0) / (1.0 + r2 / 1500.0);
    float day = exp(-max(d, 0.0) / 210.0) * (0.35 + 0.65 * max(n.y, 0.0));
    float face = 0.10 + 0.62 * pow(max(dot(n, eye), 0.0), 1.4);
    float rise = exp(-max(uBottom - d, 0.0) / 150.0) * (0.55 + 0.45 * max(-n.y, 0.0));
    vec3 warm = mix(vec3(1.0, 0.80, 0.58), vec3(0.96, 0.95, 0.66), g);
    vec3 lit = c * shade * (warm * (face * (0.72 + 0.95 * pulseAt(d)) + 1.25 * lamp) + vec3(1.0, 0.86, 0.66) * day * 1.1) + uOut * rise * (0.25 + c) * shade;
    lit += glow * (0.75 + 1.1 * pulseAt(d));
    float open = smoothstep(${SIGHT.toFixed(1)} + 60.0, 160.0, uBottom - uAt);
    vec3 deep = mix(deepColour(g), uOut * 0.85, open * smoothstep(60.0, ${SIGHT.toFixed(1)}, far));
    float fog = 1.0 - exp(-pow(far / 400.0, 1.7));
    vec3 o = mix(lit, deep, fog) + glow * fog * 0.55 * exp(-far / 420.0); o = o / (1.0 + max(o - 0.72, 0.0)); return o;
  }`;

const WALL_V = `${COMMON}
  attribute float aCoil; varying vec3 vP; varying vec3 vN; varying vec3 vS; varying float vCoil;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vS = w.xyz; w.xz = w.xz * uOpen + middleAt(-w.y); vP = w.xyz; vN = normal; vCoil = aCoil;
    gl_Position = projectionMatrix * viewMatrix * w; }`;
const WALL_F = `${COMMON}${LIGHT}
  varying vec3 vP; varying vec3 vN; varying vec3 vS; varying float vCoil;
  void main(){
    float d = -vS.y; float n1 = noise(vS * 0.11); float n2 = noise(vS * 0.37 + 7.0); float n3 = noise(vS * vec3(0.9, 1.5, 0.9) + 3.0); float n4 = noise(vS * 2.7);
    if (d < 3.0 * n2 || d > uBottom - 5.0 * n2) discard;
    float g = smoothstep(0.35, 0.65, groundAt(d) + (n1 - 0.5) * 0.5);
    float near = 1.0 - smoothstep(60.0, 240.0, distance(cameraPosition, vP)); n3 = mix(0.5, n3, 0.35 + 0.65 * near); n4 = mix(0.5, n4, near);
    float h = n1 * 2.6 + n2 * 1.1 + (n3 * 0.22 + n4 * 0.07) * near;
    // Bumps from the height itself, by how it changes across the screen.
    vec3 n = normalize(vN); vec3 dx = dFdx(vP); vec3 dy = dFdy(vP); vec3 r1 = cross(dy, n); vec3 r2 = cross(n, dx); float det = dot(dx, r1);
    vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); n = normalize(abs(det) * n - 0.9 * grad);
    float up = smoothstep(0.35, 0.8, vN.y);
    // Earth: beds of rock laid down one on another, thin pale seams between.
    float bed = d * 0.12 + n1 * 1.1 + n2 * 0.25; float layer = hash(vec3(floor(bed), 3.0, 9.0)); float in_ = fract(bed);
    vec3 earth = mix(vec3(0.25, 0.125, 0.075), vec3(0.60, 0.31, 0.165), layer); earth = mix(earth, vec3(0.80, 0.56, 0.34), step(0.74, layer) * 0.75);
    earth *= 0.80 + 0.26 * n3 + 0.16 * n4; earth *= 1.0 - 0.45 * smoothstep(0.80, 1.0, in_); earth = mix(earth, vec3(0.90, 0.70, 0.46), 0.55 * smoothstep(0.09, 0.03, in_));
    earth = mix(earth, vec3(0.70, 0.45, 0.26) * (0.68 + 0.34 * n2 + 0.22 * n3 + 0.12 * n4), up * 0.85);
    // Jungle: dark wet stone, moss wherever something can hold on.
    vec3 wild = mix(vec3(0.14, 0.125, 0.08), vec3(0.36, 0.32, 0.20), n2) * (0.75 + 0.3 * n3 + 0.2 * n4);
    float moss = smoothstep(0.30, 0.62, n1 * 0.7 + n3 * 0.35 + 0.55 * up - 0.12); wild = mix(wild, mix(vec3(0.17, 0.215, 0.085), vec3(0.47, 0.49, 0.215), 0.3 * n2 + 0.4 * n3 + 0.3 * n4), moss);
    vec3 c = mix(earth, wild, g);
    // Veins: molten in the earth, a faint gold in the jungle.
    float v = abs(noise(vS * vec3(0.075, 0.030, 0.075) + 20.0) + 0.16 * (n2 - 0.5) - 0.5); float vein = smoothstep(0.013, 0.002, v) * smoothstep(0.35, 0.6, n1); float halo = smoothstep(0.075, 0.0, v) * smoothstep(0.35, 0.6, n1);
    vec3 glow = mix(vec3(1.0, 0.46, 0.13) * vein + vec3(0.62, 0.17, 0.035) * halo * 0.65, vec3(0.95, 0.80, 0.36) * vein * 0.16, g) * (1.0 - up);
    // Dark where the wall meets the ledge under it, and under the lip.
    float shade = mix(1.0, 0.34, smoothstep(0.55, 1.0, vCoil) * (1.0 - up)) * (0.62 + 0.5 * n2);
    gl_FragColor = vec4(inShaft(c, glow, n, vP, shade), 1.0);
  }`;

/** Moves a piece to the lap you are in; `gone` when it is out of sight, out of the shaft, or belongs
 * to the other ground (aKind: 0 earth, 1 jungle, 2 both). */
const PLACE = `
  attribute vec2 aKind;
  float place(inout vec3 p, float foot, out bool gone){
    float d = -foot; float lap = ceil((uAt - 45.0 - d) / ${LAP.toFixed(1)}) * ${LAP.toFixed(1)}; d += lap; p.y -= lap;
    float g = groundAt(d); float mine = aKind.x > 1.5 ? 1.0 : aKind.x > 0.5 ? g : 1.0 - g;
    gone = d < 14.0 || d > uBottom - 16.0 || d - uAt > ${SIGHT.toFixed(1)} || mine < 0.12 + 0.76 * aKind.y; return d;
  }`;
const THING_V = `${COMMON}${PLACE}
  attribute vec3 aTint; attribute vec3 aLife; varying vec3 vP; varying vec3 vN; varying vec3 vTint; varying vec3 vLife; varying vec2 vU;
  void main(){
    vec3 p = (instanceMatrix * vec4(position, 1.0)).xyz; bool gone; float d = place(p, instanceMatrix[3].y, gone);
    p.xz += 0.55 * aLife.y * vec2(sin(uT * 2.1 + d * 0.3 + aKind.y * 40.0), cos(uT * 1.7 + d * 0.2));
    p.xz = p.xz * uOpen + middleAt(-p.y); vP = p; vN = normalize(mat3(instanceMatrix) * normal); vTint = aTint * (0.78 + 0.44 * fract(aKind.y * 17.0)); vLife = aLife; vU = uv;
    gl_Position = gone ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const THING_F = `${COMMON}${LIGHT}
  varying vec3 vP; varying vec3 vN; varying vec3 vTint; varying vec3 vLife; varying vec2 vU;
  void main(){
    vec3 c = vTint; float x = abs(vU.x); if (vLife.y > 0.0) c = mix(vec3(0.46, 0.27, 0.13) * (0.5 + c.g), c, smoothstep(0.3, 0.7, groundAt(-vP.y)));
    if (vLife.z > 1.5) { c *= 0.82 + 0.35 * smoothstep(0.10, 0.0, x) + 0.16 * sin((vU.y * 22.0 - x * 5.0) * 2.0); }
    else if (vLife.z > 0.5) { float leaf = abs(fract(vU.y * 13.0 - x * 1.1) - 0.5) * 2.0; if (x > 0.09 && leaf > 0.98 - 0.72 * x * x - 0.22) discard; c *= 0.75 + 0.5 * x; }
    vec3 n = normalize(vN); if (vLife.y > 0.0 && !gl_FrontFacing) n = -n;
    // Leaves let the light through: they are never black from behind.
    float thin = vLife.y > 0.0 ? 1.25 : 1.0;
    gl_FragColor = vec4(inShaft(c * thin, vTint * vLife.x, n, vP, 1.0), 1.0);
  }`;

const HALO_V = `${COMMON}${PLACE}
  attribute vec4 aSpot; attribute vec3 aTint; varying vec2 vU; varying vec3 vTint;
  void main(){
    vec3 p = aSpot.xyz; bool gone; float d = place(p, p.y - 3.0, gone); p.xz = p.xz * uOpen + middleAt(-p.y);
    float far = max(d - uAt, 0.0); vec4 v = viewMatrix * vec4(p, 1.0); v.xy += position.xy * aSpot.w; vU = position.xy;
    float x = (d - uAt - 1000.0 * fract(uT * 0.34) + 60.0) / 46.0;
    vTint = aTint * exp(-pow(far / 420.0, 1.7)) * (0.34 + 0.5 * exp(-x * x)) * smoothstep(12.0, 40.0, -v.z);
    gl_Position = gone ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * v; }`;
const HALO_F = `varying vec2 vU; varying vec3 vTint; void main(){ float r = max(1.0 - length(vU), 0.0); gl_FragColor = vec4(vTint * r * r * r, 1.0); }`;

const FALL_V = `${COMMON}${PLACE}
  varying vec3 vP; varying vec2 vU; varying float vSeed;
  void main(){ vec3 p = (instanceMatrix * vec4(position, 1.0)).xyz; bool gone; place(p, instanceMatrix[3].y, gone); p.xz += middleAt(-p.y); vP = p; vU = uv; vSeed = aKind.y;
    gl_Position = gone ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const FALL_F = `${COMMON}${LIGHT}
  varying vec3 vP; varying vec2 vU; varying float vSeed;
  void main(){
    float g = groundAt(-vP.y); float x = vU.x * 2.0 - 1.0; float z = 1.0 - vU.y;
    float run = noise(vec3(vU.x * 16.0, z * 9.0 - uT * 3.4, vSeed * 50.0)) * 0.6 + noise(vec3(vU.x * 42.0, z * 20.0 - uT * 6.0, vSeed * 9.0)) * 0.4;
    float a = smoothstep(1.0, 0.45, abs(x) + 0.5 * (run - 0.4)) * smoothstep(0.0, 0.03, z) * (1.0 - z * z) * (0.45 + 0.75 * run);
    vec3 c = mix(mix(vec3(0.72, 0.44, 0.20), vec3(1.0, 0.82, 0.50), run), mix(vec3(0.16, 0.42, 0.40), vec3(0.80, 0.95, 0.88), run * run), g);
    float far = max(-vP.y - uAt, 0.0); a *= exp(-pow(far / 330.0, 1.7)) * smoothstep(6.0, 34.0, distance(cameraPosition, vP));
    gl_FragColor = vec4(c * (0.62 + 0.5 * pulseAt(-vP.y)), a * 0.85);
  }`;

const MOTE_V = `${COMMON}
  attribute vec4 aSpot; attribute vec3 aTurn; varying vec2 vU; varying float vG; varying float vA; varying float vLeaf;
  void main(){
    // They fall too, but slower than you: they rush up past.
    float d = uAt - 12.0 + mod(aSpot.z - uAt * 0.86 - uT * 8.0, 190.0); float a = aSpot.x + uT * 0.22 * (aTurn.x - 0.5);
    vec3 p = vec3(cos(a) * aSpot.y, -d, sin(a) * aSpot.y); p.xz += middleAt(d); vG = groundAt(d); vLeaf = step(0.62, aTurn.z) * vG;
    float s = aSpot.w * mix(1.0, 3.4, vLeaf); float w = uT * (1.5 + 3.0 * aTurn.y) + aTurn.x * 30.0;
    vec3 off = vec3(cos(w) * position.x, position.x * sin(w) * 0.6 + position.y * cos(w * 0.7), position.y * sin(w * 0.7) + position.x * 0.3); p += off * s * vec3(1.0, 1.0 + 1.6 * (1.0 - vLeaf), 1.0);
    vU = position.xy; vA = smoothstep(190.0, 120.0, d - uAt) * smoothstep(0.0, 16.0, d - uAt) * step(6.0, d) * step(d, uBottom - 4.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const MOTE_F = `uniform vec3 uOut; varying vec2 vU; varying float vG; varying float vA; varying float vLeaf;
  void main(){ float r = length(vU * vec2(1.0, 1.0 + 0.9 * vLeaf)); float a = mix(pow(max(1.0 - r, 0.0), 1.6) * 0.8, smoothstep(1.0, 0.86, r), vLeaf) * vA; if (a < 0.02) discard;
    vec3 c = mix(mix(vec3(1.0, 0.72, 0.38), vec3(0.93, 0.88, 0.52), vG), mix(vec3(0.50, 0.56, 0.20), vec3(0.80, 0.62, 0.24), step(0.0, vU.x)), vLeaf); gl_FragColor = vec4(c, a); }`;

const VEIL_F = `uniform vec3 uOut; uniform float uVeil; varying vec2 vU; void main(){ float r = length(vU);
  gl_FragColor = vec4(mix(mix(uOut, vec3(1.0, 0.93, 0.76), 0.55), uOut, smoothstep(0.0, 0.7, r)), uVeil * smoothstep(1.0, 0.9, r)); }`;

/** The wall and its ledge, one lap of them, straight: the shader bends it. */
export function shaftWall(sides: number): THREE.BufferGeometry {
  // One turn of the ledge: its top, wall to lip, then the wall under it, which leans back out.
  const top = [0, 0.35, 0.7, 0.93, 1];
  const under = [0, 0.012, 0.04, 0.09, 0.16, 0.25, 0.36, 0.48, 0.61, 0.74, 0.87, 1];
  const rows = top.length + under.length;
  const coils = LAP / COIL;
  const spot = (a: number, coil: number, row: number): [number, number, number] => {
    const lip = row < top.length;
    const q = lip ? 0 : under[row - top.length];
    const out = lip ? top[row] : (1 - q) ** 1.7;
    const d = (coil + q - a / TAU) * COIL;
    const round = lip ? (row === top.length - 1 ? 0.9 : 0) : 0.9 * Math.max(0, 1 - q / 0.04);
    const r = wallAt(a, d) - ledgeAt(a, d) * out;
    return [r * Math.cos(a), -(d + round), r * Math.sin(a)];
  };
  const n = (sides + 1) * rows * coils;
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const coilAt = new Float32Array(n);
  const index: number[] = [];
  const [p, pa, pb, na] = Array.from({ length: 4 }, () => new THREE.Vector3());
  let i = 0;
  for (let c = 0; c < coils; c++)
    for (let row = 0; row < rows; row++) {
      const lip = row < top.length;
      const next = row === top.length - 1 || row === rows - 1 ? row - 1 : row + 1;
      for (let s = 0; s <= sides; s++) {
        const a = (s / sides) * TAU;
        p.set(...spot(a, c, row));
        pa.set(...spot(a + 0.02, c, row)).sub(p);
        pb.set(...spot(a, c, next)).sub(p);
        if (next < row) pb.negate();
        na.crossVectors(pb, pa).normalize();
        // Into the shaft, or up from the ledge.
        if (lip ? na.y < 0 : na.x * p.x + na.z * p.z > 0) na.negate();
        pos.set([p.x, p.y, p.z], i * 3);
        nor.set([na.x, na.y, na.z], i * 3);
        coilAt[i] = lip ? 0 : under[row - top.length];
        if (s < sides && row !== top.length - 1 && row !== rows - 1)
          index.push(i, i + sides + 1, i + 1, i + 1, i + sides + 1, i + sides + 2);
        i++;
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('aCoil', new THREE.BufferAttribute(coilAt, 1));
  g.setIndex(index);
  return g;
}

interface Crop {
  shape: THREE.BufferGeometry;
  many: number;
  /** 0 earth, 1 jungle, 2 both. */
  ground: 0 | 1 | 2;
  /** Where it stands: on the ledge, hung from its lip, or across the shaft. */
  on: 'ledge' | 'lip' | 'across';
  size: [number, number];
  halo?: { colour: string; r: number };
}

/** Everything that grows and lies in one lap of the shaft. */
function crops(phone: boolean): Crop[] {
  const k = phone ? 0.6 : 1;
  const n = (x: number) => Math.round(x * k);
  return [
    { shape: rock(), many: n(260), ground: 2, on: 'ledge', size: [0.6, 2.6] },
    {
      shape: crystal(),
      many: n(90),
      ground: 0,
      on: 'ledge',
      size: [0.5, 1.3],
      halo: { colour: '#ff8a3a', r: 11 },
    },
    { shape: hanging(), many: n(80), ground: 2, on: 'lip', size: [0.7, 1.3] },
    { shape: across(), many: 13, ground: 2, on: 'across', size: [0.8, 1.15] },
    { shape: fern(), many: n(330), ground: 1, on: 'ledge', size: [0.6, 1.35] },
    { shape: broadLeaf(), many: n(190), ground: 1, on: 'ledge', size: [0.6, 1.25] },
    { shape: grass(), many: n(420), ground: 1, on: 'ledge', size: [0.8, 1.7] },
    {
      shape: cap(),
      many: n(110),
      ground: 1,
      on: 'ledge',
      size: [0.5, 1.3],
      halo: { colour: '#e8b450', r: 9 },
    },
  ];
}

export interface DiveView {
  /** Its own small world: your ship rides in it. */
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Into the shaft: the ground it starts in, the one it ends in, and where it comes out. */
  begin(from: Ground, to: Ground, out: keyof typeof OUT_LIGHT): void;
  /** One frame: `u` seconds into the ride, `extra` metres fallen while the far side was still loading. */
  update(t: number, u: number, extra: number, like: THREE.PerspectiveCamera): void;
  /** Whether the world still shows round the mouth, or already through the bottom. */
  worldShows: boolean;
  /** Your ship's place before the camera, which it leans and drifts through as it falls. */
  ship: { pos: THREE.Vector3; turn: THREE.Quaternion; share: number };
}

export function deepDive(phone: boolean): DiveView {
  const u = uniforms();
  const scene = new THREE.Scene();
  // The same kinds of light and air as the world's, so your ship is not made ready twice.
  scene.fog = new THREE.FogExp2('#000000', 0);
  const sun = new THREE.DirectionalLight('#ffd9a8', 3.6);
  const fill = new THREE.HemisphereLight('#ffdcb0', '#6a3a20', 1.5);
  scene.add(sun, sun.target, fill);
  const dark = new THREE.Color();
  const wall = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: WALL_V,
    fragmentShader: WALL_F,
  });
  const thing = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: THING_V,
    fragmentShader: THING_F,
    side: THREE.DoubleSide,
  });
  const add = (m: THREE.Mesh, kind: string) => {
    m.frustumCulled = false;
    m.userData[kind] = true;
    scene.add(m);
    return m;
  };
  const rings = shaftWall(phone ? 72 : 112);
  const laps = [0, 1].map(() => add(new THREE.Mesh(rings, wall), 'tunnel'));

  const roll = dice(4021);
  const halos: { at: THREE.Vector3; r: number; colour: THREE.Color; kind: [number, number] }[] = [];
  const o = new THREE.Object3D();
  for (const crop of crops(phone)) {
    const m = new THREE.InstancedMesh(crop.shape, thing, crop.many);
    const kinds = new Float32Array(crop.many * 2);
    for (let i = 0; i < crop.many; i++) {
      const a = roll() * TAU;
      const d = ledgeDepth(a, Math.floor((i / crop.many) * (LAP / COIL)));
      const [bare, wide] = [wallAt(a, d), ledgeAt(a, d)];
      const size = crop.size[0] + (crop.size[1] - crop.size[0]) * roll() ** 1.5;
      o.rotation.set(0, 0, 0);
      if (crop.on === 'across') {
        // Always well off the middle, where you fall.
        const off = 17 + roll() * 6;
        o.position.set(
          Math.cos(a) * off,
          -(i + roll() * 0.6) * (LAP / crop.many),
          Math.sin(a) * off,
        );
        o.rotation.set(0, Math.PI / 2 - a, (roll() - 0.5) * 0.5);
      } else {
        const r = crop.on === 'lip' ? bare - wide + 0.6 : bare - wide * (0.12 + 0.8 * roll());
        o.position.set(Math.cos(a) * r, -d - 0.1, Math.sin(a) * r);
        if (crop.on === 'lip') o.rotation.y = -Math.PI / 2 - a;
        else {
          // Turned any way, and leaning out over the drop.
          o.quaternion
            .setFromAxisAngle(new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), 0.28 * roll())
            .multiply(
              new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), roll() * TAU),
            );
        }
      }
      o.scale.setScalar(size);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      const kind: [number, number] = [crop.ground, roll()];
      kinds.set(kind, i * 2);
      if (crop.halo)
        halos.push({
          at: o.position.clone().add(new THREE.Vector3(0, 3 * size, 0)),
          r: crop.halo.r * size,
          colour: ink(crop.halo.colour),
          kind,
        });
    }
    crop.shape.setAttribute('aKind', new THREE.InstancedBufferAttribute(kinds, 2));
    add(m, 'growth');
  }

  const quad = new THREE.PlaneGeometry(2, 2);
  const many = (count: number, attrs: Record<string, [Float32Array, number]>) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute('position', quad.attributes.position);
    for (const [k, [data, size]] of Object.entries(attrs))
      g.setAttribute(k, new THREE.InstancedBufferAttribute(data, size));
    g.instanceCount = count;
    return g;
  };
  const light = { transparent: true, depthWrite: false } as const;
  add(
    new THREE.Mesh(
      many(halos.length, {
        aSpot: [new Float32Array(halos.flatMap((h) => [...h.at.toArray(), h.r])), 4],
        aTint: [new Float32Array(halos.flatMap((h) => h.colour.toArray())), 3],
        aKind: [new Float32Array(halos.flatMap((h) => h.kind)), 2],
      }),
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: HALO_V,
        fragmentShader: HALO_F,
        blending: THREE.AdditiveBlending,
        ...light,
      }),
    ),
    'halos',
  );

  // Sand pours over the lip in the earth, water in the jungle.
  const FALLS = 12;
  const sheet = new THREE.PlaneGeometry(6, 70, 1, 10);
  sheet.translate(0, -35, 0);
  const falls = new THREE.InstancedMesh(
    sheet,
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: FALL_V,
      fragmentShader: FALL_F,
      side: THREE.DoubleSide,
      ...light,
    }),
    FALLS,
  );
  const fallKinds = new Float32Array(FALLS * 2);
  for (let i = 0; i < FALLS; i++) {
    const a = (i * 2.4) % TAU;
    const d = ledgeDepth(a, Math.floor(((i + 0.5) / FALLS) * (LAP / COIL)));
    const r = wallAt(a, d) - ledgeAt(a, d) - 0.8;
    o.position.set(Math.cos(a) * r, -d, Math.sin(a) * r);
    o.rotation.set(0, Math.PI / 2 - a + Math.PI, 0);
    o.scale.set(0.6 + roll() * 0.9, 1, 1);
    o.updateMatrix();
    falls.setMatrixAt(i, o.matrix);
    fallKinds.set([2, roll()], i * 2);
  }
  sheet.setAttribute('aKind', new THREE.InstancedBufferAttribute(fallKinds, 2));
  add(falls, 'falls');

  const MOTES = phone ? 220 : 420;
  const spots = new Float32Array(MOTES * 4);
  const turns = new Float32Array(MOTES * 3);
  for (let i = 0; i < MOTES; i++) {
    spots.set([roll() * TAU, 5 + 19 * Math.sqrt(roll()), roll() * 190, 0.1 + 0.16 * roll()], i * 4);
    turns.set([roll(), roll(), roll()], i * 3);
  }
  add(
    new THREE.Mesh(
      many(MOTES, { aSpot: [spots, 4], aTurn: [turns, 3] }),
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: MOTE_V,
        fragmentShader: MOTE_F,
        side: THREE.DoubleSide,
        ...light,
      }),
    ),
    'motes',
  );

  // The light at the bottom, which thins as you come to it until you see the world through it.
  const veilAt = { value: 1 };
  const veil = add(
    new THREE.Mesh(
      new THREE.CircleGeometry(46, 48),
      new THREE.ShaderMaterial({
        uniforms: { uOut: u.uOut, uVeil: veilAt },
        vertexShader:
          'varying vec2 vU; void main(){ vU = position.xy / 46.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: VEIL_F,
        ...light,
      }),
    ),
    'veil',
  );
  veil.rotation.x = -Math.PI / 2;
  // Its glow, spilling up the shaft before you can see where it comes from.
  const dawnAt = { value: 0 };
  const dawn = add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: { uOut: u.uOut, uDawn: dawnAt },
        vertexShader:
          'varying vec2 vU; void main(){ vU = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader:
          'uniform vec3 uOut; uniform float uDawn; varying vec2 vU; void main(){ float r = max(1.0 - length(vU), 0.0); gl_FragColor = vec4(uOut * r * r * uDawn, 1.0); }',
        blending: THREE.AdditiveBlending,
        depthTest: false,
        ...light,
      }),
    ),
    'dawn',
  );
  dawn.rotation.x = -Math.PI / 2;
  dawn.scale.setScalar(105);

  // The lip of the opening: a soft ring of light that widens with the ground.
  const lip = add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: { uOpen: u.uOpen },
        vertexShader:
          'varying vec2 vU; void main(){ vU = position.xy * 95.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uOpen; varying vec2 vU;
          void main(){ float r = length(vU); float d = r - 33.0 * uOpen; float ring = exp(-d * d / 26.0) * 0.55 + exp(-abs(d) / 13.0) * 0.45;
            float edge = smoothstep(95.0, 60.0, r); gl_FragColor = vec4(mix(vec3(0.85, 0.32, 0.07), vec3(1.0, 0.80, 0.46), ring) * ring * edge * smoothstep(0.0, 0.12, uOpen), 1.0); }`,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        ...light,
      }),
    ),
    'lip',
  );
  lip.rotation.x = -Math.PI / 2;
  lip.scale.setScalar(95);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 1200);
  const [look, up, off] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const lean = new THREE.Euler();
  const ship = { pos: new THREE.Vector3(), turn: new THREE.Quaternion(), share: 0 };
  const at = (d: number, bottom: number, v: THREE.Vector3) => {
    const [x, z] = middleAt(d, bottom);
    return v.set(x, -d, z);
  };
  const view: DiveView = {
    scene,
    camera,
    ship,
    worldShows: true,
    begin(from, to, out) {
      u.uGround.value.set(from === 'jungle' ? 1 : 0, to === 'jungle' ? 1 : 0);
      u.uOut.value.copy(ink(OUT_LIGHT[out]));
    },
    update(t, secs, extra, like) {
      const bottom = SHAFT_DEEP + extra;
      const depth = fallAt(secs) + extra;
      const mid = Math.sin((Math.PI * Math.min(DIVE_TIME, secs)) / DIVE_TIME) ** 2;
      u.uT.value = t;
      u.uAt.value = depth;
      u.uBottom.value = bottom;
      // The ground opens ahead of you.
      u.uOpen.value = extra > 0 ? 1 : openAt(secs);
      // Its lip glows as it opens, and is gone once you are past it.
      lip.visible = depth < 20 && extra === 0;
      // The ground turns well below you, out of sight until you are on your way.
      u.uTurn.value = SHAFT_DEEP * 0.5 + extra;
      view.worldShows = depth < 0 || bottom - depth < DAWN;
      scene.background = view.worldShows
        ? null
        : dark.setRGB(0.1, 0.055, 0.03, THREE.SRGBColorSpace);
      laps.forEach((m, i) => {
        m.position.y = -LAP * (Math.floor(Math.max(0, depth - 40) / LAP) + i);
      });
      veil.position.y = -bottom + 1;
      veilAt.value = THREE.MathUtils.smoothstep(bottom - depth, 90, DAWN - 40);
      dawn.position.y = veil.position.y;
      dawnAt.value =
        0.75 *
        THREE.MathUtils.smoothstep(DAWN + SIGHT - 100 - (bottom - depth), 0, 380) *
        veilAt.value;
      veil.visible = bottom - depth < DAWN + SIGHT;

      camera.fov = like.fov + 13 * mid;
      camera.aspect = like.aspect;
      camera.updateProjectionMatrix();
      at(depth, bottom, camera.position);
      at(depth + 75, bottom, look);
      // The view winds down with the ledge, and is level again at both ends.
      const wind = 0.95 * mid * Math.sin(secs * 0.9);
      up.set(Math.sin(wind), 0, Math.cos(wind));
      camera.up.copy(up);
      camera.lookAt(look);
      camera.updateMatrixWorld();

      // Your ship: nose down the shaft, leading into each bend, falling away from you at the push.
      const bend = bendAt(depth, bottom);
      at(depth + 150, bottom, off).project(camera);
      const [sx, sy] = [THREE.MathUtils.clamp(off.x, -1, 1), THREE.MathUtils.clamp(off.y, -1, 1)];
      ship.pos.set(
        1.6 * bend * sx,
        -2.9 + 0.9 * bend * sy + 0.12 * Math.sin(t * 2.3),
        -11.5 - 2.2 * mid,
      );
      lean.set(
        -0.1 - 0.12 * mid + 0.25 * bend * sy,
        Math.PI - 0.3 * bend * sx,
        0.7 * bend * sx,
        'YXZ',
      );
      ship.turn.setFromEuler(lean);
      ship.share =
        THREE.MathUtils.smoothstep(secs, 0, 0.8) *
        (1 - THREE.MathUtils.smoothstep(secs, DIVE_TIME - 0.9, DIVE_TIME));
      u.uLamp.value
        .copy(ship.pos)
        .setZ(ship.pos.z - 9)
        .applyMatrix4(camera.matrixWorld);
      // Light falls on your ship from the mouth above, a little to one side.
      sun.position.copy(camera.position).add(off.set(9, 14, 5));
      sun.target.position.copy(camera.position);
    },
  };
  return view;
}
