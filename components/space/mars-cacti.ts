/**
 * The cactuses of Mars (docs/specs/drive-space.md, "Round 47"): ribbed saguaros with their arms up,
 * and barrel cactuses at their feet, dusty green in the low sun, with real spines along the ribs.
 * Each kind is one drawing, copied. Where they stand is lib/art/mars-cacti.ts.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CACTUS_KINDS, type Cactus, type CactusKind, type Limb } from '@/lib/art/mars-cacti';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { AIR, AIR_GLSL, inAir } from './mars-air';

const VALLEY = new THREE.Color('#2c3a20');
const CREST = new THREE.Color('#76854f');
const YOUNG = new THREE.Color('#99a466');
const WOOD = new THREE.Color('#8a6a45');
const SPINE = new THREE.Color('#f0dcae');
const FRUIT = new THREE.Color('#e0a24a');

/** How thick a stem is along itself (0 foot, 1 tip), for its fullest: a little waist, a round top. */
export function stemWide(u: number, round: number): number {
  const top = Math.max(0, (u - (1 - round)) / round);
  return (
    (0.86 + 0.14 * Math.sin(Math.min(1, u * 1.35) * Math.PI * 0.8)) *
    Math.sqrt(Math.max(0, 1 - top * top))
  );
}

const length = (path: Limb['path']) =>
  path.reduce((s, p, i) => (i ? s + Math.hypot(...p.map((v, k) => v - path[i - 1][k])) : 0), 0);

/** The rings a stem is drawn from: where each is, which way is across it, and how wide. */
function rings(l: Limb, rows: number) {
  const curve = new THREE.CatmullRomCurve3(l.path.map((p) => new THREE.Vector3(...p)));
  const round = Math.min(0.75, (l.r * 1.5) / length(l.path));
  const side = new THREE.Vector3(1, 0, 0);
  return Array.from({ length: rows + 1 }, (_, i) => {
    // Closer together where the top rounds off.
    const v = i / rows;
    const u =
      v < 0.6
        ? (v / 0.6) * (1 - round)
        : 1 - round * (1 - Math.sin(((v - 0.6) / 0.4) * (Math.PI / 2)));
    const at = curve.getPointAt(Math.min(1, u));
    const along = curve.getTangentAt(Math.min(1, u));
    // Carried along from ring to ring, so the ribs never twist.
    side.addScaledVector(along, -side.dot(along)).normalize();
    return {
      at,
      along,
      a: side.clone(),
      b: along.clone().cross(side),
      wide: l.r * stemWide(u, round),
      u,
    };
  });
}

/** One ribbed stem. */
function stem(l: Limb, isTrunk: boolean): THREE.BufferGeometry {
  const rows = isTrunk ? 16 : 18;
  const n = l.ribs * 2;
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const c = new THREE.Color();
  const p = new THREE.Vector3();
  const rs = rings(l, rows);
  rs.forEach(({ at, along, a, b, wide, u }, j) => {
    const next = rs[Math.min(rows, j + 1)];
    const last = rs[Math.max(0, j - 1)];
    const slope = (last.wide - next.wide) / Math.max(1e-4, last.at.distanceTo(next.at));
    for (let i = 0; i <= n; i++) {
      const crest = i % 2 === 0;
      const w = (i / n) * Math.PI * 2;
      const out = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w));
      p.copy(at).addScaledVector(out, wide * (crest ? 1.06 : 0.8));
      pos.push(p.x, p.y, p.z);
      const m = out.addScaledVector(along, Math.min(4, Math.max(-1, slope))).normalize();
      nor.push(m.x, m.y, m.z);
      c.copy(crest ? CREST : VALLEY);
      if (crest) c.lerp(YOUNG, u ** 4 * 0.7);
      if (isTrunk) c.lerp(WOOD, 0.75 * Math.max(0, 1 - p.y / 0.16));
      col.push(c.r, c.g, c.b);
      if (j < rows && i < n) {
        const k = j * (n + 1) + i;
        index.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
      }
    }
  });
  return piece(pos, nor, col, index);
}

function piece(pos: number[], nor: number[], col: number[], index: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  return g;
}

/** Little fans of spines all the way up every rib, each spine one thin triangle. */
function spines(l: Limb, isTrunk: boolean): THREE.BufferGeometry {
  const rows = Math.round(length(l.path) / (l.r * (l.r > 0.2 ? 0.3 : 0.62)));
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const reach = l.r * (l.r > 0.2 ? 0.2 : 0.34);
  rings(l, rows).forEach(({ at, along, a, b, wide }, j) => {
    if (j === rows || (isTrunk && at.y < 0.03)) return;
    for (let i = 0; i < l.ribs; i++) {
      const w = (i / l.ribs) * Math.PI * 2;
      const out = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w));
      const round = b.clone().multiplyScalar(Math.cos(w)).addScaledVector(a, -Math.sin(w));
      const from = at.clone().addScaledVector(out, wide * 1.05);
      for (const [x, y] of [
        [-0.8, 0.35],
        [0.8, 0.35],
        [0.1, -0.7],
      ]) {
        const way = out.clone().addScaledVector(round, x).addScaledVector(along, y).normalize();
        const tip = from.clone().addScaledVector(way, reach);
        const flat = along.clone().multiplyScalar(x).addScaledVector(round, 1).normalize();
        const half = flat.multiplyScalar(reach * 0.045);
        const k = pos.length / 3;
        for (const q of [from.clone().add(half), from.clone().sub(half), tip]) {
          pos.push(q.x, q.y, q.z);
          nor.push(out.x, out.y, out.z);
          col.push(SPINE.r, SPINE.g, SPINE.b);
        }
        index.push(k, k + 1, k + 2);
      }
    }
  });
  return piece(pos, nor, col, index);
}

/** The ring of small gold fruit a barrel cactus wears on its crown. */
function crown(l: Limb): THREE.BufferGeometry[] {
  const [x, high, z] = l.path[l.path.length - 1];
  return Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    const g = new THREE.SphereGeometry(l.r * 0.12, 7, 5);
    g.scale(1, 1.4, 1);
    g.translate(x + Math.cos(a) * l.r * 0.3, high - l.r * 0.02, z + Math.sin(a) * l.r * 0.3);
    g.deleteAttribute('uv');
    const n = g.attributes.position.count;
    g.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(Array.from({ length: n }, () => FRUIT.toArray()).flat(), 3),
    );
    return g;
  });
}

/** One kind of cactus, one high, its foot at 0. */
export function cactusShape(kind: CactusKind): THREE.BufferGeometry {
  const limbs = CACTUS_KINDS[kind];
  const parts = limbs.flatMap((l, i) => {
    const upright = i === 0 || kind === 'barrels';
    return [stem(l, upright), spines(l, upright), ...(kind === 'barrels' ? crown(l) : [])];
  });
  const whole = mergeGeometries(parts) as THREE.BufferGeometry;
  for (const g of parts) g.dispose();
  return whole;
}

/** The ground they stand on, in the world: how high the sand is, and how much lower it is drawn from
 * far off (the ride's dunes lie down out there, and what stands on them goes down with them). */
export interface CactusGround {
  floor(x: number, z: number): number;
  sinks?(x: number, z: number): number;
}
/** From here the dunes begin to lie down, and here they are flat (m): components/ride/ground.ts. */
export const SINK: [number, number] = [250, 390];
const gone = (at: string) =>
  `smoothstep(${SINK[0].toFixed(1)}, ${SINK[1].toFixed(1)}, distance(${at}, cameraPosition.xz))`;

function skin(): THREE.Material {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSink;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        transformed.y -= aSink * ${gone('instanceMatrix[3].xz')} / length(instanceMatrix[1].xyz);`,
      );
  };
  mat.customProgramCacheKey = () => 'cactus';
  return inAir(mat, { ownSand: true });
}

/** How far a shadow goes for each metre of height, and which way. */
const LONG = Math.hypot(MARS_LIGHT[0], MARS_LIGHT[2]) / MARS_LIGHT[1];
const AWAY = [-MARS_LIGHT[0], -MARS_LIGHT[2]].map(
  (v) => v / Math.hypot(MARS_LIGHT[0], MARS_LIGHT[2]),
);

/**
 * Their long shadows, laid over every rise of the sand: each stem's own outline, slid down the low
 * sun's light. The dunes never move, so this is worked out once.
 */
export function cactusShade(cacti: Cactus[], ground: CactusGround): THREE.BufferGeometry {
  const pos: number[] = [];
  const low: number[] = [];
  const index: number[] = [];
  for (const { kind, x, z, high, turn } of cacti) {
    const foot = ground.floor(x, z);
    const [c, s] = [Math.cos(turn) * high, Math.sin(turn) * high];
    for (const l of CACTUS_KINDS[kind] as Limb[]) {
      const rows = Math.max(6, Math.ceil((length(l.path) * high * LONG) / 1.5));
      const start = pos.length / 3;
      const all = rings(l, rows).map(({ at, wide }) => {
        // Over the ground here, slide until the light meets the sand there: two steps find it.
        const [px, pz, py] = [x + at.x * c + at.z * s, z - at.x * s + at.z * c, foot + at.y * high];
        let fall = Math.max(0, at.y * high * LONG);
        for (let k = 0; k < 6; k++) {
          const y = ground.floor(px + AWAY[0] * fall, pz + AWAY[1] * fall);
          fall += (Math.max(0, (py - y) * LONG) - fall) * 0.7;
        }
        return { x: px + AWAY[0] * fall, z: pz + AWAY[1] * fall, wide: wide * high };
      });
      all.forEach((p, i) => {
        const [q, o] = [all[Math.min(rows, i + 1)], all[Math.max(0, i - 1)]];
        // As wide as the stem looks from the sun, square to the way its shadow runs.
        const [dx, dz] = [q.x - o.x, q.z - o.z];
        const d = Math.hypot(dx, dz) || 1;
        for (const side of [-1, 1]) {
          const [vx, vz] = [p.x - (dz / d) * p.wide * side, p.z + (dx / d) * p.wide * side];
          pos.push(vx, ground.floor(vx, vz) + 0.07, vz);
          low.push(ground.sinks?.(vx, vz) ?? 0);
        }
        if (i < rows) {
          const k = start + i * 2;
          index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      });
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aSink', new THREE.Float32BufferAttribute(low, 1));
  g.setIndex(index);
  return g;
}

function shadeSkin(): THREE.Material {
  return new THREE.ShaderMaterial({
    uniforms: { ...AIR },
    vertexShader: `attribute float aSink; varying vec3 vW;
      void main(){ vW = position; vW.y -= aSink * ${gone('position.xz')};
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: `varying vec3 vW; ${AIR_GLSL}
      void main(){ float a = (1.0 - marsHaze(vW)) * (1.0 - 0.85 * stormHere());
        gl_FragColor = vec4(mix(vec3(1.0), vec3(0.58, 0.50, 0.51), a), 1.0); }`,
    // It darkens the sand once, however its stems cross.
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
    depthFunc: THREE.LessDepth,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    fog: false,
    toneMapped: false,
  });
}

/** These cactuses on this ground, with their shadows. */
export function marsCacti(cacti: Cactus[], ground: CactusGround): THREE.Group {
  const group = new THREE.Group();
  const mat = skin();
  const o = new THREE.Object3D();
  for (const kind of Object.keys(CACTUS_KINDS) as CactusKind[]) {
    const mine = cacti.filter((c) => c.kind === kind);
    if (mine.length === 0) continue;
    const geo = cactusShape(kind);
    const sink = mine.map((c) => ground.sinks?.(c.x, c.z) ?? 0);
    geo.setAttribute('aSink', new THREE.InstancedBufferAttribute(new Float32Array(sink), 1));
    const mesh = new THREE.InstancedMesh(geo, mat, mine.length);
    mine.forEach((c, i) => {
      o.position.set(c.x, ground.floor(c.x, c.z), c.z);
      o.rotation.y = c.turn;
      o.scale.setScalar(c.high);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.receiveShadow = true;
    // They sink with the dunes, and no box knows of that.
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  const shade = new THREE.Mesh(cactusShade(cacti, ground), shadeSkin());
  shade.frustumCulled = false;
  shade.name = 'cactus-shade';
  group.add(shade);
  group.userData.cacti = cacti.length;
  return group;
}
