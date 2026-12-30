/**
 * Heads for Treads, who leads a pack (docs/specs/drive-scavengers.md, "Treads"). Asked 2026-12-29 by
 * Vikash: "his head can be more cool somehow. More badass. Not exaggerated or overwhelmed". Each keeps
 * the exhaust pipes at the sides, which he liked, and is made of one idea only.
 */

import * as THREE from 'three';
import { body, melt, type Solid, smooth, V } from '@/components/dali/solids';
import { box, C, mesh } from '@/components/pirates/paint';
import { finish, putEar, type RobotHead } from '@/components/robots/head';
import {
  ahead,
  bar,
  bead,
  bolts,
  hang,
  pipe,
  ring,
  type Site,
  shop,
  slab,
  type Tone,
  turned,
} from '@/components/robots/kit';
import { NECKS } from '@/components/robots/necks';
import {
  both,
  hinges,
  hole,
  human,
  hungOpen,
  inside,
  mandible,
  round,
  skin,
  teeth,
} from './skulls';

const IRON = '#6e5f52';
/** The light in his eyes: coals, not lamps. */
const EMBER = '#ff4a10';

/** Paint, dark in whatever was cut out of it. */
const paint = (s: Site, holes: Solid) => (x: number, y: number, z: number) =>
  C(s.t.plate)
    .clone()
    .lerp(C('#140c08'), smooth(0.003, 0.012, holes(x, y, z)));

/** An ember far back in each hole, `long` to each side and `high`, leaning in to the nose. */
function eyes(s: Site, at: THREE.Vector3, [long, high]: [number, number], lean = 0.3) {
  for (const q of [-1, 1]) {
    const o = hang(s.g, V(q * at.x, at.y, at.z));
    o.rotation.z = q * lean;
    bead(s, o, high, V(0, 0, 0), s.p.glow(EMBER, 1.5)).scale.set(long / high, 1, 1);
    const air = bead(s, o, high * 2.4, V(0, 0, 0), s.p.aura(EMBER, 0.35));
    air.scale.set(long / high, 1, 1);
    air.castShadow = false;
  }
}

/** The pipes at the sides, one size under those he had. */
const pipes = (s: Site, x: number, y: number, z: number) => {
  for (const q of [-1, 1]) putEar(s, 'exhaust', q, V(q * x, y, z), 0.92);
};

/** A weld: a row of small beads. */
function weld(s: Site, line: THREE.Vector3[], r = 0.0042) {
  const n = Math.round(line[0].distanceTo(line[line.length - 1]) / (r * 1.1));
  const path = new THREE.CatmullRomCurve3(line);
  const m = s.p.worn('#54453a', false, 0.42);
  for (let i = 0; i <= n; i++) bead(s, s.g, r * (i % 3 ? 1 : 1.18), path.getPoint(i / n), m);
}

/** A low iron skull, wide at the back, its brow drawn down to the middle. */
const brute: Solid = body([
  [box([0, 0.05, -0.016], [0.082, 0.066, 0.092], 0.036), 0],
  [
    (x, y, z) =>
      box([0, 0.03, 0.066], [0.079, 0.014, 0.026], 0.008)(x, y - 0.3 * Math.abs(x), z) * 0.94,
    0.014,
  ],
  ...both((q) => [[box([q * 0.056, -0.012, 0.03], [0.02, 0.02, 0.036], 0.01), 0.014]]),
  [box([0, -0.04, 0.02], [0.05, 0.05, 0.046], 0.018), 0.016],
]);

type Build = (s: Site) => void;

const BUILD = {
  /** A bear trap for a jaw. */
  trap(s) {
    const { p, t, g } = s;
    const f: Solid = (x, y, z) => {
      const a = Math.abs(x);
      // Two slits under the brow, and the dark behind the trap.
      let d = hole(
        brute(x, y, z),
        box([0.038, 0.004, 0.09], [0.026, 0.0085, 0.05], 0.003)(a, y - 0.3 * (a - 0.02), z),
        0.003,
      );
      d = hole(d, box([0, -0.062, 0.07], [0.044, 0.028, 0.05], 0.01)(x, y, z), 0.004);
      return d;
    };
    mesh(skin(s, f, paint(s, inside(brute))), p.skin(true), g);
    eyes(s, V(0.037, 0.008, 0.05), [0.016, 0.0042]);
    const iron = p.worn(IRON, false, 0.36);
    // Two bows that shut on each other: flat iron, its teeth past one another.
    const R = 0.092;
    for (const up of [1, -1]) {
      const bow = hang(g, V(0, -0.056 + up * 0.0215, 0.006));
      bow.rotation.x = up * -0.1 + 0.06;
      const flat = new THREE.Shape();
      flat.absarc(0, 0, R + 0.005, Math.PI, Math.PI * 2, false);
      flat.absarc(0, 0, R - 0.006, Math.PI * 2, Math.PI, true);
      const o = hang(bow, V(0, -0.005, 0));
      o.rotation.x = -Math.PI / 2;
      slab(s, o, flat, 0.01, iron, 0.0014);
      const n = up > 0 ? 10 : 9;
      for (let i = 0; i < n; i++) {
        const a = (((i + 0.5) / n) * 2 - 1) * 1.32;
        const long = 0.034 - 0.006 * Math.abs(a);
        const c = mesh(
          new THREE.ConeGeometry(0.0082, long, 4),
          p.worn('#a39382', false, 0.26),
          bow,
        );
        c.scale.z = 0.62;
        c.position.set(Math.sin(a) * R, (-up * long) / 2, Math.cos(a) * R);
        c.rotation.set(up > 0 ? Math.PI : 0, up > 0 ? -a : a, 0);
      }
    }
    // What pulls it shut, at each ear.
    for (const q of [-1, 1]) {
      const o = hang(g, V(q * 0.09, -0.056, 0.004), V(q, 0, 0));
      bar(s, o, 0.017, -0.012, 0.012, p.worn(t.dark));
      bar(s, o, 0.0075, 0.01, 0.018, p.worn(t.trim), 6);
      for (let i = 0; i < 3; i++) ring(s, o, 0.0195, 0.0032, -0.008 + i * 0.0068, iron);
    }
    bolts(s, hang(g, V(0, 0.09, 0.056), V(0, 0.75, 1)), 2, 0.034, 0, 0.0058, p.worn(t.trim));
    pipes(s, 0.08, 0.042, -0.024);
  },

  /** One thick plate welded over whatever was there, and a tyre's tread for a crest. */
  mask(s) {
    const { p, t, g } = s;
    const dome: Solid = box([0, 0.048, -0.02], [0.08, 0.074, 0.088], 0.042);
    mesh(
      skin(s, dome, () => C(t.second).clone()),
      p.skin(true),
      g,
    );
    // The plate is bent once, down its middle.
    const wide = (y: number) => 0.083 - 0.42 * Math.max(0, -y - 0.018);
    const plate: Solid = (x, y, z) => {
      const a = Math.abs(x);
      const front = 0.103 - 0.36 * a - 1.6 * a * a - 0.16 * Math.max(0, y - 0.03);
      const d = Math.max(
        Math.abs(z - front) - 0.0055,
        a - wide(y),
        y - 0.112 + 0.2 * a,
        -0.124 - y,
      );
      let q = d * 0.8;
      q = hole(
        q,
        box([0.04, 0.02, 0.08], [0.027, 0.0068, 0.06], 0.003)(a, y - 0.34 * (a - 0.04), z),
        0.002,
      );
      for (let i = 0; i < 3; i++)
        q = hole(
          q,
          box([0.017 + i * 0.015, -0.068, 0.08], [0.0034, 0.022 - i * 0.004, 0.06], 0.003)(a, y, z),
          0.0015,
        );
      return q;
    };
    mesh(
      skin(s, plate, () => C(t.plate).clone()),
      p.skin(true),
      g,
    );
    mesh(
      skin(
        s,
        (x, y, z) => box([0, -0.03, 0.012], [0.058, 0.076, 0.052], 0.02)(x, y, z),
        () => C('#1a110c').clone(),
      ),
      p.skin(false),
      g,
    );
    eyes(s, V(0.041, 0.02, 0.068), [0.017, 0.0038]);
    // Somebody once hit it hard enough to split it. It was welded, not well.
    const on = (x: number, y: number) => V(x, y, ahead(plate, x, y) + 0.001);
    weld(s, [on(0.018, 0.1), on(0.026, 0.068), on(0.046, 0.046)]);
    weld(s, [on(0.056, -0.002), on(0.05, -0.03), on(0.054, -0.05)], 0.0036);
    for (const q of [-1, 1])
      for (const [x, y] of [
        [0.068, 0.078],
        [0.074, -0.006],
        [0.036, -0.108],
      ])
        bar(s, hang(g, on(q * x, y), V(q * 0.5, 0, 1)), 0.0062, -0.004, 0.005, p.worn(t.trim), 12);
    crest(s, 0.128);
    pipes(s, 0.078, 0.036, -0.026);
  },

  /** An engine: one lamp, a jaw like a sump, a few fins, and a round cap with the tyre's tread for a
   * crest. His pick, 2026-12-29: "head number 3 … but with the crest of the guys on the right". */
  engine(s) {
    const { p, t, g } = s;
    const iron = p.worn(IRON, false, 0.4);
    const core: Solid = body([
      [box([0, 0.0, -0.012], [0.07, 0.066, 0.074], 0.026), 0],
      [
        (x, y, z) => (Math.hypot(x / 0.089, (y - 0.048) / 0.08, (z + 0.014) / 0.1) - 1) * 0.08,
        0.02,
      ],
      [box([0, -0.072, 0.012], [0.062, 0.036, 0.072], 0.02), 0.02],
    ]);
    const f: Solid = (x, y, z) =>
      hole(core(x, y, z), Math.max(Math.hypot(x, y - 0.014) - 0.04, 0.02 - z), 0.004);
    mesh(skin(s, f, paint(s, inside(core))), p.skin(true), g);
    // Fins, cut away in front for the lamp.
    const fin = (w: number, d: number) => {
      const o = new THREE.Shape();
      const r = 0.03;
      o.moveTo(-w + r, -d);
      o.lineTo(w - r, -d);
      o.quadraticCurveTo(w, -d, w, -d + r);
      o.lineTo(w, d - r);
      o.quadraticCurveTo(w, d, w - r, d);
      o.lineTo(-w + r, d);
      o.quadraticCurveTo(-w, d, -w, d - r);
      o.lineTo(-w, -d + r);
      o.quadraticCurveTo(-w, -d, -w + r, -d);
      return o;
    };
    for (let i = 0; i < 4; i++) {
      const o = hang(g, V(0, 0.03 - i * 0.0165, -0.034));
      o.rotation.x = -Math.PI / 2;
      slab(s, o, fin(0.09, 0.07), 0.005, i % 3 ? iron : p.worn(t.plate, true));
    }
    const eye = hang(g, V(0, 0.014, 0.05));
    turned(
      s,
      eye,
      [
        [0.041, -0.02],
        [0.052, 0.01],
        [0.054, 0.03],
        [0.049, 0.034],
        [0.045, 0.028],
        [0.04, -0.01],
      ],
      p.worn(t.trim),
      56,
    );
    const glass = mesh(new THREE.SphereGeometry(0.043, p.n(40), p.n(24)), p.black(), eye);
    glass.scale.z = 0.4;
    glass.position.z = 0.012;
    bead(s, eye, 0.0075, V(0, 0, 0.026), p.glow(EMBER, 1.6));
    bead(s, eye, 0.03, V(0, 0, 0.024), p.aura(EMBER, 0.45)).castShadow = false;
    // Bars over the lamp, one of them bent.
    for (const [y, sag] of [
      [0.017, 0],
      [-0.017, -0.008],
    ])
      pipe(s, eye, [V(-0.05, y, 0.03), V(0, y + sag, 0.043), V(0.05, y, 0.03)], 0.0036, iron);
    // The lid over it.
    const lid: Solid = (x, y, z) =>
      box([0, 0.04, 0.078], [0.066, 0.008, 0.03], 0.005)(x, y - 0.24 * Math.abs(x), z);
    mesh(
      skin(s, lid, () => C(t.plate).clone()),
      p.skin(true),
      g,
    );
    // The mouth: a sump's grate, its bars set close.
    for (let i = -4; i <= 4; i++) {
      const z = ahead(f, i * 0.0112, -0.05);
      bar(s, hang(g, V(i * 0.0112, -0.095, z + 0.001), V(0, 1, 0)), 0.0042, 0, 0.046, iron, 14);
    }
    for (const y of [-0.047, -0.097])
      slab(s, hang(g, V(0, y, 0.066)), lip(), 0.024, p.worn(t.trim), 0.001);
    crest(s, 0.127, 1.1);
    pipes(s, 0.088, 0.0, -0.034);
  },

  /** An iron skull in half a helmet. */
  skull(s) {
    const { p, t, g } = s;
    const f: Solid = (x, y, z) => round(human(x, y, z), x, y, z);
    const iron = p.skin(false);
    const grey = C(IRON);
    mesh(
      skin(s, f, (x, y, z) =>
        grey.clone().lerp(C('#120b08'), smooth(0.003, 0.012, inside(human)(x, y, z))),
      ),
      iron,
      g,
    );
    eyes(s, V(0.034, 0.005, 0.03), [0.0062, 0.0056]);
    const jaw = hungOpen(g, V(0, -0.02, -0.012), 0.05);
    mesh(
      skin(s, mandible, () => C('#54463b').clone()),
      iron,
      jaw,
    );
    const tooth = p.worn('#b7a78f', false, 0.3);
    teeth(s, g, { n: 10, w: 0.034, y: -0.068, z: 0.028, deep: 0.05, high: 0.02 }, tooth);
    teeth(
      s,
      jaw,
      { n: 10, w: 0.032, y: -0.099, z: 0.022, deep: 0.046, high: 0.02, up: true },
      tooth,
    );
    hinges(s, 0.07, -0.018, -0.012, 0.016);
    // The helmet: beaten iron, down over the brow and the back of the neck.
    const shell: Solid = (x, y, z) => {
      const d = Math.hypot(x / 0.088, (y - 0.046) / 0.092, (z + 0.026) / 0.112) - 1;
      const edge = 0.032 + 0.16 * Math.max(0, z) + 0.5 * Math.min(0, z + 0.03);
      const k = Math.max(Math.abs(d) * 0.09 - 0.0042, edge - y);
      const lip = Math.max(Math.abs(d - 0.03) * 0.09 - 0.0065, Math.abs(y - edge - 0.007) - 0.008);
      return melt(k, lip, 0.004) * 0.85;
    };
    const wide = (geo: Solid) =>
      mesh(
        skin(s, geo, () => C(t.plate).clone()),
        p.skin(true),
        g,
      );
    wide(shell);
    crest(s, 0.137, 0.8);
    pipes(s, 0.09, 0.012, -0.036);
  },
} satisfies Record<string, Build>;

/** Rubber blocks over the crown from the brow to the nape, as they were on the tyre. */
function crest(s: Site, top: number, size = 1) {
  const { p, g } = s;
  const rubber = p.pad('#2b2420');
  const [cy, r] = [0.03, top - 0.03];
  const n = 13;
  for (let i = 0; i < n; i++) {
    const a = -0.72 + (i / (n - 1)) * 2.5;
    const o = hang(g, V(0, cy + Math.cos(a) * r, -0.02 - Math.sin(a) * (r + 0.006)));
    o.rotation.x = -a;
    const high = size * (0.017 + 0.007 * Math.sin((i / (n - 1)) * Math.PI));
    for (const q of [-1, 1]) {
      const b = mesh(new THREE.BoxGeometry(0.0125 * size, high, 0.0125), rubber, o);
      b.position.set(q * 0.0078 * size, high / 2, q * 0.0032);
      b.rotation.y = q * 0.4;
    }
    const base = mesh(new THREE.BoxGeometry(0.031 * size, 0.007, 0.021), rubber, o);
    base.position.y = 0.001;
  }
}

/** One lip of the grate. */
function lip() {
  const o = new THREE.Shape();
  o.moveTo(-0.055, -0.005);
  o.lineTo(0.055, -0.005);
  o.lineTo(0.051, 0.005);
  o.lineTo(-0.051, 0.005);
  return o;
}

export type LeaderHead = keyof typeof BUILD;
export const LEADER_HEADS = Object.keys(BUILD) as LeaderHead[];

export function leaderHead(
  name: LeaderHead,
  t: Tone,
  env: THREE.Texture | null,
  fine = true,
): RobotHead {
  const g = new THREE.Group();
  const s: Site = { p: shop(env, fine), g, t };
  BUILD[name](s);
  NECKS.bellows(s, g);
  return finish(g);
}
