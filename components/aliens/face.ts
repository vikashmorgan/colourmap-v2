/**
 * The faces of the blue aliens (docs/specs/drive-blue-aliens.md): a round friendly skull, wide bright
 * eyes, no nose, and a mouth that can do what it likes. Asked 2026-12-30: "just more simple and happy,
 * alive eyes", "better to have no nose", "rather few dots than too many", "a bit more fluid for the
 * mouth expressions".
 */

import * as THREE from 'three';
import {
  ball,
  carve,
  egg,
  melt,
  type P3,
  rod,
  type Solid,
  smooth,
  V,
} from '@/components/dali/solids';
import { type Clay, F, ink } from './flesh';

/** What a face is doing. */
export interface Mood {
  /** The mouth: how wide, how far its corners are up, how far open (m), how much higher one side is. */
  w: number;
  curve: number;
  open: number;
  skew: number;
  /** How far the lids are open, and how far the cheeks push up. */
  up: number;
  low: number;
  cheek: number;
}
const REST: Mood = { w: 1, curve: 1, open: 0, skew: 0, up: 1, low: 1, cheek: 1 };
export const MOODS = {
  smile: REST,
  grin: { ...REST, w: 1.22, curve: 1.15, open: 0.0115, low: 0.8, cheek: 1.18 },
  laugh: { ...REST, w: 1.16, curve: 0.95, open: 0.03, up: 0.9, low: 0.62, cheek: 1.25 },
  smirk: { ...REST, w: 1.02, curve: 0.62, skew: 0.0062, up: 0.86, low: 0.88 },
  calm: { ...REST, w: 0.92, curve: 0.55, up: 0.72, low: 0.95, cheek: 0.85 },
} as const satisfies Record<string, Mood>;

export interface Face {
  mood: keyof typeof MOODS;
  /** Its skin, the back of its head, and where it is lightest. */
  skin: string;
  deep: string;
  pale: string;
  iris: string;
  /** Half the width of the skull and of the jaw (m). */
  skull: [number, number];
  /** One eye in the middle, in place of two. */
  lone?: boolean;
  eye?: Partial<Eye>;
  /** How spotted it is, and how scaled the top of its head is, 0 to 1. */
  spots?: number;
  scales?: number;
  /** A few dots low on the cheeks: how far round, how far up, how big. */
  dots?: { at: [number, number, number][]; colour: string };
}

interface Eye {
  x: number;
  y: number;
  r: number;
  up: number;
  low: number;
  pupil: number;
}
export const EYE: Eye = { x: 0.043, y: 0.012, r: 0.0286, up: 0.68, low: 0.62, pupil: 0.58 };
/** The middle of the skull. */
export const MID = V(0, 0.034, -0.014);

export const both =
  (f: Solid): Solid =>
  (x, y, z) =>
    f(Math.abs(x), y, z);
/** A bent limb through points, each with its thickness, soft at every bend. */
export const bend = (pts: P3[], r: number[], k = 0.012): Solid => {
  const q = pts.slice(1).map((p, i) => rod(pts[i], p, r[i], r[i + 1]));
  return (x, y, z) => {
    let d = q[0](x, y, z);
    for (let i = 1; i < q.length; i++) d = melt(d, q[i](x, y, z), k);
    return d;
  };
};
const all = (parts: [Solid, number][]): Solid => {
  const [[first]] = parts;
  return (x, y, z) => {
    let d = first(x, y, z);
    for (let i = 1; i < parts.length; i++) d = melt(d, parts[i][0](x, y, z), parts[i][1]);
    return d;
  };
};
/** How far out the front of a solid is at x, y. */
export const front = (f: Solid, x: number, y: number) => {
  let z = 0.2;
  for (let i = 0; i < 60; i++) {
    const d = f(x, y, z);
    if (d < 0.0002) break;
    z -= Math.max(0.0004, d * 0.7);
  }
  return z;
};
/** A place on the head, `az` round it from the front and `el` up it. */
export const onHead = (f: Solid, az: number, el: number, off = 0) => {
  const d = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  let r = 0.2;
  for (let i = 0; i < 60; i++) {
    const v = f(MID.x + d.x * r, MID.y + d.y * r, MID.z + d.z * r);
    if (v < 0.0003) break;
    r -= Math.max(0.0005, v * 0.75);
  }
  return MID.clone().addScaledVector(d, r + off);
};

/** The skull, the cheeks and the brow, before eyes and mouth. */
function bone({ skull: [w, jaw], lone }: Face, m: Mood, e: Eye): Solid {
  const chin = 0.076;
  const round = all([
    [egg([0, 0.038, -0.013], [w, 0.084, 0.092]), 0],
    [egg([0, -0.034, 0.008], [jaw, 0.053, 0.072]), 0.05],
    [
      both(
        bend(
          [
            [jaw, -0.005, -0.012],
            [jaw * 0.9, -0.05, 0.011],
            [0.029, -0.078, 0.047],
          ],
          [0.018, 0.018, 0.0165],
        ),
      ),
      0.03,
    ],
    [egg([0, -chin, 0.051], [0.029, 0.018, 0.022]), 0.03],
  ]);
  const X = MOUTH.w * (0.35 + 0.65 * m.w) * 1.14;
  const r = 0.0148 * m.cheek;
  const cheeks = [1, -1].map((s): [Solid, number] => {
    const y = MOUTH.y + MOUTH.curve * m.curve + m.skew * s + 0.0045;
    return [ball([X * s, y, front(round, X, y) - r * 0.74], r), 0.02];
  });
  const full = all([[round, 0], ...cheeks]);
  const y = e.y + e.r * 1.36;
  const b = 0.0112;
  const at = (x: number, dy: number, k: number): P3 => [
    x,
    y + dy,
    front(full, Math.max(0, x), y + dy) - b * k,
  ];
  const brow = both(
    lone
      ? bend(
          [at(0, 0.004, 0.35), at(e.r * 0.8, -0.003, 0.35), at(e.r * 1.35, -0.018, 0.5)],
          [b, b, b * 0.4],
        )
      : bend(
          [
            at(e.x - e.r * 1.05, 0.0015, 0.45),
            at(e.x - e.r * 0.1, 0.0035, 0.3),
            at(e.x + e.r * 1.05, -0.011, 0.5),
          ],
          [b * 0.7, b, b * 0.4],
        ),
  );
  return all([
    [full, 0],
    [brow, 0.014],
  ]);
}

const MOUTH = { y: -0.048, w: 0.038, curve: 0.013, lip: 0.0067 };

/** The mouth in a face: its line, how far it opens over and under it, and the face with it. */
function mouth(sit: Solid, m: Mood) {
  const w = MOUTH.w * m.w;
  const line = (u: number) => MOUTH.y + MOUTH.curve * m.curve * Math.abs(u) ** 1.9 + m.skew * u;
  const bow = (u: number) => Math.max(0, 1 - u * u) ** 0.62;
  const over = (u: number) => m.open * 0.3 * bow(u);
  const under = (u: number) => m.open * 0.7 * bow(u);
  const n = 16;
  const zs = Array.from({ length: n + 1 }, (_, i) => {
    const u = (i / n) * 2 - 1;
    return front(sit, u * w, line(u));
  });
  const out = (u: number) => {
    const q = Math.min(n - 0.001, Math.max(0, ((u + 1) / 2) * n));
    const i = Math.floor(q);
    return zs[i] + (zs[i + 1] - zs[i]) * (q - i);
  };
  const lip = (off: (u: number) => number, r: number): Solid => {
    const pts: P3[] = [];
    const rs: number[] = [];
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1;
      const k = r * Math.max(0.1, 1 - Math.abs(u) ** 2.4);
      const y = line(u) + off(u);
      pts.push([u * w, y, Math.min(out(u), front(sit, u * w, y)) - k * 0.52]);
      rs.push(k);
    }
    const q = pts.slice(1).map((p, i) => rod(pts[i], p, rs[i], rs[i + 1]));
    return (x, y, z) => {
      let d = 9;
      for (const o of q) d = Math.min(d, o(x, y, z));
      return d;
    };
  };
  const L = MOUTH.lip;
  const top = lip((u) => over(u) + L * 0.62 * (1 - 0.5 * u * u), L * 0.72);
  const low = lip((u) => -under(u) - L * 0.86 * (1 - 0.5 * u * u), L);
  /** The opening itself, less than 0 inside. */
  const gap: Solid = (x, y, z) => {
    const u = x / w;
    if (Math.abs(u) > 1.02) return 1;
    const c = Math.max(-1, Math.min(1, u));
    const half = (over(c) + under(c)) / 2;
    return Math.max(
      Math.abs(y - line(c) - (over(c) - under(c)) / 2) - half,
      out(c) - 0.006 - Math.min(0.026, half * 3) - z,
      (Math.abs(u) - 1) * w,
    );
  };
  const f: Solid = (x, y, z) => {
    const d = sit(x, y, z);
    if (Math.abs(y - MOUTH.y) > 0.06 || z < 0 || Math.abs(x) > w + 0.03) return d;
    const lips = melt(melt(d, top(x, y, z), L * 1.05), low(x, y, z), L * 1.15);
    return m.open ? carve(lips, -gap(x, y, z), 0.0019) : lips;
  };
  return { f, w, line, over, under, out, gap };
}

/** Fits a face into the clay; gives back its solid, for hair and ears to stand on. */
export function face(c: Clay, k: Face): Solid {
  const m: Mood = MOODS[k.mood];
  const two = { ...EYE, ...k.eye };
  const e = k.lone ? { ...two, x: 0, y: two.y + 0.008, r: two.r * 1.5 } : two;
  const skull = bone(k, m, e);
  // The jaw comes down with the mouth.
  const drop = m.open * 0.62;
  const jawed: Solid = (x, y, z) =>
    skull(x, y + drop * smooth(MOUTH.y + 0.004, MOUTH.y - 0.03, y) * smooth(-0.03, 0.02, z), z);
  // An eye: the ball, its lids over it, and an oval cut through them.
  const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, k.lone ? 0 : 0.28, 0));
  const ahead = V(0, 0, 1).applyQuaternion(turn);
  const at = V(e.x, e.y, front(jawed, e.x, e.y)).addScaledVector(ahead, -e.r * 0.62);
  const [sx, sz] = [V(1, 0, 0).applyQuaternion(turn), ahead];
  const [up, low] = [Math.min(0.97, e.up * m.up) * e.r, e.low * m.low * e.r];
  const local = (x: number, y: number, z: number): P3 => {
    const [a, b, d] = [(k.lone ? x : Math.abs(x)) - at.x, y - at.y, z - at.z];
    return [a * sx.x + d * sx.z, b, a * sz.x + d * sz.z];
  };
  const oval = (u: number, v: number) => {
    const h = v > 0 ? up : low;
    return (Math.hypot(u / e.r, v / h) - 1) * Math.min(e.r, h);
  };
  const eyed: Solid = (x, y, z) => {
    let d = jawed(x, y, z);
    if (z < -0.02) return d;
    const [u, v, w] = local(x, y, z);
    if (Math.abs(u) > e.r * 2.6 || Math.abs(v) > e.r * 2.6 || w < -e.r) return d;
    d = melt(d, Math.hypot(u, v, w) - e.r * 1.11, e.r * 0.34);
    return w > 0 ? carve(d, -Math.max(oval(u, v), e.r * 0.3 - w), e.r * 0.05) : d;
  };
  const mo = mouth(eyed, m);
  const neck = bend(
    [
      [0, -0.03, -0.022],
      [0, -0.12, -0.028],
      [0, -0.2, -0.034],
    ],
    [0.0375, 0.0355, 0.045],
  );
  const f: Solid = (x, y, z) => {
    const d = mo.f(x, y, z);
    return y < 0.06 ? melt(d, neck(x, y, z), 0.04) : d;
  };

  const [A, B, P, dark] = [ink(k.skin), ink(k.deep), ink(k.pale), ink('#2c0c1c')];
  const mix = new THREE.Color();
  const h = c.fine > 0.6 ? 0.0026 : c.fine > 0.35 ? 0.0047 : 0.009;
  const wide = k.skull[0] + 0.022;
  c.hide(
    f,
    [-wide, -0.19, -0.125],
    [wide, 0.142, 0.118],
    h,
    (x, y, z) => {
      if (m.open && mo.gap(x, y, z) < 0.0016 && z < mo.out(x / mo.w) - 0.003) return mix.copy(dark);
      mix
        .copy(A)
        .lerp(
          B,
          Math.min(
            1,
            0.85 * smooth(0.01, -0.09, z - (y - 0.03) * 0.25) + 0.45 * smooth(0.06, 0.15, y),
          ),
        );
      const low1 = smooth(0, -0.06, y) * smooth(0, 0.05, z) * smooth(0.09, 0.02, Math.abs(x));
      mix.lerp(P, 0.55 * low1);
      // Bright round the eyes, never dark: only the rim of the lids has a line.
      const [u, v, w] = local(x, y, z);
      if (w > 0 && Math.abs(u) < e.r * 3) {
        const near = oval(u, v) / e.r;
        mix.lerp(P, 0.4 * smooth(0.75, 0.25, near)).lerp(B, 0.5 * smooth(0.1, 0.02, near));
      }
      return mix;
    },
    (x, y, z) => {
      const [u, v, w] = local(x, y, z);
      const clear = w > -0.01 ? smooth(1.5, 2.1, Math.hypot(u / 1.2, v) / e.r) : 1;
      const back = smooth(0, 0.09, y - z * 0.7) + 0.6 * smooth(-0.02, -0.07, z);
      return [
        (k.spots ?? 0) * Math.min(1, back) * clear,
        (k.scales ?? 0) * smooth(0.035, 0.085, y - z * 0.35) * clear,
      ];
    },
    0.4,
  );

  for (const s of k.lone ? [1] : [1, -1]) {
    // The ball's pole looks ahead, so its rings are the iris.
    const g = new THREE.SphereGeometry(e.r, c.n(30, 14), c.n(24, 12)).rotateX(Math.PI / 2);
    const look = k.lone ? V(0, 0, 1) : V(ahead.x * s * 0.3, 0.02, 1).normalize();
    const n = g.attributes.normal;
    const far = Array.from({ length: n.count }, (_, i) => Math.acos(Math.min(1, n.getZ(i))));
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), look));
    const eye = V(at.x * s, at.y, at.z);
    g.translate(eye.x, eye.y, eye.z);
    c.add(g, F.eye, ink(k.iris));
    const l = g.attributes.aLook;
    far.forEach((a, i) => {
      l.setY(i, a / 1.04);
      l.setZ(i, e.pupil);
    });
    // The light in it: a big one and a small one.
    for (const [x, y, r] of [
      [-0.3, 0.34, 0.12],
      [0.24, -0.2, 0.055],
    ]) {
      const d = V(x, y, 1).normalize();
      c.ball(eye.clone().addScaledVector(d, e.r * 0.985), e.r * r, '#fff4e2', F.lamp);
    }
  }

  if (m.open) {
    const y = mo.line(0) - mo.under(0) + m.open * 0.05;
    c.ball(
      V(0, y, mo.out(0) - 0.0195),
      0.017,
      '#a85a80',
      F.wet,
      V((mo.w * 0.6) / 0.017, Math.max(0.2, (m.open * 0.3) / 0.017), 1),
    );
    // One soft row of teeth under the upper lip.
    const tall = Math.min(0.0068, m.open * 0.42);
    const n = c.n(16, 8);
    const pos: number[] = [];
    const ix: number[] = [];
    for (let i = 0; i <= n; i++) {
      const u = ((i / n) * 2 - 1) * 0.86;
      const t = tall * Math.sqrt(1 - Math.abs(u / 0.88) ** 4);
      const top = mo.line(u) + mo.over(u) + 0.002;
      for (const [dy, dz] of [
        [0, -0.0062],
        [-t * 0.6, -0.0056],
        [-t, -0.0066],
        [-t, -0.0095],
      ])
        pos.push(u * mo.w, top + dy, mo.out(u) + dz);
      if (i < n)
        for (let j = 0; j < 3; j++) {
          const q = i * 4 + j;
          ix.push(q, q + 1, q + 4, q + 1, q + 5, q + 4);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    c.add(g, F.wet, ink('#efe6d2'));
  } else {
    // A closed mouth is one dark line between the lips, fine however coarse the skin is.
    const pts = Array.from({ length: 13 }, (_, i) => {
      const u = ((i / 12) * 2 - 1) * 1.02;
      return V(u * mo.w, mo.line(u), front(f, u * mo.w, mo.line(u)) + 0.0002);
    });
    c.limb(new THREE.CatmullRomCurve3(pts), [0.0013, 0.0013], ['#1c0f2c', '#1c0f2c'], {
      long: 30,
      round: 6,
      paint: F.wet,
    });
  }
  for (const [az, el, r] of k.dots?.at ?? [])
    for (const s of [1, -1])
      c.ball(onHead(f, az * s, el, -r * 0.35), r, (k.dots as { colour: string }).colour, F.wet);
  return f;
}
