/**
 * What lives in the mound besides its builders (docs/specs/drive-mounds.md): the glowing combs and
 * small pale mushrooms of the garden, the eggs in the nursery with something moving in each, and
 * eyes that look out of holes in the walls. These are the mound's lamps.
 */

import * as THREE from 'three';
import { NOISE } from '@/components/space/hull-skin';
import { ROOMS, TUNNELS } from '@/lib/art/mound-hunt';
import { COLUMNS, HOLES, inside, SHAFTS, strikeAt, type Vec3 } from '@/lib/art/mound-shape';
import { DEEP, type Glow, YOU } from './earth';

export const AMBER = new THREE.Color(1, 0.47, 0.13);
const HONEY = new THREE.Color(1, 0.62, 0.26);
const DAY = new THREE.Color(1, 0.72, 0.42);

export interface Spot {
  at: Vec3;
  size: number;
  /** Which way it grows. */
  out: Vec3;
  seed: number;
}

const UP: Vec3 = [0, 1, 0];

/** Spots round a room, between the floor you fight on and the wall, clear of doors and columns. */
function round(room: number, n: number, out: [number, number], size: [number, number]): Spot[] {
  const { at, r } = ROOMS[room];
  const doors = [TUNNELS[room - 1].at(-1), TUNNELS[room]?.[0]];
  const spots: Spot[] = [];
  for (let i = 0; i < n; i++) {
    const k = (i * 0.618034) % 1;
    const a = i * 2.399963 + room;
    const d = r + out[0] + (out[1] - out[0]) * ((i * 0.7548) % 1);
    const [x, z] = [at[0] + Math.sin(a) * d, at[1] + Math.cos(a) * d];
    const near = (p: readonly number[] | undefined, m: number) =>
      p ? Math.hypot(x - p[0], z - p[1]) < m : false;
    if (doors.some((p) => near(p, 4.2)) || COLUMNS.some((c) => near(c.at, 1.5))) continue;
    spots.push({ at: [x, 0, z], size: size[0] + (size[1] - size[0]) * k, out: UP, seed: k });
  }
  return spots;
}

/** Clusters up on a room's walls: a big one in the middle, smaller ones crowding round it. */
function onWalls(room: number, n: number, from: number, to: number, size: number): Spot[] {
  const { at } = ROOMS[room];
  const spots: Spot[] = [];
  for (let i = 0; i < n * 7; i++) {
    const c = Math.floor(i / 7);
    const m = i % 7;
    const k = (i * 0.618034) % 1;
    const s = size * (m ? 0.35 + 0.4 * k : 1);
    // Round the middle one, a little further out each time, more to the sides than up.
    const [far, turn] = [m ? size * (0.8 + 0.12 * m) : 0, m * 2.4 + c];
    const a = c * 2.399963 + room * 2 + 0.7 + (far * 1.3 * Math.cos(turn)) / ROOMS[room].r;
    const y = from + (to - from) * ((c * 0.618034) % 1) + far * 0.8 * Math.sin(turn);
    const way: Vec3 = [Math.sin(a), 0, Math.cos(a)];
    const p = strikeAt(inside, [at[0], y, at[1]], way, 22);
    if (!p || Math.hypot(p[0] - at[0], p[2] - at[1]) > ROOMS[room].r + 4) continue;
    // Set well into the wall.
    const sunk = 0.45 * s;
    spots.push({
      at: [p[0] + way[0] * sunk, p[1], p[2] + way[2] * sunk],
      size: s,
      out: [-way[0], 0.35, -way[2]],
      seed: k,
    });
  }
  return spots;
}

export const COMBS: Spot[] = [
  ...round(1, 30, [1.5, 2.5], [0.55, 1.35]),
  ...round(3, 9, [1.9, 2.6], [0.5, 0.9]),
];
export const EGGS: Spot[] = [
  ...round(2, 74, [1.1, 2.6], [0.34, 0.68]),
  ...onWalls(2, 9, 1.8, 6, 0.55),
  ...round(3, 40, [1.4, 2.7], [0.4, 0.85]),
];
const CAPS: Spot[] = round(1, 120, [1, 2.6], [0.16, 0.42]);

/** What lights the earth. */
export function lampsInside(): Glow[] {
  const glows: Glow[] = [];
  for (const s of COMBS)
    glows.push({
      at: [
        s.at[0] + s.out[0] * s.size,
        s.at[1] + 0.5 + s.out[1] * s.size,
        s.at[2] + s.out[2] * s.size,
      ],
      colour: AMBER,
      k: 2 * s.size,
    });
  EGGS.forEach((s, i) => {
    if (i % 2) return;
    glows.push({
      at: [s.at[0] + s.out[0] * 0.8, s.at[1] + 0.9, s.at[2] + s.out[2] * 0.8],
      colour: HONEY,
      k: 1.5 * s.size,
    });
  });
  for (const s of SHAFTS)
    for (const y of [0.6, 5, 11, 17])
      glows.push({ at: [s.at[0], y, s.at[1]], colour: DAY, k: y < 1 ? 5 : 8 });
  for (const path of TUNNELS.slice(1))
    for (const p of path.slice(1, -1)) glows.push({ at: [p[0], 3.6, p[1]], colour: AMBER, k: 2.4 });
  for (const p of TUNNELS[0].slice(3)) glows.push({ at: [p[0], 3.4, p[1]], colour: AMBER, k: 3 });
  return glows;
}

const VERT = `attribute float aSeed; uniform float uT; varying vec3 vP; varying vec3 vN; varying vec3 vE; varying float vS; varying float vZ;
  void main(){ vS = aSeed; vP = position; vec3 p = position;
    vec4 v = modelViewMatrix * instanceMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vE = normalize(-v.xyz); vZ = -v.z;
    gl_Position = projectionMatrix * v; }`;
const OPENS = `uniform float uYou; uniform float uDeep; varying float vZ;
  void opens(){ float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (smoothstep(uYou - 0.6, uYou - 2.2, vZ) > g) discard; }`;

function grown(
  geo: THREE.BufferGeometry,
  spots: Spot[],
  time: THREE.IUniform,
  look: string,
  tall: [number, number, number] = [1, 1, 1],
): THREE.InstancedMesh {
  const g = geo.clone();
  g.setAttribute(
    'aSeed',
    new THREE.InstancedBufferAttribute(new Float32Array(spots.map((s) => s.seed)), 1),
  );
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: time, uYou: YOU, uDeep: DEEP },
    vertexShader: VERT,
    fragmentShader: `uniform float uT; varying vec3 vP; varying vec3 vN; varying vec3 vE; varying float vS; ${OPENS} ${NOISE}
      void main(){ opens(); float face = max(dot(normalize(vN), normalize(vE)), 0.0); vec3 c; ${look}
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    fog: false,
  });
  const m = new THREE.InstancedMesh(g, mat, spots.length);
  const o = new THREE.Object3D();
  const up = new THREE.Vector3(...UP);
  const turn = new THREE.Quaternion();
  spots.forEach((s, i) => {
    o.position.set(...s.at);
    o.quaternion.setFromUnitVectors(up, new THREE.Vector3(...s.out).normalize());
    o.quaternion.multiply(turn.setFromAxisAngle(up, s.seed * 17));
    o.scale.set(tall[0], tall[1] * (0.85 + 0.3 * s.seed), tall[2]).multiplyScalar(s.size);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.frustumCulled = false;
  return m;
}

/** A comb: a folded dome, all ridges and hollows, lit from its hollows. */
function combShape(): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 12);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const fold =
      Math.sin(v.x * 9 + 2 * Math.sin(v.y * 5)) * Math.sin(v.z * 9 + 2 * Math.sin(v.x * 4));
    v.multiplyScalar(1 + 0.09 * fold + 0.05 * Math.sin(v.y * 12));
    v.y = Math.max(-0.25, v.y * 0.92);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

function capShape(): THREE.BufferGeometry {
  const pts = [
    [0.05, 0],
    [0.07, 0.4],
    [0.05, 1.1],
    [0.09, 1.3],
    [0.42, 1.24],
    [0.4, 1.34],
    [0.24, 1.52],
    [0.08, 1.62],
    [0, 1.66],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 14);
}

export function growth(): { group: THREE.Group; time: { value: number } } {
  const time = { value: 0 };
  const group = new THREE.Group();
  const combs = grown(
    combShape(),
    COMBS,
    time,
    // Cells like small round windows, warm light standing in each, dark earth between.
    `vec3 q = vP * 3.6 + vS * 9.0; vec3 base = floor(q); float d1 = 9.0; float who = 0.0;
     for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
       vec3 g = base + vec3(float(i), float(j), float(k)); vec3 at = g + 0.5 + 0.36 * (vec3(cHash(g), cHash(g + 7.3), cHash(g + 13.7)) * 2.0 - 1.0);
       float d = distance(q, at); if (d < d1) { d1 = d; who = cHash(g + 3.1); } }
     float cell = smoothstep(0.52, 0.36, d1); float lip = smoothstep(0.14, 0.0, abs(d1 - 0.5));
     float beat = 0.72 + 0.28 * sin(uT * (0.5 + who) + who * 40.0); float foot = smoothstep(-0.25, 0.4, vP.y);
     vec3 earth = vec3(0.105, 0.040, 0.019) * (0.35 + 0.65 * face) * (1.0 + 1.6 * lip * face);
     vec3 warm = mix(vec3(0.62, 0.15, 0.018), vec3(1.0, 0.46, 0.11), smoothstep(0.42, 0.0, d1)) * beat * (0.55 + 0.75 * who);
     c = mix(earth, warm, cell * smoothstep(0.05, 0.5, face)) * mix(0.3, 1.0, foot);`,
  );
  const caps = grown(
    capShape(),
    CAPS,
    time,
    `float cap = smoothstep(1.15, 1.3, vP.y); float under = smoothstep(1.32, 1.25, vP.y) * cap;
     c = mix(vec3(0.13, 0.065, 0.03), vec3(0.40, 0.21, 0.095), cap) * (0.35 + 0.65 * face);
     c += vec3(1.0, 0.52, 0.17) * (under * 1.1 + cap * 0.22 * (0.7 + 0.3 * sin(uT * 1.3 + vS * 30.0)));`,
  );
  const eggs = grown(
    new THREE.SphereGeometry(1, 20, 16),
    EGGS,
    time,
    // Light comes through the skin; what is curled up inside turns over now and then.
    `float beat = 0.82 + 0.18 * sin(uT * 1.7 + vS * 31.0); float turn = 0.5 * sin(uT * 0.7 + vS * 12.0) + 0.4 * sin(uT * 2.9 + vS * 50.0) * step(0.8, sin(uT * 0.6 + vS * 9.0));
     vec2 r = vec2(vP.x * cos(turn) - vP.z * sin(turn), vP.y); vec3 n = normalize(vN); vec2 s = vec2(dot(n, vec3(cos(turn), sin(turn), 0.0)), dot(n, vec3(-sin(turn), cos(turn), 0.0)));
     // Curled up asleep: a soft dark back, legs folded over it.
     vec2 k = s - vec2(0.06, -0.12); float back = smoothstep(0.46, 0.16, length(k * vec2(1.0, 0.8))); float fold = 0.5 + 0.5 * sin(atan(k.y, k.x) * 7.0 + length(k) * 9.0);
     float young = back * (0.62 + 0.38 * fold); float glow = pow(face, 1.3);
     c = mix(vec3(0.20, 0.030, 0.004), vec3(0.78, 0.20, 0.022), glow) * beat; c *= 1.0 - 0.7 * young;
     c += vec3(1.0, 0.75, 0.5) * pow(max(dot(n, normalize(vec3(-0.3, 0.8, 0.5))), 0.0), 60.0) * 0.35; c *= mix(0.35, 1.0, smoothstep(-0.7, 0.3, vP.y));`,
    [0.8, 1.15, 0.8],
  );
  // Two eyes in every other hole; now and then they shut.
  const look: Spot[] = HOLES.filter((_, i) => i % 2 === 0).flatMap((h, i) =>
    [-1, 1].flatMap((side) =>
      [0, 1].map((small) => ({
        at: [
          h.at[0] - h.out[0] * 0.05 + h.out[1] * side * (small ? 0.3 : 0.15) * h.r,
          h.at[1] + (small ? 0.12 : 0),
          h.at[2] - h.out[1] * 0.05 - h.out[0] * side * (small ? 0.3 : 0.15) * h.r,
        ] as Vec3,
        size: small ? 0.045 : 0.085,
        out: UP,
        seed: (i * 0.618) % 1,
      })),
    ),
  );
  const eyes = grown(
    new THREE.SphereGeometry(1, 10, 8),
    look,
    time,
    `if (fract(uT * 0.13 + vS * 7.0) < 0.03 || sin(uT * 0.31 + vS * 17.0) < -0.7) discard;
     c = mix(vec3(1.0, 0.36, 0.06), vec3(1.6, 1.0, 0.45), pow(face, 2.0)) * 1.5;`,
  );
  group.add(combs, caps, eggs, eyes);
  return { group, time };
}
