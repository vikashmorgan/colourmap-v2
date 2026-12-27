/**
 * The robot lounge (docs/specs/drive-towns.md, "The lounge"; asked 2026-12-27: "very chill, like a
 * Moroccan lounge where the robots are like laying down … a proper atmosphere of dust and lights,
 * atmosphere of mystery"). A dome fell off a station long ago and lies tilted, half under the sand.
 * Inside somebody hung a tent in beige and brown, built a ring of arches, and put one lamp in the
 * middle: the burner of a jet engine, pierced all over.
 *
 *   f.at(-42, 0, 47, Math.PI / 2, () => robotLounge(f, smoke));   // its middle, the door toward +x
 */

import * as THREE from 'three';
import {
  ARCH,
  LAMP,
  LAMP_MAP,
  lampPicture,
  ROOM,
  roofAt,
  type Solid,
  SUN_MAP,
  sunPicture,
  TENT,
  tentAt,
  tornAt,
} from '@/lib/art/lounge';
import { carpet, type Design } from './carpets';
import { ClothLot, clothSkin, DYES } from './cloth';
import { NOISE } from './hull-skin';
import { inLounge, LOUNGE, LOUNGE_GLSL } from './lounge-light';
import { loungers, PIPE, SPOTS } from './lounge-robots';
import {
  arch,
  bolster,
  column,
  cushion,
  Pile,
  pouf,
  rod,
  teaTable,
  waterPipe,
} from './lounge-things';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import { SAND, SAND_GLSL } from './mars-dunes';
import { chance } from './mars-land';
import { PAINTED, skin, steel } from './plane-parts';
import { later } from './slices';
import { HALF, type Smoke, TAU, type TownForge, V } from './town-kit';

/** Clay, light and dark, and the two colours of the arches' wedges. */
const PLASTER = '#a07a52';
const BANDS = ['#c0a075', '#59321f'] as const;
const FLOOR = '#a8693a';
/** Cushions: nothing brighter than old wool. */
const SOFT = ['#8d6f4c', '#5f4029', '#a68a62', '#6d2f20', '#74512f', '#3f2a1d'] as const;
/** The tent's cloths, round it. */
const GORES = ['beige', 'umber', 'linen', 'beige', 'umber'] as const;
/** Farther from its middle than this nothing inside is drawn (m). */
const SEEN = 48;
/** The shell: how wide its lower part is and how high it would be, and how far it has sunk. */
const SHELL = { r: 14.9, high: 11.6, sunk: 0.9, split: 0.86 } as const;

type R = () => number;
const step = TAU / ARCH.n;
/** Which way it has sunk (rad, from +x toward +z). */
const DEEP = -2.2;

/** The dome as it lies: tilted up toward its door, its back in the sand. */
function shell(f: TownForge, smoke: Smoke[]) {
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.17, 0, 0.1));
  f.at(0, -SHELL.sunk, 0, tilt, () => {
    const dome =
      (r: number, high: number, y: number, a0: number, a1: number) => (u: number, v: number) => {
        const a = a0 + (a1 - a0) * u;
        return V(
          Math.cos(a) * r * Math.cos(v * TAU),
          y + Math.sin(a) * high,
          Math.cos(a) * r * Math.sin(v * TAU),
        );
      };
    const { r, high, split } = SHELL;
    const [nu, nv] = [6, 32];
    const rust = ['#8f4a2c', '#7d4527', '#9c5a34', '#84412b'];
    skin(f, {
      at: dome(r, high, 0, 0, split),
      mid: () => V(0, 0, 0),
      plates: [nu, nv],
      dye: (i, j) => {
        // The way in; and plates that came off when it fell, where the tent shows.
        if (i < 3 && (j < 1 || j > nv - 2)) return null;
        const a = ((j + 0.5) / nv) * TAU;
        const at = Math.cos((split * (i + 0.5)) / nu) * r;
        const lost = [0.1, 0, -0.1].some(
          (k) => tornAt(Math.cos(a + k) * at, Math.sin(a + k) * at) > 0,
        );
        if (lost && i > 1 && (i + j) % 5) return null;
        return i === 5
          ? PAINTED
          : (i * 3 + j * 7) % 9 === 0
            ? steel(i, j)
            : rust[(i * 5 + j * 3) % 4];
      },
    });
    f.round(16, (i) => {
      // No rib crosses the door.
      if (i) f.rib(r * 1.006, 0.13, high / r, 0, 0, 'sand', split);
    });
    // A band of round windows, and the small dome on top of it.
    const [w, y] = [Math.cos(split) * r, Math.sin(split) * high];
    f.hoop(w * 1.04, 0.2, y, 'burnt', 0, TAU, 48);
    f.dyed('#4a2c1d', () => {
      f.shaft([w * 1.01, w * 0.95, 0.3], [0, y - 0.1, 0], 'iron', { seg: 40, plate: 2 });
      f.shaft([w * 0.95, w * 0.95, 0.8], [0, y + 0.2, 0], 'iron', { seg: 40, plate: 2 });
      f.shaft([w * 0.95, w * 1.04, 0.12], [0, y + 1, 0], 'iron', { seg: 40, plate: 2 });
    });
    f.round(14, (i) => {
      const lit = i % 3 !== 1;
      const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF);
      f.at(w * 0.955, y + 0.5, 0, q, () => {
        f.shaft([0.42, 0.4, 0.14], [0, 0, 0], 'sand', { seg: 16 });
        f.shaft([0.31, 0.31, 0.05], [0, 0.13, 0], lit ? 'window' : 'iron', { seg: 16 });
      });
    });
    f.hoop(w * 1.03, 0.18, y + 1.05, 'sand', 0, TAU, 48);
    skin(f, {
      at: dome(w * 1.03, 2.7, y + 1.05, 0, 1.36),
      mid: () => V(0, y, 0),
      plates: [3, 24],
      dye: (i, j) => ((i * 5 + j * 3) % 7 === 0 ? steel(i, j) : rust[(i + j * 3) % 4]),
    });
    f.round(12, () => f.rib(w * 1.036, 0.09, 2.7 / w / 1.03, y + 1.05, 0, 'sand', 1.36));
    f.shaft([1.9, 1.7, 0.5], [0, y + 3.55, 0], 'iron', { seg: 28 });
    f.shaft([1.5, 0.5, 0.42], [0, y + 4.05, 0], 'sand', { seg: 28 });
    smoke.push({ at: f.where(0, y + 4.5, 0), wide: 0.8, high: 9 });
  });
}

/** The way in: a short passage of dark plates under a round hood, and a tent sail out in front. */
function wayIn(f: TownForge) {
  const [w, h] = [ROOM.door, ROOM.lintel];
  const [x0, x1] = [ROOM.r - 0.3, SHELL.r + 0.5];
  const long = x1 - x0;
  f.dyed('#5d3a28', () => {
    for (const s of [-1, 1])
      f.box([long, h, 0.3], [(x0 + x1) / 2, 0, s * (w + 0.3)], 'burnt', { plate: 1.6 });
    f.box([long, 0.3, w * 2 + 0.9], [(x0 + x1) / 2, h, 0], 'burnt', { plate: 1.6 });
  });
  f.dyed(PAINTED, () => {
    for (const s of [-1, 1]) f.box([0.5, h + 0.2, 0.5], [x1, 0, s * (w + 0.4)], 'copper');
    f.box([0.5, 0.55, w * 2 + 1.7], [x1, h + 0.1, 0], 'copper');
  });
  // Two poles out in the lane hold the sail up.
  const [out, wide, up] = [x1 + 4.2, 4.4, 4.7];
  for (const s of [-1, 1]) {
    f.bar(V(out, 0, s * wide), V(out + 0.25, up + 0.3, s * (wide + 0.1)), 0.11, 'iron', 6);
    f.cable([out + 0.25, up + 0.2, s * wide], [out + 1.8, 0, s * (wide + 1.1)], 0.02, 0.03);
  }
  f.sail([V(x1 - 1, 6, -4), V(out, up, -wide), V(out, up, wide), V(x1 - 1, 6, 4)], 0.8, 'beige');
  f.sail(
    [
      V(x1 - 0.6, 5.3, -3.2),
      V(out - 0.5, 3.9, -wide - 1.1),
      V(out + 0.3, 4.2, 0.4),
      V(x1 - 0.6, 5.2, 2),
    ],
    0.5,
    'umber',
    { torn: 0.2 },
  );
  // Its door is a cloth, drawn to one side.
  f.cloth(V(x1 - 0.5, h, -w), V(x1 - 0.5, h, -w * 0.38), h - 0.1, 'umber', 3, 0.15, { loose: 0.4 });
  f.cloth(V(x1 - 0.55, h, w), V(x1 - 0.55, h, w * 0.7), h - 0.1, 'beige', 5, 0.15, { loose: 0.4 });
  f.lamp(x1 - 2, 2.6, 0, 7, 1.3, 0);
}

/** Sand the wind has banked against it, highest where it lies deepest. */
function bank(): THREE.BufferGeometry {
  const [na, nr] = [96, 14];
  const [pos, idx]: number[][] = [[], []];
  for (let i = 0; i <= na; i++)
    for (let j = 0; j <= nr; j++) {
      const a = (i / na) * TAU;
      const k = j / nr;
      const back = (1 + Math.cos(a - DEEP)) / 2;
      const far = 14.2 + (3 + 0.8 * back) * k;
      const clear = THREE.MathUtils.smoothstep(Math.abs(Math.sin(a / 2)), 0.085, 0.15);
      const high =
        (2.1 + 4.3 * back ** 1.7 + 0.5 * Math.sin(a * 3 + 1) + 0.25 * Math.sin(a * 7)) * clear;
      pos.push(
        Math.cos(a) * far,
        high * (1 - k) ** 1.7 * (1 + 0.1 * Math.sin(a * 11 + k * 7)) - 0.14 * k - 0.03,
        Math.sin(a) * far,
      );
      if (i < na && j < nr) {
        const c = i * (nr + 1) + j;
        idx.push(c, c + nr + 1, c + 1, c + 1, c + nr + 1, c + nr + 2);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function bankSkin(): THREE.Material {
  const mat = new THREE.MeshLambertMaterial({ color: '#b0622f' });
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <common>',
      `#include <common>\n${NOISE}${SAND_GLSL}`,
    );
  };
  mat.customProgramCacheKey = () => 'lounge-bank';
  return inAir(mat, {
    key: 'lounge-bank',
    ownSand: true,
    flat: true,
    uniforms: { uDunes: SAND.uDunes },
    // The desert's own sand, with ripples running round it.
    colour: `diffuseColor.rgb = marsSand(vAirP.xz, length(vAirP - cameraPosition)) * (0.9 + 0.2 * cFbm(vAirP * 0.5) + 0.05 * sin(vAirP.y * 16.0 + vAirP.x * 1.3 + 4.0 * cFbm(vAirP * 0.3)));`,
  });
}

/** Couches, arches, cushions, table, pipe: all that stands in the room. */
function room(p: Pile, r: R) {
  // The floor: sand, banked where it blew in at the door and against the wall.
  const floor = new THREE.CircleGeometry(ROOM.r + 0.9, 72).rotateX(-HALF);
  const rings = new THREE.RingGeometry(0.01, ROOM.r + 0.9, 72, 26).rotateX(-HALF);
  floor.dispose();
  const q = rings.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const [x, z] = [q.getX(i), q.getZ(i)];
    const far = Math.hypot(x, z);
    const blown =
      0.34 * Math.exp(-(((Math.abs(z) - 2.5) / 0.8) ** 2)) * THREE.MathUtils.smoothstep(x, 5, 10);
    const foot =
      0.16 * THREE.MathUtils.smoothstep(far, 9.5, 11.4) * (Math.abs(z) < 2 && x > 0 ? 0 : 1);
    q.setY(i, 0.05 + blown + foot + 0.018 * Math.sin(x * 1.3) * Math.sin(z * 1.1));
  }
  rings.computeVertexNormals();
  p.add(rings, FLOOR, 'sand');
  // The wall, open at the door.
  const half = Math.asin((ROOM.door + 0.05) / ROOM.r);
  p.add(
    new THREE.CylinderGeometry(
      ROOM.r,
      ROOM.r + 0.12,
      ROOM.wall + 0.7,
      64,
      8,
      true,
      HALF + half,
      TAU - half * 2,
    ).translate(0, (ROOM.wall + 0.7) / 2 - 0.4, 0),
    PLASTER,
    'plaster',
  );
  p.add(new THREE.BoxGeometry(0.4, 1.4, ROOM.door * 2 + 0.6), PLASTER, 'plaster', [
    ROOM.r - 0.1,
    ROOM.lintel + 0.75,
    0,
  ]);
  const chord = 2 * ARCH.r * Math.sin(step / 2);
  for (let k = 0; k < ARCH.n; k++) {
    const a = k * step;
    const out = ARCH.r * Math.cos(step / 2);
    p.at(Math.cos(a) * out, 0, Math.sin(a) * out, -a, () => arch(p, chord, PLASTER, BANDS));
    const c = a + step / 2;
    column(p, ARCH.column, ARCH.top, PLASTER, BANDS[1], [
      Math.cos(c) * ARCH.r,
      0,
      Math.sin(c) * ARCH.r,
    ]);
    if (k) p.at(Math.cos(a) * 10.15, 0, Math.sin(a) * 10.15, Math.PI - a, () => couch(p, r, k));
  }
  // Round the lamp: mattresses on the floor, and what one leans on.
  for (const s of SPOTS) {
    if (!s.bed) continue;
    const [w, d] = s.bed;
    p.at(s.at[0], 0.08, s.at[2], s.turn, () => {
      p.add(cushion(w, s.at[1], d, true), s.cloth, 'stripes');
      for (const [x, y, z, wide, thick, lean] of s.pillows) {
        const g = cushion(wide, thick, wide * 0.92).rotateZ(lean);
        p.add(g, SOFT[Math.floor(r() * SOFT.length)], r() < 0.5 ? 'stripes' : 'wool', [x, y, z]);
      }
    });
  }
  teaTable(p, 1.12, 0.92, [0, 0, 0]);
  waterPipe(p, PIPE);
  for (const [x, z, k] of [
    [1.7, 2.3, 0],
    [-4.2, -4.7, 1],
    [4.6, -4.4, 2],
    [-5.3, -2.4, 3],
  ] as const)
    pouf(p, 0.62 + 0.06 * k, 0.6, SOFT[(k * 2 + 1) % 6], [x, 0.02, z]);
  // Jars and a rolled-up rug or two by the columns.
  for (const [a, rad, h] of [
    [0.52, 6.6, 1.25],
    [0.62, 6.35, 0.8],
    [5.62, 6.5, 1.05],
    [3.62, 6.75, 0.9],
  ] as const)
    p.turned(
      [
        [0.18, 0],
        [0.34, 0.22],
        [0.4, 0.5],
        [0.27, 0.8],
        [0.15, 0.9],
        [0.21, 1],
        [0.17, 1],
        [0.1, 0.9],
      ].map(([x, y]) => [x * h, y * h] as const),
      '#7a4628',
      'plaster',
      [Math.cos(a) * rad, 0.02, Math.sin(a) * rad],
      22,
    );
}

/** A couch along the wall, facing +x: a plaster bench, a mattress, cushions leaning on the wall. */
function couch(p: Pile, r: R, k: number) {
  p.add(new THREE.BoxGeometry(1.9, 0.42, 6.5), PLASTER, 'plaster', [0, 0.21, 0]);
  for (const s of [-1, 1])
    p.add(cushion(1.9, 0.36, 3.2, true), k % 2 ? '#6b4a30' : '#94774f', 'stripes', [
      0.02,
      0.4,
      s * 1.62,
    ]);
  for (let i = 0; i < 6; i++) {
    const big = 1 + 0.25 * r();
    const g = cushion(big, 0.42, big * 1.05)
      .rotateZ(HALF - 0.32 - 0.12 * r())
      .rotateY(0.3 * (r() - 0.5));
    p.add(g, SOFT[Math.floor(r() * 6)], r() < 0.55 ? 'stripes' : 'wool', [
      -0.52,
      0.74 + 0.5 * big - 0.42,
      -2.65 + i * 1.06,
    ]);
  }
  for (const s of [-1, 1]) bolster(p, 0.24, 1.5, SOFT[(k + 2) % 6], [0.05, 0.74, s * 2.98 + 0]);
}

/** The tent, cloth by cloth: open at its tears, which the shader cuts. */
function tent(): THREE.Mesh {
  const [na, nr] = [TENT.cloths * 12, 26];
  const [pos, uv, blow, look, col, idx]: number[][] = [[], [], [], [], [], []];
  for (let k = 0; k < TENT.cloths; k++) {
    const c = new THREE.Color(DYES[GORES[k % GORES.length]]).multiplyScalar(k % 3 ? 1 : 0.88);
    const first = pos.length / 3;
    const n = na / TENT.cloths;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= nr; j++) {
        const a = ((k + i / n) / TENT.cloths) * TAU;
        const rad = TENT.ring + (TENT.out + 0.35 - TENT.ring) * (j / nr);
        const [x, z] = [Math.cos(a) * rad, Math.sin(a) * rad];
        pos.push(x, tentAt(x, z), z);
        uv.push((i / n - 0.5) * rad * 0.4, rad);
        blow.push(0.06 * Math.sin((i / n) * Math.PI) * Math.sin((j / nr) * Math.PI), a * 4, 4);
        look.push(0.4, 0, k, 0);
        col.push(c.r, c.g, c.b);
        if (i < n && j < nr) {
          const m = first + i * (nr + 1) + j;
          idx.push(m, m + nr + 1, m + 1, m + 1, m + nr + 1, m + nr + 2);
        }
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aBlow', new THREE.Float32BufferAttribute(blow, 3));
  g.setAttribute('aCloth', new THREE.Float32BufferAttribute(look, 4));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, inLounge(clothSkin(), { thin: 1, torn: true }));
  m.name = 'tent';
  return m;
}

/** Cloth between the arches: drawn aside, slung over, hanging in the way. */
function drapes(): THREE.Mesh {
  const lot = new ClothLot();
  const chord = 2 * ARCH.r * Math.sin(step / 2);
  const dyes = ['umber', 'beige', 'linen'] as const;
  for (const [k, drawn] of [
    [1, 0.4],
    [2, 0.62],
    [3, 0.3],
    [5, 0.34],
    [6, 0.66],
    [7, 0.42],
  ] as const) {
    const a = k * step;
    const out = ARCH.r * Math.cos(step / 2) - 0.34;
    lot.at(Math.cos(a) * out, 0, Math.sin(a) * out, -a, () => {
      const s = k % 2 ? 1 : -1;
      const look = { loose: 0.12, fine: 1.2, dye: dyes[k % 3] } as const;
      lot.hang(V(0, 4.62, s * chord * 0.47), V(0, 4.5, s * chord * (0.47 - drawn)), 4.5, {
        ...look,
        seed: k + 3,
        torn: 0.12,
      });
      // The other side is only a swag across the top.
      lot.sail(
        [
          V(0.02, 4.75, -s * chord * 0.48),
          V(0.02, 4.85, s * chord * 0.2),
          V(-0.1, 4.05, s * chord * 0.06),
          V(-0.1, 3.3, -s * chord * 0.47),
        ],
        { ...look, dye: dyes[(k + 1) % 3], sag: 0.35, seed: k + 20 },
      );
    });
  }
  const m = lot.finish();
  inLounge(m.material as THREE.Material, { thin: 0.7 });
  // Not the town's cloth: it is lit, and counted, in here.
  delete m.userData.cloth;
  m.name = 'drapes';
  return m;
}

/** The lamp: brass, pierced, with a crown of turbine blades, on three chains. */
function lamp(): THREE.Group {
  const g = new THREE.Group();
  g.position.set(...LAMP);
  const line: [number, number][] = [
    [0.27, -0.98],
    [0.5, -0.86],
    [0.8, -0.52],
    [0.9, -0.12],
    [0.84, 0.28],
    [0.6, 0.62],
    [0.34, 0.86],
    [0.3, 0.98],
  ];
  const smoothLine = new THREE.SplineCurve(line.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(
    48,
  );
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(smoothLine, 84),
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, ...LOUNGE },
      side: THREE.DoubleSide,
      vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vE;
        void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 e = modelViewMatrix * vec4(position, 1.0); vE = -e.xyz; gl_Position = projectionMatrix * e; }`,
      fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vE; ${AIR_GLSL} ${NOISE} ${LOUNGE_GLSL}
        void main(){
          vec3 d = normalize(vP); float open = lace(d, 0.05); float rim = lace(d, 0.35) - open;
          float f = abs(dot(normalize(vN), normalize(vE)));
          float n = cFbm(vP * 9.0);
          vec3 brass = vec3(0.30, 0.145, 0.045) * (0.10 + 0.32 * pow(f, 6.0) + 0.16 * n);
          // Light creeps round the edge of every hole; the flame behind is hotter low down.
          brass += vec3(1.0, 0.36, 0.08) * max(rim, 0.0) * 0.75;
          float flick = 1.0 + 0.05 * sin(uAirT * 7.3) * sin(uAirT * 3.1);
          vec3 fire = mix(vec3(3.4, 1.75, 0.62), vec3(1.9, 0.72, 0.17), smoothstep(-0.5, 0.9, d.y)) * flick * (0.65 + 0.35 * f);
          gl_FragColor = vec4(mix(brass, fire, clamp(open, 0.0, 1.0)), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  body.name = 'lamp';
  g.add(body);
  const p = new Pile();
  const brass = '#8a5a2a';
  p.turned(
    [
      [0.01, -1.24],
      [0.05, -1.2],
      [0.1, -1.1],
      [0.27, -0.98],
      [0.29, -0.95],
    ],
    brass,
    'brass',
    [0, 0, 0],
    24,
  );
  p.turned(
    [
      [0.3, 0.98],
      [0.42, 1.02],
      [0.42, 1.08],
      [0.26, 1.14],
      [0.3, 1.3],
      [0.16, 1.5],
      [0.05, 1.62],
      [0.09, 1.72],
      [0.02, 1.9],
    ],
    brass,
    'brass',
    [0, 0, 0],
    24,
  );
  // The crown: a turbine's blades between two rings, wide enough to catch the light from below.
  const crown = (r: number, h: number, y: number, n: number) => {
    for (const dy of [0, h])
      p.add(new THREE.TorusGeometry(r - dy * 0.12, 0.028, 6, 64).rotateX(HALF), brass, 'brass', [
        0,
        y + dy,
        0,
      ]);
    for (let i = 0; i < n; i++)
      p.at(0, 0, 0, (i / n) * TAU, () =>
        p.add(new THREE.BoxGeometry(0.02, h, 0.17).rotateY(0.6), '#a9793f', 'brass', [
          r - h * 0.06,
          y + h / 2,
          0,
        ]),
      );
  };
  crown(1.5, 0.34, 0.62, 44);
  for (let i = 0; i < 6; i++)
    p.at(0, 0, 0, (i / 6) * TAU, () =>
      p.add(rod(V(0.36, 1.05, 0), V(1.47, 0.96, 0), 0.022), brass, 'brass'),
    );
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.4;
    const top = TENT.high - LAMP[1];
    p.add(
      rod(
        V(Math.cos(a) * 1.46, 0.96, Math.sin(a) * 1.46),
        V(Math.cos(a) * 0.9, top, Math.sin(a) * 0.9),
        0.022,
      ),
      '#3a2616',
      'brass',
    );
  }
  p.add(new THREE.TorusGeometry(TENT.ring + 0.04, 0.09, 8, 48).rotateX(HALF), '#3a2616', 'brass', [
    0,
    TENT.high - LAMP[1] - 0.05,
    0,
  ]);
  const metal = p.finish();
  // Its own patterns are told by where things are in the room.
  metal.geometry.translate(...LAMP);
  metal.position.set(-LAMP[0], -LAMP[1], -LAMP[2]);
  g.add(metal);
  return g;
}

/** Motes of dust, seen only where light finds them. */
function motes(): THREE.Points {
  const n = 1500;
  const r = chance(404);
  const at = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const [a, d] = [r() * TAU, Math.sqrt(r()) * 10.5];
    at.set([Math.cos(a) * d, 0.2 + r() * 6.2, Math.sin(a) * d, r()], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aAt', new THREE.BufferAttribute(at, 4));
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...AIR, ...LOUNGE, uTall: { value: 900 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aAt; uniform float uTall; varying float vA; varying vec3 vC;
      ${AIR_GLSL} ${LOUNGE_GLSL}
      void main(){
        float t = uAirT * (0.05 + 0.05 * aAt.w) + aAt.w * 40.0;
        vec3 p = aAt.xyz + vec3(sin(t * 1.3 + aAt.y), 0.6 * sin(t * 0.9 + aAt.x), cos(t * 1.1 + aAt.z)) * 0.7;
        vC = L_SUNNY * 1.5 * sunAt(p) + L_FLAME * 0.16 * lampAt(p, 0.2);
        vec4 e = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * e;
        float s = (0.006 + 0.008 * aAt.w * aAt.w) * uTall * projectionMatrix[1][1] * 0.5 / max(0.4, -e.z);
        vA = min(1.0, s * s * 0.5) * smoothstep(0.5, 1.6, -e.z);
        gl_PointSize = clamp(s * 2.0, 1.0, 6.0);
      }`,
    fragmentShader: `varying float vA; varying vec3 vC;
      void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * smoothstep(1.0, 0.2, d) * vA, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Points(g, mat);
  m.frustumCulled = false;
  m.renderOrder = 6;
  m.onBeforeRender = (gl) => {
    mat.uniforms.uTall.value = gl.getDrawingBufferSize(new THREE.Vector2()).y;
  };
  return m;
}

/** What stops you in here, never drawn: the walls, the columns, whoever and whatever lies about. */
function walls(solids: readonly Solid[]): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const half = Math.asin(ROOM.door / ROOM.r);
  out.push(
    new THREE.CylinderGeometry(
      ROOM.r - 0.2,
      ROOM.r - 0.2,
      3,
      48,
      3,
      true,
      HALF + half,
      TAU - half * 2,
    ).translate(0, 1.5, 0),
  );
  for (const s of solids) {
    if (s.kind === 'post' && s.r < 1.6)
      out.push(new THREE.CylinderGeometry(s.r, s.r, 1.4, 12, 2).translate(s.x, 1, s.z));
    if (s.kind === 'box')
      out.push(
        new THREE.BoxGeometry(s.half[0] * 2, 1.2, s.half[2] * 2, 3, 2, 3)
          .rotateY(s.turn)
          .translate(s.at[0], 0.8, s.at[2]),
      );
  }
  return out;
}

/** All that stands in the light. */
export function solids(): Solid[] {
  const out: Solid[] = [];
  for (let k = 0; k < ARCH.n; k++) {
    const c = (k + 0.5) * step;
    out.push({
      kind: 'post',
      x: Math.cos(c) * ARCH.r,
      z: Math.sin(c) * ARCH.r,
      r: ARCH.column,
      y0: -1,
      y1: ARCH.top,
    });
    if (!k) continue;
    const a = k * step;
    out.push({
      kind: 'box',
      at: [Math.cos(a) * 10.15, 0.36, Math.sin(a) * 10.15],
      half: [0.95, 0.36, 3.25],
      turn: Math.PI - a,
    });
  }
  out.push({ kind: 'post', x: 0, z: 0, r: 1.12, y0: 0.86, y1: 0.95 });
  out.push({ kind: 'post', x: PIPE[0], z: PIPE[2], r: 0.3, y0: 0, y1: 2 });
  for (const s of SPOTS) {
    if (s.bed)
      out.push({
        kind: 'box',
        at: [s.at[0], s.at[1] / 2, s.at[2]],
        half: [s.bed[0] / 2, s.at[1] / 2, s.bed[1] / 2],
        turn: s.turn,
      });
    out.push(...s.stands);
  }
  return out;
}

const half = (from: Float32Array): Uint16Array => {
  const out = new Uint16Array(from.length);
  for (let i = 0; i < from.length; i++) out[i] = THREE.DataUtils.toHalfFloat(from[i]);
  return out;
};

function picture(data: Uint16Array | Uint8Array, w: number, h: number, format: THREE.PixelFormat) {
  const t = new THREE.DataTexture(
    data,
    w,
    h,
    format,
    data instanceof Uint16Array ? THREE.HalfFloatType : THREE.UnsignedByteType,
  );
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Works out where the light falls, once. */
function shine(all: readonly Solid[]) {
  later(() => {
    LOUNGE.uSunMap.value = picture(half(sunPicture(all)), SUN_MAP.n, SUN_MAP.n, THREE.RGFormat);
  });
  later(() => {
    const t = picture(half(lampPicture(all)), LAMP_MAP.w, LAMP_MAP.h, THREE.RedFormat);
    t.wrapS = THREE.RepeatWrapping;
    LOUNGE.uLampMap.value = t;
  });
  later(() => {
    const n = 512;
    const torn = new Uint8Array(n * n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++)
        torn[j * n + i] = 255 * tornAt(((i + 0.5) / n - 0.5) * 24, ((j + 0.5) / n - 0.5) * 24);
    LOUNGE.uTorn.value = picture(torn, n, n, THREE.RedFormat);
  });
}

/** Where its carpets lie: x, z, wide, long, turn, pattern. */
const CARPETS: readonly [number, number, number, number, number, Design][] = [
  [-0.4, 0.2, 5.6, 8.6, 0.12, 'garden'],
  [4.7, 0.3, 2.5, 4.4, 1.5, 'boujad'],
  [8.6, -0.1, 2.3, 4, 1.62, 'kilim'],
  [-1.7, -3.7, 3, 4.6, 0.1, 'beni'],
  [-3.6, 3.6, 2.8, 4.4, -0.75, 'shepherd'],
  [3.4, -4.4, 2.4, 4, 0.5, 'kilim'],
  [2.4, 4.3, 2.4, 4, -1.15, 'boujad'],
  [-8.1, 0.2, 2, 4.2, 0.05, 'boujad'],
  [0.2, 8.2, 2, 4, 1.55, 'kilim'],
  [0.1, -8.2, 2, 4, 1.6, 'shepherd'],
];

export function robotLounge(f: TownForge, smoke: Smoke[]) {
  shell(f, smoke);
  wayIn(f);
  for (const [i, [x, z, wide, long, turn, design]] of CARPETS.entries())
    f.at(x, 0.075 + (i % 3) * 0.012, z, turn, () => carpet(f, wide, long, { design, seed: i + 3 }));
  // Two hang on the wall, either side of the couch you see first.
  for (const a of [2.36, 3.93])
    f.at(Math.cos(a) * 11.2, 4.1, Math.sin(a) * 11.2, Math.PI - a, () =>
      carpet(f, 2.2, 2.5, { design: a < 3 ? 'garden' : 'beni', hung: true, seed: 40 + a }),
    );

  const place = f.place;
  const all = solids();
  const own = chance(1957);
  const inside = new THREE.Group();
  const near = new THREE.LOD();
  near.name = 'lounge';
  const back = place.clone().invert();
  const spot = V(0, 0, 0);
  // Read by the town's camera, which must not go through the tent.
  near.userData.roof = (x: number, z: number) => {
    spot.set(x, 0, z).applyMatrix4(back);
    return roofAt(spot.x, spot.z);
  };
  near.matrixAutoUpdate = false;
  near.matrix.copy(place);
  near.addLevel(inside, 0);
  near.addLevel(new THREE.Object3D(), SEEN);
  f.alive.push(near);
  shine(all);
  later(() => {
    const p = new Pile();
    room(p, own);
    const things = p.finish();
    things.name = 'things';
    // Whatever is drawn finds the room through this one.
    things.frustumCulled = false;
    things.renderOrder = -1;
    things.onBeforeRender = () => {
      LOUNGE.uRoom.value.copy(near.matrixWorld).invert();
      LOUNGE.uIn.value = 1;
      for (const move of (inside.userData.moves ?? []) as ((t: number) => void)[])
        move(AIR.uAirT.value);
    };
    inside.add(things, tent(), drapes(), lamp(), motes());
  });
  loungers(inside);

  // Read for walls, and for the shadow it throws, in the town's own plan.
  const sand = new THREE.Mesh(bank().applyMatrix4(place), bankSkin());
  sand.name = 'bank';
  sand.castShadow = sand.receiveShadow = true;
  for (const g of walls(all)) {
    const m = new THREE.Mesh(g.applyMatrix4(place));
    m.castShadow = true;
    m.visible = false;
    m.name = 'solid';
    f.alive.push(m);
  }
  f.alive.push(sand);
}
