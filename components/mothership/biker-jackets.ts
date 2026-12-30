/**
 * The jackets of the biker gangs (docs/specs/drive-biker-gangs.md). Asked 2026-12-27: "a series of
 * badass biker jackets. Some sleeveless … gilet, and some either in black leather or like jeans as 2
 * options, or the full jacket." Always worn open, like every jacket of these robots.
 *
 * They hang on the chest of Lantern's bones: the waist is at 0, the shoulders at 0.5. A new jacket is
 * a line in BIKERS. The sign for the back is in biker-sign.ts.
 */

import * as THREE from 'three';
import { type Cut, DUST_RIDERS } from '@/components/mothership/biker-sign';
import { bootFoot } from '@/components/mothership/cowboy';
import { ARM, type HungLimb, LEG, SHOULDER } from '@/components/mothership/lantern-suit';
import type { Mats } from '@/components/mothership/metals';
import {
  clamp,
  cord,
  crease,
  ease,
  mix,
  noise,
  Piece,
  type Point,
  plate,
  put,
  sheet,
  strap,
  through,
  type Wear,
} from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SIDES = [1, -1] as const;
const line = <T>(n: number, at: (t: number) => T) =>
  Array.from({ length: n + 1 }, (_, i) => at(i / n));

/** A piece that is sewn coarser for a phone. */
export class Cloth extends Piece {
  constructor(readonly fine: boolean) {
    super();
  }
  /** So many pieces, or about half of them. */
  n(many: number) {
    return this.fine ? many : Math.max(2, Math.round(many * 0.5));
  }
  sheet(at: (u: number, v: number) => THREE.Vector3, [nu, nv]: Point, wear: Wear, wrap = false) {
    return this.add('soft', sheet(at, [this.n(nu), this.n(nv)], wear, wrap));
  }
  /** A rolled edge along `at`, from 0 to 1. */
  edge(at: (t: number) => THREE.Vector3, n: number, r: number, colour: string) {
    const few = this.n(n);
    return this.add('soft', cord(line(few, at), r, false, this.fine ? 6 : 3, 1), colour);
  }
}

export type Hide = 'leather' | 'denim';
export interface BikerCut {
  hide: Hide;
  sleeves: boolean;
  /** Under a collar cut like a shirt's: the front folded back wide, with the zip on its edge. */
  lapels?: boolean;
  /** What it closes with, if anybody ever closed it. */
  front: 'zip' | 'buttons';
  waist: 'belt' | 'band' | 'plain';
  pockets?: 'slits' | 'flaps';
  /** Padded ribs over the shoulders, and at the elbows. */
  quilted?: boolean;
  studs?: boolean;
  /** Its sleeves were cut off, and the cloth is coming undone. */
  frayed?: boolean;
  /** Laced up at the sides. */
  laced?: boolean;
}

export const BIKERS = {
  /** Wide lapels, a zip across, a belt. */
  road: {
    hide: 'leather',
    sleeves: true,
    lapels: true,
    front: 'zip',
    waist: 'belt',
    pockets: 'slits',
  },
  /** A straight zip, and padded ribs on the shoulders and the elbows. */
  racer: {
    hide: 'leather',
    sleeves: true,
    front: 'zip',
    waist: 'plain',
    pockets: 'slits',
    quilted: true,
  },
  gilet: {
    hide: 'leather',
    sleeves: false,
    front: 'buttons',
    waist: 'plain',
    pockets: 'flaps',
    laced: true,
  },
  studded: {
    hide: 'leather',
    sleeves: false,
    lapels: true,
    front: 'zip',
    waist: 'belt',
    studs: true,
  },
  denim: { hide: 'denim', sleeves: true, front: 'buttons', waist: 'band', pockets: 'flaps' },
  cutoff: {
    hide: 'denim',
    sleeves: false,
    front: 'buttons',
    waist: 'band',
    pockets: 'flaps',
    frayed: true,
  },
} satisfies Record<string, BikerCut>;
export type BikerKind = keyof typeof BIKERS;
export const cutOf = (kind: BikerKind): BikerCut => BIKERS[kind];

export const WEARS: Record<Hide, Wear & Record<'worn' | 'deep', string>> = {
  leather: { base: '#131011', worn: '#4d4440', deep: '#040303', folds: 0.7 },
  denim: { base: '#5f82a0', worn: '#cbd5d6', deep: '#2f4a63' },
};
/** What each is sewn with: in front its own colour, so only the back shows a seam. */
const THREAD: Record<Hide, { front: string; back: string }> = {
  leather: { front: '#4b4038', back: '#4b4038' },
  denim: { front: '#7f9ab0', back: '#a99a7c' },
};
/** The inside of a sleeve, where it is rolled up. */
const LINING: Record<Hide, Wear> = {
  leather: { base: '#40251b', worn: '#80553e', deep: '#1a0c08' },
  denim: { base: '#a3b7c4', worn: '#e2e3dc', deep: '#73858f' },
};
const METAL: Record<Hide, string> = { leather: '#b9b1a6', denim: '#8b8378' };
/** The two cloths of the sign: pale on black leather, dark on pale denim. */
const SIGN: Record<Hide, Record<Cut['cloth'], string>> = {
  leather: { plain: '#d9c7a0', ring: '#a4552f' },
  denim: { plain: '#2a221d', ring: '#8a4024' },
};

const SIDE = 128;
let twill: THREE.DataTexture | null = null;
/** Jeans that tile: fine slanting ribs, with pale threads among them. */
export function twillTexture() {
  if (twill) return twill;
  const data = new Uint8Array(SIDE * SIDE * 4);
  for (let y = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      const rib = ((x + y) % 4) / 3;
      const slub = 0.5 + 0.5 * noise(x * 0.9, Math.floor(y / 2) * 7.3, 3);
      const v = 168 + 46 * Math.sin(rib * Math.PI) + 40 * slub;
      const i = (y * SIDE + x) * 4;
      data.set([v, v, v, 255], i);
    }
  twill = new THREE.DataTexture(data, SIDE, SIDE);
  twill.wrapS = THREE.RepeatWrapping;
  twill.wrapT = THREE.RepeatWrapping;
  twill.magFilter = THREE.LinearFilter;
  twill.minFilter = THREE.LinearMipmapLinearFilter;
  twill.generateMipmaps = true;
  twill.anisotropy = 4;
  twill.colorSpace = THREE.SRGBColorSpace;
  twill.repeat.set(3, 3);
  twill.needsUpdate = true;
  return twill;
}

/** The same stuffs, with the soft one made of black biker leather, which shines, or of jeans. */
export function bikerMats(mats: Mats, hide: Hide): Mats {
  const soft = (mats.soft as THREE.MeshStandardMaterial).clone();
  if (hide === 'leather') {
    soft.roughness = 0.46;
    soft.bumpScale = 1.6;
    soft.envMapIntensity = 1.5;
  } else {
    soft.map = twillTexture();
    soft.bumpMap = twillTexture();
    soft.bumpScale = 0.8;
    soft.roughness = 0.95;
    soft.envMapIntensity = 0.8;
  }
  return { ...mats, soft };
}

/** Its fall from the neck to the hem, as half its width at a height. */
const fall = through([
  [0.1, 0.606],
  [0.19, 0.59],
  [0.262, 0.553],
  [0.29, 0.48],
  [0.286, 0.38],
  [0.262, 0.24],
  [0.238, 0.12],
  [0.228, 0.03],
  [0.236, -0.05],
]);
const HEM = -0.05;
export const DEEP = 0.84;
export const wideAt = (y: number) => {
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 16; i++) {
    const m = (lo + hi) / 2;
    if (fall(m).y > y) lo = m;
    else hi = m;
  }
  return fall(lo).x;
};
/** On the jacket, `a` round from the middle of the front (0) to that of the back (PI). */
const on = (side: number, a: number, y: number, off = 0) => {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const w =
    wideAt(y) +
    off +
    0.011 * crease(a * 1.7, y * 6, side + 2) * ease(y, 0.56, 0.44) +
    0.007 * Math.sin(a * 9 + side) * ease(y, 0.13, 0.02);
  return V(side * s * w, y, c * w * DEEP);
};
export const outOf = (p: THREE.Vector3) => V(p.x, 0, p.z / DEEP).normalize();
/** Where the front edge hangs, always well open. */
const edgeAt = (y: number) =>
  Math.asin(clamp(mix(0.125, 0.155, ease(y, 0.6, 0.05)) / Math.max(0.16, wideAt(y))));

/** The hole for a bare arm: its middle, half its height, and half its width (radians). */
const HOLE = { y: 0.412, high: 0.16, wide: 0.6 };
const holeAt = (y: number) => {
  const t = (y - HOLE.y) / HOLE.high;
  return Math.abs(t) < 1 ? HOLE.wide * Math.sqrt(1 - t * t) : 0;
};
const holeRim = (side: number, off = 0) =>
  line(48, (t) => {
    const th = t * Math.PI * 2;
    return on(side, Math.PI / 2 + HOLE.wide * Math.sin(th), HOLE.y + HOLE.high * Math.cos(th), off);
  }).slice(0, -1);

/** A press stud, or a jeans button: a low dome in a ring. */
export function snap(p: Cloth, at: THREE.Vector3, r: number, colour: string) {
  const turn = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), outOf(at)),
  );
  const dome: Point[] = [
    [0, 0.5],
    [0.55, 0.42],
    [0.72, 0.24],
    [0.82, 0.36],
    [1, 0.24],
    [1, -0.2],
  ];
  p.add(
    'metal',
    put(
      new THREE.LatheGeometry(
        dome.map(([x, y]) => new THREE.Vector2(x * r, y * r)),
        p.n(14),
      ),
      [at.x, at.y, at.z],
      [turn.x, turn.y, turn.z],
    ),
    colour,
  );
}

/** A zip along a line: its teeth, on a dark tape. */
export function zip(p: Cloth, at: (t: number) => THREE.Vector3, long: number, colour: string) {
  p.edge(at, 20, 0.0055, '#0d0a09');
  const n = p.n(long / 0.0095) | 0;
  const tall = (0.5 * long) / n;
  for (let i = 0; i < n; i++) {
    const c = at((i + 0.5) / n);
    const up = at((i + 0.9) / n).sub(at((i + 0.1) / n));
    const tooth = new THREE.BoxGeometry(0.0105, tall, 0.0095);
    tooth.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), up.normalize()));
    p.add('metal', tooth.translate(c.x, c.y, c.z), colour);
  }
}

/** The slider at the end of a zip, with its long pull hanging. */
export function pull(p: Cloth, at: THREE.Vector3, colour: string) {
  const o = outOf(at);
  const c = at.clone().addScaledVector(o, 0.008);
  const face = Math.atan2(o.x, o.z);
  p.add(
    'metal',
    put(new THREE.BoxGeometry(0.016, 0.02, 0.01), [c.x, c.y, c.z], [0, face, 0]),
    colour,
  );
  p.add(
    'metal',
    put(new THREE.TorusGeometry(0.008, 0.002, 5, 14), [c.x, c.y - 0.018, c.z], [0, face, 0]),
    colour,
  );
  p.add(
    'metal',
    put(new THREE.BoxGeometry(0.009, 0.032, 0.003), [c.x, c.y - 0.04, c.z], [0, face, 0]),
    colour,
  );
}

/** Two rows of thread along a line on the jacket. */
export function stitches(
  p: Cloth,
  at: (t: number, off: number) => THREE.Vector3,
  colour: string,
  n = 18,
) {
  for (const off of [0, 1]) p.edge((t) => at(t, off), n, 0.0017, colour);
}

/** The sign on the back, each piece a little rubbed, and sewn down round its edge. */
function sewSign(p: Cloth, hide: Hide) {
  const back = (x: number, y: number, off: number) => {
    const h = 0.277 + y;
    // Flat round the back, and only then the folds under it.
    return on(1, Math.PI + x / wideAt(h), h, 0.0075 + off);
  };
  for (const { shape, holes = [], cloth } of DUST_RIDERS) {
    const colour = new THREE.Color(SIGN[hide][cloth]);
    const under = new THREE.Color(WEARS[hide].base);
    const geo = plate(shape, back, {
      off: 0,
      thick: 0.0026,
      bevel: 0.0008,
      fine: p.fine ? 0.012 : 0.05,
      cuts: 6,
      holes,
    });
    const at = geo.attributes.position;
    const weave = geo.attributes.uv;
    for (let i = 0; i < at.count; i++) weave.setXY(i, weave.getX(i) * 4, weave.getY(i) * 4);
    const paint = new Float32Array(at.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < at.count; i++) {
      const [x, y] = [at.getX(i), at.getY(i)];
      const rub = 0.5 + 0.5 * noise(x * 34, y * 34, 4) + 0.35 * noise(x * 120, y * 120, 9);
      c.copy(colour).lerp(under, 0.34 * ease(rub, 0.55, 1.15));
      paint.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(paint, 3));
    p.add('weave', geo);
    if (!p.fine) continue;
    const thread = colour.clone().multiplyScalar(0.62);
    for (const path of [shape, ...holes])
      path.forEach((a, i) => {
        const b = path[(i + 1) % path.length];
        const n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.02));
        const seam = line(n, (t) => back(mix(a[0], b[0], t), mix(a[1], b[1], t), 0.0024));
        p.add('weave', cord(seam, 0.0011, false, 4, 1), thread);
      });
  }
}

/** Where an arm hangs, and how round the head of its sleeve is. */
const ARMHOLE = V(SHOULDER[0], SHOULDER[1], 0);
export const HEAD = 0.1;
/**
 * The shoulder: one straight line from the collar to the arm, a little padded. It is round the same
 * middle as the head of the sleeve under it, so it fits however the arm swings. `u` runs from the
 * neck out, `v` from the front over the top to the back.
 */
export function shoulder(side: number, sleeves: boolean) {
  const from = V(0.07, 0.507, 0);
  const way = ARMHOLE.clone().sub(from);
  const long = way.length();
  way.normalize();
  const up = V(-way.y, way.x, 0);
  return (u: number, v: number, off = 0) => {
    const t = u / 0.72;
    // At the neck it stops short of the open front.
    const phi = mix(-1, 1, v) * mix(v < 0.5 ? 0.55 : 1.2, 1.95, ease(t, 0, 0.75));
    const top = Math.max(0, Math.cos(phi));
    // On the straight, then round the end as far as the seam of the sleeve.
    const bend = sleeves ? mix(0.3, 0.82, top) : 0.12;
    const [x, turn] = t < 1 ? [t * long, 0] : [long, ((u - 0.72) / 0.28) * bend];
    // Its lower edges go in under the chest and the sleeve.
    const tuck = 0.02 * ease(Math.abs(v * 2 - 1), 0.84, 1);
    const r = mix(0.117, HEAD + 0.011, Math.min(1, t)) + off - tuck;
    const flat = Math.cos(turn) * r;
    const q = from
      .clone()
      .addScaledVector(way, x + Math.sin(turn) * r)
      .addScaledVector(up, flat * Math.cos(phi));
    // Deep enough at the neck to run on from the chest and the back.
    const depth = mix(1.7, 1.06, ease(t, 0.1, 1));
    const z = flat * Math.abs(Math.sin(phi)) * depth;
    // Where it comes down on the chest or the back it runs into them, with no step.
    const w = wideAt(q.y);
    const under = q.x < w ? DEEP * Math.sqrt(w * w - q.x * q.x) + 0.004 + off - tuck : 0;
    const near = Math.max(0, 1 - Math.abs(z - under) / 0.05);
    const out = under > 0 ? Math.max(z, under) + near * near * 0.0125 : z;
    return V(q.x * side, q.y, -Math.sign(phi) * out);
  };
}

/** The body of it, from the neck to the hem, and all that is sewn on it. */
function body(p: Cloth, cut: BikerCut, signed: boolean) {
  const wear = WEARS[cut.hide];
  const { front: thread, back } = THREAD[cut.hide];
  const metal = METAL[cut.hide];
  const open = !cut.sleeves;
  const dust = (q: THREE.Vector3) =>
    0.16 * ease(q.y, 0.08, -0.05) * (0.6 + 0.6 * noise(q.x * 22, q.y * 22, q.z * 22));
  const heights = (v: number) => mix(0.606, HEM, v ** 0.9);

  for (const side of SIDES) {
    const at = (a: number, y: number, off = 0) => on(side, a, y, off);
    // Two halves, that part round the hole for the arm.
    const half = (from: (y: number) => number, to: (y: number) => number, nu: number) =>
      p.sheet(
        (u, v) => {
          const y = heights(v);
          // Above the neck's edge it lies flat on the shoulders.
          const q = at(mix(from(y), to(y), u), y);
          if (y > 0.59) q.setY(y);
          return q;
        },
        [nu, 56],
        { ...wear, dust, edges: [0, 0, 0.03] },
      );
    const w = (y: number) => (open ? holeAt(y) : 0);
    half(edgeAt, (y) => Math.PI / 2 - w(y), 18);
    half(
      (y) => Math.PI / 2 + w(y),
      () => Math.PI + 0.01,
      24,
    );
    // The front edge and the hem have a thickness.
    const edge = (t: number, off = 0.003) => {
      const y = mix(0.585, HEM, t);
      return at(edgeAt(y), y, off);
    };
    p.edge(edge, 30, 0.0052, wear.base);
    p.edge((t) => at(mix(edgeAt(HEM), Math.PI, t), HEM), 36, 0.0058, wear.base);
    // The seams: the side, the yoke behind and in front, two down the back.
    const seam = (a: (t: number) => number, y: (t: number) => number, colour: string) =>
      stitches(p, (t, o) => at(a(t) + o * 0.024, y(t) - o * 0.001, 0.0035), colour);
    const low = (t: number) => mix(HOLE.y - HOLE.high - 0.01, HEM + 0.045, t);
    if (!cut.laced) seam(() => Math.PI / 2, low, thread);
    seam(
      (t) => mix(Math.PI - 0.62, Math.PI - 0.42, t),
      // Under the sign they start below it.
      (t) => mix(signed ? 0.1 : 0.45, HEM + 0.045, t),
      back,
    );
    stitches(
      p,
      (t, o) => at(mix(Math.PI / 2 + HOLE.wide, Math.PI, t), 0.478 - o * 0.009, 0.0035),
      back,
    );
    if (cut.pockets === 'flaps')
      stitches(
        p,
        (t, o) => at(mix(edgeAt(0.44), Math.PI / 2 - HOLE.wide, t), 0.448 - o * 0.009, 0.0035),
        thread,
        8,
      );

    if (open) {
      const rim = holeRim(side, 0.001);
      p.add(
        'soft',
        cord(rim, cut.frayed ? 0.0045 : 0.0075, true, 6, 1),
        cut.frayed ? wear.worn : wear.base,
      );
      if (cut.frayed) {
        const heart = on(side, Math.PI / 2, HOLE.y);
        for (let i = 0; i < p.n(150); i++) {
          const k = (i / p.n(150)) * rim.length;
          const c = rim[Math.floor(k)].clone().lerp(rim[(Math.floor(k) + 1) % rim.length], k % 1);
          const n = (s: number) => noise(i * 1.7, s * 3.1, side * 5);
          const way = heart.clone().sub(c).normalize().multiplyScalar(0.35);
          way
            .add(outOf(c).multiplyScalar(0.55 + 0.4 * n(1)))
            .add(V(0.35 * n(2), -0.55 + 0.4 * n(3), 0.5 * n(4)));
          const long = 0.017 + 0.013 * n(5);
          const mid = c.clone().addScaledVector(way, long * 0.55);
          const end = c
            .clone()
            .addScaledVector(way, long)
            .add(V(0, -0.25 * long, 0));
          p.add('soft', cord([c, mid, end], 0.0011, false, 3, 1), i % 3 ? '#c9cdc6' : wear.worn);
        }
      }
    }

    if (cut.front === 'zip') {
      const from = cut.lapels ? 0.2 : 0.55;
      zip(p, (t) => edge(mix((0.585 - from) / (0.585 - HEM), 0.98, t), 0.007), from - HEM, metal);
      if (side > 0) pull(p, edge(0.9, 0.012), metal);
    } else {
      // The band the buttons sit on.
      stitches(
        p,
        (t, o) => at(edgeAt(mix(0.56, HEM, t)) + 0.05 + o * 0.12, mix(0.56, HEM, t), 0.0035),
        thread,
        24,
      );
      for (let i = 0; i < 6; i++) {
        const y = 0.49 - i * 0.092;
        snap(p, at(edgeAt(y) + 0.105, y, 0.003), 0.0105, metal);
      }
    }

    if (cut.pockets === 'slits') {
      // One slanted at the chest, one at the hand, each with its zip.
      for (const [a0, y0, a1, y1] of [
        [0.86, 0.245, 1.12, 0.285],
        [0.92, 0.16, 1.14, 0.055],
      ]) {
        const slit = (t: number) => at(mix(a0, a1, t), mix(y0, y1, t), 0.006);
        zip(p, slit, slit(0).distanceTo(slit(1)), metal);
        pull(p, slit(0), metal);
      }
    }
    if (cut.pockets === 'flaps') {
      // A pocket on the chest under a pointed flap, and the seams that run down from it.
      const [a0, a1] = open ? [0.66, 0.94] : [0.7, 1.14];
      const flap = (u: number, v: number, off = 0) => {
        const point = 0.022 * (1 - Math.abs(u * 2 - 1)) * v;
        return at(mix(a0, a1, u), 0.415 - 0.042 * v - point, 0.01 + 0.004 * v + off);
      };
      p.sheet((u, v) => flap(u, v), [12, 6], { ...wear, edges: [0.08, 0, 0.2] });
      const rim = [
        ...line(5, (t) => flap(0, t)),
        ...line(12, (t) => flap(t, 1)),
        ...line(5, (t) => flap(1, 1 - t)),
      ];
      for (let i = 1; i < rim.length; i++)
        p.add('soft', cord([rim[i - 1], rim[i]], 0.0026, false, p.fine ? 5 : 3, 1), thread);
      snap(p, flap(0.5, 0.72, 0.003), 0.0095, metal);
      for (const u of [0.04, 0.96])
        stitches(
          p,
          (t, o) =>
            at(
              mix(mix(a0, a1, u), mix(a0, a1, 0.5 + (u - 0.5) * 0.45), t) + o * 0.02,
              mix(0.37, HEM + 0.04, t),
              0.0035,
            ),
          thread,
        );
    }
    if (cut.laced) {
      // Crossed laces down the side, over a gap.
      const hold = (i: number, s: number) => at(Math.PI / 2 + s * 0.1, 0.2 - i * 0.042, 0.007);
      p.sheet((u, v) => at(Math.PI / 2 + (u - 0.5) * 0.17, mix(0.235, HEM, v), 0.002), [4, 14], {
        base: '#0a0807',
      });
      for (let i = 0; i < 6; i++)
        for (const s of [1, -1]) {
          const [a, b] = [hold(i, s), hold(i + 1, -s)];
          if (i < 5)
            p.add(
              'soft',
              cord(
                [a, a.clone().lerp(b, 0.5).addScaledVector(outOf(a), 0.004), b],
                0.0036,
                false,
                5,
                2,
              ),
              '#6a5442',
            );
          snap(p, a, 0.007, metal);
        }
    }

    // The padded shoulder, on top of it all, with a seam where the sleeve is set in.
    const pad = shoulder(side, cut.sleeves);
    const ribbed = (u: number, v: number) => {
      const rib = Math.abs(Math.sin(v * Math.PI * 13)) ** 0.6;
      const rim = Math.min(1, Math.min(u - 0.2, 0.97 - u) * 9);
      return pad(u, v, rim > 0 ? 0.011 * rib * Math.sqrt(rim) : 0);
    };
    p.sheet(cut.quilted ? ribbed : pad, [20, cut.quilted ? 78 : 30], {
      ...wear,
      dust,
      edges: [0.02, 0, 0],
    });
    p.edge((t) => pad(1, t, 0.001), 30, 0.0042, wear.base);
    if (!cut.quilted)
      for (const off of [0, 1]) p.edge((t) => pad(0.93 - off * 0.05, t, 0.002), 26, 0.0016, thread);
    if (cut.studs)
      // Rows of steel points along the shoulder.
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < 6; i++) {
          const [u, v] = [mix(0.3, 0.9, (i + (r % 2) * 0.5) / 5.5), 0.5 + (r - 1) * 0.12];
          const c = pad(u, v);
          const cone = new THREE.ConeGeometry(0.0095, 0.024, 10);
          const out = pad(u, v, 0.01).sub(c).normalize();
          cone.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), out));
          c.addScaledVector(out, 0.01);
          p.add('metal', cone.translate(c.x, c.y, c.z), metal);
        }

    if (cut.waist === 'band') {
      const band = (u: number, v: number) =>
        at(
          mix(edgeAt(HEM), Math.PI + 0.01, u),
          mix(HEM + 0.042, HEM - 0.004, v),
          0.004 + 0.005 * Math.sin(v * Math.PI),
        );
      p.sheet(band, [40, 6], { ...wear, edges: [0.02, 0.12, 0.12] });
      for (const v of [0.12, 0.88]) p.edge((t) => band(t, v), 30, 0.0017, thread);
      snap(p, at(edgeAt(HEM) + 0.12, HEM + 0.02, 0.008), 0.0105, metal);
    }
    if (cut.waist === 'belt') {
      const belt = (t: number) => at(mix(edgeAt(0) + 0.02, Math.PI + 0.01, t), 0.0, 0.006);
      p.add(
        'soft',
        strap(belt, (t) => outOf(belt(t)), 0.034, 0.008, 40, { ...wear, edges: [0.1, 0, 0] }),
      );
      for (const a of [0.95, 1.75, 2.6]) {
        const loop = (t: number) =>
          at(a, mix(0.026, -0.026, t), 0.008 + 0.009 * Math.sin(t * Math.PI) ** 0.3);
        p.add(
          'soft',
          strap(loop, (t) => outOf(loop(t)), 0.014, 0.003, 8, wear),
        );
      }
      // Undone: the loose end hangs on one side, the frame of its buckle on the other.
      const end = at(edgeAt(0) + 0.02, 0, 0.01);
      const hang = (t: number) =>
        end
          .clone()
          .add(V(-side * 0.012 * Math.sin(t * 2.6), -0.105 * t, 0.014 * Math.sin(t * Math.PI)));
      const long = side > 0 ? 1 : 0.42;
      p.add(
        'soft',
        strap(
          (t) => hang(t * long),
          () => outOf(end),
          0.032,
          0.007,
          12,
          { ...wear, edges: [0.1, 0, 0.1] },
        ),
      );
      if (side < 0) {
        const c = hang(0.6);
        const frame = new THREE.TorusGeometry(0.029, 0.0042, 6, 4).rotateZ(Math.PI / 4);
        p.add(
          'metal',
          put(frame, [c.x, c.y, c.z + 0.006], [0, Math.atan2(end.x, end.z), 0]),
          metal,
        );
        p.add(
          'metal',
          cord(
            [c.clone().add(V(0, 0.018, 0.01)), c.clone().add(V(0, -0.024, 0.012))],
            0.003,
            false,
            6,
            2,
          ),
          metal,
        );
      } else
        for (const t of [0.45, 0.62, 0.79])
          snap(p, hang(t).addScaledVector(outOf(end), 0.007), 0.005, metal);
    }
  }
}

/** Through its points in straight lines, as a cutter draws. */
export const straight = (points: Point[]) => (t: number) => {
  const i = Math.max(
    1,
    points.findIndex(([at]) => at >= t),
  );
  const [[a, x], [b, y]] = [points[i - 1], points[i]];
  return mix(x, y, clamp((t - a) / (b - a)));
};

export function neck(p: Cloth, cut: BikerCut) {
  const wear = WEARS[cut.hide];
  const [thread, metal] = [THREAD[cut.hide].front, METAL[cut.hide]];
  // Cut like the collar of a shirt: a band that stands, and a flat leaf folded down over it, that
  // runs out in a long sharp point on each side.
  const OPEN = 0.62;
  const ring = (s: number, r: number, y: number) => {
    const a = Math.PI + s * (Math.PI - OPEN);
    return V(Math.sin(a) * r, y, Math.cos(a) * r * 0.92);
  };
  const fold = (s: number) => ring(s, 0.134, mix(0.668, 0.636, Math.abs(s) ** 2));
  const reach = (at: Point[]) => straight(at);
  const [x, y, z] = [
    reach([
      [0, 0],
      [0.3, 0.158],
      [0.56, 0.212],
      [0.8, 0.205],
      [1, 0.158],
    ]),
    reach([
      [0, 0.588],
      [0.3, 0.604],
      [0.56, 0.614],
      [0.8, 0.572],
      [1, 0.47],
    ]),
    reach([
      [0, -0.186],
      [0.3, -0.132],
      [0.56, 0.006],
      [0.8, 0.14],
      [1, 0.246],
    ]),
  ];
  const edge = (s: number) => V(-Math.sign(s) * x(Math.abs(s)), y(Math.abs(s)), z(Math.abs(s)));
  const leaf = (u: number, v: number, off = 0) => {
    const s = u * 2 - 1;
    const q = fold(s).lerp(edge(s), v);
    // Stiff, but not a board.
    const bow = off + 0.008 * Math.sin(v * Math.PI);
    q.add(V(q.x, 0.12, q.z).normalize().multiplyScalar(bow));
    // In front it lies on the chest, over a lapel if there is one.
    const w = wideAt(q.y);
    if (q.z > 0 && Math.abs(q.x) < w) {
      const chest = DEEP * Math.sqrt(w * w - q.x * q.x) + (cut.lapels ? 0.03 : 0.014) + off;
      q.setZ(mix(q.z, Math.max(q.z, chest), ease(v, 0, 0.35)));
    }
    return q;
  };
  p.sheet((u, v) => ring(u * 2 - 1, 0.12, 0.58).lerp(fold(u * 2 - 1), v), [48, 5], wear);
  p.sheet((u, v) => leaf(u, v), [70, 12], { ...wear, edges: [0.02, 0.05, 0.08] });
  p.edge((t) => fold(t * 2 - 1), 48, 0.0048, wear.base);
  const rim = [
    ...line(8, (t) => leaf(0, t)),
    ...line(70, (t) => leaf(t, 1)).slice(1),
    ...line(8, (t) => leaf(1, 1 - t)).slice(1),
  ];
  for (let i = 1; i < rim.length; i++)
    p.add('soft', cord([rim[i - 1], rim[i]], 0.004, false, p.fine ? 6 : 3, 1), wear.base);
  p.edge((t) => leaf(mix(0.03, 0.97, t), 0.9, 0.0025), 70, 0.0015, thread);
  if (cut.lapels) for (const u of [0.028, 0.972]) snap(p, leaf(u, 0.86, 0.004), 0.0085, metal);
  if (cut.studs)
    for (let i = 0; i < 17; i++) {
      const c = leaf(mix(0.07, 0.93, i / 16), 0.78, 0.002);
      const cone = new THREE.ConeGeometry(0.0085, 0.02, 10);
      cone.applyQuaternion(
        new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(c.x, 0.13, c.z).normalize()),
      );
      p.add('metal', cone.translate(c.x, c.y + 0.004, c.z), metal);
    }
  if (!cut.lapels) return;

  for (const side of SIDES) {
    // The lapel: the front folded back wide over the chest, with the other half of the zip on it.
    const broad = straight([
      [0, 0.1],
      [0.14, 0.172],
      [1, 0.004],
    ]);
    const lapel = (u: number, v: number, off = 0) => {
      const y = mix(0.545, 0.19, v);
      const roll = Math.sin(Math.min(1, u * 3) * Math.PI * 0.5);
      return on(
        side,
        edgeAt(y) + (u * broad(v)) / wideAt(y),
        y + 0.03 * u * ease(v, 0.4, 0.1),
        0.004 + 0.016 * roll - 0.006 * u + off,
      );
    };
    p.sheet((u, v) => lapel(u, v), [12, 30], { ...wear, edges: [0.06, 0.03, 0.03] });
    p.add(
      'soft',
      cord([...line(6, (t) => lapel(t, 0)), ...line(28, (t) => lapel(1, t))], 0.0042, false, 6, 1),
      wear.base,
    );
    zip(p, (t) => lapel(0.9, mix(0.1, 0.96, t), 0.004), 0.32, metal);
    snap(p, lapel(0.72, 0.1, 0.004), 0.0095, metal);
  }
}

/** A sleeve set in under the padded shoulder: whole, or rolled up over the elbow. */
export function sewSleeve(
  arm: HungLimb,
  side: 1 | -1,
  mats: Mats,
  cut: BikerCut,
  rolled: boolean,
  fine: boolean,
) {
  const wear = WEARS[cut.hide];
  const [thread, metal] = [THREAD[cut.hide].front, METAL[cut.hide]];
  const folds = (a: number, y: number) =>
    0.011 * crease(Math.sin(a) * 1.2 + side * 5, y * 17, Math.cos(a) * 1.2) +
    0.005 * noise(Math.sin(a) * 1.5, y * 9 + side * 4, Math.cos(a) * 1.5);
  const up = new Cloth(fine);
  const foot: Point[] = rolled
    ? [
        [0.086, -0.235],
        [0.09, -0.18],
      ]
    : [
        [0.064, -ARM[0] - 0.045],
        [0.077, -ARM[0] + 0.02],
        [0.084, -0.2],
      ];
  const cap = through([
    ...foot,
    [0.093, -0.1],
    [HEAD, -0.03],
    ...line(4, (t): Point => {
      const a = mix(0.25, Math.PI / 2 - 0.02, t);
      return [Math.cos(a) * HEAD, Math.sin(a) * HEAD];
    }),
  ]);
  const upper = (u: number, v: number, off = 0) => {
    const a = u * Math.PI * 2;
    const { x, y } = cap(v);
    // Smooth where it turns under the shoulder.
    const w = x + folds(a, y) * ease(y, 0.02, -0.09) + off;
    return V(Math.sin(a) * w, y, Math.cos(a) * w);
  };
  up.sheet((u, v) => upper(u, v), [32, 36], wear, true);
  if (rolled) {
    // Turned back twice, so its inside shows.
    const cuff = straight([
      [0, 0.074],
      [0.12, 0.096],
      [0.4, 0.102],
      [0.5, 0.097],
      [0.58, 0.104],
      [0.9, 0.107],
      [1, 0.086],
    ]);
    const high = straight([
      [0, -0.246],
      [0.12, -0.262],
      [0.5, -0.226],
      [0.58, -0.228],
      [0.9, -0.182],
      [1, -0.172],
    ]);
    up.sheet(
      (u, v) => {
        const a = u * Math.PI * 2;
        const w = cuff(v) + 0.003 * noise(Math.sin(a) * 2, v * 3 + side, Math.cos(a) * 2);
        const y = high(v) + 0.006 * Math.sin(a + side);
        return V(Math.sin(a) * w, y, Math.cos(a) * w);
      },
      [36, 26],
      { ...LINING[cut.hide], edges: [0, 0.05, 0.08] },
      true,
    );
  }
  up.into(arm.group, mats, 'sleeve');
  if (rolled) return;

  const low = new Cloth(fine);
  const fore = through([
    [0.05, -0.282],
    [0.06, -0.286],
    [0.063, -0.272],
    [0.064, -0.17],
    [0.074, -0.06],
    [0.073, 0.02],
    [0.03, 0.062],
  ]);
  const lower = (u: number, v: number, off = 0) => {
    const a = u * Math.PI * 2;
    const { x, y } = fore(v);
    const w = x + folds(a, y) * ease(y, -0.27, -0.2) + off;
    return V(Math.sin(a) * w, y, Math.cos(a) * w);
  };
  low.sheet((u, v) => lower(u, v), [30, 32], { ...wear, edges: [0, 0.08, 0] }, true);
  const outside = side > 0 ? 0.32 : 0.68;
  if (cut.quilted) {
    // Ribs over the elbow.
    const mid = side > 0 ? 0.42 : 0.58;
    const pad = (u: number, v: number) => {
      const rib = Math.abs(Math.sin(v * Math.PI * 6)) ** 0.6;
      const rim = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 8) ** 0.5;
      const a = (mid + (u - 0.5) * 0.36) * Math.PI * 2;
      const y = mix(0.03, -0.13, v);
      const w = 0.079 + 0.013 * rib * rim;
      return V(Math.sin(a) * w, y, Math.cos(a) * w);
    };
    low.sheet(pad, [14, 44], { ...wear, edges: [0.05, 0.03, 0.03] });
  }
  const way = (t: number) => lower(outside, mix(0.3, 0.5, t), 0.001);
  if (cut.front === 'zip') {
    zip(low, way, way(0).distanceTo(way(1)), metal);
    pull(low, way(0.96), metal);
  } else snap(low, lower(outside, 0.28, 0.002), 0.0095, metal);
  low.add(
    'soft',
    cord(line(30, (t) => lower(t, 0.33, 0.002)).slice(0, -1), 0.0018, true, 4, 1),
    thread,
  );
  low.into(arm.low, mats, 'sleeve');
}

/** Which jacket, and how it is worn. */
export interface BikerWear {
  kind: BikerKind;
  /** The Dust Riders' sign on the back. */
  sign?: boolean;
  /** Its sleeves rolled up over the elbows. */
  rolled?: boolean;
}

/** Puts it on. Where `armsShow`, the robot's own arms go under it. */
export function bikerJacket(
  top: THREE.Group,
  arms: [HungLimb, HungLimb],
  mats: Mats,
  { kind, sign = false, rolled = false }: BikerWear,
  fine = true,
) {
  const cut = cutOf(kind);
  const mine = bikerMats(mats, cut.hide);
  const p = new Cloth(fine);
  body(p, cut, sign);
  neck(p, cut);
  if (sign) sewSign(p, cut.hide);
  p.into(top, mine, 'biker');
  if (cut.sleeves)
    SIDES.forEach((side, i) => {
      sewSleeve(arms[i], side, mine, cut, rolled, fine);
    });
}

/** Whether the arms of the robot show, whole or from the elbow. */
export const armsShow = ({ kind, rolled }: BikerWear) => !cutOf(kind).sleeves || !!rolled;

const BOOT: Wear = { base: '#15110f', worn: '#5b4c42', deep: '#050404', folds: 0.7 };

/** From the knee down: a tall black boot, a strap round its top and one over the foot. */
export function bikerBoot(leg: HungLimb, side: 1 | -1, mats: Mats, fine = true) {
  const mine = bikerMats(mats, 'leather');
  const p = new Cloth(fine);
  const shaft = through([
    [0.06, -LEG[1] - 0.012],
    [0.064, -0.41],
    [0.072, -0.33],
    [0.084, -0.25],
    [0.093, -0.17],
    [0.095, -0.125],
    [0.089, -0.121],
    [0.08, -0.14],
  ]);
  const at = (u: number, v: number, off = 0) => {
    const a = u * Math.PI * 2;
    const { x, y } = shaft(v);
    const w =
      x +
      off +
      0.006 * Math.sin(y * 95 + 1.2 * Math.sin(a + side)) * ease(y, -0.31, -0.42) +
      0.005 * noise(Math.sin(a) * 1.8, y * 8 + side, Math.cos(a) * 1.8);
    return V(Math.sin(a) * w, y, Math.cos(a) * w * 1.06);
  };
  p.sheet((u, v) => at(u, v), [30, 36], { ...BOOT, edges: [0, 0, 0.05] }, true);
  const ring = (y: number, r: number, tilt: number) => (t: number) => {
    const a = t * Math.PI * 2;
    return V(Math.sin(a) * r, y + tilt * Math.cos(a), Math.cos(a) * r * 1.06);
  };
  for (const on of [ring(-0.155, 0.094, 0), ring(-0.408, 0.073, 0.012)]) {
    p.add(
      'soft',
      strap(on, (t) => on(t).setY(0), 0.024, 0.007, p.n(30), BOOT),
    );
    // A plain steel ring on the outside.
    const c = on(side > 0 ? 0.25 : 0.75);
    p.add(
      'metal',
      put(
        new THREE.TorusGeometry(0.0165, 0.0036, 6, p.n(18)),
        [c.x + side * 0.009, c.y, c.z],
        [0, Math.PI / 2, 0],
      ),
      METAL.leather,
    );
  }
  p.into(leg.low, mine, 'shin');
  bootFoot(leg, mine, BOOT, false, 0.16);
}
