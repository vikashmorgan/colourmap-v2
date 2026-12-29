/**
 * The dust walkers (docs/specs/drive-space.md, "Round 43"): elephants as tall as towers on legs as
 * thin as reeds, crossing the desert far off. Mostly they are shadows on the dust, and now and then
 * it opens and the low sun finds them. Where they are is lib/art/dust-walkers.ts; this is their
 * body, and the shader that walks it. All of them are one body, drawn three times: its long shadow
 * on the sand, its depth, then its colour.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GAIT, LEGS, meetingAt, WALKER, WALKERS, walkersAt } from '@/lib/art/dust-walkers';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import { type Field, surfaceNet } from '@/lib/art/surface-net';
import { AIR, AIR_GLSL } from './mars-air';

type V3 = [number, number, number];

/** Nearer than this they are gone, and past the second they are whole (m). */
export const WALKER_NEAR: [number, number] = [650, 1300];

/* ── The body ──────────────────────────────────────────────── */

const blend = (a: number, b: number, k: number) => {
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / k));
  return b + (a - b) * h - k * h * (1 - h);
};
const egg = (x: number, y: number, z: number, at: V3, r: V3) => {
  const [a, b, c] = [(x - at[0]) / r[0], (y - at[1]) / r[1], (z - at[2]) / r[2]];
  return (Math.sqrt(a * a + b * b + c * c) - 1) * Math.min(r[0], r[1], r[2]);
};
/** A bone from a to b, thick at a and thin at b. */
const bone = (x: number, y: number, z: number, a: V3, b: V3, ra: number, rb: number) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const p = [x - a[0], y - a[1], z - a[2]];
  const l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  const u = Math.max(0, Math.min(1, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / l));
  const [e, g, h] = [p[0] - d[0] * u, p[1] - d[1] * u, p[2] - d[2] * u];
  return Math.sqrt(e * e + g * g + h * h) - (ra + (rb - ra) * u);
};

const TRUNK: [V3, number][] = [
  [[2.72, 9.05, 0], 0.36],
  [[3.12, 8.35, 0], 0.27],
  [[3.2, 7.5, 0], 0.21],
  [[3.12, 6.75, 0], 0.17],
  [[3.4, 6.25, 0], 0.14],
];

/** The body is shaped on legs 7.9 long, then lifted this much onto its own. */
const LIFT = WALKER.hip - 7.9;

/** Barrel, high shoulders, domed head, great ears and a trunk, all one skin. Faces +x. */
const body: Field = (x, y, z) => {
  const s = Math.abs(z);
  let d = egg(x, y, z, [-0.1, 8.72, 0], [1.75, 0.98, 0.86]);
  d = blend(d, egg(x, y, z, [0.95, 9.05, 0], [0.8, 0.85, 0.72]), 0.4);
  d = blend(d, egg(x, y, z, [-1.2, 8.75, 0], [0.75, 0.85, 0.74]), 0.35);
  for (const side of [-1, 1])
    d = blend(d, egg(x, y, s, [side * WALKER.legX, 8, WALKER.legZ], [0.42, 0.75, 0.34]), 0.3);
  let head = egg(x, y, z, [2.25, 9.45, 0], [0.68, 0.74, 0.56]);
  head = blend(head, egg(x, y, s, [2.15, 9.95, 0.2], [0.36, 0.3, 0.26]), 0.25);
  for (let i = 1; i < TRUNK.length; i++)
    head = blend(
      head,
      bone(x, y, z, TRUNK[i - 1][0], TRUNK[i][0], TRUNK[i - 1][1], TRUNK[i][1]),
      0.16,
    );
  d = blend(d, head, 0.35);
  // The ears stand out from the head and hang to a point.
  const out = 0.62 + 0.45 * Math.max(0, 2.1 - x);
  return blend(d, egg(x, y - 0.25 * (x - 1.6), s - out, [1.62, 9.15, 0], [0.64, 0.95, 0.17]), 0.12);
};

/** How open the skin is to the sky at a point (1 bare, 0 shut in): dark behind an ear, between the
 * legs and under the jaw. */
export function openness(p: V3, n: V3): number {
  let shut = 0;
  for (const h of [0.14, 0.34, 0.7])
    shut += Math.max(0, 1 - body(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h) / h) / 3;
  return Math.max(0, 1 - 1.35 * shut);
}

/**
 * What each point needs to walk. aLeg: its leg's x and z, when that leg lands, how far up the leg
 * it is (0 foot, 1 hip); off the legs its last number is how open to the sky it is. aBone: 1 on a leg; how loosely it hangs (trunk, ears, tail); and what it
 * carries: 0 skin, 1 ivory, 2 copper, 3 lamplight, 4 the lighthouse's painted wall.
 */
function dress(
  g: THREE.BufferGeometry,
  leg: (x: number, y: number, z: number) => [number, number, number, number],
  bones: (x: number, y: number, z: number) => V3,
): THREE.BufferGeometry {
  const p = g.attributes.position;
  const a = new Float32Array(p.count * 4);
  const b = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    a.set(leg(p.getX(i), p.getY(i), p.getZ(i)), i * 4);
    b.set(bones(p.getX(i), p.getY(i), p.getZ(i)), i * 3);
  }
  g.setAttribute('aLeg', new THREE.BufferAttribute(a, 4));
  g.setAttribute('aBone', new THREE.BufferAttribute(b, 3));
  g.deleteAttribute('uv');
  return g;
}
const NO_LEG = (): [number, number, number, number] => [0, 0, 0, 1];

/** How thick a leg is up its length: a round foot, two knots, and a thigh at the top. */
export function legThick(s: number): number {
  const knot = (at: number, w: number) => Math.exp(-(((s - at) / w) ** 2));
  return (
    0.105 +
    0.1 * knot(0, 0.035) +
    0.055 * knot(0.27, 0.03) +
    0.075 * knot(0.55, 0.035) +
    0.2 * Math.max(0, (s - 0.72) / 0.28) ** 2
  );
}

function legs(): THREE.BufferGeometry[] {
  return LEGS.map((l) => {
    const rows = 30;
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= rows; i++) pts.push(new THREE.Vector2(legThick(i / rows), i / rows));
    return dress(
      new THREE.LatheGeometry(pts, 7),
      (_x, y) => [l.x, l.z, l.at, y],
      () => [1, 0, 0],
    );
  });
}

function tube(pts: V3[], r: number, kind: number, hang: (y: number) => number) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return dress(new THREE.TubeGeometry(curve, 8, r, 5), NO_LEG, (_x, y) => [0, hang(y), kind]);
}

/** The lighthouse on the lone one's back: where it stands, and how high its lamp burns. */
const TOWER = { x: -0.15, lamp: 14.56 };

/** The whole animal, 13 high at the shoulder, its feet at 0. */
export function walkerBody(): THREE.BufferGeometry {
  const net = surfaceNet(body, [-2.1, 5.9, -1.5], [3.8, 10.5, 1.5], 0.112);
  const skin = new THREE.BufferGeometry();
  skin.setAttribute('position', new THREE.BufferAttribute(net.position, 3));
  skin.setIndex(new THREE.BufferAttribute(net.index, 1));
  skin.computeVertexNormals();
  const loose = (x: number, y: number, z: number) =>
    x > 2.6 && y < 8.9
      ? ((8.9 - y) / 2.65) ** 1.5
      : x < 2.1 && x > 0.8 && Math.abs(z) > 0.8
        ? -(Math.abs(z) - 0.8)
        : 0;
  const parts = [dress(skin, NO_LEG, (x, y, z) => [0, loose(x, y, z), 0])];
  const [at, out, open] = [skin.attributes.position, skin.attributes.normal, skin.attributes.aLeg];
  for (let i = 0; i < at.count; i++)
    open.setW(
      i,
      openness([at.getX(i), at.getY(i), at.getZ(i)], [out.getX(i), out.getY(i), out.getZ(i)]),
    );
  for (const s of [-1, 1])
    parts.push(
      tube(
        [
          [2.6, 9, s * 0.36],
          [3.1, 8.55, s * 0.5],
          [3.6, 8.5, s * 0.5],
          [3.95, 8.78, s * 0.42],
        ],
        0.065,
        1,
        () => 0,
      ),
    );
  parts.push(
    tube(
      [
        [-1.8, 9, 0],
        [-2.15, 8.4, 0],
        [-2.2, 7.4, 0],
      ],
      0.05,
      0,
      (y) => (9 - y) * 0.3,
    ),
  );
  // What the lone one carries: a lighthouse, on a copper saddle.
  const carried = (g: THREE.BufferGeometry, y: number, kind: number) =>
    dress(g.translate(TOWER.x, y, 0), NO_LEG, () => [0, 0, kind]);
  parts.push(
    carried(new THREE.CylinderGeometry(0.95, 1.05, 0.34, 12), 9.7, 2),
    carried(new THREE.CylinderGeometry(0.42, 0.68, 4.2, 14, 1), 11.95, 4),
    carried(new THREE.CylinderGeometry(0.7, 0.6, 0.16, 12), 14.1, 2),
    carried(new THREE.CylinderGeometry(0.34, 0.34, 0.8, 8), TOWER.lamp, 3),
    carried(new THREE.SphereGeometry(0.52, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2), 14.96, 2),
    carried(new THREE.ConeGeometry(0.07, 0.7, 6), 15.7, 2),
  );
  for (const g of parts) g.translate(0, LIFT, 0);
  parts.push(...legs());
  const whole = mergeGeometries(parts) as THREE.BufferGeometry;
  for (const g of parts) g.dispose();
  return whole;
}

/* ── The walk, on the graphics chip ────────────────────────── */

const f = (v: number) => v.toFixed(4);
const v3 = (v: readonly number[]) => `vec3(${v.map(f).join(', ')})`;

/** The same step as footAt, then a leg bent through its knee between that foot and the hip. */
const WALK = `
  attribute vec4 aLeg; attribute vec3 aBone; attribute vec4 aSee; attribute vec2 aSelf;
  uniform float uAirT; uniform float uNarrow;
  varying vec3 vN; varying vec3 vW; varying vec3 vP; varying vec3 vSee; varying float vKind; varying vec2 vForm;
  vec3 walked(out vec3 n){
    // aSee: there, clear, steps, carries the lighthouse. aSelf: metres per unit, its own number.
    float turn = 6.2832 * aSee.z;
    n = normal;
    // The barrel sways once a step and dips twice.
    vec3 sway = vec3(0.05 * sin(2.0 * turn), 0.09 * sin(2.0 * turn + 0.8), 0.10 * sin(turn + 0.6));
    if (aBone.x > 0.5) {
      float u = fract(aSee.z + 1.0 - aLeg.z);
      float v = clamp((u - ${f(GAIT.down)}) / ${f(1 - GAIT.down)}, 0.0, 1.0);
      float ahead = u < ${f(GAIT.down)} ? 1.0 - 2.0 * u / ${f(GAIT.down)} : 2.0 * v * v * (3.0 - 2.0 * v) - 1.0;
      float swing = sin(3.14159 * v);
      float s = aLeg.w;
      // A leg is drawn one high and stretched, so its slopes are far gentler than they were made.
      n.y *= 0.1;
      vec3 foot = vec3(aLeg.x + ${f(GAIT.reach)} * ahead, ${f(GAIT.lift)} * swing, aLeg.y);
      vec3 hip = vec3(aLeg.x, ${f(WALKER.hip)}, aLeg.y) + sway;
      vec3 p = mix(foot, hip, s);
      // Never quite straight; it folds well forward to lift the foot.
      p.x += (0.10 + ${f(GAIT.knee)} * swing) * (1.0 - pow(abs(s * 1.8 - 0.99) / 0.99, 1.6)) * step(s, 0.999);
      // Far off a leg keeps the width of a pixel or so, or it would break up.
      float away = distance((modelMatrix * instanceMatrix * vec4(p, 1.0)).xyz, cameraPosition);
      float wide = max(1.0, away * uNarrow / (aSelf.x * 0.11));
      return p + vec3(position.x, 0.0, position.z) * mix(wide, 1.0, s * s);
    }
    vec3 p = position + sway;
    float slow = uAirT * 0.55 + aSelf.y;
    // The trunk swings, the ears fan.
    if (aBone.y > 0.0) p += aBone.y * vec3(0.32 * sin(slow), 0.0, 0.42 * sin(slow * 0.7 + 1.0));
    if (aBone.y < 0.0) p.z -= sign(p.z) * aBone.y * 0.7 * sin(slow * 1.7);
    if (aBone.z > 1.5 && aSee.w < 0.5) p = vec3(0.0, ${f(8.6 + LIFT)}, 0.0);
    return p;
  }`;

const BODY_VERTEX = `${WALK}
  void main(){
    vec3 n; vec3 p = walked(n);
    vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
    vP = p; vW = w.xyz; vKind = aBone.z;
    vN = mat3(instanceMatrix) * n;
    vec3 middle = (modelMatrix * instanceMatrix * vec4(0.0, 7.0, 0.0, 1.0)).xyz;
    float away = distance(middle, cameraPosition);
    // How open it is to the sky (a leg is dark up under the belly), and how far round the far side.
    vForm = vec2(aBone.x > 0.5 ? 1.0 - 0.55 * smoothstep(0.72, 1.0, aLeg.w) : aLeg.w,
      dot(w.xz - middle.xz, normalize(middle.xz - cameraPosition.xz)) / aSelf.x);
    vSee = vec3(aSee.x * smoothstep(${f(WALKER_NEAR[0])}, ${f(WALKER_NEAR[1])}, away), aSee.y, aSelf.y);
    gl_Position = vSee.x > 0.004 ? projectionMatrix * viewMatrix * w : vec4(2.0, 2.0, 2.0, 1.0);
  }`;

const BODY_FRAGMENT = `varying vec3 vN; varying vec3 vW; varying vec3 vP; varying vec3 vSee; varying float vKind; varying vec2 vForm;
  ${AIR_GLSL}
  void main(){
    vec3 d = normalize(vW - cameraPosition);
    vec3 n = normalize(vN);
    if (dot(n, d) > 0.0) n = -n;
    vec3 back = marsSky(normalize(vec3(d.x, max(d.y, 0.015), d.z)));
    float behind = pow(max(dot(d, uSun), 0.0), 2.0);
    // The dust drifts across them, and lies thickest round their feet.
    float drift = airNoise(vec2(dot(vW.xz, vec2(0.0031)) - uAirT * 0.05, vP.y * 0.32 + vSee.z));
    float foot = smoothstep(-0.4, 3.6, vP.y + 1.6 * (drift - 0.5));

    // Worn hide in deep folds.
    vec2 q = vec2(vP.x + vP.z * 0.7, vP.y);
    q.y += 0.35 * airNoise(q * 1.7 + vSee.z);
    float crease = abs(2.0 * airNoise(q * vec2(5.0, 13.0)) - 1.0);
    float fold = airNoise(q * vec2(1.3, 1.7) + vSee.z) * 0.68 + 0.32 * smoothstep(0.0, 0.45, crease);
    vec3 hide = mix(vec3(0.25, 0.145, 0.10), vec3(0.50, 0.33, 0.22), fold);

    // A shadow, but a round one: the sky behind it gone dark, darkest under the belly and behind
    // the ears, a little sky on its back, the low sun on one flank, its far side paler with dust.
    float open = vForm.x;
    float flank = smoothstep(-0.30, 0.95, dot(n, ${v3(MARS_LIGHT)}));
    float up = 0.5 + 0.5 * n.y;
    vec3 shade = back * vec3(0.40, 0.33, 0.33) * (0.30 + 1.70 * up * up) * mix(0.35, 1.0, open) * (0.62 + 0.62 * fold);
    // The sand throws a little of its warmth back up at the belly and the insides of the legs.
    shade += vec3(0.12, 0.055, 0.026) * (1.0 - up) * open;
    shade += vec3(0.46, 0.245, 0.115) * flank * mix(0.35, 1.0, open) * (0.55 + 0.7 * fold);

    // In the clear: gold where the low sun lies on it.
    if (vKind > 0.5) hide = vec3(0.86, 0.72, 0.52);
    if (vKind > 1.5) hide = vec3(0.66, 0.34, 0.17);
    if (vKind > 3.5) {
      // Limewash and rust in broad bands, a few lit windows up its side.
      float up5 = (vP.y - ${f(9.85 + LIFT)}) / 4.2;
      hide = mix(vec3(0.80, 0.66, 0.50), vec3(0.50, 0.17, 0.09), step(0.5, fract(up5 * 2.5)));
      shade = mix(shade, hide * back * 0.85 + 0.12 * hide, 0.7);
    }
    float sun = max(dot(n, ${v3(MARS_LIGHT)}), 0.0);
    vec3 lit = hide * (vec3(0.42, 0.29, 0.25) * (0.35 + 1.15 * up * up) * mix(0.35, 1.0, open)
      + vec3(1.75, 1.18, 0.70) * sun * mix(0.5, 1.0, open));
    float edge = pow(1.0 - abs(dot(n, d)), 3.0);
    vec3 rim = vec3(1.0, 0.58, 0.24) * edge * (0.12 + 0.7 * behind) * smoothstep(-0.4, 0.4, dot(n, uSun));
    lit += rim;
    // Against the sun the light creeps round their edges, wide enough to turn the form.
    float creep = pow(1.0 - abs(dot(n, d)), 1.6) * smoothstep(-0.15, 0.75, dot(n, uSun));
    vec3 round = vec3(0.85, 0.47, 0.21) * creep * (0.30 + 0.70 * behind) * mix(0.3, 1.0, open);
    shade += round;
    lit += 0.7 * round;
    shade = mix(shade, back, clamp(0.10 + 0.22 * vForm.y, 0.0, 0.34));
    lit = mix(lit, back, 0.62 * marsHaze(vW));

    shade = marsLit(shade); lit = marsLit(lit);
    float clear = vSee.y * (1.0 - stormHere());
    vec3 c = mix(shade, lit, clear);
    float a = mix((0.62 + 0.30 * drift) * mix(0.12, 1.0, foot), mix(0.35, 1.0, foot), clear);
    a *= vSee.x * (1.0 - 0.75 * stormHere());
    // The lamp burns through any dust.
    if (vKind > 2.5 && vKind < 3.5) { c = vec3(1.0, 0.80, 0.46); a = max(a, vSee.x * 0.95); }
    gl_FragColor = vec4(c, a);
  }`;

/** How long their shadows lie for each metre of height. The sun's own angle would throw the bodies a
 * mile off, out of the picture, and leave only stripes from the legs. */
export const SHADE_LONG = 1.3;

/** Laid out flat on the sand, away from the sun: legs, belly, trunk and all. */
const SHADE_VERTEX = `${WALK}
  void main(){
    vec3 n; vec3 p = walked(n);
    vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
    vec3 L = ${v3(MARS_LIGHT)};
    float high = max(w.y - (${f(MARS_GROUND)}), 0.0);
    w.xz -= normalize(L.xz) * ${f(SHADE_LONG)} * high;
    vec3 slant = normalize(vec3(normalize(L.xz) * ${f(SHADE_LONG)}, 1.0).xzy);
    w.y = ${f(MARS_GROUND + 1.5)};
    vW = w.xyz; vP = p; vKind = high;
    // Where the light only grazes them their shadow has a soft edge, softer the higher it falls from.
    vForm = vec2(abs(dot(normalize(mat3(instanceMatrix) * n), slant)), 0.0);
    vec3 middle = (modelMatrix * instanceMatrix * vec4(0.0, 7.0, 0.0, 1.0)).xyz;
    vSee = vec3(aSee.x * smoothstep(${f(WALKER_NEAR[0])}, ${f(WALKER_NEAR[1])}, distance(middle, cameraPosition)), aSee.y, aSelf.y);
    gl_Position = vSee.x > 0.004 ? projectionMatrix * viewMatrix * w : vec4(2.0, 2.0, 2.0, 1.0);
  }`;

const SHADE_FRAGMENT = `varying vec3 vW; varying vec3 vSee; varying float vKind; varying vec2 vForm;
  ${AIR_GLSL}
  void main(){
    // The darker of this and the sand is kept, so folds over itself never show; fading it lightens it.
    float a = vSee.x * mix(0.75, 1.0, vSee.y) * (1.0 - 0.9 * stormHere()) * mix(1.0, 0.8, smoothstep(100.0, 520.0, vKind));
    a *= smoothstep(0.0, 0.08 + 0.0007 * vKind, vForm.x);
    vec3 dark = marsAir(marsLit(vec3(0.20, 0.085, 0.045)), vW);
    // It fades out through the sand's own hue, or the thin parts would turn green.
    gl_FragColor = vec4(mix(vec3(1.05, 0.60, 0.34), dark, a), 1.0);
  }`;

/* ── The lighthouse's beam ─────────────────────────────────── */

/** How far its light is seen to reach (walker units), how wide it ends, and seconds a turn takes. */
const BEAM = { long: 24, wide: 1.5, turn: 15 };

const BEAM_VERTEX = `
  attribute float aAlong; uniform float uThere;
  varying float vAlong; varying float vSide; varying float vShow;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.0);
    vec3 n = normalize(mat3(modelMatrix) * normal);
    vAlong = aAlong;
    vSide = abs(dot(n, normalize(w.xyz - cameraPosition)));
    vShow = uThere * smoothstep(${f(WALKER_NEAR[0])}, ${f(WALKER_NEAR[1])}, distance(modelMatrix[3].xyz, cameraPosition));
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const BEAM_FRAGMENT = `
  varying float vAlong; varying float vSide; varying float vShow;
  void main(){
    float a = pow(1.0 - vAlong, 1.7) * vSide * vSide * vShow;
    gl_FragColor = vec4(vec3(1.0, 0.72, 0.40) * a * 0.62, 1.0);
  }`;
const GLOW_VERTEX = `
  uniform float uThere; uniform float uFlash; varying vec2 vAt; varying float vShow;
  void main(){
    vec4 mid = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vShow = uThere * smoothstep(${f(WALKER_NEAR[0])}, ${f(WALKER_NEAR[1])}, distance(mid.xyz, cameraPosition));
    vAt = position.xy;
    vec4 v = viewMatrix * mid;
    v.xy += position.xy * length(modelMatrix[0].xyz) * (1.5 + 3.2 * uFlash);
    gl_Position = projectionMatrix * v;
  }`;
const GLOW_FRAGMENT = `
  uniform float uFlash; varying vec2 vAt; varying float vShow;
  void main(){
    float d = max(0.0, 1.0 - length(vAt));
    gl_FragColor = vec4(vec3(1.0, 0.76, 0.44) * d * d * (0.55 + 0.9 * uFlash) * vShow, 1.0);
  }`;

/** Two beams from one lamp, turning, and the lamp's own glow, which flares as a beam sweeps by you. */
function lighthouse(): { group: THREE.Group; tick(t: number, there: number): void } {
  const group = new THREE.Group();
  const uThere = { value: 0 };
  const uFlash = { value: 0 };
  const look = {
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
  } as const;
  const cones = [0, Math.PI].map((turn) => {
    const g = new THREE.CylinderGeometry(BEAM.wide, 0.14, BEAM.long, 18, 8, true);
    const along = Float32Array.from(
      { length: g.attributes.position.count },
      (_, i) => g.attributes.position.getY(i) / BEAM.long + 0.5,
    );
    g.setAttribute('aAlong', new THREE.BufferAttribute(along, 1));
    // Out along +x, and a little down, so it brushes the sand far off.
    return g
      .translate(0, BEAM.long / 2, 0)
      .rotateZ(-Math.PI / 2 - 0.05)
      .rotateY(turn);
  });
  const beam = new THREE.Mesh(
    mergeGeometries(cones) as THREE.BufferGeometry,
    new THREE.ShaderMaterial({
      ...look,
      uniforms: { uThere },
      vertexShader: BEAM_VERTEX,
      fragmentShader: BEAM_FRAGMENT,
      side: THREE.DoubleSide,
    }),
  );
  for (const g of cones) g.dispose();
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      ...look,
      uniforms: { uThere, uFlash },
      vertexShader: GLOW_VERTEX,
      fragmentShader: GLOW_FRAGMENT,
    }),
  );
  for (const m of [beam, glow]) {
    m.frustumCulled = false;
    m.renderOrder = -0.6;
    group.add(m);
  }
  beam.userData.beam = true;
  // Which way you look at it from, for the flare.
  beam.onBeforeRender = (_r, _s, camera) => {
    const [x, z] = [camera.position.x - group.position.x, camera.position.z - group.position.z];
    const off = Math.atan2(-z, x) - beam.rotation.y;
    uFlash.value = Math.abs(Math.cos(off)) ** 60;
  };
  return {
    group,
    tick(t, there) {
      group.visible = there > 0.004;
      uThere.value = there;
      beam.rotation.y = ((t / BEAM.turn) % 1) * Math.PI * 2;
    },
  };
}

export function dustWalkers(): THREE.Group {
  const group = new THREE.Group();
  const geo = walkerBody();
  const see = new THREE.InstancedBufferAttribute(new Float32Array(WALKERS * 4), 4);
  see.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aSee', see);
  geo.setAttribute(
    'aSelf',
    new THREE.InstancedBufferAttribute(
      new Float32Array(walkersAt(0).flatMap((w, i) => [w.size, i * 2.4])),
      2,
    ),
  );
  const uniforms = { ...AIR, uNarrow: { value: 0.0009 } };
  const look = { uniforms, fog: false, toneMapped: false, transparent: true } as const;
  const body = { ...look, vertexShader: BODY_VERTEX, fragmentShader: BODY_FRAGMENT };
  const shade = new THREE.ShaderMaterial({
    ...look,
    vertexShader: SHADE_VERTEX,
    fragmentShader: SHADE_FRAGMENT,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.MinEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });
  // Its depth goes down first, so a see-through walker never shows its own far side.
  const depth = new THREE.ShaderMaterial({ ...body, colorWrite: false });
  const colour = new THREE.ShaderMaterial({ ...body, depthWrite: false });
  const herd = [shade, depth, colour].map((mat, i) => {
    const m = new THREE.InstancedMesh(geo, mat, WALKERS);
    m.frustumCulled = false;
    // Behind the storm's wall comes nothing; before lamps, steam and glass come these.
    m.renderOrder = -0.9 + i * 0.1;
    group.add(m);
    return m;
  });
  const light = lighthouse();
  group.add(light.group);
  const o = new THREE.Object3D();
  // Set as you come down to Mars, so that the three walk out of the dust before you.
  let shift = 0;
  group.userData.meet = (t: number) => {
    shift = meetingAt(t);
  };
  group.userData.dustWalkers = WALKERS;
  group.userData.tick = (t: number) => {
    walkersAt(t, shift).forEach((w, i) => {
      o.position.set(w.x, MARS_GROUND, w.z);
      o.rotation.y = Math.atan2(-w.way[1], w.way[0]);
      o.scale.setScalar(w.size);
      o.updateMatrix();
      for (const m of herd) m.setMatrixAt(i, o.matrix);
      see.setXYZW(i, w.there, w.clear, w.step, w.light ? 1 : 0);
      if (w.light) {
        light.group.position.set(0, TOWER.lamp + LIFT, 0).applyMatrix4(o.matrix);
        light.group.scale.setScalar(w.size);
        light.tick(t, w.there);
      }
    });
    for (const m of herd) m.instanceMatrix.needsUpdate = true;
    see.needsUpdate = true;
  };
  group.userData.tick(0);
  return group;
}
