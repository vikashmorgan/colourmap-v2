/**
 * The praying robots (docs/specs/drive-towns.md, "The monks"). Asked 2026-12-27 with a picture of a
 * metal figure with folded hands and cloth over one shoulder: "a robot like this somewhere with an
 * orange robe, meditating and praying. It doesn't need to have too much of a perfect face features."
 *
 * On the bones of the Rebels' robots, sitting with crossed legs: one shoulder and arm bare metal, the
 * rest under an orange robe. The robe is laid over the body as it sits, so it falls where cloth would.
 * +z is the way they face; 0 is the ground.
 */

import * as THREE from 'three';
import { egg, rod, type Solid, smooth, body as solid, V } from '@/components/dali/solids';
import { bones, type Dressed } from '@/components/mothership/cowboy';
import { ARM, reach, SHOULDER } from '@/components/mothership/lantern-suit';
import { robotArm } from '@/components/mothership/rebel-body';
import { frameHand, shellForearm } from '@/components/mothership/rebel-hands';
import { LOOKS, rebelPlate } from '@/components/mothership/rebel-robot';
import {
  clamp,
  cord,
  mix,
  noise,
  Piece,
  sheet,
  stuffs,
  type Wear,
} from '@/components/mothership/tailor';
import { mesh } from '@/components/pirates/paint';
import { finish } from '@/components/robots/head';
import { beside, hang, shop, type Tone, turned } from '@/components/robots/kit';
import { NECKS } from '@/components/robots/necks';
import { type Skull, skullSkin } from '@/components/robots/skulls';
import type { Prayer, Robe } from '@/lib/art/monks';

/** Three oranges, each faded by the sun on its ridges. */
export const ROBES: Record<Robe, Wear> = {
  saffron: { base: '#dc7a1c', worn: '#f4b05a', deep: '#74330c' },
  rust: { base: '#c45c18', worn: '#e8954c', deep: '#61270c' },
  amber: { base: '#e2932c', worn: '#f8c572', deep: '#824512' },
};

const METAL: Tone = {
  plate: '#8d7c6a',
  second: '#5f4d3f',
  dark: '#2b211b',
  trim: '#a9743f',
  pad: '#3a2b21',
  light: null,
  painted: false,
};

export interface MonkView {
  group: THREE.Group;
  /** They breathe, and whoever prays bows now and then; `late` keeps them out of step. */
  update(t: number, late?: number): void;
  dispose(): void;
}

/** As tall as the Rebels' robots beside them (rebels.ts). */
const TALL = 1.2;
/** How high the hips are over the ground. */
const SEAT = 0.17;
const TURN = Math.PI * 2;

/* ── The head ─────────────────────────────────────────────── */

const groove = (d: number, g: number, deep = 0.0036) => {
  const k = clamp(1 - Math.abs(g) / 0.0032);
  return d + deep * k * k;
};
/** A smooth bald head with no more face than it needs: a brow, a nose, two closed eyes. */
const CALM: Skull = {
  whole: solid([
    [egg([0, 0.036, -0.014], [0.08, 0.094, 0.098]), 0],
    [egg([0, -0.04, 0.022], [0.056, 0.072, 0.062]), 0.05],
    [rod([-0.03, 0.03, 0.07], [0.03, 0.03, 0.07], 0.011), 0.03],
    [rod([0, 0.022, 0.082], [0, -0.022, 0.093], 0.005, 0.0085), 0.02],
    [egg([0, -0.058, 0.074], [0.02, 0.009, 0.01]), 0.014],
    [egg([0, -0.092, 0.056], [0.022, 0.016, 0.02]), 0.03],
    [egg([0.031, 0.007, 0.065], [0.016, 0.0125, 0.013]), 0.008],
    [egg([-0.031, 0.007, 0.065], [0.016, 0.0125, 0.013]), 0.008],
  ]),
  carved: (d, x, y, z) => {
    let q = groove(d, z + 0.018);
    if (z < 0) return q;
    // Eyelids that have come down, the line of the mouth, and one plate on the forehead.
    const e = Math.abs(x) - 0.031;
    if (Math.abs(e) < 0.0165) q = groove(q, y - 0.0015 - 18 * e * e, 0.005);
    if (Math.abs(x) < 0.018) q = groove(q, y + 0.0585 - 5 * x * x, 0.003);
    const plate = Math.max(Math.abs(x) - 0.024, 0.062 - y);
    return groove(q, plate, 0.0028);
  },
  second: (_x, _y, z) => smooth(-0.016, -0.02, z),
  eye: 0.008,
  size: 1,
  mouth: -0.058,
  ear: [0.004, -0.012],
};

function calmHead(env: THREE.Texture | null, fine: boolean): THREE.Group {
  const g = new THREE.Group();
  const s = { p: shop(env, fine), g, t: METAL };
  mesh(skullSkin(s, CALM, null), s.p.skin(false), g);
  // Two plain round lids for ears.
  for (const side of [-1, 1]) {
    const [y, z] = CALM.ear;
    const at = V(side * (beside(CALM.whole, side, y, z) - 0.006), y, z);
    const lid: [number, number][] = [
      [0.027, 0],
      [0.03, 0.006],
      [0.028, 0.013],
      [0.014, 0.016],
      [0, 0.016],
    ];
    turned(s, hang(g, at, V(side, 0, 0)), lid, s.p.worn(METAL.trim));
  }
  NECKS.rams(s, g);
  return finish(g).group;
}

/* ── How they sit ─────────────────────────────────────────── */

/** Turns a hand (the end of an arm) so that its fingers and its thumb point these ways, in the chest. */
function turnHand(b: Dressed, i: 0 | 1, fingers: THREE.Vector3, thumb: THREE.Vector3) {
  const y = fingers.clone().normalize().negate();
  const x = V(0, 0, 0).crossVectors(y, thumb).normalize();
  const z = V(0, 0, 0).crossVectors(x, y);
  const arm = b.arms[i];
  arm.tip.quaternion
    .copy(arm.group.quaternion)
    .multiply(arm.low.quaternion)
    .invert()
    .multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)));
}

/** Puts both arms where they stay; tells where each elbow and wrist is, in the chest. */
function fold(b: Dressed, how: Prayer) {
  return ([1, -1] as const).map((s, i) => {
    const arm = b.arms[i as 0 | 1];
    const wrist = how === 'pray' ? V(s * 0.033, 0.33, 0.3) : V(s * 0.1, s * 0.012 + 0.052, 0.27);
    reach(arm, ARM, wrist, V(s * 0.9, -1, -0.25), V(-s * 0.2, 1, 0.4));
    if (how === 'pray') turnHand(b, i as 0 | 1, V(-s * 0.11, 1, 0.12), V(0, 0.1, -1));
    else turnHand(b, i as 0 | 1, V(-s, 0.05, 0.12), V(0, 0.5, 1));
    const elbow = V(0, -ARM[0], 0).applyQuaternion(arm.group.quaternion).add(arm.group.position);
    return { elbow, wrist };
  });
}

/* ── The robe ─────────────────────────────────────────────── */

/** Folds with round backs and narrow bottoms, 0 to 1. */
const ply = (x: number) => Math.abs(Math.cos(x * Math.PI)) ** 0.7;

/** How far out a solid's skin is, coming in along a ray from `c`. */
function skinAt(f: Solid, c: THREE.Vector3, d: THREE.Vector3, far = 0.8) {
  let s = far;
  for (let i = 0; i < 60 && s > 0; i++) {
    const gap = f(c.x + d.x * s, c.y + d.y * s, c.z + d.z * s);
    if (gap < 0.0008) return s;
    s -= Math.max(0.0008, gap * 0.8);
  }
  return Math.max(s, 0);
}

/** Evens out a sheet of numbers that closes on itself across (`n` across, rows along). */
function even(rows: number[][], times: number) {
  for (let k = 0; k < times; k++) {
    const was = rows.map((r) => [...r]);
    const n = was[0].length;
    rows.forEach((r, j) => {
      for (let i = 0; i < n; i++) {
        const [up, down] = [was[Math.max(0, j - 1)], was[Math.min(was.length - 1, j + 1)]];
        r[i] =
          (was[j][i] * 2 + was[j][(i + 1) % n] + was[j][(i + n - 1) % n] + up[i] + down[i]) / 6;
      }
    });
  }
}

/** Reads a sheet of points that closes on itself across, between its corners. */
const over = (rows: THREE.Vector3[][]) => (u: number, v: number) => {
  const n = rows[0].length;
  const [x, y] = [(((u % 1) + 1) % 1) * n, clamp(v) * (rows.length - 1)];
  const [i, j] = [Math.floor(x), Math.min(rows.length - 2, Math.floor(y))];
  const row = (k: number) => rows[k][i % n].clone().lerp(rows[k][(i + 1) % n], x - i);
  return row(j).lerp(row(j + 1), y - j);
};

type Limbs = ReturnType<typeof fold>;

/** From the left shoulder down over that arm, and across the chest to under the bare one. */
function shoulderCloth(limbs: Limbs, seed: number) {
  const [{ elbow, wrist }] = limbs;
  const [sx, sy] = SHOULDER;
  const cuff = elbow.clone().lerp(wrist, 0.5);
  const wide = (y: number) =>
    y < 0.45 ? mix(0.19, 0.272, smooth(0.02, 0.36, y)) : mix(0.272, 0.075, smooth(0.49, 0.61, y));
  const torso: Solid = (x, y, z) => {
    const w = wide(clamp(y, -0.2, 0.6));
    const d = (Math.hypot(x / w, z / (w * 0.86)) - 1) * w * 0.72;
    return Math.max(d, y - 0.6);
  };
  const under = solid([
    [torso, 0],
    [rod([0.1, sy + 0.02, 0], [sx + 0.012, sy, 0], 0.075, 0.074), 0.08],
    [rod([sx + 0.012, sy - 0.01, 0], elbow.toArray(), 0.078, 0.096), 0.05],
    [rod(elbow.toArray(), cuff.toArray(), 0.096, 0.08), 0.05],
  ]);
  const c = V(0.02, 0.25, 0);
  const [n, m] = [96, 56];
  const out: number[][] = [];
  const high: number[][] = [];
  for (let j = 0; j <= m; j++) {
    out.push([]);
    high.push([]);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TURN;
      // The edge: up by the neck on the left, under the arm on the right.
      const left = 0.5 + 0.5 * Math.sin(a + (Math.cos(a) > 0 ? 0.1 : -0.1));
      const top = mix(0.22, 1.16, left ** 0.85);
      const p = mix(-1.02, top, 1 - j / m);
      const d = V(Math.cos(p) * Math.sin(a), Math.sin(p), Math.cos(p) * Math.cos(a));
      const s = skinAt(under, c, d) + 0.012;
      let r = Math.cos(p) * s;
      const y = c.y + Math.sin(p) * s;
      if (j) {
        // It hangs from what holds it up: straight down at the arm, and in to the waist at the front.
        const tuck = mix(0.75, 0.1, smooth(0.45, 0.95, left));
        r = Math.max(r, out[j - 1][i] - tuck * Math.max(0, high[j - 1][i] - y));
      }
      out[j].push(r);
      high[j].push(y);
    }
  }
  even(out, 3);
  even(high, 2);
  const rows = out.map((r, j) =>
    r.map((w, i) => {
      const a = (i / n) * TURN;
      const p = V(c.x + Math.sin(a) * w, high[j][i], c.z + Math.cos(a) * w);
      // Folds run out from the shoulder it hangs on, and grow as they go.
      const [dx, dy] = [p.x - 0.2, p.y - 0.62];
      const far = Math.hypot(dx, dy);
      const way = Math.atan2(dy, dx);
      const k = way * 4.6 + 0.8 * noise(way * 2 + seed, far * 3, Math.sign(p.z) * 3 + seed);
      const deep = 0.025 * smooth(0.05, 0.4, far);
      const fine = 0.007 * noise(k * 2.2, far * 9 + seed, 4);
      return p.add(V(Math.sin(a), 0.1, Math.cos(a)).multiplyScalar(deep * (ply(k) - 0.45) + fine));
    }),
  );
  return over(rows);
}

/** Over the crossed legs and out on the ground. */
function lapCloth(seed: number) {
  const leg = (s: number): [Solid, number][] => [
    [rod([s * 0.1, SEAT - 0.02, 0], [s * 0.44, 0.115, 0.24], 0.11, 0.092), 0.07],
    [rod([s * 0.44, 0.1, 0.24], [-s * 0.02, 0.05, 0.4], 0.085, 0.062), 0.04],
  ];
  const under = solid([
    [egg([0, SEAT, -0.02], [0.215, 0.17, 0.19]), 0],
    // The hollow of the lap, where the cloth lies in a heap.
    [egg([0, 0.1, 0.16], [0.26, 0.115, 0.17]), 0.1],
    ...leg(1),
    ...leg(-1),
  ]);
  const c = V(0, 0, 0.13);
  const [n, m] = [128, 44];
  const reachOf: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TURN;
    const d = V(Math.sin(a), 0, Math.cos(a));
    reachOf.push(Math.max(...[0.04, 0.1, 0.16].map((y) => skinAt(under, c.clone().setY(y), d))));
  }
  even([reachOf], 6);
  const high: number[][] = [];
  const at = (i: number, j: number) => {
    const a = (i / n) * TURN;
    const u = j / m;
    // Out past the knees the cloth lies on the ground in its folds.
    const spill = 0.11 + 0.05 * noise(Math.sin(a) * 2 + seed, Math.cos(a) * 2, 1);
    const r = u * (reachOf[i] + spill);
    return { a, u, r, x: c.x + Math.sin(a) * r, z: c.z + Math.cos(a) * r };
  };
  for (let j = 0; j <= m; j++) {
    high.push([]);
    for (let i = 0; i < n; i++) {
      const { x, z } = at(i, j);
      const s = skinAt(under, V(x, 0, z), V(0, 1, 0), 0.6);
      high[j].push(s > 0.002 ? s : 0);
    }
  }
  const held = high.map((r) => [...r]);
  // Pulled taut from knee to knee, and never through them.
  for (let k = 0; k < 4; k++) {
    even(high, 2);
    high.forEach((r, j) => {
      r.forEach((y, i) => {
        r[i] = Math.max(y, held[j][i] - (j > m * 0.86 ? 0.03 : 0));
      });
    });
  }
  even(high, 1);
  const rows = high.map((r, j) =>
    r.map((y, i) => {
      const { a, u, r: far, x, z } = at(i, j);
      const front = smooth(0.35, 0.95, Math.cos(a));
      // Slack rounds that hang between the knees, and folds that run out to the hem.
      const slack = ply(far * 13 + 0.5 * noise(x * 5, z * 5, seed)) * front;
      const fans = ply(a * 5.4 + 0.9 * noise(a * 2 + seed, far * 4, 2));
      const lift =
        0.034 * (slack - 0.45) * smooth(0.3, 0.5, u) * smooth(1, 0.8, u) +
        0.03 * (fans - 0.35) * smooth(0.35, 0.95, u) * (1 - 0.6 * front) +
        0.005 * noise(x * 16, z * 16, seed);
      const hem = smooth(0.97, 1, u);
      return V(x, Math.max(0.006, mix(y + 0.014 + lift, 0.004, hem)), z);
    }),
  );
  return over(rows);
}

/** How much finer than the Rebels' desert cloth their robe is woven. */
const YARN = 2.6;
const fineCloth = (g: THREE.BufferGeometry) => {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * YARN, uv.getY(i) * YARN);
  return g;
};

/** A hem: a thin roll of the same cloth along an edge. */
const hem = (at: (u: number) => THREE.Vector3, r: number) =>
  cord(
    Array.from({ length: 72 }, (_, i) => at(i / 72)),
    r,
    true,
    7,
    2,
  );

/* ── The whole monk ───────────────────────────────────────── */

export function buildMonk(
  env: THREE.Texture | null,
  { how = 'pray', robe = 'saffron', seed = 1 }: { how?: Prayer; robe?: Robe; seed?: number } = {},
  fine = true,
): MonkView {
  const mats = stuffs(env);
  const look = { ...LOOKS.swept, metal: METAL.plate, second: METAL.second, glass: false };
  const b = { ...bones(), fist: new THREE.Group(), sway: () => {} } as Dressed;
  // The robe hides the legs: there are none.
  for (const { group } of b.legs) group.removeFromParent();
  b.root.scale.setScalar(TALL);
  b.hips.position.y = SEAT;
  b.chest.add(rebelPlate('swept', mats, look));
  b.head.position.set(0, 0.8, 0.018);
  b.head.add(calmHead(env, fine));
  ([1, -1] as const).forEach((side, i) => {
    robotArm(b.arms[i], side, mats, 'bands', look, side === 1, true);
    shellForearm(b.arms[i], mats, METAL.plate, METAL.second);
    frameHand(b.arms[i], side, mats, METAL.plate, how === 'pray' ? 0.03 : 0.16);
  });
  const limbs = fold(b, how);

  const wear = ROBES[robe];
  const top = shoulderCloth(limbs, seed);
  const lap = lapCloth(seed);
  const k = fine ? 1 : 0.6;
  const cloth = new Piece();
  cloth.add('weave', fineCloth(sheet(top, [Math.round(170 * k), Math.round(80 * k)], wear, true)));
  cloth.add(
    'weave',
    hem((u) => top(u, 0), 0.0105),
    wear.base,
  );
  cloth.into(b.chest, mats, 'robe');
  const skirt = new Piece();
  skirt.add('weave', fineCloth(sheet(lap, [Math.round(190 * k), Math.round(64 * k)], wear, true)));
  skirt.into(b.root, mats, 'robe');

  const group = new THREE.Group();
  group.add(b.root);
  group.userData.monk = how;
  const update = (time: number, late = 0) => {
    const t = time + late;
    const breath = Math.sin(t * 0.9);
    // One slow bow, and up again.
    const s = (((t / 16) % 1) + 1) % 1;
    const bow = how === 'pray' ? smooth(0.3, 0.45, s) * smooth(0.75, 0.58, s) : 0;
    b.chest.rotation.x = 0.03 + 0.008 * breath + 0.2 * bow;
    b.chest.scale.setScalar(1 + 0.004 * breath);
    b.head.rotation.x = (how === 'pray' ? 0.13 : 0.2) + 0.16 * bow;
  };
  update(0);
  return {
    group,
    update,
    dispose() {
      group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
    },
  };
}
