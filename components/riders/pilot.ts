/**
 * Number Nine (docs/specs/drive-bike-racers.md): the mafia's man dressed to race. Black overalls that keep his
 * pinstripe, his collar and tie, an old open helmet, and a 9 in a circle on all of it.
 */

import * as THREE from 'three';
import {
  body,
  carve,
  egg,
  melt,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
  V,
} from '@/components/dali/solids';
import { guestHead } from '@/components/mafia/heads';
import { GUNMAN, GUNMAN_LEGS, gunmanArm, trousers } from '@/components/mafia/made-men';
import { M, mafiaSkin } from '@/components/mafia/skin';
import { bones, type Dressed } from '@/components/mothership/cowboy';
import { HEAD, LIMBS, TowerRobot } from '@/components/tower/robots';
import { cloth, strand } from './race-cloth';
import { rides } from './robot-rider';

const { PI } = Math;
const C = (c: string) => new THREE.Color(c);
const RED = '#a50b08',
  CREAM = '#e9dcc0',
  INK = '#1b1512';

let plate: THREE.DataTexture | null = null;
/** How far (x, y) is from the line through these points. */
function off(x: number, y: number, line: readonly (readonly [number, number])[]) {
  let best = 9;
  for (let i = 1; i < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i - 1], line[i]];
    const [dx, dy] = [bx - ax, by - ay];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
}
/** The 9 in its circle, -1 to 1 across. */
function nine() {
  if (plate) return plate;
  const n = 256;
  const bowl = Array.from({ length: 41 }, (_, i) => {
    const a = (i / 40) * PI * 2;
    return [0.265 * Math.cos(a), 0.22 + 0.29 * Math.sin(a)] as const;
  });
  const tail = new THREE.CubicBezierCurve(
    new THREE.Vector2(0.266, 0.235),
    new THREE.Vector2(0.29, -0.17),
    new THREE.Vector2(0.17, -0.45),
    new THREE.Vector2(-0.235, -0.53),
  )
    .getPoints(24)
    .map((p) => [p.x, p.y] as const);
  const [cream, ink, c] = [C(CREAM), C(INK), new THREE.Color()];
  const d = new Uint8Array(n * n * 4);
  const soft = 1.4 / n;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [x, y] = [(i / (n - 1)) * 2 - 1, (j / (n - 1)) * 2 - 1];
      const dark = Math.min(
        Math.abs(Math.hypot(x, y) - 0.89) - 0.04,
        off(x, y, bowl) - 0.12,
        off(x, y, tail) - 0.12,
      );
      c.copy(cream)
        .lerp(ink, smooth(soft, -soft, dark))
        .convertLinearToSRGB();
      d.set([c.r * 255, c.g * 255, c.b * 255, 255], (j * n + i) * 4);
    }
  plate = new THREE.DataTexture(d, n, n);
  plate.magFilter = THREE.LinearFilter;
  plate.minFilter = THREE.LinearMipmapLinearFilter;
  plate.generateMipmaps = true;
  plate.anisotropy = 8;
  plate.colorSpace = THREE.SRGBColorSpace;
  plate.needsUpdate = true;
  return plate;
}
/** Lays the plate on a solid: from `at` along `way`, so big, its up along `up`. */
function decal(
  f: Solid,
  at: THREE.Vector3,
  way: THREE.Vector3,
  up: THREE.Vector3,
  r: number,
  env: THREE.Texture | null,
  shine: boolean,
) {
  const x = up.clone().cross(way.clone().negate()).normalize(),
    y = way.clone().negate().cross(x).normalize();
  const P: number[] = [],
    U: number[] = [],
    I: number[] = [];
  const [R, A] = [14, 56];
  for (let i = 0; i <= R; i++)
    for (let j = 0; j <= A; j++) {
      const a = (j / A) * PI * 2,
        k = i / R;
      const p = at
        .clone()
        .addScaledVector(x, Math.cos(a) * k * r)
        .addScaledVector(y, Math.sin(a) * k * r);
      for (let n = 0; n < 90; n++) {
        const d = f(p.x, p.y, p.z);
        if (d < 0.0022) break;
        p.addScaledVector(way, Math.max(0.0004, d * 0.7));
      }
      P.push(p.x, p.y, p.z);
      U.push(0.5 + Math.cos(a) * k * 0.49, 0.5 + Math.sin(a) * k * 0.49);
      if (i < R && j < A) {
        const o = i * (A + 1) + j;
        I.push(o, o + A + 1, o + 1, o + 1, o + A + 1, o + A + 2);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return new THREE.Mesh(
    g,
    new THREE.MeshPhysicalMaterial({
      map: nine(),
      roughness: shine ? 0.3 : 0.85,
      clearcoat: shine ? 1 : 0,
      clearcoatRoughness: 0.08,
      envMap: env,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
}
const TORSO: Solid = body([
  [egg([0, 0.27, 0], [0.205, 0.36, 0.135]), 0],
  [egg([0, 0.38, 0.012], [0.225, 0.17, 0.15]), 0.06],
  [rod([-0.215, 0.465, -0.01], [0.215, 0.465, -0.01], 0.078), 0.06],
]);
const pin = new THREE.Color();
const white = () => pin.set('#fff');

export function pilot(env: THREE.Texture | null, fine: boolean): Dressed {
  const h = fine ? 0.0068 : 0.009;
  const b = bones();
  b.chest.position.y = 0.13;
  // Where his neck bends (GUNMAN), for whoever turns his head by its joint.
  b.head.position.set(0, 0.58, 0.02);
  const man = new TowerRobot(
    {
      frame: GUNMAN,
      skin: mafiaSkin,
      build: (m, F) => {
        const q = m.fine > 0.6 ? 0.0068 : 0.017;
        m.on(HEAD, () =>
          guestHead(m, { hat: false, shape: 'square', rim: M.blued, metal: M.iron, ribs: M.steel }),
        );
        // Only his hands show out of the sleeves.
        const on = m.on.bind(m);
        m.on = (bone: number, f: () => void) => {
          if ((bone - LIMBS) % 3 === 2) on(bone, f);
        };
        for (const i of [0, 1]) gunmanArm(m, i, F, q);
        m.on = on;
        trousers(m, F, GUNMAN_LEGS, q);
      },
    },
    env,
    fine ? 1 : 0.5,
  );
  b.root.scale.setScalar(1.06);
  const add = (to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    to.add(o);
    return o;
  };
  const suit = cloth('#241e1c', 900, { colour: '#a89a84', lines: 38, squash: 1.5 });
  const sleeve = cloth('#241e1c', 900, { colour: '#a89a84', lines: 20, squash: 1 });
  const red = cloth('#8e1a14', 900),
    linen = cloth('#e9dfc8', 1200),
    silk = new THREE.MeshPhysicalMaterial({
      color: '#17120f',
      roughness: 0.42,
      sheen: 1,
      sheenColor: C('#6a5a4a'),
      envMap: env,
    });
  const brass = new THREE.MeshStandardMaterial({
    color: '#c39a52',
    metalness: 0.95,
    roughness: 0.26,
    envMap: env,
  });
  const outer: Solid = (x, y, z) =>
    TORSO(x, y, z) -
    0.014 -
    0.0035 * Math.sin(y * 42 + x * 11 + Math.sin(x * 19)) * smooth(0.45, 0.1, y);
  const vee = (y: number) => 0.3 * Math.max(0, y - 0.375);
  add(
    b.chest,
    skinOf(
      (x, y, z) => {
        const v = z > 0 ? vee(y) - Math.abs(x) : 0.075 - Math.hypot(x, y - 0.6);
        return Math.max(carve(outer(x, y, z), Math.max(v, y - 0.555), 0.008), -0.06 - y);
      },
      [-0.34, -0.08, -0.22],
      [0.34, 0.58, 0.22],
      h,
      white,
    ),
    suit,
  );
  // Shirt, collar and tie under it.
  const nk = strand(
    [
      [0, 0.44, 0],
      [0, 0.545, 0.012],
    ],
    [0.085, 0.062],
    8,
  );
  add(
    b.chest,
    skinOf(
      (x, y, z) => Math.max(melt(TORSO(x, y, z) + 0.002, nk(x, y, z), 0.04), 0.33 - y, y - 0.575),
      [-0.2, 0.32, -0.17],
      [0.2, 0.59, 0.2],
      h * 1.2,
      white,
    ),
    linen,
  );
  const face = (y: number, x = 0) => {
    let z = 0.3;
    for (let i = 0; i < 60; i++) {
      const d = Math.min(TORSO(x, y, z), nk(x, y, z));
      if (d < 0.001) break;
      z -= d * 0.7;
    }
    return z;
  };
  add(
    b.chest,
    skinOf(
      body([
        [egg([0, 0.505, face(0.505) + 0.008], [0.021, 0.021, 0.014]), 0],
        [
          strand(
            [
              [0, 0.49, face(0.49) + 0.006],
              [0, 0.44, face(0.44) + 0.012],
              [0, 0.37, face(0.37) + 0.012],
            ],
            [0.013, 0.02, 0.026],
            8,
          ),
          0.004,
        ],
      ]),
      [-0.05, 0.33, 0.02],
      [0.05, 0.54, 0.24],
      0.003,
      white,
    ),
    silk,
  );
  for (const s of [1, -1])
    add(
      b.chest,
      skinOf(
        strand(
          [
            [s * 0.064, 0.565, -0.01],
            [s * 0.05, 0.545, face(0.545, 0.04) + 0.012],
            [s * 0.066, 0.522, face(0.522, 0.066) + 0.01],
          ],
          [0.013, 0.017, 0.009],
          14,
        ),
        [Math.min(0, s * 0.1), 0.47, -0.05],
        [Math.max(0, s * 0.1), 0.6, 0.2],
        0.0032,
        white,
      ),
      linen,
    );
  // A zip of brass, a red belt, the number on chest and back.
  const line = (y: number) => {
    let z = 0.3;
    for (let i = 0; i < 60; i++) {
      const d = outer(0, y, z);
      if (d < 0.001) break;
      z -= d * 0.7;
    }
    return z;
  };
  add(
    b.chest,
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        Array.from({ length: 10 }, (_, i) =>
          V(0, 0.05 + i * 0.036, line(0.05 + i * 0.036) + 0.001),
        ),
      ),
      40,
      0.0042,
      6,
    ),
    brass,
  );
  add(
    b.chest,
    skinOf(
      (x, y, z) => Math.max(Math.abs(outer(x, y, z) - 0.006) - 0.006, Math.abs(y - 0.02) - 0.026),
      [-0.27, -0.02, -0.2],
      [0.27, 0.06, 0.2],
      h,
      white,
    ),
    red,
  );
  b.chest.add(
    decal(outer, V(0.118, 0.33, 0.3), V(-0.12, 0, -1).normalize(), V(0, 1, 0), 0.07, env, false),
    decal(outer, V(0, 0.34, -0.32), V(0, 0, 1), V(0, 1, 0), 0.125, env, false),
  );
  b.arms.forEach((a) => {
    const up: Solid = (x, y, z) =>
      rod([0, 0.0, 0], [0, -0.33, 0], 0.09, 0.072)(x, y, z) - 0.004 * Math.sin(y * 60 + x * 14);
    add(a.group, skinOf(up, [-0.12, -0.44, -0.12], [0.12, 0.12, 0.12], h, white), sleeve);
    const low: Solid = (x, y, z) =>
      Math.max(
        rod([0, 0, 0], [0, -0.27, 0], 0.073, 0.046)(x, y, z) - 0.003 * Math.sin(y * 70 + x * 14),
        -0.265 - y,
      );
    add(a.low, skinOf(low, [-0.1, -0.28, -0.1], [0.1, 0.09, 0.1], h, white), sleeve);
    const cuff = add(a.low, new THREE.TorusGeometry(0.045, 0.0085, 10, 30).rotateX(PI / 2), red);
    cuff.position.y = -0.262;
    const band = add(a.group, new THREE.TorusGeometry(0.083, 0.008, 10, 36).rotateX(PI / 2), red);
    band.position.y = -0.17;
  });
  // The helmet: a red open shell with a cream band, a leather rim, a short peak, goggles pushed up.
  const H = new THREE.Group();
  man.bones[HEAD].add(H);
  const at: P3 = [0, 0.262, -0.004],
    big: P3 = [0.134, 0.152, 0.154];
  const full = egg(at, big);
  // Open from the brow down in front, longer over the ears and behind.
  const BROW = 0.306,
    FOOT = 0.168,
    OPEN = 0.03;
  const shell: Solid = (x, y, z) =>
    Math.max(
      Math.abs(full(x, y, z) + 0.006) - 0.006,
      Math.min(OPEN - z, 0) < 0 && y < BROW
        ? Math.min(z - OPEN, BROW - y)
        : -Math.min(Math.hypot(Math.max(0, OPEN - z), Math.max(0, y - BROW)), 0.02),
      FOOT - y,
    );
  const paint = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMap: env,
    envMapIntensity: 1.2,
  });
  add(
    H,
    skinOf(shell, [-0.16, 0.14, -0.18], [0.16, 0.44, 0.18], h * 0.8, (x) =>
      pin.set(Math.abs(x) < 0.026 ? CREAM : Math.abs(x) < 0.032 ? INK : RED),
    ),
    paint,
  );
  const lea = cloth('#3a2115', 900);
  const skin = (y: number, z: number) => {
    let x = 0.3;
    for (let i = 0; i < 50; i++) {
      const d = full(x, y, z);
      if (d < 0.0005) break;
      x -= d * 0.7;
    }
    return x;
  };
  const rim: THREE.Vector3[] = [];
  for (let i = 0; i <= 8; i++) {
    const y = FOOT + ((BROW - FOOT) * i) / 8;
    rim.push(V(skin(y, OPEN) - 0.005, y, OPEN));
  }
  const top = Array.from({ length: 13 }, (_, i) => {
    const x = 0.108 * Math.cos((i / 12) * PI);
    let z = 0.3;
    for (let k = 0; k < 50; k++) {
      const d = full(x, BROW, z);
      if (d < 0.0005) break;
      z -= d * 0.7;
    }
    return V(x, BROW, z - 0.004);
  });
  const left = rim
    .slice(0, 8)
    .map((v) => V(-v.x, v.y, v.z))
    .reverse();
  add(
    H,
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([...rim.slice(0, 8), ...top, ...left], false, 'centripetal'),
      120,
      0.0072,
      10,
    ),
    lea,
  );
  for (const s of [1, -1]) {
    H.add(decal(full, V(s * 0.3, 0.272, -0.052), V(-s, 0, 0), V(0, 1, 0), 0.066, env, true));
    add(
      H,
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          V(s * 0.107, 0.185, 0.01),
          V(s * 0.078, 0.11, 0.045),
          V(0, 0.068, 0.082),
        ]),
        24,
        0.006,
        8,
      ).scale(1, 1, 1),
      lea,
    );
  }
  return { ...b, fist: b.root, sway: () => {}, drape: rides(b, man) };
}
