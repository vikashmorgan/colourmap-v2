/**
 * The arms of the blue aliens (docs/specs/drive-blue-aliens.md): thin at the wrist and thick under the
 * elbow (asked 2026-12-30: "they need a bit thick forearms"), and five kinds of hand,
 * with three or four fingers each ("Hands w 3 or 4 fingers for aliens").
 */

import * as THREE from 'three';
import { ball, egg, melt, type P3, rod, type Solid, smooth, V } from '@/components/dali/solids';
import { bend } from './face';
import { Clay, ink, type Ray } from './flesh';

export interface Paw {
  fingers: number;
  /** Between two fingers, how thick they are, and how long each is beside a robot's. */
  gap: number;
  r: number;
  long: number[];
  /** How thick each finger is at its root, its joints and its tip. */
  taper: [number, number, number, number];
  /** Round soft pads at the tips; how far up skin hangs between the fingers. */
  pads?: boolean;
  web?: number;
  scales: number;
  thick: number;
  /** Fins along the forearm. */
  fin?: boolean;
}
export const PAWS = {
  /** Three fingers with round pads, like a tree frog. */
  pads: {
    fingers: 3,
    gap: 0.0305,
    r: 0.0118,
    long: [0.96, 1.08, 0.94],
    taper: [1.02, 0.95, 0.82, 0.74],
    pads: true,
    web: 0.24,
    scales: 0,
    thick: 1,
  },
  /** Four with skin between them, and a fin along the forearm. */
  webbed: {
    fingers: 4,
    gap: 0.0232,
    r: 0.0106,
    long: [0.98, 1.1, 1.04, 0.86],
    taper: [1.08, 1, 0.92, 0.82],
    web: 0.6,
    scales: 0.9,
    thick: 1,
    fin: true,
  },
  /** Four long quiet ones. */
  long: {
    fingers: 4,
    gap: 0.0225,
    r: 0.0098,
    long: [1.14, 1.27, 1.2, 1],
    taper: [1.12, 0.98, 0.88, 0.76],
    scales: 0.6,
    thick: 0.94,
  },
  /** Three that run out like tentacles. */
  curl: {
    fingers: 3,
    gap: 0.03,
    r: 0.0142,
    long: [1.35, 1.5, 1.3],
    taper: [1.22, 1.02, 0.8, 0.46],
    scales: 0,
    thick: 1,
  },
  /** Three broad ones, on a very thick arm. */
  strong: {
    fingers: 3,
    gap: 0.0325,
    r: 0.0146,
    long: [0.96, 1.06, 0.95],
    taper: [1.02, 1, 0.98, 0.94],
    scales: 1,
    thick: 1.18,
  },
} as const satisfies Record<string, Paw>;
export type PawKind = keyof typeof PAWS;

export interface Tone {
  skin: string;
  deep: string;
  pale: string;
  spots?: number;
  /** Fins and webs. */
  fin?: [string, string, string];
}

/** How far each joint of the fingers is bent, and how far the thumb is across the palm. */
const HOLDS = {
  easy: { fingers: [0.24, 0.42, 0.3], more: 0.08, thumb: [0.5, 0.3, 0.2] },
  /** Round a glass. */
  gun: { fingers: [0.62, 0.86, 0.62], more: 0.02, thumb: [0.95, 0.5, 0.35] },
} as const;
export type AlienHold = keyof typeof HOLDS;
const PARTS = [0.052, 0.037, 0.027];
const THUMB = [0.046, 0.038, 0.028];
const arr = (v: THREE.Vector3): P3 => [v.x, v.y, v.z];
const cell = (c: Clay) => (c.fine > 0.6 ? 0.003 : c.fine > 0.35 ? 0.007 : 0.0108);

/** The joints of every finger, the index first, and of the thumb last: the wrist at 0, the fingers
 * along +y, the palm toward +z. */
export function joints(p: Paw, side: 1 | -1, hold: AlienHold): THREE.Vector3[][] {
  const { fingers, more, thumb } = HOLDS[hold];
  const walk = (m: THREE.Matrix4, bends: THREE.Euler[], long: number[]) => {
    const pts: THREE.Vector3[] = [];
    bends.forEach((b, j) => {
      m.multiply(new THREE.Matrix4().makeRotationFromEuler(b));
      pts.push(V(0, 0, 0).applyMatrix4(m));
      m.multiply(new THREE.Matrix4().makeTranslation(0, long[j], 0));
    });
    return [...pts, V(0, 0, 0).applyMatrix4(m)];
  };
  const out = Array.from({ length: p.fingers }, (_, i) => {
    const x = -side * ((p.fingers - 1) / 2 - i) * p.gap;
    return walk(
      new THREE.Matrix4()
        .makeTranslation(x, 0.098, -0.003)
        .multiply(new THREE.Matrix4().makeRotationZ(hold === 'easy' ? -x * 1.5 : 0)),
      fingers.map((b) => new THREE.Euler(b + more * i, 0, 0)),
      PARTS.map((l) => l * p.long[i]),
    );
  });
  // The thumb is on the index finger's side: ahead of you when the arm hangs.
  out.push(
    walk(
      new THREE.Matrix4()
        .makeTranslation(-side * 0.031, 0.03, 0.007)
        .multiply(new THREE.Matrix4().makeRotationZ(side * 0.95)),
      thumb.map((b, j) => new THREE.Euler(b, j ? 0 : side * 0.5, 0)),
      THUMB,
    ),
  );
  return out;
}

const box = (pts: THREE.Vector3[], pad: number): [P3, P3] => {
  const b = new THREE.Box3().setFromPoints(pts).expandByScalar(pad);
  return [arr(b.min), arr(b.max)];
};

/** A hand as it hangs from its wrist: the fingers down (-y), the thumb ahead (+z), the palm inward.
 * Closed, its fingers go ahead round an upright at 0, 0, `REACH` of the Mafia's hands. */
export function alienHand(
  kind: PawKind,
  side: 1 | -1,
  hold: AlienHold,
  tone: Tone,
  fine = 1,
  size = 1.2,
): THREE.BufferGeometry {
  const p: Paw = PAWS[kind];
  const c = new Clay(fine);
  const J = joints(p, side, hold);
  const n = p.fingers;
  const half = ((n - 1) / 2) * p.gap;
  const fingers = J.map((q, i): Solid => {
    const r = p.taper.map((k) => k * p.r * (i === n ? 1.12 : 1));
    const f = bend(q.map(arr), r, 0.006);
    if (!p.pads) return f;
    const tip = ball(arr(q[3]), p.r * 1.32);
    return (x, y, z) => melt(f(x, y, z), tip(x, y, z), 0.008);
  });
  const palm: [Solid, number][] = [
    [egg([0, 0.054, -0.001], [half + p.r * 1.02, 0.056, 0.0195]), 0],
    [egg([-side * half * 0.8, 0.036, 0.008], [0.018, 0.033, 0.0165]), 0.016],
    [egg([side * half * 0.75, 0.042, 0.006], [0.0145, 0.034, 0.0135]), 0.014],
    [rod([0, -0.014, 0], [0, 0.03, -0.001], 0.0262, 0.022), 0.022],
    ...J.slice(0, n).map(([q]): [Solid, number] => [
      rod([q.x * 0.42, 0.008, -0.003], arr(q), 0.0125, p.r * 1.06),
      0.012,
    ]),
  ];
  const f: Solid = (x, y, z) => {
    let d = palm[0][0](x, y, z);
    for (let i = 1; i < palm.length; i++) d = melt(d, palm[i][0](x, y, z), palm[i][1]);
    let q = fingers[0](x, y, z);
    for (let i = 1; i < n; i++) q = melt(q, fingers[i](x, y, z), 0.0028);
    return melt(melt(d, q, 0.011), fingers[n](x, y, z), 0.016);
  };
  const [A, B, P] = [ink(tone.skin), ink(tone.deep), ink(tone.pale)];
  const mix = new THREE.Color();
  const tips = J.map((q) => q[3]);
  c.hide(
    f,
    ...box([...J.flat(), V(0, -0.02, 0)], 0.034),
    cell(c),
    (x, y, z) => {
      const tip = Math.min(...tips.map((t) => Math.hypot(t.x - x, t.y - y, t.z - z)));
      return mix
        .copy(A)
        .lerp(B, 0.3 * smooth(-0.004, -0.02, z) * smooth(0.12, 0.04, y))
        .lerp(P, 0.6 * smooth(0.004, 0.02, z) * smooth(0.12, 0.08, y))
        .lerp(P, 0.6 * smooth(0.05, 0.01, tip));
    },
    (_x, y, z) => [0, p.scales * 0.7 * smooth(0, -0.012, z) * smooth(0.16, 0.08, y)],
  );
  if (p.web) {
    const web = p.web;
    const rays = J.slice(0, n).map((l): Ray => {
      const at = (t: number) => {
        const i = Math.min(2, Math.floor(t * 3));
        return l[i].clone().lerp(l[i + 1], t * 3 - i);
      };
      const a = l[0].clone().add(V(0, -0.012, 0));
      const e = at(web);
      const b = at(web / 2)
        .multiplyScalar(2)
        .addScaledVector(a, -0.5)
        .addScaledVector(e, -0.5);
      return [arr(a), arr(b), arr(e)];
    });
    c.sail(rays, tone.fin ?? [tone.skin, tone.pale, tone.pale], 0.003, 0.26);
  }
  const g = c.done().scale(size, size, size);
  // From the space it is made in to the way it hangs.
  g.applyMatrix4(new THREE.Matrix4().makeBasis(V(0, 0, -side), V(0, -1, 0), V(-side, 0, 0)));
  return hold === 'gun' ? g.rotateX(-Math.PI / 2).translate(side * 0.052, 0, 0) : g;
}

/** A forearm, from the elbow at 0 down to the wrist at -`long`. */
export function alienForearm(
  kind: PawKind,
  side: 1 | -1,
  long: number,
  tone: Tone,
  fine = 1,
  size = 1.2,
): THREE.BufferGeometry {
  const p: Paw = PAWS[kind];
  const c = new Clay(fine);
  const T = p.thick;
  const y = (t: number) => -long * (1 - t);
  // `t` from the wrist up; `a` outward, `b` back.
  const on = (t: number, a: number, b: number): P3 => [side * a, y(t), -b];
  const wrist = 0.0262 * size;
  const f: Solid = (() => {
    const bone = bend(
      [on(0, 0, 0), on(0.2, 0, 0), on(0.48, 0, 0), on(0.76, 0, 0), on(1, 0, 0)],
      [wrist, wrist * T, 0.047 * T, 0.056 * T, 0.05],
      0.03,
    );
    const outer = bend(
      [on(0.38, 0.014, -0.006), on(0.7, 0.024 * T, -0.008), on(0.98, 0.008, 0)],
      [0.024 * T, 0.041 * T, 0.032],
      0.03,
    );
    const inner = bend(
      [on(0.34, -0.012, 0.008), on(0.66, -0.026 * T, 0.013), on(0.95, -0.014, 0.004)],
      [0.026 * T, 0.045 * T, 0.03],
      0.03,
    );
    return (x, q, z) => melt(melt(bone(x, q, z), outer(x, q, z), 0.03), inner(x, q, z), 0.03);
  })();
  const [A, B, P] = [ink(tone.skin), ink(tone.deep), ink(tone.pale)];
  const mix = new THREE.Color();
  /** 1 on the back of the arm, -1 on its inside. */
  const out = (x: number, z: number) => (side * x * 0.8 - z * 0.45) / (Math.hypot(x, z) || 1);
  c.hide(
    f,
    [-0.1, -long - 0.045, -0.1],
    [0.1, 0.07, 0.1],
    cell(c) * 1.5,
    (x, _y, z) =>
      mix
        .copy(A)
        .lerp(B, 0.55 * smooth(0.1, 0.9, out(x, z)))
        .lerp(P, 0.55 * smooth(-0.1, -0.8, out(x, z))),
    (x, q, z) => {
      const back = smooth(-0.15, 0.55, out(x, z));
      return [(tone.spots ?? 0) * back, p.scales * back * smooth(-long, -long * 0.75, q)];
    },
  );
  if (p.fin) {
    const w = V(side * 0.86, 0, -0.5).normalize();
    const rays = [0.05, 0.074, 0.078, 0.06].map((l, i): Ray => {
      const t = 0.34 + i * 0.155;
      let r = 0.12;
      for (let k = 0; k < 40 && f(w.x * r, y(t), w.z * r) > 0; k++) r -= 0.0025;
      const a = w
        .clone()
        .multiplyScalar(r - 0.006)
        .setY(y(t));
      const at = (o: number, u: number) =>
        arr(
          a
            .clone()
            .addScaledVector(w, l * o)
            .add(V(0, l * u, 0)),
        );
      return [arr(a), at(0.55, 0.18), at(0.92, 0.85)];
    });
    c.sail(rays, tone.fin ?? [tone.skin, tone.pale, tone.pale], 0.0052, 0.26);
  }
  return c.done();
}
