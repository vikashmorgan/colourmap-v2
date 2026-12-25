/**
 * Dalí's head (docs/specs/drive-dali.md): a drawn-up character, not a copy of a photo. Black hair
 * combed straight back, eyes wide open, brows that fly up, and a waxed moustache far too long with
 * a drop of gold on each tip. Built round its own middle, half its height long, facing +z.
 */

import * as THREE from 'three';
import { bakeStill } from '@/components/space/bake';
import type { Cloth } from './cloth';
import {
  ball,
  body,
  carve,
  egg,
  Hose,
  lock,
  melt,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
  uneven,
  V,
} from './solids';

const EYE: P3 = [0.265, 0.1, 0.63];
const LIPS = {
  up: rod([0, -0.488, 0.8], [0.2, -0.44, 0.7], 0.036, 0.016),
  down: rod([0, -0.545, 0.785], [0.15, -0.51, 0.72], 0.044, 0.02),
};

/** One half of the face; the other is its mirror. */
const face: Solid = (() => {
  const mass = body([
    [egg([0, 0.3, -0.1], [0.69, 0.76, 0.84]), 0],
    [egg([0, -0.3, 0.14], [0.52, 0.66, 0.6]), 0.3],
    [ball([0.45, -0.06, 0.46], 0.17), 0.2],
    [egg([0, -0.88, 0.5], [0.2, 0.15, 0.2]), 0.22],
    [rod([0.36, -0.62, 0.2], [0.1, -0.84, 0.5], 0.16, 0.14), 0.2],
    [rod([0.12, 0.33, 0.77], [0.46, 0.36, 0.53], 0.07, 0.06), 0.12],
    // The nose: its bridge, its tip and its wings.
    [rod([0, 0.17, 0.78], [0, -0.17, 1], 0.062, 0.085), 0.09],
    [ball([0, -0.185, 1], 0.1), 0.05],
    [ball([0.085, -0.195, 0.88], 0.07), 0.045],
    [egg([0, -0.46, 0.62], [0.24, 0.2, 0.18]), 0.14],
  ]);
  const socket = ball([EYE[0], EYE[1], EYE[2] + 0.15], 0.19);
  const cheek = ball([0.62, -0.42, 0.6], 0.24);
  const fold = rod([0.15, -0.24, 0.88], [0.27, -0.48, 0.7], 0.02);
  const shell = egg([0.72, 0, -0.06], [0.07, 0.22, 0.14]);
  const hollow = egg([0.79, 0.01, -0.03], [0.05, 0.14, 0.08]);
  const mouth = rod([0, -0.512, 0.86], [0.22, -0.455, 0.74], 0.007);
  return (x0, y, z) => {
    const x = Math.abs(x0);
    let d = mass(x, y, z);
    d = carve(d, -socket(x, y, z), 0.1);
    d = carve(d, -cheek(x, y, z), 0.2);
    d = carve(d, -fold(x, y, z), 0.08);
    d = melt(d, carve(shell(x, y, z), -hollow(x, y, z), 0.04), 0.04);
    d = melt(d, LIPS.up(x, y, z), 0.04);
    d = melt(d, LIPS.down(x, y, z), 0.04);
    return carve(d, -mouth(x, y, z), 0.02);
  };
})();

const TONE = {
  base: new THREE.Color('#d2946a'),
  rose: new THREE.Color('#c05f45'),
  pale: new THREE.Color('#e6b48c'),
  shade: new THREE.Color('#8f5638'),
  lip: new THREE.Color('#a34c40'),
};

function complexion(x0: number, y: number, z: number): THREE.Color {
  const x = Math.abs(x0);
  const c = TONE.base.clone();
  c.lerp(TONE.rose, 0.4 * smooth(0.3, 0.05, Math.hypot(x - 0.42, y + 0.12, z - 0.6)));
  if (z > 0.85) c.lerp(TONE.rose, 0.4 * smooth(0.2, 0.04, Math.hypot(x, y + 0.19)));
  const eye = Math.hypot((x - EYE[0]) / 1.15, y - EYE[1], (z - 0.68) * 0.7);
  c.lerp(TONE.shade, 0.42 * smooth(0.27, 0.1, eye));
  c.lerp(TONE.pale, 0.4 * smooth(0.42, 0.8, y));
  c.lerp(TONE.shade, 0.22 * smooth(-0.52, -0.8, y));
  const lips = Math.min(LIPS.up(x, y, z), LIPS.down(x, y, z));
  return c.lerp(TONE.lip, smooth(0.024, 0.004, lips));
}

/** The hair's own mass, from the high forehead to the nape. */
const scalp: Solid = (() => {
  const top = egg([0, 0.32, -0.15], [0.74, 0.8, 0.86]);
  const nape = egg([0, -0.35, -0.55], [0.56, 0.62, 0.4]);
  return (x, y, z) => {
    const back = z < 0 ? z * 1.1 : 0;
    const brow = 0.62 * Math.max(0, z - 0.05) + (z > 0.2 ? 0.12 * Math.cos(x * 5) : 0);
    const line = 0.5 + brow + back;
    return melt(carve(top(x, y, z), line - y, 0.05), carve(nape(x, y, z), z + 0.36, 0.06), 0.12);
  };
})();

/** One lock from the hairline over the crown to the collar; `u` is where across the head. */
function combed(i: number, u: number): P3[] {
  const across = u * 2 - 1;
  const az = Math.sign(across) * Math.abs(across) ** 0.9 * 1.42;
  const [j, k] = [uneven(i, 1) - 0.5, uneven(i, 2) - 0.5];
  const over = (el: number, off: number, side = 1): P3 => {
    const r = 1 + off;
    return [
      0.76 * Math.sin(az * side) * r * (1 - 0.1 * Math.max(0, -Math.cos(el))),
      0.3 + 0.84 * r * Math.cos(az * side) * Math.sin(el),
      -0.15 + 0.88 * r * Math.cos(el),
    ];
  };
  const from = 0.86 + 0.1 * j + Math.abs(across) * 0.25;
  const round = across * across;
  return [
    over(from, 0, 0.82),
    over(from + 0.5, 0.06 + 0.03 * k, 0.93),
    over(from + 1.1, 0.06 + 0.03 * j),
    over(from + 1.75, 0.05),
    [0.6 * across, -0.22, -0.76 + 0.24 * round],
    [
      0.43 * across + 0.05 * j,
      -0.78 - 0.16 * k - 0.12 * (1 - Math.abs(across)),
      -0.52 + 0.2 * round + 0.06 * j,
    ],
  ];
}

export interface DaliHead {
  group: THREE.Group;
  /** Turns the eyes (radians), and shuts them: 0 open, 1 shut. */
  look(aside: number, down: number, shut: number): void;
}

export function daliHead(m: Cloth, env: THREE.Texture | null, fine = true): DaliHead {
  const group = new THREE.Group();
  const add = (g: THREE.BufferGeometry, mat: THREE.Material, to: THREE.Object3D = group) => {
    const o = new THREE.Mesh(g, mat);
    to.add(o);
    return o;
  };
  add(
    skinOf(face, [-0.95, -1.2, -1.05], [0.95, 1.2, 1.2], fine ? 0.022 : 0.04, complexion),
    m.painted,
  );
  const neck = add(new THREE.CylinderGeometry(0.31, 0.36, 0.7, 24), m.skin);
  neck.position.set(0, -1.05, -0.12);
  neck.rotation.x = 0.12;

  const [n, r] = fine ? [32, 20] : [18, 12];
  const glossy = (color: string) =>
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.14, clearcoat: 1, envMap: env });
  const [white, rim, iris, pupil] = ['#fbf0de', '#23130b', '#7a4a1c', '#070505'].map(glossy);
  const spark = new THREE.MeshBasicMaterial({ color: '#fff6e4' });
  const lidSkin = new THREE.MeshStandardMaterial({
    color: '#b97b55',
    roughness: 0.6,
    envMap: env,
    side: THREE.DoubleSide,
  });
  const eyes: THREE.Group[] = [];
  const lids: THREE.Mesh[] = [];
  const middle = V(0, 0, 0);
  for (const s of [-1, 1]) {
    const socket = new THREE.Group();
    socket.position.set(s * EYE[0], EYE[1], EYE[2]);
    group.add(socket);
    const eye = new THREE.Group();
    eye.userData.moving = true;
    socket.add(eye);
    eyes.push(eye);
    add(new THREE.SphereGeometry(0.162, n, r), white, eye);
    const disc = (open: number, mat: THREE.Material, size: number) => {
      const d = add(new THREE.SphereGeometry(size, n, 6, 0, Math.PI * 2, 0, open), mat, eye);
      d.rotation.x = Math.PI / 2;
    };
    disc(0.47, rim, 0.1635);
    disc(0.41, iris, 0.1645);
    disc(0.2, pupil, 0.166);
    add(new THREE.SphereGeometry(0.02, 8, 6), spark, eye).position.set(0.05, 0.062, 0.146);
    const lid = (from: number, tall: number, tilt: number, aside: number) => {
      const g = new THREE.SphereGeometry(0.178, n, 12, 0, Math.PI * 2, from, tall);
      const o = add(g, lidSkin, socket);
      o.rotation.set(tilt, 0, aside, 'ZXY');
      return o;
    };
    const upper = lid(0, Math.PI * 0.35, OPEN, -s * 0.12);
    upper.userData.moving = true;
    lids.push(upper);
    lid(Math.PI * 0.7, Math.PI * 0.3, -0.05, s * 0.05);

    // The brows fly up, one more than the other.
    const up = s > 0 ? 0.1 : 0.03;
    for (let i = 0; i < (fine ? 4 : 3); i++) {
      const o = i * 0.017;
      const line: P3[] = [
        [s * (0.09 + o), 0.41 + o * 0.7, 0.86 - o * 0.3],
        [s * (0.23 + o), 0.5 + up * 0.8 + o, 0.79 - o],
        [s * (0.4 + o), 0.5 + up + o * 0.6, 0.65 - o],
        [s * (0.55 + o), 0.36 + up + o, 0.47],
      ];
      add(lock(line, 0.028, 0.026, middle, { tip: 0.08, fine }), m.hair);
    }
    // The moustache: out along the lip, then straight up past the eyes.
    const hairs = fine ? 5 : 3;
    for (let i = 0; i < hairs; i++) {
      const k = i - (hairs - 1) / 2;
      const o = k * (fine ? 0.013 : 0.02);
      const short = Math.abs(k) * 0.05;
      const line = [
        V(s * 0.02, -0.335 + o, 1),
        V(s * 0.17, -0.375 + o * 1.3, 0.985 - Math.abs(o)),
        V(s * 0.4, -0.36 + o * 1.1, 0.95),
        V(s * 0.68, -0.2 + o * 0.7, 0.95),
        V(s * 0.84, 0.1 - short, 0.96),
        V(s * 0.86, 0.46 - short * 2, 0.98),
      ];
      const thick = (u: number) =>
        0.036 * Math.sin(Math.PI * Math.min(1, 0.2 + u * 0.8)) ** 0.8 * (1 - 0.45 * u) + 0.004;
      add(new Hose(fine ? 48 : 18, fine ? 8 : 5, thick).lay(line, V(0.1, 0.2, 1)).geo, m.hair);
    }
    add(new THREE.SphereGeometry(0.03, 14, 10), m.gold).position.set(s * 0.86, 0.48, 0.98);
  }

  add(skinOf(scalp, [-0.95, -1.1, -1.2], [0.95, 1.25, 0.95], fine ? 0.036 : 0.06), m.hair);
  const locks = fine ? 46 : 22;
  for (let i = 0; i < locks; i++) {
    const wide = (0.05 + 0.025 * uneven(i, 3)) * (fine ? 1 : 1.9);
    const line = combed(i, i / (locks - 1));
    add(lock(line, wide, 0.036, V(0, 0.2, -0.15), { tip: 0.1, fine }), m.hair);
  }
  bakeStill(group);
  return {
    group,
    look(aside, down, shut) {
      for (const e of eyes) e.rotation.set(down, aside, 0);
      for (const l of lids) l.rotation.x = OPEN + shut;
    },
  };
}

/** How far back the upper lids are, wide awake. */
const OPEN = -0.42;
