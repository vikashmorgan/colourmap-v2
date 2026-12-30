/**
 * The mechanic of the bikers' shop (docs/specs/drive-story-rebels.md) and his overall: trousers and
 * jacket in one, washed blue denim with a zip from the fork to the neck, oil on it, tools in every pocket.
 */

import * as THREE from 'three';
import {
  bikerMats,
  Cloth,
  DEEP,
  neck,
  outOf,
  pull,
  sewSleeve,
  shoulder,
  snap,
  stitches,
  zip,
} from '@/components/mothership/biker-jackets';
import { STEEL } from '@/components/mothership/metals';
import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import {
  crease,
  ease,
  mix,
  noise,
  Piece,
  put,
  strap,
  through,
  type Wear,
} from '@/components/mothership/tailor';
import { rod } from '@/components/space/lounge-things';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SIDES = [1, -1] as const;
const TURN = Math.PI * 2;
/** The colour of his trousers, so that both are one. */
const JEANS = { base: '#5b7a95', worn: '#b3c2c9', deep: '#2f465c', folds: 0.6 } satisfies Wear;
const OIL = '#1f2226';
const THREAD = '#c08a45';
const CUT = {
  hide: 'denim',
  sleeves: true,
  front: 'buttons',
  waist: 'plain',
  pockets: 'flaps',
} as const;

const FALL = through([
  [0.1, 0.606],
  [0.19, 0.59],
  [0.262, 0.553],
  [0.288, 0.48],
  [0.282, 0.38],
  [0.254, 0.24],
  [0.218, 0.12],
  [0.196, 0.04],
  [0.204, -0.045],
]);
const HEM = -0.045;
const wide = (y: number) => {
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 14; i++) {
    const m = (lo + hi) / 2;
    if (FALL(m).y > y) lo = m;
    else hi = m;
  }
  return FALL(lo).x;
};
/** On the cloth, `a` round from the middle of the front to that of the back. */
const on = (side: number, a: number, y: number, off = 0) => {
  const w =
    wide(y) +
    off +
    0.01 * crease(a * 1.7, y * 7, side + 6) * ease(y, 0.56, 0.4) +
    // It bunches over the belt.
    0.006 * Math.sin(a * 13 + side) * Math.exp(-((y - 0.07) ** 2) / 0.0016);
  return V(side * Math.sin(a) * w, y, Math.cos(a) * w * DEEP);
};
/** Shut up to the breast, open from there. */
const open = (y: number) =>
  Math.asin(Math.min(0.8, (0.006 + 0.092 * ease(y, 0.36, 0.56)) / wide(y)));
/** Where he wipes his hands, and what dripped on him. */
const oiled = (x: number, y: number, z: number) =>
  ease(noise(x * 9 + 4, y * 8, z * 9) + 0.5 * noise(x * 31, y * 27, z * 31 + 7), 0.42, 0.7);

function top(b: Fitted, fine: boolean) {
  const mats = bikerMats(b.mats, 'denim');
  const p = new Cloth(fine);
  const high = (v: number) => mix(0.606, HEM, v ** 0.9);
  for (const side of SIDES) {
    const at = (u: number, v: number) => {
      const y = high(v);
      const q = on(side, mix(open(y), Math.PI + 0.01, u), y);
      return y > 0.59 ? q.setY(y) : q;
    };
    const dye = (u: number, v: number) => {
      const q = at(u, v);
      const c = new THREE.Color(JEANS.base).lerp(new THREE.Color(OIL), 0.75 * oiled(q.x, q.y, q.z));
      return `#${c.getHexString()}`;
    };
    p.sheet(at, [44, 52], { ...JEANS, dye, edges: [0, 0, 0] });
    const edge = (y: number, off = 0.004) => on(side, open(y), y, off);
    zip(p, (t) => edge(mix(0.585, HEM, t), 0.005), 0.62, '#a08a5c');
    stitches(
      p,
      (t, o) => on(side, open(mix(0.56, HEM, t)) + 0.14 + o * 0.05, mix(0.56, HEM, t), 0.0035),
      THREAD,
      24,
    );
    stitches(p, (t, o) => on(side, mix(1.75, Math.PI, t), 0.47 - o * 0.009, 0.0035), THREAD);
    stitches(p, (t, o) => on(side, Math.PI / 2 + o * 0.03, mix(0.24, HEM, t), 0.0035), THREAD);
    // The pocket on the breast, a real one: its bag stands off the cloth.
    const bag = (u: number, v: number, off = 0) => {
      const rim = Math.min(1, Math.min(u, 1 - u, 1 - v) * 9);
      return on(side, mix(0.52, 1.02, u), mix(0.42, 0.29, v), 0.004 + 0.012 * rim + off);
    };
    p.sheet((u, v) => bag(u, v), [14, 12], { ...JEANS, edges: [0.05, 0.12, 0.05] });
    const rim = (t: number) =>
      t < 0.3
        ? bag(0.05, t / 0.3)
        : t < 0.7
          ? bag((t - 0.3) / 0.4, 0.95)
          : bag(0.95, (1 - t) / 0.3);
    p.edge((t) => rim(mix(0.02, 0.98, t)).add(V(0, 0, 0.003)), 30, 0.0017, THREAD);
    // Over the shoulder.
    const over = shoulder(side, true);
    p.sheet((u, v) => over(u, v), [18, 26], JEANS);
    // Hard-wearing cloth on the shoulder, as for somebody who carries bikes.
    p.sheet((u, v) => over(mix(0.12, 0.62, u), mix(0.18, 0.72, v), 0.005), [12, 18], {
      ...JEANS,
      base: '#40596f',
      edges: [0.06, 0.06, 0.06],
    });
  }
  pull(p, on(1, open(0.36), 0.375, 0.012), '#b9a06a');
  neck(p, CUT);
  // The belt is of its own cloth, sewn on, with a brass buckle.
  const round = (t: number) => {
    const a = t * TURN;
    const w = 0.208;
    return V(Math.sin(a) * w, 0.032, Math.cos(a) * w * DEEP);
  };
  p.add(
    'soft',
    strap(round, (t) => outOf(round(t)), 0.05, 0.007, p.n(60), { ...JEANS, base: '#4a667e' }),
  );
  const f = round(0);
  for (const [x, y, w, h] of [
    [0, 0.026, 0.066, 0.008],
    [0, -0.026, 0.066, 0.008],
    [0.03, 0, 0.008, 0.052],
    [-0.03, 0, 0.008, 0.052],
    [0, 0, 0.005, 0.05],
  ])
    p.add('metal', put(new THREE.BoxGeometry(w, h, 0.009), [x, f.y + y, f.z + 0.011]), '#c29a4e');
  for (const s of SIDES) snap(p, on(s, 0.77, 0.4, 0.02), 0.0085, '#c29a4e');
  // His name on a patch, long gone but for the thread round it.
  p.sheet((u, v) => on(-1, mix(0.98, 0.56, u), mix(0.468, 0.436, v), 0.007), [12, 5], {
    base: '#c9b78f',
    worn: '#e2d6b4',
    deep: '#7d6c4c',
    edges: [0.1, 0.1, 0.1],
  });
  p.edge(
    (t) => on(-1, mix(0.92, 0.62, t), 0.452 + 0.008 * Math.sin(t * 21), 0.009),
    26,
    0.0024,
    '#8a2f1c',
  );
  p.into(b.chest, mats, 'overall');
  SIDES.forEach((side, i) => {
    sewSleeve(b.arms[i], side, mats, CUT, true, fine);
  });
}

/** A spanner that lies along +y, its two mouths open. */
export function spanner(p: Piece, at: THREE.Matrix4, long = 0.2, colour: string = STEEL) {
  const add = (g: THREE.BufferGeometry) => p.add('metal', g.applyMatrix4(at), colour);
  add(put(new THREE.BoxGeometry(0.016, long * 0.8, 0.008), [0, 0, 0]));
  for (const s of SIDES) {
    const g = new THREE.TorusGeometry(0.019, 0.009, 6, 14, Math.PI * 1.45);
    add(
      put(g, [0, (s * long) / 2, 0], [0, 0, s > 0 ? Math.PI * 0.77 : -Math.PI * 0.23], [1, 1, 0.6]),
    );
  }
}

function tools(b: Fitted, fine: boolean) {
  const p = new Piece();
  const lay = (at: THREE.Vector3, tilt: number, face = 0) =>
    new THREE.Matrix4().compose(
      at,
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, face, tilt, 'YXZ')),
      V(1, 1, 1),
    );
  const pocket = (a: number, y: number) => on(1, a, y, 0.002);
  spanner(p, lay(pocket(0.68, 0.43), 0.1, 0.7), 0.16);
  spanner(p, lay(pocket(0.82, 0.425), -0.08, 0.8), 0.13, '#a58a5e');
  p.add(
    'soft',
    rod(pocket(0.94, 0.38), pocket(0.94, 0.38).add(V(0.004, 0.1, 0)), 0.0045),
    '#c4632c',
  );
  p.into(b.chest, b.mats, 'tools');
  // A red rag out of the pocket behind, and the big spanner through its loop at his side.
  const rag = new Cloth(fine);
  rag.sheet(
    (u, v) => {
      const s = (u - 0.5) * 0.15 * (0.45 + 0.75 * v);
      return V(
        -0.12 + s,
        0 - v * 0.25,
        -0.175 - 0.018 * Math.sin(u * 14 + v * 3) * (0.35 + v) - 0.02 * v,
      );
    },
    [16, 14],
    { base: '#8f2f1f', worn: '#c46a48', deep: '#43110b', folds: 1.3, edges: [0.05, 0, 0.08] },
  );
  rag.into(b.hips, b.mats, 'rag');
  const side = new Piece();
  spanner(side, lay(V(0.24, -0.11, 0.02), 0.1, Math.PI / 2), 0.34);
  side.into(b.hips, b.mats, 'tools');
}

export const MECHANIC: RobotChoice = {
  head: {
    skull: 'boiler',
    face: 'glass',
    ears: ['exhaust', 'gears'],
    neck: 'bellows',
    tone: {
      plate: '#c08a2e',
      second: '#5a4a3a',
      dark: '#2a1f19',
      trim: '#8a7f73',
      pad: '#2a1d16',
      light: '#ffb040',
      painted: true,
    },
  },
  biker: { kind: 'denim', rolled: true },
  body: 'pistons',
  cut: 'biker',
  cloth: 'jeans',
  hands: 'two paints',
  discs: false,
  sewn: true,
  extra: (b) => {
    top(b, b.site.p.fine);
    tools(b, b.site.p.fine);
    return () => {};
  },
};
