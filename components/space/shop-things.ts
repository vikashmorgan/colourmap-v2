/**
 * What the Rebels' electronics shop sells besides televisions (docs/specs/drive-towns.md, "Dead Air";
 * asked 2026-12-27: "fans from broken airplanes. Cameras, camera heads, robot heads, robot arms"):
 * fans that still turn, film cameras that look at you, and heads and arms from the robots of Mars
 * themselves, with only as many corners as they need on a shelf. And the letters of its sign.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { letGo } from '@/components/dali/solids';
import { ARM } from '@/components/mothership/lantern-suit';
import type { Mats } from '@/components/mothership/metals';
import { frameHand, shellForearm } from '@/components/mothership/rebel-hands';
import { robotHead } from '@/components/robots/head';
import { HEADS } from '@/components/robots/recipes';
import { statue } from '@/components/town/statue';
import { AIR, inAir } from './mars-air';
import { plain } from './old-tvs';
import { PAINTED, STEEL } from './plane-parts';
import { TAU, type TownForge, V } from './town-kit';

/** One shape out of many, each in its own colour. */
function painted(parts: readonly (readonly [THREE.BufferGeometry, string])[]) {
  const all = parts.map(([g, colour]) => {
    const one = g.index ? g.toNonIndexed() : g;
    const c = new THREE.Color(colour);
    const col = new Float32Array(one.attributes.position.count * 3);
    for (let i = 0; i < col.length; i += 3) col.set([c.r, c.g, c.b], i);
    one.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return one;
  });
  return mergeGeometries(all) as THREE.BufferGeometry;
}

/** The fan of a jet engine, 1 m from its middle to its tips, turning about x and facing +x. */
export function fanShape(blades = 16): THREE.BufferGeometry {
  const parts: [THREE.BufferGeometry, string][] = [
    [new THREE.ConeGeometry(0.22, 0.4, 14).rotateZ(-Math.PI / 2).translate(0.2, 0, 0), PAINTED],
    [new THREE.CylinderGeometry(0.24, 0.24, 0.2, 14).rotateZ(-Math.PI / 2), '#3b271b'],
  ];
  for (let i = 0; i < blades; i++) {
    const g = new THREE.BoxGeometry(0.022, 0.78, 0.2, 1, 3, 1);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      // Each blade twists, and widens toward its tip.
      const u = p.getY(k) / 0.78 + 0.5;
      const a = 1.05 - 0.6 * u;
      const [x, z] = [p.getX(k), p.getZ(k) * (0.75 + 0.6 * u)];
      p.setXYZ(
        k,
        x * Math.cos(a) + z * Math.sin(a),
        0.2 + u * 0.78,
        z * Math.cos(a) - x * Math.sin(a),
      );
    }
    g.computeVertexNormals();
    parts.push([g.rotateX((i / blades) * TAU), i % 5 ? '#4b4038' : '#6b5d50']);
  }
  return painted(parts);
}

/** The propeller of a small plane: two long blades, facing +x. */
export function propeller(f: TownForge, long: number, blades = 2) {
  const x = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < blades; i++)
    f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(x, (i / blades) * TAU), () => {
      const g = new THREE.SphereGeometry(0.5, 10, 8).scale(0.12, long, 0.3);
      f.dyed(STEEL[1], () => f.add(plain(g.translate(0, long * 0.5, 0)), 'sand'));
      const tip = new THREE.SphereGeometry(0.5, 8, 5, 0, TAU, 0, 0.75).scale(0.125, long, 0.31);
      f.dyed(PAINTED, () => f.add(plain(tip.translate(0, long * 0.5 + 0.004, 0)), 'sand'));
    });
  f.add(plain(new THREE.CylinderGeometry(0.13, 0.17, 0.26, 12).rotateZ(-Math.PI / 2)), 'iron');
}

/** A film camera with its two round boxes of film, about 1 m long, looking along +z. */
export function cameraShape(): THREE.BufferGeometry {
  const round = (r0: number, r1: number, l: number, z: number, y = 0) =>
    new THREE.CylinderGeometry(r1, r0, l, 18).rotateX(Math.PI / 2).translate(0, y, z);
  const reel = (r: number, y: number, z: number) =>
    new THREE.CylinderGeometry(r, r, 0.13, 22).rotateZ(Math.PI / 2).translate(0, y, z);
  return painted([
    [new THREE.BoxGeometry(0.3, 0.38, 0.52), '#4d4a40'],
    [new THREE.BoxGeometry(0.32, 0.05, 0.54).translate(0, -0.1, 0), '#8f7a55'],
    [reel(0.21, 0.36, 0.14), '#2c2723'],
    [reel(0.21, 0.33, -0.27), '#2c2723'],
    [reel(0.07, 0.36, 0.14).scale(1.15, 1, 1), '#c9a36a'],
    [reel(0.07, 0.33, -0.27).scale(1.15, 1, 1), '#c9a36a'],
    [round(0.13, 0.13, 0.12, 0.31), '#8f7a55'],
    [round(0.1, 0.12, 0.2, 0.45), '#2c2723'],
    [round(0.135, 0.17, 0.14, 0.6), '#1c1714'],
    // The glass is set back in its hood, and takes the glow of the screens.
    [round(0.12, 0.12, 0.02, 0.665), '#0b1518'],
    [round(0.055, 0.055, 0.025, 0.668), '#f0b060'],
    [round(0.03, 0.03, 0.36, -0.02, 0.13).translate(0.2, 0, 0), '#8f7a55'],
  ]);
}

/** How bright what moves in the shop is: its lamps are worked out only for what stands still. */
function lampLit() {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.55,
    roughness: 0.42,
  });
  return inAir(m, {
    ownSand: true,
    key: 'shop-moving',
    emissive: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(0.30, 0.16, 0.08);',
  });
}

/** Where a fan hangs in the town's plan, the way it faces, how big it is, and how fast it turns. */
export interface FanSpot {
  at: THREE.Vector3;
  way: THREE.Vector3;
  r: number;
  speed: number;
}

/** All the fans, drawn as one, each turning at its own pace. */
export function fans(spots: readonly FanSpot[]): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(fanShape(), lampLit(), spots.length);
  const base = spots.map((s) => new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), s.way));
  const [m, q, x] = [new THREE.Matrix4(), new THREE.Quaternion(), V(1, 0, 0)];
  const turn = (t: number) => {
    spots.forEach((s, i) => {
      q.setFromAxisAngle(x, t * s.speed + i).premultiply(base[i]);
      mesh.setMatrixAt(i, m.compose(s.at, q, V(s.r, s.r, s.r)));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  turn(0);
  mesh.computeBoundingSphere();
  mesh.onBeforeRender = () => turn(AIR.uAirT.value);
  return mesh;
}

/** Where a camera sits in the town's plan, the way it looks when nobody is there, and its size. */
export interface CameraSpot {
  at: THREE.Vector3;
  yaw: number;
  size: number;
}

/** How near you come before the cameras turn to you, and how far they can turn. */
const SEES = { near: 26, turn: 1.25, nod: 0.5 };

/** Which way a camera at rest on `yaw` turns to look at `eye`: [aside, down], 0 when it is far. */
export function follow(s: CameraSpot, eye: THREE.Vector3): [number, number] {
  const d = eye.clone().sub(s.at);
  const flat = Math.hypot(d.x, d.z);
  if (d.length() > SEES.near) return [0, 0];
  const off = Math.atan2(d.x, d.z) - s.yaw;
  const aside = Math.atan2(Math.sin(off), Math.cos(off));
  // Somebody behind it is out of its sight.
  if (Math.abs(aside) > 2.2) return [0, 0];
  const { clamp } = THREE.MathUtils;
  return [clamp(aside, -SEES.turn, SEES.turn), clamp(-Math.atan2(d.y, flat), -SEES.nod, SEES.nod)];
}

/** All the cameras, drawn as one. They turn slowly after whoever is looking at them. */
export function cameras(spots: readonly CameraSpot[]): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(cameraShape(), lampLit(), spots.length);
  const now = spots.map((): [number, number] => [0, 0]);
  const [m, q, e, eye] = [
    new THREE.Matrix4(),
    new THREE.Quaternion(),
    new THREE.Euler(0, 0, 0, 'YXZ'),
    V(0, 0, 0),
  ];
  let last = Number.NaN;
  const pose = () => {
    spots.forEach((s, i) => {
      q.setFromEuler(e.set(now[i][1], s.yaw + now[i][0], 0));
      mesh.setMatrixAt(i, m.compose(s.at, q, V(s.size, s.size, s.size)));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  pose();
  mesh.computeBoundingSphere();
  mesh.onBeforeRender = (_r, _s, camera) => {
    const t = AIR.uAirT.value;
    const dt = Math.min(0.1, Math.max(0, t - last)) || 0;
    last = t;
    mesh.worldToLocal(camera.getWorldPosition(eye));
    spots.forEach((s, i) => {
      const want = follow(s, eye);
      // No two are as quick as each other.
      const k = 1 - Math.exp(-dt * (1.6 + 0.7 * (i % 3)));
      for (const j of [0, 1] as const) now[i][j] += (want[j] - now[i][j]) * k;
    });
    pose();
  };
  return mesh;
}

/** Something of a robot's, as one shape in its own colours, `size` times as big. */
export interface Spare {
  shape: THREE.BufferGeometry;
  colour: Float32Array;
}
function spare(body: THREE.Object3D, cell: number, size: number): Spare {
  const shape = plain(statue(body, cell)).scale(size, size, size);
  return { shape, colour: new Float32Array(shape.attributes.color.array) };
}

/** The head with this number in recipes.ts, facing +x, its lowest point at y 0, its corners this far
 * apart (m, on a head 0.3 m high). */
export function spareHead(id: number, cell: number, size = 2.1): Spare {
  const made = HEADS.find((h) => h.id === id);
  if (!made) throw new Error(`no robot head ${id}`);
  // Off its neck, it stands on its own jaw.
  const head = robotHead({ ...made, neck: undefined }, null, false);
  const s = spare(head.group, cell, size);
  head.dispose();
  s.shape.rotateY(Math.PI / 2).computeBoundingBox();
  s.shape.translate(0, -(s.shape.boundingBox as THREE.Box3).min.y, 0);
  return s;
}

/** A forearm with its hand, hanging down from its elbow at 0, 0, 0. */
export function spareArm(side: 1 | -1, closed: number, metal: string, second: string): Spare {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.7 });
  const mats: Mats = { soft: mat, weave: mat, metal: mat, glass: mat, glow: mat };
  const low = new THREE.Group();
  const tip = new THREE.Group();
  tip.position.y = -ARM[1];
  low.add(tip);
  const limb = { group: low, low, tip };
  shellForearm(limb, mats, metal, second);
  frameHand(limb, side, mats, metal, closed);
  const s = spare(low, 0.0085, 2);
  letGo(low);
  return s;
}

/** Puts a spare part into what is being built. */
export const putSpare = (f: TownForge, s: Spare) => f.add(s.shape.clone(), 'copper', s.colour);

type Cut = [number, number][];
const bar = (x0: number, y0: number, x1: number, y1: number): Cut => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
/** Heavy at head and foot, as on a saloon: each letter 1 high, in straight cuts. */
const LETTERS: Record<string, { w: number; cuts: Cut[] }> = {
  A: {
    w: 0.86,
    cuts: [
      [
        [0.08, 0.1],
        [0.29, 0.1],
        [0.52, 0.9],
        [0.31, 0.9],
      ],
      [
        [0.52, 0.1],
        [0.78, 0.1],
        [0.55, 0.9],
        [0.34, 0.9],
      ],
      bar(0.24, 0.86, 0.6, 1),
      bar(0.24, 0.3, 0.62, 0.42),
      bar(0, 0, 0.36, 0.17),
      bar(0.45, 0, 0.86, 0.17),
    ],
  },
  D: {
    w: 0.76,
    cuts: [
      bar(0.09, 0, 0.32, 1),
      bar(0, 0, 0.5, 0.17),
      bar(0, 0.83, 0.5, 1),
      bar(0.52, 0.24, 0.76, 0.76),
      [
        [0.5, 0],
        [0.76, 0.24],
        [0.52, 0.3],
        [0.44, 0.17],
      ],
      [
        [0.76, 0.76],
        [0.5, 1],
        [0.44, 0.83],
        [0.52, 0.7],
      ],
    ],
  },
  E: {
    w: 0.7,
    cuts: [
      bar(0.09, 0, 0.32, 1),
      bar(0, 0, 0.7, 0.17),
      bar(0, 0.83, 0.68, 1),
      bar(0.56, 0.1, 0.7, 0.31),
      bar(0.54, 0.69, 0.68, 0.9),
      bar(0.3, 0.44, 0.5, 0.57),
      bar(0.44, 0.36, 0.54, 0.65),
    ],
  },
  I: { w: 0.42, cuts: [bar(0.095, 0, 0.325, 1), bar(0, 0, 0.42, 0.17), bar(0, 0.83, 0.42, 1)] },
  R: {
    w: 0.82,
    cuts: [
      bar(0.09, 0, 0.32, 1),
      bar(0, 0, 0.4, 0.17),
      bar(0, 0.83, 0.52, 1),
      bar(0.3, 0.42, 0.52, 0.56),
      bar(0.5, 0.6, 0.73, 0.83),
      [
        [0.5, 0.42],
        [0.73, 0.62],
        [0.5, 0.66],
      ],
      [
        [0.73, 0.8],
        [0.52, 1],
        [0.5, 0.78],
      ],
      [
        [0.56, 0.1],
        [0.78, 0.1],
        [0.56, 0.48],
        [0.36, 0.48],
      ],
      bar(0.52, 0, 0.82, 0.17),
    ],
  },
  ' ': { w: 0.34, cuts: [] },
};

/** How wide a word is when its letters are 1 high. */
export const wordWidth = (word: string) => [...word].reduce((w, c) => w + LETTERS[c].w + 0.1, -0.1);

/** A word cut out of sheet metal, facing +x, its middle at y and z 0. */
export function word(f: TownForge, text: string, high: number, x: number, y: number) {
  let u = -wordWidth(text) / 2;
  for (const c of text) {
    const { w, cuts } = LETTERS[c];
    // Read from in front, it runs toward -z.
    for (const cut of cuts)
      f.cut(
        cut.map(([a, b]): [number, number] => [-(u + a) * high, y + (b - 0.5) * high]),
        0.05,
        x,
        'sand',
      );
    u += w + 0.1;
  }
}
