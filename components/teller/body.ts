/**
 * The rest of the fortune teller: she sits behind her table, a flowered shawl round her shoulders and
 * her hands either side of the glass. Real sizes (m), her seat over 0, 0, 0; she faces +z.
 */

import * as THREE from 'three';
import {
  body,
  egg,
  melt,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
  uneven,
  V,
} from '@/components/dali/solids';
import { C, mesh } from '@/components/pirates/paint';
import { asCloth, DYE } from './cloth';
import { SKIN } from './head';
import { NECK, type Stuff } from './stuff';

export const HEAD_AT = V(0, 1.232, 0.03);
const SHOULDER: P3 = [0.15, 0.982, -0.02];
const ELBOW: P3 = [0.262, 0.775, 0.13];
export const WRIST: P3 = [0.185, 0.835, 0.385];

const trunk = body([
  [egg([0, 0.74, -0.03], [0.142, 0.3, 0.105]), 0],
  [rod([-0.112, 0.982, -0.03], [0.112, 0.982, -0.03], 0.052), 0.05],
  [rod([0.095, 1.0, -0.035], [0.026, 1.07, -0.025], 0.03, 0.034), 0.05],
  [egg([0.066, 0.862, 0.052], [0.06, 0.062, 0.058]), 0.045],
  [egg([0, 0.52, 0], [0.19, 0.12, 0.17]), 0.08],
]);
const neck = rod([0, 1.03, -0.022], [0, 1.2, 0.012], 0.0385, 0.0365);
const upperArm = rod(SHOULDER, ELBOW, 0.047, 0.043);
/** Sleeves cut wide toward the wrist. */
const sleeve = rod(ELBOW, WRIST, 0.044, 0.062);
const forearm = rod(ELBOW, WRIST, 0.036, 0.0225);

/** How far up over the edge of the blouse this is: an open round neck. */
const neckline = (x: number, y: number, z: number) =>
  0.985 - y + 1.5 * Math.max(0, Math.abs(x) - 0.055) + 0.35 * Math.max(0, -z);

const ALONG = V(...WRIST)
  .sub(V(...ELBOW))
  .normalize();
/** How far short of the end of her sleeve this is (m). */
const cuff = (x: number, y: number, z: number) =>
  0.226 - ((x - ELBOW[0]) * ALONG.x + (y - ELBOW[1]) * ALONG.y + (z - ELBOW[2]) * ALONG.z);

const dressed: Solid = (x0, y, z) => {
  const x = Math.abs(x0);
  return melt(
    melt(trunk(x, y, z), upperArm(x, y, z), 0.045),
    sleeve(x, y, z) - 0.003 * Math.sin(Math.atan2(y - 0.8, x - 0.22) * 9),
    0.03,
  );
};

/** The lower edge of the shawl: long behind, over the elbows, and open before her. Over 0 is cloth. */
const hem = (x: number, y: number, z: number) => {
  const a = Math.abs(x);
  const down = y - 0.69 - 0.1 * smooth(-0.02, 0.16, z);
  const front =
    z < 0.0
      ? 1
      : a -
        0.045 -
        0.055 * smooth(0.93, 1.05, y) -
        0.2 * Math.max(0, 0.9 - y) -
        0.012 * Math.sin(y * 34 + (x > 0 ? 1 : 0));
  const arm = 0.115 - Math.max(0, z - 0.06) - 0.12 * Math.max(0, 0.86 - y);
  return Math.min(down, front, z > 0.06 ? arm : 1);
};
const shawl: Solid = (x, y, z) => {
  const d = melt(trunk(Math.abs(x), y, z), upperArm(Math.abs(x), y, z), 0.09);
  const a = Math.atan2(x, z + 0.03);
  const low = smooth(1.04, 0.72, y);
  const fold =
    low * (0.0075 * Math.sin(a * 11 + 5 * y) + 0.005 * Math.sin(a * 19 - 9 * y + 1)) +
    0.003 * Math.sin(y * 48 + 5 * Math.cos(a * 2));
  // Gathered into a soft roll round her neck.
  const roll = 0.011 * Math.exp(-(((y - 1.045) / 0.022) ** 2));
  return Math.max(d - 0.021 - fold - roll - 0.012 * low, -hem(x, y, z), y - 1.075);
};

/** One hand, held round something: its wrist at 0, its fingers up +y, its palm to +z, its thumb to
 * `side` along x. */
export function hand(p: Stuff, side: 1 | -1): THREE.BufferGeometry {
  const parts: [Solid, number][] = [
    [egg([0, 0.0, -0.001], [0.0205, 0.03, 0.0155]), 0],
    [egg([0.002, 0.047, 0], [0.033, 0.043, 0.0125]), 0.02],
    [egg([0.021, 0.03, 0.009], [0.014, 0.026, 0.012]), 0.014],
    [egg([-0.02, 0.026, 0.008], [0.012, 0.025, 0.01]), 0.014],
  ];
  const tips: P3[] = [];
  const dips: P3[] = [];
  const fingers = [
    [0.0255, 0.081, 0.04, 0.0082, 0.13],
    [0.0085, 0.088, 0.0445, 0.0084, 0.03],
    [-0.0085, 0.085, 0.0415, 0.008, -0.05],
    [-0.0245, 0.075, 0.032, 0.0071, -0.18],
  ] as const;
  fingers.forEach(([x, y, long, r, fan], k) => {
    let at: P3 = [x, y, 0.001];
    let bend = 0.16 + 0.05 * k;
    const cuts = [1, 0.64, 0.5];
    cuts.forEach((c, i) => {
      const l = long * c;
      const to: P3 = [
        at[0] + Math.sin(fan) * l * Math.cos(bend),
        at[1] + Math.cos(fan) * Math.cos(bend) * l,
        at[2] + Math.sin(bend) * l,
      ];
      parts.push([rod(at, to, r * (1 - 0.09 * i), r * (0.9 - 0.09 * i)), i ? 0.002 : 0.009]);
      if (i === 2) {
        tips.push(to);
        dips.push(at);
      }
      at = to;
      bend += 0.3 + 0.04 * i;
    });
  });
  const thumb: P3[] = [
    [0.022, 0.018, 0.006],
    [0.044, 0.045, 0.016],
    [0.053, 0.074, 0.026],
    [0.0535, 0.096, 0.036],
  ];
  for (let i = 0; i < 3; i++)
    parts.push([
      rod(thumb[i], thumb[i + 1], [0.0125, 0.0095, 0.0088][i], [0.0095, 0.0088, 0.0072][i]),
      i ? 0.002 : 0.014,
    ]);
  tips.push(thumb[3]);
  dips.push(thumb[2]);
  const solid = body(parts);
  // Long nails, painted dark.
  const nails = tips.map((t, i): Solid => {
    const d = V(...t)
      .sub(V(...dips[i]))
      .normalize();
    const back = V(0, 0, -1).addScaledVector(d, d.z).normalize();
    const from = V(...t)
      .addScaledVector(d, -0.002)
      .addScaledVector(back, 0.0042);
    const to = V(...t)
      .addScaledVector(d, 0.0125)
      .addScaledVector(back, 0.0018);
    return rod(from.toArray() as P3, to.toArray() as P3, 0.0036, 0.0016);
  });
  const nail: Solid = (x, y, z) => Math.min(...nails.map((n) => n(x, y, z)));
  const whole: Solid = (x0, y, z) => {
    const x = x0 * side;
    // Tendons over the back of the hand, and creases at the knuckles.
    const sinew = z < 0 && y > 0.02 && y < 0.085 ? 0.0005 * Math.sin(x * 370 + 1.5) : 0;
    return Math.min(solid(x, y, z) - sinew, nail(x, y, z));
  };
  const [base, rose, shade, polish] = [SKIN.base, SKIN.rose, SKIN.shade, '#4a0d16'].map(C);
  return skinOf(
    whole,
    [-0.066, -0.036, -0.022],
    [0.066, 0.19, 0.1],
    p.cell(0.0025, 1.5),
    (x0, y, z) => {
      const x = x0 * side;
      if (nail(x, y, z) < 0.0006) return polish.clone();
      const c = base.clone().multiplyScalar(0.92 + 0.12 * uneven(Math.floor(x * 500), y * 500));
      c.lerp(rose, 0.3 * smooth(0.05, 0.16, y));
      return c.lerp(shade, z < 0 ? 0.25 : 0.05);
    },
  );
}

export interface Hands {
  /** Left and right, each with its own wrist to turn about. */
  tips: [THREE.Group, THREE.Group];
}

export function tellerBody(p: Stuff, to: THREE.Object3D): Hands {
  const [base, rose] = [SKIN.base, SKIN.rose].map(C);
  // Neck, throat and the bare forearms.
  const bare: Solid = (x0, y, z) => {
    const x = Math.abs(x0);
    const bones = body([
      [trunk, 0],
      [neck, 0.045],
      [rod([0.012, 1.034, 0.026], [0.115, 1.052, -0.006], 0.0075), 0.014],
      [rod([0.012, 1.03, 0.026], [0.032, 1.16, -0.005], 0.0055), 0.016],
    ])(x, y, z);
    return Math.min(Math.max(bones, 0.9 - y), forearm(x, y, z));
  };
  const bareSkin = skinOf(
    bare,
    [-0.32, 0.74, -0.14],
    [0.32, 1.2, 0.42],
    p.cell(0.0075),
    (x, y, z) => base.clone().lerp(rose, 0.18 + 0.14 * Math.sin(x * 40) * Math.sin(y * 30 + z * 9)),
  );
  mesh(bareSkin, p.skin, to);

  const blouse: Solid = (x, y, z) => {
    const d = dressed(x, y, z);
    const crinkle = 0.0022 * Math.sin(x * 190 + 3 * Math.sin(y * 21)) * smooth(0.99, 0.85, y);
    return Math.max(d - 0.007 - crinkle, -neckline(x, y, z), -cuff(Math.abs(x), y, z), 0.5 - y);
  };
  mesh(
    asCloth(
      skinOf(blouse, [-0.36, 0.49, -0.17], [0.36, 1.08, 0.42], p.cell(0.0105)),
      'blouse',
      '#8d7758',
      (q) =>
        cuff(Math.abs(q.x), q.y, q.z) < 0.1 && q.z > 0.15
          ? [(q.y + q.x) * 0.7, cuff(Math.abs(q.x), q.y, q.z)]
          : [q.x, neckline(q.x, q.y, q.z)],
    ),
    p.cloth,
    to,
  );
  mesh(
    asCloth(
      skinOf(shawl, [-0.37, 0.66, -0.22], [0.37, 1.09, 0.28], p.cell(0.009)),
      'shawl',
      DYE.wine,
    ),
    p.cloth,
    to,
  );
  fringe(p, to);
  skirt(p, to);

  const tips = ([1, -1] as const).map((s) => {
    const g = new THREE.Group();
    g.position.set(s * WRIST[0], WRIST[1], WRIST[2]);
    mesh(hand(p, s === 1 ? -1 : 1), p.skin, g);
    to.add(g);
    return g;
  }) as [THREE.Group, THREE.Group];
  return { tips };
}

/** Long knotted threads all along the shawl's lower edge. */
function fringe(p: Stuff, to: THREE.Object3D) {
  const pos: number[] = [];
  const n = p.fine ? 300 : 150;
  for (let i = 0; i < n; i++) {
    const a = 0.45 + ((Math.PI * 2 - 0.9) * (i + 0.5 * uneven(i, 3))) / n;
    const [dx, dz] = [Math.sin(a), Math.cos(a)];
    // In from outside to the shawl, just over its edge.
    for (let y = 0.67; y < 0.9; y += 0.006) {
      let r = 0.42;
      let hit = false;
      for (let k = 0; k < 40 && r > 0.03; k++) {
        const d = shawl(dx * r, y, dz * r - 0.03);
        if (d < 0.0015) {
          hit = true;
          break;
        }
        r -= Math.max(0.001, d * 0.7);
      }
      if (!hit) continue;
      const long = 0.085 + 0.02 * uneven(i, 5);
      const w = p.fine ? 0.0013 : 0.0024;
      const [sx, sz] = [dz * w, -dx * w];
      let q = V(dx * (r + 0.001), y + 0.008, dz * (r + 0.001) - 0.03);
      for (let k = 0; k < 4; k++) {
        const next = q
          .clone()
          .add(V(0.003 * (uneven(i, k) - 0.5), -long / 4, 0.003 * (uneven(k, i) - 0.5)));
        // Out over the arm, never into it.
        const d = dressed(next.x, next.y, next.z);
        if (d < 0.012) next.add(V(dx, 0, dz).multiplyScalar(0.012 - d));
        pos.push(
          q.x - sx,
          q.y,
          q.z - sz,
          q.x + sx,
          q.y,
          q.z + sz,
          next.x + sx,
          next.y,
          next.z + sz,
          q.x - sx,
          q.y,
          q.z - sz,
          next.x + sx,
          next.y,
          next.z + sz,
          next.x - sx,
          next.y,
          next.z - sz,
        );
        q = next;
      }
      break;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  mesh(asCloth(g, 'plain', DYE.ochre), p.cloth, to).name = 'fringe';
}

/** Her skirt, spread over the cushion she sits on and down to the carpet. */
function skirt(p: Stuff, to: THREE.Object3D) {
  const [nu, nv] = p.fine ? [120, 26] : [64, 14];
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [a, v] = [(i / nu) * Math.PI * 2, j / nv];
      const r = 0.15 + 0.2 * smooth(0, 0.35, v) + 0.24 * v * v;
      const y = 0.56 - 0.07 * v - 0.48 * smooth(0.28, 1, v);
      const f = v * (0.03 * Math.sin(a * 13 + 2 * v) + 0.014 * Math.sin(a * 29 + 1));
      // Her knees push it out in front.
      const ahead = 1 + 0.32 * Math.max(0, Math.cos(a)) * (1 - 0.45 * v);
      pos.push(Math.sin(a) * (r + f) * 1.05, Math.max(0.012, y), Math.cos(a) * (r + f) * ahead);
      uv.push(i / nu, v);
      if (i === nu || j === nv) continue;
      const k = j * (nu + 1) + i;
      idx.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  mesh(asCloth(g, 'skirt', DYE.indigo), p.cloth, to);
}

/** What her hair may not fall into. */
export const outside: Solid = (x, y, z) =>
  Math.min(dressed(x, y, z) - 0.034, shawl(x, y, z), neck(x, y, z) - 0.004);
export { NECK };
