/**
 * The river of the great temple (docs/specs/drive-space.md, "The jungle side"). It ran gold at first;
 * asked 2026-12-25: "an element of foaminess around the river and maybe make the river blue-green, not
 * golden … foaminess and fogginess around the river a little bit".
 * It is one unbroken sheet from its spring to the lake: level, over the lip, down, and on. Its pattern
 * is laid out by the time the water takes to get there, so it draws itself out into threads where it
 * falls and gathers again where it lands. Foam lies where it lands and laces its banks, and mist
 * stands over it.
 */

import * as THREE from 'three';
import { LEVELS, TEMPLE } from '@/lib/art/jungle-land';
import { RIVER_HALF, STAIR, STREAM_HALF, streamX } from '@/lib/art/jungle-temple';
import { MIST, MIST_GLSL, SHADE_GLSL } from './jungle-air';

/** One line across a river: its middle, half its width, the wall its sides cling to as it falls (its
 * z), and how hard it has just landed (0..1). */
export interface Reach {
  x: number;
  y: number;
  z: number;
  half: number;
  wall?: number;
  foam: number;
}

/** Foam as lace: near 1 on the threads between its bubbles, 0 inside them. It needs MIST_GLSL. */
export const FOAM_GLSL = `
  float foamLace(vec2 p){
    vec2 q = p * 0.42; q += 0.9 * vec2(airNoise(q * 0.8 + 2.0), airNoise(q * 0.8 + 19.0));
    float a = 1.0 - abs(2.0 * airNoise(q) - 1.0); float b = 1.0 - abs(2.0 * airNoise(q * 2.3 + 7.0) - 1.0);
    return a * 0.58 + b * 0.42;
  }`;

/** How fast it runs on the level (m/s), and how it gathers speed as it falls. */
const SPEED = 9;
const PULL = 6;
/** Where the lines run along it, close together at the sides where it curls back to the wall. */
const ACROSS = [
  -1, -0.985, -0.95, -0.88, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 0.88, 0.95, 0.985, 1,
];

/** A fall from the lip at `z` down to height `to`, thrown `out` from the wall. */
export function drop(from: Reach, z: number, to: number, out: number): Reach[] {
  const high = from.y - to;
  const n = Math.max(5, Math.round(high / 3.5));
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return {
      ...from,
      z: z + out * t,
      y: from.y - high * t * t,
      wall: z + 0.4,
      foam: Math.max(0, t - 0.75) * 4,
    };
  });
}

/** The level run after a fall, or from a spring, to `z`: `x` and `half` are where it ends up, eased in
 * over the first `turn` metres. */
export function level(from: Reach, z: number, x: number, half: number, turn: number): Reach[] {
  const long = z - from.z;
  const n = Math.max(2, Math.ceil(long / 4));
  return Array.from({ length: n }, (_, i) => {
    const d = ((i + 1) / n) * long;
    const u = Math.min(1, d / turn);
    const k = u * u * (3 - 2 * u);
    return {
      x: from.x + (x - from.x) * k,
      y: from.y,
      z: from.z + d,
      half: from.half + (half - from.half) * k,
      foam: from.foam * Math.exp(-d / 11),
    };
  });
}

/** Lays the sheet through its reaches, all in one piece. */
export function sheet(reaches: Reach[]): THREE.BufferGeometry {
  const [pos, run, foam, flow, index]: number[][] = [[], [], [], [], []];
  const wide = ACROSS.length;
  let time = 0;
  let speed = SPEED;
  reaches.forEach((r, i) => {
    const p = reaches[Math.max(0, i - 1)];
    const q = reaches[Math.min(reaches.length - 1, i + 1)];
    if (i) {
      const down = p.y - r.y;
      speed =
        down > 0.01 ? Math.sqrt(speed * speed + 2 * PULL * down) : speed + (SPEED - speed) * 0.35;
      time += Math.hypot(r.x - p.x, r.y - p.y, r.z - p.z) / speed;
    }
    const along = new THREE.Vector3(q.x - p.x, q.y - p.y, q.z - p.z).normalize();
    for (const u of ACROSS) {
      const back = r.wall === undefined ? 0 : Math.max(0, r.z - r.wall) * Math.abs(u) ** 14;
      pos.push(r.x + u * r.half, r.y, r.z - back);
      run.push(u * r.half, time, (1 - Math.abs(u)) * r.half);
      foam.push(r.foam);
      flow.push(along.x, along.y, along.z);
    }
    if (!i) return;
    for (let k = 0; k < wide - 1; k++) {
      const [a, b] = [(i - 1) * wide + k, i * wide + k];
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aRun', new THREE.Float32BufferAttribute(run, 3));
  g.setAttribute('aFoam', new THREE.Float32BufferAttribute(foam, 1));
  g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** How high the water stands on its bed, and in the basin at the foot of the stairs. */
const DEEP = 1.3;
export const BASIN = {
  y: 5,
  half: STAIR.x - STAIR.half - 5.2,
  end: LEVELS[0].front + STAIR.run,
} as const;

/** The river: out from under the clock, down the temple's steps, over every level, through the basin
 * and over its sill into the lake. */
export function river(): Reach[] {
  let last: Reach = { x: 0, y: TEMPLE.y + 54.6, z: TEMPLE.z - 6, half: 13, foam: 0 };
  const out = [last];
  const go = (more: Reach[]) => {
    out.push(...more);
    last = out[out.length - 1];
    last = { ...last, wall: undefined };
  };
  for (let i = 0; i < 9; i++) {
    go(level(last, TEMPLE.z + 20 + i * 11, 0, 13, 1));
    go(drop(last, last.z, i < 8 ? TEMPLE.y + 48.4 - i * 5.6 : TEMPLE.y + DEEP, 2.6));
  }
  for (let i = 6; i >= 0; i--) {
    go(level(last, LEVELS[i].front + 1, 0, RIVER_HALF, i === 6 ? 16 : 1));
    go(drop(last, last.z, i ? LEVELS[i - 1].y + DEEP : BASIN.y, 9));
  }
  go(level(last, BASIN.end + 1, 0, BASIN.half, 14));
  go(drop(last, last.z, -1.5, 3));
  return out;
}

/** The stream down one side, from a round mouth in the wall of the court to a trough at the foot of the
 * lowest wall. */
export function stream(side: number): Reach[] {
  const x = (i: number) => side * streamX(i, LEVELS[i].front);
  let last: Reach = { x: x(5), y: LEVELS[6].y - 12, z: LEVELS[6].front - 3, half: 6, foam: 0 };
  const out = [last];
  for (let i = 5; i >= -1; i--) {
    const down = drop(last, LEVELS[i + 1].front + 1, i < 0 ? BASIN.y : LEVELS[i].y + DEEP, 7);
    out.push(...down);
    last = { ...down[down.length - 1], wall: undefined };
    const on =
      i < 0
        ? level(last, last.z + 16, last.x, STREAM_HALF, 1)
        : level(last, LEVELS[i].front + 1, x(i), STREAM_HALF, 46);
    out.push(...on);
    last = on[on.length - 1];
  }
  return out;
}

let skin: THREE.ShaderMaterial | null = null;
/** Clear mountain water: deep blue-green on the level, pale and combed where it falls, white where it
 * lands. */
export function waterSkin(): THREE.ShaderMaterial {
  skin ??= new THREE.ShaderMaterial({
    uniforms: { ...MIST },
    vertexShader: `attribute vec3 aRun; attribute float aFoam; attribute vec3 aFlow; varying vec3 vRun; varying float vFoam; varying vec3 vFlow; varying vec3 vP; varying vec3 vN;
      void main(){ vRun = aRun; vFoam = aFoam; vFlow = aFlow; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vRun; varying float vFoam; varying vec3 vFlow; varying vec3 vP; varying vec3 vN; ${MIST_GLSL}${SHADE_GLSL}${FOAM_GLSL}
      // Long smooth swells with finer ones riding on them, bent round each other.
      float swell(vec2 p){
        vec2 q = vec2(p.x * 0.14, p.y * 0.62); q += 0.7 * vec2(airNoise(q * 0.7 + 3.1), airNoise(q * 0.7 + 17.7));
        return airNoise(q) * 0.62 + airNoise(q * vec2(2.3, 1.7) + 9.0) * 0.28 + airNoise(q * vec2(5.1, 2.6) + 21.0) * 0.10;
      }
      void main(){
        vec3 v = normalize(cameraPosition - vP); vec3 flat_ = normalize(vN); if (dot(flat_, v) < 0.0) flat_ = -flat_;
        vec3 along = normalize(vFlow); vec3 over = normalize(cross(flat_, along));
        vec2 p = vec2(vRun.x, vRun.y - uAirT); float far = length(cameraPosition - vP);
        float e = 0.35; float h = swell(p); float hx = (swell(p + vec2(e, 0.0)) - h) / e; float hy = (swell(p + vec2(0.0, 0.06)) - h) / 0.06 * 0.11;
        float falls = 1.0 - smoothstep(0.25, 0.8, abs(flat_.y));
        float calm = mix(1.0, 0.4, smoothstep(250.0, 1100.0, far));
        vec3 n = normalize(flat_ - (over * hx * mix(1.9, 3.2, falls) * sign(dot(cross(flat_, along), over)) + along * hy * 1.3) * calm);
        float sun = sunAt(vP, flat_);
        // The water itself: deep in the middle, jade over the banks, lighter where a swell lifts it.
        float deep = smoothstep(0.5, 13.0, vRun.z);
        vec3 c = mix(vec3(0.270, 0.500, 0.420), vec3(0.075, 0.270, 0.262), deep);
        c = mix(c, vec3(0.300, 0.585, 0.505), smoothstep(0.42, 0.80, h) * 0.60);
        // Falling, it thins and the light comes through it.
        float silk = airNoise(vec2(vRun.x * 0.75 + 1.5 * h, p.y * 0.55 + 40.0)) * 0.6 + airNoise(vec2(vRun.x * 2.1, p.y * 0.9 + 11.0)) * 0.4;
        c = mix(c, mix(vec3(0.185, 0.440, 0.410), vec3(0.560, 0.780, 0.700), smoothstep(0.30, 0.72, silk)), falls * 0.9);
        c *= 0.66 + 0.42 * sun;
        // The sky and the warm stone lie mirrored in it.
        vec3 r = reflect(-v, n); float up = r.y; r.y = abs(r.y);
        vec3 seen = mix(vec3(0.30, 0.31, 0.20), jungleSky(normalize(r)), smoothstep(-0.05, 0.35, up));
        float fres = 0.03 + 0.97 * pow(1.0 - max(dot(v, n), 0.0), 5.0);
        c = mix(c, seen, min(fres, 0.55) * (1.0 - 0.7 * falls));
        c += vec3(1.0, 0.90, 0.68) * pow(max(dot(reflect(-v, n), uSun), 0.0), 90.0) * 0.6 * calm * sun;
        // Foam: a boil where it lands, lace that drifts on from there, a thin line along the banks, and
        // white threads in the falls.
        float lace = foamLace(vec2(vRun.x, p.y * 7.0));
        float bank = exp(-vRun.z / 2.6) * (0.55 + 0.45 * airNoise(vec2(p.y * 1.3, vRun.x * 0.2)));
        float want = max(vFoam * 1.15, bank * 0.95);
        want = max(want, 0.24 * (1.0 - falls) * smoothstep(0.50, 0.78, airNoise(vec2(vRun.x * 0.09, p.y * 0.5) + 5.0)));
        want = max(want, falls * 0.62 * smoothstep(0.50, 0.82, silk));
        float w = 0.16 + smoothstep(300.0, 1200.0, far) * 0.3;
        float foam = smoothstep(1.0 - want - w, 1.0 - want + w, lace) * smoothstep(0.02, 0.2, want);
        c = mix(c, vec3(0.90, 0.955, 0.915) * (0.85 + 0.17 * sun) * (0.80 + 0.24 * lace), foam * 0.93);
        gl_FragColor = vec4(jungleAir(min(c, vec3(1.0)), vP), 1.0);
      }`,
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
  });
  return skin;
}

/** One breath of mist over the river: its foot, its size, and how thick it is (0..1). */
export interface Puff {
  x: number;
  y: number;
  z: number;
  wide: number;
  high: number;
  thick: number;
}

/** The mist a river gives off: spray that stands where each fall lands, and low fog that lies on the
 * level water between. */
export function mistOver(reaches: Reach[]): Puff[] {
  const out: Puff[] = [];
  let top = reaches[0].y;
  let since = 0;
  reaches.forEach((r, i) => {
    const before = reaches[i - 1];
    if (r.wall === undefined) {
      since += before ? r.z - before.z : 0;
      if (since < 26) return;
      since = 0;
      const side = out.length % 2 ? 1 : -1;
      out.push({
        x: r.x + side * r.half * 0.35,
        y: r.y,
        z: r.z,
        wide: r.half * 1.5,
        high: 12,
        thick: 0.7,
      });
      return;
    }
    if (before?.wall === undefined) top = before?.y ?? r.y;
    if (reaches[i + 1]?.wall !== undefined) return;
    // A fall of the full height throws its spray about half way back up.
    const tall = Math.min(1, (top - r.y) / 44);
    const n = Math.max(1, Math.round(r.half / 7));
    for (let k = 0; k < n; k++) {
      const u = n === 1 ? 0 : (k / (n - 1)) * 2 - 1;
      out.push({
        x: r.x + u * r.half * 0.85,
        y: r.y,
        z: r.z + 3 + (k % 2) * 5,
        wide: 14 + 20 * tall,
        high: 8 + 24 * tall,
        thick: 0.45 + 0.5 * tall,
      });
    }
    since = 0;
  });
  return out;
}

/** The mist, all of it in one drawing: soft cards that turn to you, thin out at every edge and before
 * they reach your eye. */
export function mistCards(puffs: Puff[]): THREE.Mesh {
  const [pos, own, index]: number[][] = [[], [], []];
  puffs.forEach((p, i) => {
    for (const [u, v] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      pos.push(p.x, p.y, p.z);
      own.push(u * p.wide, v * p.high, p.thick, i * 1.37);
    }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aOwn', new THREE.Float32BufferAttribute(own, 4));
  g.setIndex(index);
  g.computeBoundingSphere();
  if (g.boundingSphere) g.boundingSphere.radius += 60;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...MIST },
      vertexShader: `attribute vec4 aOwn; varying vec2 vAt; varying vec2 vOwn; varying vec3 vP;
        void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vec3 to = cameraPosition - w.xyz; vec3 side = normalize(vec3(to.z, 0.0, -to.x) + 1e-4);
          // Seen from above a card leans back, so it never turns its edge to you.
          vec3 up = normalize(cross(normalize(to), side)); up = normalize(mix(vec3(0.0, 1.0, 0.0), up, 0.6));
          w.xyz += side * aOwn.x + up * (aOwn.y - 1.0); vP = w.xyz; vOwn = aOwn.zw;
          vAt = vec2(sign(aOwn.x), step(0.001, aOwn.y)); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec2 vAt; varying vec2 vOwn; varying vec3 vP; ${MIST_GLSL}
        void main(){
          vec2 q = vec2(vAt.x * 1.5 + vOwn.y * 7.0, vAt.y * 1.6 - uAirT * 0.10);
          float n = airNoise(q + 0.8 * airNoise(q * 1.7 + uAirT * 0.05)) * 0.62 + airNoise(q * 2.6 - uAirT * 0.07) * 0.38;
          float edge = pow(max(1.0 - vAt.x * vAt.x, 0.0), 1.5) * smoothstep(0.0, 0.22, vAt.y) * pow(1.0 - vAt.y, 1.3);
          float a = vOwn.x * edge * smoothstep(0.18, 0.78, n) * 1.7 * smoothstep(18.0, 80.0, length(cameraPosition - vP));
          if (a < 0.004) discard;
          gl_FragColor = vec4(jungleAir(vec3(0.80, 0.885, 0.845), vP), min(a, 0.85));
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
    }),
  );
  m.renderOrder = 3;
  m.userData.mist = true;
  return m;
}

/** The river and its two streams, one drawing each, and the mist over them all. */
export function templeRivers(): THREE.Mesh[] {
  const all = [river(), stream(-1), stream(1)];
  return [
    ...all.map((r) => {
      const m = new THREE.Mesh(sheet(r), waterSkin());
      m.userData.river = true;
      return m;
    }),
    mistCards(all.flatMap(mistOver)),
  ];
}
