/**
 * The clothes of the guests of the two jazz bars (docs/specs/drive-groovy-clothes.md). Asked 2026-12-29:
 * "hippie groovy cloth for robots there", "shirts not overloaded", and one suede jacket with long
 * fringes. Four shirts, the jacket, and a sheepskin gilet, for the end of the sixties.
 *
 * They hang on the chest of Lantern's bones, like the bikers' jackets, and are cut to whichever chest is
 * already there, so no plate comes through a buttoned shirt. A new one is a line in GROOVY.
 */

import * as THREE from 'three';
import { furMaterial, furOn } from '@/components/dali/fur';
import { bent } from '@/components/mothership/bend';
import {
  Cloth,
  DEEP,
  HEAD,
  outOf,
  shoulder,
  snap,
  straight,
  wideAt,
} from '@/components/mothership/biker-jackets';
import { fringe, type Strand } from '@/components/mothership/fringe';
import {
  BODY,
  beadwork,
  corduroy,
  PLAIN_SPOT,
  type PrintKind,
  printOf,
  SLEEVE,
} from '@/components/mothership/groovy-prints';
import { ARM, type HungLimb, WAIST } from '@/components/mothership/lantern-suit';
import type { Mats } from '@/components/mothership/metals';
import { pull } from '@/components/mothership/rebel-trousers';
import {
  clamp,
  cord,
  crease,
  ease,
  mix,
  noise,
  type Point,
  sheet,
  through,
  type Wear,
} from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SIDES = [1, -1] as const;
const TURN = Math.PI * 2;
const line = <T>(n: number, at: (t: number) => T) =>
  Array.from({ length: n + 1 }, (_, i) => at(i / n));

/** `bell` opens wide over the hand, `cuff` is full and gathered at the wrist, `short` ends over the
 * elbow, `plain` runs straight to the wrist. */
type SleeveCut = 'bell' | 'cuff' | 'short' | 'plain';
interface GroovyCut {
  /** Printed cotton, or suede. */
  print?: PrintKind;
  sleeves?: SleeveCut;
  /** Buttoned up to the breastbone; the others hang open. */
  buttoned?: boolean;
  /** Long points, like the shirts of 1970. */
  collar?: boolean;
  fringes?: boolean;
  /** Sheepskin inside, that comes out at every edge. */
  fleece?: boolean;
}

export const GROOVY = {
  /** Cream daisies, far apart, on rust. */
  daisy: { print: 'daisy', sleeves: 'cuff', buttoned: true, collar: true },
  /** One indigo spiral, dyed by hand. */
  swirl: { print: 'swirl', sleeves: 'short', buttoned: true },
  /** Three stripes in a long wave round a cream shirt. */
  waves: { print: 'waves', sleeves: 'bell', buttoned: true, collar: true },
  /** Plain cotton with a stitched vine down each side. */
  vine: { print: 'vine', sleeves: 'bell', buttoned: true },
  /** The suede jacket: long fringes, one band of beads. */
  suede: { sleeves: 'plain', fringes: true, collar: true },
  /** The sheepskin gilet, over bare painted arms. */
  sheepskin: { fleece: true },
} satisfies Record<string, GroovyCut>;
export type GroovyKind = keyof typeof GROOVY;
export const groovyCut = (kind: GroovyKind): GroovyCut => GROOVY[kind];
/** Whether the forearms of the robot show under it. */
export const forearmsShow = (kind: GroovyKind) => {
  const { sleeves } = groovyCut(kind);
  return sleeves !== 'cuff' && sleeves !== 'plain';
};

/** The print gives a shirt its colour; only the light and the dark of its folds are sewn in. */
const COTTON: Wear = { base: '#f3efe8', worn: '#ffffff', deep: '#8d7b6c', folds: 0.55 };
/** Suede: brushed one way here and the other way there, so it is never one flat colour. */
const suede = (base: string, worn: string, deep: string) => {
  const [a, b, c] = [base, worn, deep].map((hex) => new THREE.Color(hex));
  const tone = new THREE.Color();
  return {
    base,
    worn,
    deep,
    folds: 0.8,
    dye: (u: number, v: number) => {
      const nap = 0.7 * noise(u * 9, v * 11, 2) + 0.5 * noise(u * 31, v * 37, 6);
      tone.copy(a).lerp(nap > 0 ? b : c, 0.42 * Math.abs(nap));
      return `#${tone.getHexString()}`;
    },
  } satisfies Wear;
};
const SUEDE = suede('#7c5636', '#b58c62', '#3c2415');
const TAN = suede('#8d7150', '#c0a27a', '#4c3823');
const WOOD = '#5b3a22';

/** Without the picture of a scratched hide it is brighter: this takes that back. */
const SUN = 0.8;
/** The stuffs with the soft one brushed: suede takes the light flat. */
function suedeMats(mats: Mats): Mats {
  const soft = (mats.soft as THREE.MeshStandardMaterial).clone();
  soft.map = null;
  soft.color.setScalar(SUN);
  soft.roughness = 1;
  soft.bumpScale = 0.5;
  soft.envMapIntensity = 0.55;
  return { ...mats, soft };
}

/** The stuffs with the soft one in printed cotton. */
function cottonMats(mats: Mats, kind: PrintKind, sleeve: boolean, fine: boolean): Mats {
  const soft = (mats.weave as THREE.MeshStandardMaterial).clone();
  soft.map = printOf(kind, sleeve, fine);
  if (soft.bumpMap) {
    // The yarn is far finer than the picture is large.
    const { wide, high } = sleeve ? SLEEVE : BODY;
    soft.bumpMap = soft.bumpMap.clone();
    soft.bumpMap.repeat.set(Math.round(wide / 0.1), Math.round(high / 0.1));
    soft.bumpMap.needsUpdate = true;
  }
  soft.bumpScale = 0.45;
  soft.roughness = 0.9;
  return { ...mats, soft };
}

/** The stuffs with trousers of corduroy. */
export function corduroyMats(mats: Mats): Mats {
  const weave = (mats.weave as THREE.MeshStandardMaterial).clone();
  weave.map = corduroy();
  weave.bumpMap = corduroy();
  weave.bumpScale = 1.4;
  return { ...mats, weave };
}

const BINS = { a: 30, y: 36, from: -0.2, to: 0.6 };
/**
 * How far the chest that is already there comes out, by the angle round it and the height: measured once
 * over all its plates, so the cloth lies over them.
 */
export function measure(chest: THREE.Object3D) {
  const { a: na, y: ny, from, to } = BINS;
  const far = new Float32Array((na + 1) * (ny + 1));
  chest.updateWorldMatrix(true, true);
  const back = chest.matrixWorld.clone().invert();
  const m = new THREE.Matrix4();
  const [a, b, c, p] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  chest.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    m.multiplyMatrices(back, o.matrixWorld);
    const at = o.geometry.attributes.position;
    const index = o.geometry.index;
    const n = index ? index.count : at.count;
    for (let i = 0; i < n; i += 3) {
      [a, b, c].forEach((q, k) => {
        q.fromBufferAttribute(at, index ? index.getX(i + k) : i + k).applyMatrix4(m);
      });
      // A large flat plate has no points in its middle: walk over it.
      const steps = Math.min(
        24,
        Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), 1e-6) / 0.02),
      );
      for (let u = 0; u <= steps; u++)
        for (let v = 0; v <= steps - u; v++) {
          p.copy(a).multiplyScalar((steps - u - v) / steps);
          p.addScaledVector(b, u / steps).addScaledVector(c, v / steps);
          const j = Math.round(((p.y - from) / (to - from)) * ny);
          if (j < 0 || j > ny) continue;
          const i0 = Math.round((Math.atan2(Math.abs(p.x), p.z / DEEP) / Math.PI) * na);
          const k = j * (na + 1) + i0;
          far[k] = Math.max(far[k], Math.hypot(p.x, p.z / DEEP));
        }
    }
  });
  const near = (f: Float32Array, how: (all: number[]) => number) => {
    const out = new Float32Array(f.length);
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= na; i++) {
        const all: number[] = [];
        for (let dj = -1; dj <= 1; dj++)
          for (let di = -1; di <= 1; di++)
            // Round the front and the back it goes on as it came.
            all.push(f[clamp(j + dj, 0, ny) * (na + 1) + (na - Math.abs(na - Math.abs(i + di)))]);
        out[j * (na + 1) + i] = how(all);
      }
    return out;
  };
  const most = near(far, (all) => Math.max(...all));
  const mean = (all: number[]) => all.reduce((s, x) => s + x, 0) / all.length;
  const soft = near(near(most, mean), mean);
  return (angle: number, y: number) => {
    const i = clamp((Math.abs(angle) / Math.PI) * na, 0, na - 1e-4);
    const j = clamp(((y - from) / (to - from)) * ny, 0, ny - 1e-4);
    const [i0, j0] = [Math.floor(i), Math.floor(j)];
    const at = (di: number, dj: number) => soft[(j0 + dj) * (na + 1) + i0 + di];
    return mix(mix(at(0, 0), at(1, 0), i - i0), mix(at(0, 1), at(1, 1), i - i0), j - j0);
  };
}

/** How a shirt falls under the arms: closer than a jacket at the waist, then out over the belt. */
const under = through([
  [0.286, 0.4],
  [0.262, 0.27],
  [0.238, 0.14],
  [0.23, 0.04],
  [0.242, -0.06],
  [0.258, -0.2],
]);
const fallAt = (y: number) => {
  if (y > 0.38) return wideAt(y);
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 14; i++) {
    const m = (lo + hi) / 2;
    if (under(m).y > y) lo = m;
    else hi = m;
  }
  return mix(under(lo).x, wideAt(Math.max(y, 0)), ease(y, 0.3, 0.38));
};

/** The hole for a bare arm: its middle, half its height, and half its width (radians). */
const HOLE = { y: 0.412, high: 0.165, wide: 0.6 };
const holeAt = (y: number) => {
  const t = (y - HOLE.y) / HOLE.high;
  return Math.abs(t) < 1 ? HOLE.wide * Math.sqrt(1 - t * t) : 0;
};
/** Where a shirt is open to (m over the waist). */
const VEE = 0.235;

type Fit = ReturnType<typeof measure>;

/** Everything of one, laid out: where its surface is and where it ends. */
function pattern(cut: GroovyCut, around: Fit) {
  const thick = cut.print ? 0.009 : 0.013;
  /** `a` round it from the middle of the front, on one side. */
  const on = (side: number, a: number, y: number, off = 0) => {
    const hold = Math.min(around(a, y) + thick, fallAt(y) + 0.09) * (y < 0.54 ? 1 : 0);
    const w =
      Math.max(fallAt(y), hold) +
      off +
      // Room behind for a leg that is left back in a step.
      0.032 * ease(y, 0.06, -0.08) * ease(Math.cos(a), 0.1, -0.7) +
      0.009 * crease(a * 1.7, y * 6, side + 2) * ease(y, 0.5, 0.36) +
      0.006 * Math.sin(a * 8 + side) * ease(y, 0.1, -0.12);
    return V(side * Math.sin(a) * w, y, Math.cos(a) * w * DEEP);
  };
  /** The front edge, round from the middle: past it where one side is buttoned over the other. */
  const edge = (side: number, y: number) => {
    const open = cut.buttoned
      ? mix(-0.014 * side, 0.128, ease(y, VEE, 0.6) ** 0.8)
      : mix(0.125, 0.16, ease(y, 0.6, 0.05));
    return Math.asin(clamp(open / Math.max(0.16, fallAt(y)), -1, 1));
  };
  /** A shirt has tails, a jacket hangs level. */
  const hem = (a: number) =>
    cut.print ? mix(-0.125, -0.185, Math.cos(a) ** 2) : cut.fleece ? -0.2 : -0.13;
  /** How far in front its surface is, x from the middle. */
  const depth = (x: number, y: number) => {
    let a = 0;
    for (let i = 0; i < 5; i++) {
      const w = Math.hypot(on(1, a, y).x, on(1, a, y).z / DEEP);
      a = Math.asin(clamp(Math.abs(x) / w, 0, 1));
    }
    return on(Math.sign(x) || 1, a, y).z;
  };
  return { on, edge, hem, depth };
}
type Pattern = ReturnType<typeof pattern>;

/** Hangs cloth on the chest, and what is under the belt on the thighs too. */
function hung(
  top: THREE.Group,
  legs: [HungLimb, HungLimb],
  g: THREE.BufferGeometry,
  mat: THREE.Material,
  name: string,
) {
  // It is bound to the legs as they stand now.
  for (const leg of legs) leg.group.updateWorldMatrix(true, false);
  return bent(
    top,
    g,
    mat,
    [top, legs[0].group, legs[1].group],
    ({ x, y }) => {
      // As much as the trousers a little further down: a hem gives way before the thigh is there.
      const [thigh, shin, other] = pull(x, y + WAIST - 0.09);
      const leg = x > 0 ? 1 : 2;
      return [
        [0, 1 - thigh - shin - other],
        [leg, thigh + shin],
        [3 - leg, other],
      ];
    },
    name,
  );
}

/** Lays the print on a sheet, by where each point of it is on the cloth (m). */
function lay(
  g: THREE.BufferGeometry,
  [nu, nv]: Point,
  sleeve: boolean,
  at: (u: number, v: number) => Point,
) {
  const { wide, high, low } = sleeve ? SLEEVE : BODY;
  const uv = g.attributes.uv;
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [x, y] = at(i / nu, j / nv);
      uv.setXY(j * (nu + 1) + i, x / wide + 0.5, (y - low) / high);
    }
  return g;
}
/** Metres of print to a radian round the body: its back meets at the end of the picture. */
const ROUND = BODY.wide / TURN;

/** A sheet of whatever it is made of. */
function cloth(
  p: Cloth,
  cut: GroovyCut,
  wear: Wear,
  at: (u: number, v: number) => THREE.Vector3,
  [nu, nv]: Point,
  print: (u: number, v: number) => Point,
) {
  const n: Point = [p.n(nu), p.n(nv)];
  const g = sheet(at, n, wear);
  p.add('soft', cut.print ? lay(g, n, false, print) : g);
}

const wearOf = (cut: GroovyCut) => (cut.print ? COTTON : cut.fleece ? TAN : SUEDE);
/** What its seams and edges are sewn in; on a print they take its colour. */
function trim(p: Cloth, cut: GroovyCut, pts: THREE.Vector3[], r: number, closed = false) {
  const g = cord(pts, r, closed, p.fine ? 6 : 3, 1);
  if (!cut.print) return p.add('soft', g, wearOf(cut).base);
  const [at, uv] = [g.attributes.position, g.attributes.uv];
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    uv.setXY(i, (Math.atan2(x, z / DEEP) * ROUND) / BODY.wide + 0.5, (y - BODY.low) / BODY.high);
  }
  return p.add('soft', g, '#cfc4b6');
}

function body(p: Cloth, cut: GroovyCut, { on, edge, hem }: Pattern) {
  const wear = wearOf(cut);
  const open = !cut.sleeves;
  for (const side of SIDES) {
    // One side of a buttoned front lies over the other.
    const lap = (a: number, y: number) =>
      cut.buttoned && side < 0 ? 0.0045 * ease(a, 0.2, 0.06) * ease(y, 0.4, 0.2) : 0;
    const y = (a: number, v: number) => mix(0.606, hem(a), v ** 0.9);
    const half = (from: (y: number) => number, to: (y: number) => number, nu: number) => {
      const spot = (u: number, v: number): Point => {
        // The hem is level with the angle, so the height is found first by the middle of the sheet.
        const guess = y(mix(from(0), to(0), u), v);
        return [mix(from(guess), to(guess), u), guess];
      };
      cloth(
        p,
        cut,
        wear,
        (u, v) => {
          const [a, h] = spot(u, v);
          return on(side, a, h, lap(a, h));
        },
        [nu, 60],
        (u, v) => {
          const [a, h] = spot(u, v);
          return [side * a * ROUND, h];
        },
      );
    };
    const w = (h: number) => (open ? holeAt(h) : 0);
    half(
      (h) => edge(side, h),
      (h) => Math.PI / 2 - w(h),
      22,
    );
    half(
      (h) => Math.PI / 2 + w(h),
      () => Math.PI + 0.005,
      24,
    );
    const front = line(p.n(40), (t) => {
      const h = mix(0.585, hem(0), t);
      const a = edge(side, h);
      return on(side, a, h, lap(a, h) + 0.001);
    });
    trim(p, cut, front, cut.print ? 0.003 : 0.005);
    trim(
      p,
      cut,
      line(p.n(44), (t) => {
        const a = mix(edge(side, hem(0)), Math.PI, t);
        return on(side, a, hem(a), lap(a, hem(a)));
      }),
      cut.print ? 0.003 : 0.005,
    );

    // The shoulder, one straight line from the neck to the arm. Its print goes on over the top.
    const pad = shoulder(side, !open);
    cloth(
      p,
      cut,
      wear,
      (u, v) => pad(u, v, cut.print ? -0.003 : 0),
      [20, 30],
      (u, v) => {
        const q = pad(u, v);
        const a = Math.atan2(Math.abs(q.x), q.z / DEEP);
        // A whole-body print is met where it is; flowers go on by the metre.
        return cut.print === 'daisy'
          ? [side * (0.12 + 0.28 * u), 0.45 + 0.42 * v]
          : [side * a * ROUND, Math.min(q.y, 0.6)];
      },
    );
    trim(
      p,
      cut,
      line(p.n(30), (t) => pad(1, t, cut.print ? -0.002 : 0.001)),
      cut.print ? 0.0022 : 0.004,
    );
  }
  if (cut.buttoned)
    for (let i = 0; i < 4; i++) {
      const h = 0.195 - i * 0.092;
      snap(p, on(1, 0, h, 0.0065), 0.0085, WOOD);
    }
}

/** A band round the neck, and with a `collar` two long points that lie on the chest. */
function neck(p: Cloth, cut: GroovyCut, { depth }: Pattern) {
  const wear = wearOf(cut);
  const OPEN = 0.62;
  const ring = (s: number, r: number, y: number) => {
    const a = Math.PI + s * (Math.PI - OPEN);
    return V(Math.sin(a) * r, y, Math.cos(a) * r * 0.92);
  };
  // Of the flowers it has none.
  const plain = (u: number): Point =>
    cut.print === 'daisy' ? [PLAIN_SPOT[0], PLAIN_SPOT[1]] : [0.45 * Math.sign(u - 0.5), 0.6];
  const fold = (s: number) => ring(s, 0.134, mix(0.668, 0.636, Math.abs(s) ** 2));
  if (!cut.collar) {
    const band = (u: number, v: number) => {
      const s = u * 2 - 1;
      const top = ring(s, 0.132, mix(0.632, 0.612, Math.abs(s) ** 2));
      return ring(s, 0.15, 0.578)
        .lerp(top, v)
        .addScaledVector(ring(s, 1, 0), 0.004 * Math.sin(v * Math.PI));
    };
    cloth(p, cut, wear, band, [48, 6], plain);
    trim(
      p,
      cut,
      line(48, (t) => band(t, 1)),
      0.0042,
    );
    return;
  }
  // Straight cuts, from the back of the neck out to the point.
  const [x, y, z] = [
    straight([
      [0, 0],
      [0.3, 0.15],
      [0.56, 0.202],
      [0.8, 0.198],
      [1, 0.168],
    ]),
    straight([
      [0, 0.594],
      [0.3, 0.606],
      [0.56, 0.614],
      [0.8, 0.56],
      [1, 0.418],
    ]),
    straight([
      [0, -0.182],
      [0.3, -0.13],
      [0.56, 0.006],
      [0.8, 0.14],
      [1, 0.246],
    ]),
  ];
  const leaf = (u: number, v: number, off = 0) => {
    const s = u * 2 - 1;
    const k = Math.abs(s);
    const q = fold(s).lerp(V(-Math.sign(s) * x(k), y(k), z(k)), v);
    q.add(V(q.x, 0.12, q.z).setLength(off + 0.007 * Math.sin(v * Math.PI)));
    if (q.z > 0) q.setZ(mix(q.z, Math.max(q.z, depth(q.x, q.y) + 0.011 + off), ease(v, 0, 0.35)));
    return q;
  };
  cloth(
    p,
    cut,
    wear,
    (u, v) => ring(u * 2 - 1, 0.12, 0.58).lerp(fold(u * 2 - 1), v),
    [48, 5],
    plain,
  );
  cloth(p, cut, { ...wear, edges: [0.02, 0.05, 0.06] }, leaf, [70, 12], plain);
  const rim = [
    ...line(8, (t) => leaf(0, t)),
    ...line(70, (t) => leaf(t, 1)).slice(1),
    ...line(8, (t) => leaf(1, 1 - t)).slice(1),
  ];
  trim(
    p,
    cut,
    line(48, (t) => fold(t * 2 - 1)),
    0.0045,
  );
  for (let i = 1; i < rim.length; i++) trim(p, cut, [rim[i - 1], rim[i]], 0.0032);
}

/** How wide each sleeve is under the elbow, from the hand up. */
const LOWER: Record<Exclude<SleeveCut, 'short'>, Point[]> = {
  bell: [
    [0.136, -0.262],
    [0.142, -0.272],
    [0.124, -0.21],
    [0.096, -0.12],
    [0.082, -0.04],
    [0.077, 0.025],
    [0.03, 0.065],
  ],
  cuff: [
    [0.05, -0.29],
    [0.057, -0.293],
    [0.058, -0.282],
    [0.057, -0.215],
    [0.075, -0.203],
    [0.099, -0.17],
    [0.093, -0.08],
    [0.08, 0.02],
    [0.03, 0.065],
  ],
  plain: [
    [0.052, -0.284],
    [0.064, -0.288],
    [0.066, -0.27],
    [0.068, -0.17],
    [0.077, -0.06],
    [0.076, 0.02],
    [0.03, 0.062],
  ],
};

function sewSleeve(arm: HungLimb, side: 1 | -1, mats: Mats, cut: GroovyCut, fine: boolean) {
  const kind = cut.sleeves as SleeveCut;
  const wear = wearOf(cut);
  const folds = (a: number, y: number) =>
    0.01 * crease(Math.sin(a) * 1.2 + side * 5, y * 15, Math.cos(a) * 1.2) +
    0.004 * noise(Math.sin(a) * 1.5, y * 9 + side * 4, Math.cos(a) * 1.5);
  const cap = through([
    ...(kind === 'short'
      ? ([
          [0.112, -0.222],
          [0.117, -0.226],
          [0.108, -0.16],
        ] as Point[])
      : ([
          [0.058, -ARM[0] - 0.02],
          [0.074, -ARM[0] + 0.025],
          [0.085, -0.2],
        ] as Point[])),
    [0.094, -0.1],
    [HEAD, -0.03],
    ...line(4, (t): Point => {
      const a = mix(0.25, Math.PI / 2 - 0.02, t);
      return [Math.cos(a) * HEAD, Math.sin(a) * HEAD];
    }),
  ]);
  /** On the outside of the arm the print begins. */
  const turned = (side * Math.PI) / 2;
  const tube =
    (of: ReturnType<typeof through>, still: (y: number) => number, flat: (y: number) => number) =>
    (u: number, v: number, off = 0) => {
      const a = turned + (u - 0.5) * TURN;
      const { x, y } = of(v);
      const w = x + folds(a, y) * still(y) + off;
      return V(Math.sin(a) * w * flat(y), y, Math.cos(a) * w);
    };
  const sew = (
    on: THREE.Object3D,
    at: (u: number, v: number) => THREE.Vector3,
    [nu, nv]: Point,
    drop: number,
    more?: (p: Cloth) => void,
  ) => {
    const p = new Cloth(fine);
    const n: Point = [p.n(nu), p.n(nv)];
    const g = sheet(at, n, wear, true);
    if (cut.print) lay(g, n, true, (u, v) => [(u - 0.5) * SLEEVE.wide, at(u, v).y - drop]);
    p.add('soft', g);
    more?.(p);
    p.into(on, mats, 'sleeve');
  };
  const upper = tube(
    cap,
    (y) => ease(y, 0.02, -0.09),
    () => 1,
  );
  sew(arm.group, upper, [36, 34], 0);
  if (kind === 'short') return;
  const fore = through(LOWER[kind]);
  const lower = tube(
    fore,
    (y) => (kind === 'plain' ? ease(y, -0.27, -0.2) : ease(y, -0.21, -0.15)),
    // A bell hangs flat at the side of the body.
    (y) => (kind === 'bell' ? mix(1, 0.78, ease(y, -0.1, -0.26)) : 1),
  );
  const full = (u: number, v: number) => {
    const q = lower(u, v);
    const a = turned + (u - 0.5) * TURN;
    // Folds that open into the bell, or are gathered into the cuff.
    const deep =
      kind === 'bell'
        ? 0.009 * ease(q.y, -0.08, -0.26)
        : kind === 'cuff'
          ? 0.006 * ease(q.y, -0.09, -0.19) * ease(q.y, -0.212, -0.2)
          : 0;
    const k = 1 + (deep * Math.sin(a * (kind === 'bell' ? 7 : 15) + side)) / 0.09;
    return V(q.x * k, q.y, q.z * k);
  };
  sew(arm.low, full, [48, 40], ARM[0], (p) => {
    if (kind !== 'cuff') return;
    for (const v of [0.27, 0.36]) {
      const q = lower(0.62, v, 0.003);
      snap(p, q, 0.0065, WOOD);
    }
  });

  if (!cut.fringes) return;
  // One line of long strands down the back of the arm, from the shoulder to the wrist.
  const back = 0.5 + side * 0.035;
  const seam = (
    at: (u: number, v: number, off?: number) => THREE.Vector3,
    from: number,
    to: number,
    n: number,
  ) =>
    line(n, (t): Strand => {
      const v = mix(from, to, t);
      const root = at(back, v, 0.001);
      return {
        root,
        out: V(root.x, 0, root.z),
        stand: 0.55,
        long: 0.23 + 0.04 * noise(t * 60, side * 3, 1),
      };
    });
  const env = (mats.soft as THREE.MeshStandardMaterial).envMap;
  fringe(arm.group, seam(upper, 0.72, 0.2, 60), SUEDE.base, env, fine);
  fringe(arm.low, seam(lower, 0.8, 0.12, 56), SUEDE.base, env, fine);
}

/** Across the chest and the back of the suede jacket: a band of beads, and fringes hanging from it. */
function yoke(top: THREE.Group, mats: Mats, { on, edge }: Pattern, fine: boolean) {
  const env = (mats.soft as THREE.MeshStandardMaterial).envMap;
  const p = new Cloth(fine);
  const strands: Strand[] = [];
  const HIGH = 0.026;
  /** Lower in the middle of the back, where it comes to a point. */
  const level = (a: number) => (a < Math.PI / 2 ? 0.385 : 0.4 - 0.075 * ease(a, 2.1, Math.PI));
  for (const side of SIDES)
    for (const [from, to] of [
      [edge(side, 0.385) + 0.03, 1.02],
      [Math.PI - 1.02, Math.PI],
    ]) {
      const at = (u: number, v: number) => {
        const a = mix(from, to, u);
        return on(side, a, level(a) + (v - 0.5) * HIGH, 0.0055);
      };
      const n: Point = [p.n(36), 3];
      const g = sheet(at, n, { base: '#ffffff' });
      const long = line(24, (t) => at(t, 0.5)).reduce(
        (s, q, i, all) => s + (i ? q.distanceTo(all[i - 1]) : 0),
        0,
      );
      // A bead is as high as it is wide.
      const uv = g.attributes.uv;
      for (let j = 0; j <= n[1]; j++)
        for (let i = 0; i <= n[0]; i++)
          uv.setXY(j * (n[0] + 1) + i, ((i / n[0]) * long) / (HIGH * 2), j / n[1]);
      p.add('weave', g);
      const many = Math.round(long / 0.0062);
      for (let i = 0; i <= many; i++) {
        const q = at(i / many, 0);
        strands.push({
          root: q,
          out: outOf(q).multiplyScalar(1),
          long: 0.125 + 0.03 * noise(i * 1.3, side * 7, from),
        });
      }
    }
  const weave = (mats.weave as THREE.MeshStandardMaterial).clone();
  weave.map = beadwork();
  weave.bumpMap = beadwork();
  weave.bumpScale = 1;
  weave.roughness = 0.45;
  p.into(top, { ...mats, weave }, 'beads');
  fringe(top, strands, SUEDE.base, env, fine);
}

const WOOL = ['#8a6c49', '#d0ba92', '#ecdfc2'].map((c) => new THREE.Color(c));

/** Long wool at every edge of the gilet: down the front, round the hem, the arms and the neck. */
function fleece(
  top: THREE.Group,
  legs: [HungLimb, HungLimb],
  mats: Mats,
  { on, edge, hem }: Pattern,
  fine: boolean,
) {
  const rolls = new Cloth(fine);
  const roll = (pts: THREE.Vector3[], r: number, closed = false) =>
    rolls.add('weave', cord(pts, r, closed, 8, 1), '#b89c70');
  for (const side of SIDES) {
    roll(
      line(40, (t) => {
        const h = mix(0.585, hem(0), t);
        return on(side, edge(side, h), h, 0.006);
      }),
      0.024,
    );
    roll(
      line(40, (t) => on(side, mix(edge(side, hem(0)), Math.PI, t), hem(0), 0.004)),
      0.024,
    );
    roll(
      line(40, (t) => {
        const th = t * TURN;
        const a = Math.PI / 2 + HOLE.wide * Math.sin(th);
        return on(side, a, HOLE.y + HOLE.high * Math.cos(th), 0.002);
      }).slice(0, -1),
      0.013,
      true,
    );
  }
  roll(
    line(40, (t) => {
      const a = Math.PI + (t * 2 - 1) * (Math.PI - 0.62);
      return V(Math.sin(a) * 0.15, 0.61 + 0.02 * Math.max(0, -Math.cos(a)), Math.cos(a) * 0.138);
    }),
    0.029,
  );
  const skin = rolls.whole('weave');
  const tone = new THREE.Color();
  const curl = (x: number, y: number, z: number) => noise(x * 42, y * 42, z * 42);
  const wool = furOn(
    skin,
    {
      count: 18000,
      long: (_, r) => 0.016 + 0.014 * r,
      tint: (q, u, r) =>
        tone
          .copy(WOOL[0])
          .lerp(WOOL[1], ease(u, 0, 0.55))
          .lerp(WOOL[2], ease(u, 0.45, 1) * (0.35 + 0.65 * r))
          .multiplyScalar(0.88 + 0.2 * noise(q.x * 40, q.y * 40, q.z * 40)),
      lay: (q) => V(curl(q.x, q.y, q.z), -0.5 + curl(q.y, q.z, q.x + 4), curl(q.z, q.x, q.y + 9)),
      wide: 0.003,
      lift: 0.9,
      seed: 41,
    },
    fine,
  );
  const env = (mats.soft as THREE.MeshStandardMaterial).envMap;
  hung(top, legs, wool, furMaterial(env), 'fleece hair');
  hung(top, legs, skin, mats.weave, 'fleece weave');
}

/** Puts one on, over the chest that is already there. */
export function groovyClothes(
  top: THREE.Group,
  arms: [HungLimb, HungLimb],
  legs: [HungLimb, HungLimb],
  mats: Mats,
  kind: GroovyKind,
  fine = true,
) {
  const cut = groovyCut(kind);
  const made = pattern(cut, measure(top));
  const mine = cut.print ? cottonMats(mats, cut.print, false, fine) : suedeMats(mats);
  const p = new Cloth(fine);
  body(p, cut, made);
  if (!cut.fleece) neck(p, cut, made);
  // Its tails go with the thighs, as the trousers under them do, so no leg comes through.
  hung(top, legs, p.whole('soft'), mine.soft, 'groovy soft');
  p.into(top, mine, 'groovy');
  if (cut.fringes) yoke(top, mine, made, fine);
  if (cut.fleece) fleece(top, legs, mine, made, fine);
  if (!cut.sleeves) return;
  const long = cut.print ? cottonMats(mats, cut.print, true, fine) : mine;
  SIDES.forEach((side, i) => {
    sewSleeve(arms[i], side, long, cut, fine);
  });
}
