/**
 * The liquid gold of the great temple (docs/specs/drive-space.md, "The jungle side"). Asked
 * 2026-12-24: "improve the golden river … the only thing missing … that's not clean in the designs".
 * So a river is one unbroken sheet from its spring to the lake: level, over the lip, down, and on.
 * Its pattern is laid out by the time the gold takes to get there, so it draws itself out into
 * threads where it falls and gathers again where it lands, and it shines as smooth metal does, by what
 * it mirrors.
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
      foam: from.foam * Math.exp(-d / 6),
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
      run.push(u * r.half, time);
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
  g.setAttribute('aRun', new THREE.Float32BufferAttribute(run, 2));
  g.setAttribute('aFoam', new THREE.Float32BufferAttribute(foam, 1));
  g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flow, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** How high the gold stands on its bed, and in the basin at the foot of the stairs. */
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
/** Smooth liquid metal, all one gold. */
export function goldSkin(): THREE.ShaderMaterial {
  skin ??= new THREE.ShaderMaterial({
    uniforms: { ...MIST },
    vertexShader: `attribute vec2 aRun; attribute float aFoam; attribute vec3 aFlow; varying vec2 vRun; varying float vFoam; varying vec3 vFlow; varying vec3 vP; varying vec3 vN;
      void main(){ vRun = aRun; vFoam = aFoam; vFlow = aFlow; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec2 vRun; varying float vFoam; varying vec3 vFlow; varying vec3 vP; varying vec3 vN; ${MIST_GLSL}${SHADE_GLSL}
      // Long smooth swells with finer ones riding on them, bent round each other.
      float swell(vec2 p){
        vec2 q = vec2(p.x * 0.14, p.y * 0.62); q += 0.7 * vec2(airNoise(q * 0.7 + 3.1), airNoise(q * 0.7 + 17.7)) ;
        return airNoise(q) * 0.62 + airNoise(q * vec2(2.3, 1.7) + 9.0) * 0.28 + airNoise(q * vec2(5.1, 2.6) + 21.0) * 0.10;
      }
      // What it mirrors: dark forest low, a warm horizon, a pale sky.
      vec3 mirrored(vec3 r){
        vec3 c = mix(vec3(0.50, 0.25, 0.030), vec3(0.93, 0.615, 0.115), smoothstep(-0.55, 0.12, r.y));
        c = mix(c, vec3(1.0, 0.83, 0.33), smoothstep(0.10, 0.62, r.y));
        return mix(c, vec3(1.0, 0.93, 0.60), smoothstep(0.72, 1.0, r.y));
      }
      void main(){
        vec3 v = normalize(cameraPosition - vP); vec3 n = normalize(vN); if (dot(n, v) < 0.0) n = -n;
        vec3 along = normalize(vFlow); vec3 over = normalize(cross(n, along));
        vec2 p = vec2(vRun.x, vRun.y - uAirT); float far = length(cameraPosition - vP);
        float e = 0.35; float h = swell(p); float hx = (swell(p + vec2(e, 0.0)) - h) / e; float hy = (swell(p + vec2(0.0, 0.06)) - h) / 0.06 * 0.11;
        float falls = 1.0 - smoothstep(0.25, 0.8, abs(n.y));
        float calm = mix(1.0, 0.45, smoothstep(250.0, 1100.0, far));
        n = normalize(n - (over * hx * mix(4.2, 6.5, falls) * sign(dot(cross(n, along), over)) + along * hy * 2.6) * calm);
        vec3 r = reflect(-v, n);
        vec3 c = mirrored(r);
        // Bright threads drawn along it, thin as silk.
        float thread = airNoise(vec2(vRun.x * 0.42 + 2.2 * h, p.y * 0.5 + 40.0)); thread = pow(1.0 - abs(2.0 * thread - 1.0), 9.0);
        c += vec3(0.42, 0.33, 0.12) * thread * calm;
        // Its own warmth from within, on the slow breath, and brighter where it lands.
        float beat = 0.5 + 0.5 * sin(uAirT * 1.0053 - vRun.y * 0.35);
        c += vec3(0.13, 0.062, 0.006) * (0.4 + 0.6 * beat) * smoothstep(0.35, 0.75, h);
        c = mix(c, vec3(1.0, 0.80, 0.40), vFoam * (0.25 + 0.55 * smoothstep(0.35, 0.65, airNoise(vec2(vRun.x * 0.55, p.y * 2.4)))));
        c += vec3(1.0, 0.86, 0.55) * pow(max(dot(r, uSun), 0.0), 60.0) * 0.55 * calm;
        c *= 0.80 + 0.20 * sunAt(vP, normalize(vN));
        gl_FragColor = vec4(jungleAir(min(c, vec3(1.0, 0.95, 0.70)), vP), 1.0);
      }`,
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
  });
  return skin;
}

/** The river and its two streams, one drawing each. */
export function goldRivers(): THREE.Mesh[] {
  return [river(), stream(-1), stream(1)].map((r) => {
    const m = new THREE.Mesh(sheet(r), goldSkin());
    m.userData.river = true;
    return m;
  });
}
