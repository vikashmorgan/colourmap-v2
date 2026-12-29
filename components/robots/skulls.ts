/**
 * The shapes a robot's head can start from (docs/specs/drive-robot-heads.md). A skull is a solid, so a
 * face can cut its window into it, and any other part can find its skin and stand on it.
 */

import * as THREE from 'three';
import { body, egg, melt, rod, type Solid, skinOf, smooth, V } from '@/components/dali/solids';
import { box, C, cut } from '@/components/pirates/paint';
import {
  ahead,
  bar,
  bolts,
  cog,
  hang,
  lamp,
  meet,
  pipe,
  ring,
  type Site,
  turned,
  turning,
} from './kit';

export interface Skull {
  /** Before anything is cut in it: what the other parts stand on. */
  whole: Solid;
  /** Lines, gaps and holes of its own. */
  carved?: (d: number, x: number, y: number, z: number) => number;
  /** What part of it is of the second colour, 0 to 1. */
  second?: (x: number, y: number, z: number) => number;
  /** The middle of the face, how big a face can be on it (1 is usual), and where its mouth is. */
  eye: number;
  size: number;
  mouth: number;
  /** Where the ears sit. */
  ear: [y: number, z: number];
  /** Half the box it is in. */
  reach?: [number, number, number];
  /** What is inside it, or on it. */
  more?: (s: Site) => void;
  /** What belongs to its lower part: gone when it is short. */
  below?: (s: Site) => void;
  /** Where it ends when it is short; usual: just under a big glass eye. */
  low?: number;
  /** Where it is cut flat for a glass dome. */
  high?: number;
}

const line = (d: number, g: number) => cut(d, Math.abs(g) - 0.0015, 0.0038);
const back =
  (at: number, w = 0.002) =>
  (_x: number, _y: number, z: number) =>
    smooth(at + w, at - w, z);

/** One smooth egg with a jaw: the shipyard robot's, the one all the first heads had. */
const bell: Skull = {
  whole: body([
    [egg([0, 0.03, -0.012], [0.086, 0.098, 0.1]), 0],
    [box([0, -0.03, 0.03], [0.07, 0.085, 0.064], 0.04), 0.05],
    [rod([-0.02, -0.108, 0.05], [0.02, -0.108, 0.05], 0.022), 0.03],
  ]),
  carved: (d, _x, _y, z) => line(d, z + 0.005),
  second: back(-0.005),
  eye: 0.016,
  size: 1,
  mouth: -0.072,
  ear: [0.012, -0.012],
};

/** A crate with round corners, wider at the top: blunt, stubborn. */
const crate: Skull = {
  whole: (x, y, z) => {
    const k = 1 - 0.24 * smooth(0.03, -0.12, y);
    return (
      box([0, 0.006, -0.008], [0.086, 0.112, 0.092], 0.026)(
        x / k,
        y,
        z / (1 - 0.1 * smooth(0, -0.12, y)),
      ) * 0.8
    );
  },
  carved: (d, x, y, z) => {
    let q = line(d, z + 0.03);
    q = line(q, y - 0.082);
    return z < -0.03 ? line(q, Math.abs(x) - 0.035) : q;
  },
  second: (_x, y, z) => Math.max(smooth(0.08, 0.084, y), smooth(-0.028, -0.032, z)),
  eye: 0.024,
  size: 1.08,
  mouth: -0.066,
  ear: [0.014, -0.01],
};

/** Long and narrow, drawn out behind like something fast. */
const hound: Skull = {
  whole: body([
    [egg([0, 0.028, -0.05], [0.07, 0.078, 0.135]), 0],
    [box([0, -0.034, 0.03], [0.052, 0.068, 0.062], 0.034), 0.05],
    [rod([0, 0.074, -0.06], [0, 0.085, -0.17], 0.022, 0.01), 0.05],
  ]),
  carved: (d, _x, y, z) => {
    let q = line(d, z + 0.028 + 0.5 * (y - 0.01));
    q = line(q, z + 0.075 + 0.5 * (y - 0.01));
    return q;
  },
  second: (_x, y, z) => smooth(-0.026, -0.03, z + 0.5 * (y - 0.01)),
  eye: 0.016,
  size: 0.86,
  mouth: -0.062,
  ear: [0.006, -0.03],
  reach: [0.1, 0.16, 0.21],
};

/** A boiler lying across: its two round ends are where the ears go. */
const boiler: Skull = {
  whole: body([
    [
      (x, y, z) => {
        const a = Math.hypot(y - 0.022, z + 0.004) - 0.088;
        const b = Math.abs(x) - 0.092;
        return (
          Math.hypot(Math.max(a + 0.014, 0), Math.max(b + 0.014, 0)) +
          Math.min(0, Math.max(a, b) + 0.014) -
          0.014
        );
      },
      0,
    ],
    [box([0, -0.07, 0.014], [0.048, 0.044, 0.05], 0.02), 0.02],
  ]),
  carved: (d, x, y) => (y > -0.06 ? line(d, Math.abs(x) - 0.066) : d),
  second: (x, y) =>
    Math.max(smooth(0.064, 0.068, Math.abs(x)) * (y > -0.05 ? 1 : 0), smooth(-0.056, -0.064, y)),
  eye: 0.022,
  size: 0.96,
  low: -0.06,
  mouth: -0.074,
  ear: [0.022, -0.004],
  more: (s) => {
    for (const q of [-1, 1]) {
      const o = hang(s.g, V(q * 0.079, 0.022, -0.004), V(q, 0, 0));
      bolts(s, o, 12, 0.079, 0.0135, 0.0036, s.p.worn(s.t.trim));
    }
  },
};

/** A hammer: a wide beam of a brow on a narrow jaw, its ears far apart. */
const hammer: Skull = {
  whole: body([
    [box([0, 0.046, -0.004], [0.122, 0.044, 0.07], 0.026), 0],
    [box([0, -0.05, 0.004], [0.052, 0.072, 0.056], 0.026), 0.034],
  ]),
  carved: (d, x, _y, z) => line(line(d, Math.abs(x) - 0.088), z + 0.03),
  second: (x, y) => Math.max(smooth(0.086, 0.09, Math.abs(x)), smooth(-0.012, -0.02, y)),
  eye: 0.044,
  size: 0.9,
  low: -0.004,
  mouth: -0.066,
  ear: [0.046, -0.006],
  reach: [0.14, 0.15, 0.1],
};

/** A pan lid on a drum: the rim shades its face. */
const lantern: Skull = {
  whole: body([
    [(x, y, z) => Math.max(egg([0, 0.05, -0.004], [0.108, 0.072, 0.108])(x, y, z), 0.05 - y), 0],
    [
      (x, y, z) => {
        const a = Math.hypot(x, z) - (0.078 - 0.018 * smooth(-0.05, -0.12, y));
        const b = Math.abs(y + 0.03) - 0.09;
        return (
          Math.hypot(Math.max(a + 0.012, 0), Math.max(b + 0.012, 0)) +
          Math.min(0, Math.max(a, b) + 0.012) -
          0.012
        );
      },
      0.004,
    ],
  ]),
  carved: (d, x, y, z) => {
    if (y > 0.056) return line(d, Math.hypot(x, z + 0.004) - 0.05);
    return line(d, y + 0.052);
  },
  second: (_x, y) => smooth(0.044, 0.048, y),
  eye: -0.01,
  size: 0.8,
  mouth: -0.082,
  ear: [-0.004, 0],
  reach: [0.125, 0.15, 0.125],
  more: (s) => {
    const o = hang(s.g, V(0, 0.0515, -0.004), V(0, 1, 0));
    ring(s, o, 0.1075, 0.0032, 0, s.p.worn(s.t.trim));
  },
};

/** Where the cage's bowl ends: higher in front, over the face. */
const deck = (z: number) => 0.022 + 0.52 * Math.max(0, z);

/** A cage of ribs from the brow to the nape, with what it thinks with turning inside. */
const cage: Skull = {
  whole: bell.whole,
  // Cut off flat above the brow; the ribs stand on that.
  carved: (d, x, y, z) => line(Math.max(d, y - deck(z)), z + 0.005),
  second: (_x, y, z) => (y < 0.02 ? smooth(-0.003, -0.007, z) : 0),
  eye: 0.004,
  size: 0.82,
  mouth: -0.074,
  ear: [0.004, -0.012],
  more: (s) => {
    const { p, t } = s;
    const n = 9;
    const top = V(0, 0.128, -0.014);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / n;
      const way = V(Math.sin(a), 0, Math.cos(a));
      const rib = Array.from({ length: p.n(12) }, (_, j) => {
        const w = (j / (p.n(12) - 1)) * 1.42;
        const d = way
          .clone()
          .multiplyScalar(Math.cos(w))
          .add(V(0, Math.sin(w), 0));
        const c = V(0, 0.03, -0.012);
        const q = meet(bell.whole, c.clone().addScaledVector(d, 0.22), d.clone().negate()) ?? c;
        q.y = Math.max(q.y, deck(q.z) - 0.004);
        return q.addScaledVector(d, -0.004);
      });
      pipe(s, s.g, rib, 0.0046, p.worn(t.plate, t.painted));
    }
    const cap = hang(s.g, top, V(0, 1, 0));
    turned(
      s,
      cap,
      [
        [0.024, -0.008],
        [0.024, 0.002],
        [0.018, 0.006],
        [0, 0.007],
      ],
      p.worn(t.second, t.painted),
    );
    const o = hang(s.g, V(0, 0.018, -0.022), V(0, 1, 0));
    bar(s, o, 0.066, -0.004, 0.004, p.worn(t.dark));
    (
      [
        [0.05, 22, 0.012, 0.5, 0, 0],
        [0.032, 15, 0.028, -0.75, 0.012, 0.01],
        [0.022, 11, 0.044, 1.1, -0.012, -0.012],
        [0.014, 9, 0.06, -1.6, 0.006, 0],
      ] as const
    ).forEach(([r, n, z, w, x, y], i) => {
      cog(
        s,
        turning(hang(o, V(x, y, z)), w),
        r,
        n,
        0.006,
        p.worn(i % 2 ? '#b87a40' : t.trim, false, 0.25),
        i < 2 ? 5 : 3,
      );
    });
    bar(s, o, 0.0045, 0, 0.074, p.worn(t.trim), 16);
    ring(s, o, 0.058, 0.0024, 0.006, lamp(s, 2));
  },
};

/** Parted down the middle: two halves held together by bars, light in the gap. */
const parted: Skull = {
  whole: melted(),
  carved: (d, x, y, z) => {
    const gap = Math.max(
      Math.abs(x) - 0.012,
      0.062 + 0.35 * Math.max(0, z) - y - 0.9 * Math.max(0, -z - 0.03),
    );
    return line(cut(d, gap, 0.04), z + 0.012);
  },
  second: back(-0.012),
  eye: 0.01,
  size: 1,
  mouth: -0.072,
  ear: [0.012, -0.012],
  more: (s) => {
    const { p, t } = s;
    const at = (a: number, off: number) => {
      const d = V(0, Math.sin(a), Math.cos(a));
      return (
        meet(parted.whole, d.clone().multiplyScalar(0.3), d.clone().negate()) ?? V(0, 0, 0)
      ).addScaledVector(d, off);
    };
    pipe(
      s,
      s.g,
      Array.from({ length: 16 }, (_, i) => at(1.05 + (i / 15) * 2.0, -0.026)),
      0.0055,
      lamp(s, 1.7),
    );
    for (const a of [1.25, 1.75, 2.3, 2.85]) {
      const q = at(a, -0.006);
      const o = hang(s.g, V(-0.03, q.y, q.z), V(1, 0, 0));
      bar(s, o, 0.0042, 0.004, 0.056, p.worn(t.trim), 14);
    }
  },
};
function melted(): Solid {
  const [l, r] = [-1, 1].map((s) => egg([s * 0.026, 0.026, -0.012], [0.068, 0.098, 0.1]));
  const low = box([0, -0.05, 0.022], [0.062, 0.068, 0.06], 0.034);
  return (x, y, z) => melt(melt(l(x, y, z), r(x, y, z), 0.012), low(x, y, z), 0.04);
}

/** Hardly a head: a mask on rods in front of a small core. */
const mask: Skull = {
  whole: body([
    [box([0, -0.006, 0.062], [0.074, 0.108, 0.02], 0.018), 0],
    [egg([0, 0.006, -0.03], [0.05, 0.056, 0.05]), 0.002],
    ...[
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ].map(([x, y]): [Solid, number] => [
      rod([x * 0.026, y * 0.026, -0.02], [x * 0.05, y * 0.062, 0.05], 0.0075),
      0.004,
    ]),
    [rod([-0.09, 0.006, -0.026], [0.09, 0.006, -0.026], 0.015), 0.01],
  ]),
  carved: (d, _x, _y, z) => line(d, z + 0.03),
  second: back(0.036, 0.004),
  eye: 0.024,
  size: 0.98,
  mouth: -0.07,
  ear: [0.006, -0.026],
  reach: [0.12, 0.15, 0.13],
};

/** The greater of two, the edge between them broken by `k`. */
const edge = (a: number, b: number, k = 0.012) => -melt(-a, -b, k);

/* Asked 2026-12-27: "a bit more angular shapes with paint on them, like the hammerhead." */

/** A block with every corner cut off, narrower at the chin. */
const block: Skull = {
  whole: (x, y, z) => {
    const [a, c] = [Math.abs(x) + 0.26 * Math.max(0, -y - 0.01), Math.abs(z + 0.006)];
    let d = edge(a - 0.084, c - 0.088);
    d = edge(d, (a + c) * Math.SQRT1_2 - 0.1);
    d = edge(d, Math.abs(y - 0.004) - 0.112);
    d = edge(d, (a + y) * Math.SQRT1_2 - 0.119);
    return edge(d, (c + y) * Math.SQRT1_2 - 0.121) * 0.9;
  },
  carved: (d, _x, y, z) => line(line(d, z + 0.03), y + 0.048),
  second: (_x, y) => smooth(-0.046, -0.05, y),
  eye: 0.026,
  size: 0.92,
  mouth: -0.076,
  ear: [0.018, -0.008],
};

/** An anvil: broad and heavy over the eyes, down to a small chin, with a ledge for a brow. */
const anvil: Skull = {
  whole: (x, y, z) => {
    const a = Math.abs(x);
    const w = 0.1 - 0.4 * Math.max(0, 0.03 - y);
    let d = edge((a - w) * 0.93, Math.abs(z + 0.008) - 0.08);
    d = edge(d, (a + Math.abs(z + 0.008)) * Math.SQRT1_2 - 0.112 + 0.22 * Math.max(0, 0.03 - y));
    d = edge(d, Math.abs(y - 0.002) - 0.104);
    d = edge(d, (a + y) * Math.SQRT1_2 - 0.129);
    return melt(d, box([0, 0.074, 0.004], [0.086, 0.012, 0.092], 0.006)(x, y, z), 0.008) * 0.9;
  },
  carved: (d, _x, y, z) => (y < 0.055 ? line(d, z + 0.03) : d),
  second: (_x, y) => smooth(0.057, 0.061, y),
  eye: 0.018,
  size: 0.88,
  mouth: -0.066,
  ear: [0.014, -0.008],
  reach: [0.125, 0.15, 0.13],
};

/* Asked 2026-12-27: "elements for the mouth. Maybe it can be the head itself that has this element of the
   mouth, like a chin". On these five the shape is the mouth, so they need no mouth part. */

/** An opening from the front back to z = `to`. Inside it a skull is dark. */
const gape = (d: number, half: number, z: number, to = -0.03, deep = 0.02) =>
  cut(d, Math.max(half, to - z), deep);
/** The robot's light in its mouth, a line from side to side under the skin. */
const breath = (s: Site, on: Solid, y: number, w: number) => {
  if (!s.t.light) return;
  const pts = [-1, -0.5, 0, 0.5, 1].map((x) => V(x * w, y, ahead(on, x * w, y) - 0.012));
  pipe(s, s.g, pts, 0.0024, lamp(s));
};

/** An underbite: the lower jaw is wider than the head and stands out in front of it. */
const bulldog: Skull = {
  whole: body([
    [box([0, 0.036, -0.012], [0.082, 0.078, 0.082], 0.026), 0],
    [box([0, -0.074, 0.008], [0.092, 0.036, 0.094], 0.018), 0.003],
  ]),
  carved: (d, _x, y, z) => gape(line(d, z + 0.05), Math.abs(y + 0.0375) - 0.0032, z),
  second: (_x, y) => smooth(-0.036, -0.038, y),
  eye: 0.034,
  size: 0.94,
  low: -0.036,
  mouth: -0.074,
  ear: [0.026, -0.012],
};

/** A jaw that hangs open on two hinges, a light behind it. */
const dropjaw: Skull = {
  whole: body([
    [box([0, 0.03, -0.006], [0.084, 0.084, 0.084], 0.02), 0],
    [box([0, -0.074, 0.002], [0.074, 0.044, 0.08], 0.014), 0.003],
  ]),
  carved: (d, _x, y, z) => gape(d, Math.abs(y + 0.063) - 0.0075, z, -0.045, 0.024),
  second: (_x, y) => smooth(-0.062, -0.064, y),
  eye: 0.026,
  size: 0.94,
  low: -0.05,
  mouth: -0.092,
  ear: [0.026, -0.006],
  below: (s) => {
    for (const q of [-1, 1]) {
      const o = hang(s.g, V(q * 0.07, -0.062, -0.046), V(q, 0, 0));
      bar(s, o, 0.021, 0, 0.018, s.p.worn(s.t.trim), 28);
      bar(s, o, 0.0085, 0.016, 0.022, s.p.worn(s.t.dark), 16);
    }
    breath(s, dropjaw.whole, -0.063, 0.05);
  },
};

/** A short square snout with a mouth cut across it. */
const snout: Skull = {
  whole: body([
    [box([0, 0.012, -0.022], [0.082, 0.104, 0.078], 0.024), 0],
    [box([0, -0.052, 0.054], [0.054, 0.04, 0.058], 0.014), 0.012],
  ]),
  carved: (d, _x, y, z) => gape(line(d, z + 0.04), Math.abs(y + 0.062) - 0.0034, z, 0.02),
  second: (x, y, z) =>
    smooth(0.054, 0.058, z) * smooth(-0.006, -0.012, y) * smooth(0.064, 0.06, Math.abs(x)),
  eye: 0.034,
  size: 0.88,
  mouth: -0.04,
  ear: [0.024, -0.02],
};

/** A snow plough of a chin: two flat sides that meet in a ridge in front. */
const plough: Skull = {
  whole: (x, y, z) => {
    const a = Math.abs(x);
    let d = edge(a * 0.62 + z * 0.785 - 0.083 - 0.12 * Math.min(0, y + 0.05), a - 0.09, 0.006);
    d = edge(d, -z - 0.072);
    d = edge(d, Math.abs(y + 0.074) - 0.042, 0.008);
    return melt(box([0, 0.036, -0.012], [0.08, 0.078, 0.082], 0.022)(x, y, z), d, 0.003) * 0.9;
  },
  carved: (d, _x, y, z) => gape(line(d, z + 0.045), Math.abs(y + 0.035) - 0.0028, z),
  second: (_x, y) => smooth(-0.034, -0.036, y),
  eye: 0.034,
  size: 0.94,
  low: -0.034,
  mouth: -0.07,
  ear: [0.026, -0.012],
};

/** A round tin that opens along one line, wider to the front, a light inside. */
const tin: Skull = {
  whole: (x, y, z) => {
    const [a, b] = [Math.hypot(x, z + 0.004) - 0.09, Math.abs(y - 0.002) - 0.112];
    const r = 0.022;
    return Math.hypot(Math.max(a + r, 0), Math.max(b + r, 0)) + Math.min(0, Math.max(a, b) + r) - r;
  },
  carved: (d, _x, y, z) =>
    gape(d, Math.abs(y + 0.054) - 0.0014 - 0.085 * Math.max(0, z + 0.03), z, -0.2, 0.026),
  second: (_x, y) => smooth(-0.053, -0.055, y),
  eye: 0.026,
  size: 0.94,
  low: -0.048,
  mouth: -0.086,
  ear: [0.022, -0.004],
  below: (s) => breath(s, tin.whole, -0.054, 0.052),
};

/* Asked 2026-12-27, of the crowd in the long coats: "clean robots as we have now, but with their own
   heads, like as it is now, but well made … they look kind of badass with that kind of head shape." */

/** Six flat sides leaning in to a flat top, one side to the front, all edges broken. */
const sixSides: Solid = (x, y, z) => {
  const r = THREE.MathUtils.lerp(0.101, 0.071, THREE.MathUtils.clamp((y + 0.125) / 0.23, 0, 1));
  const a = Math.abs(x) * 0.866 + Math.abs(z) * 0.5;
  const b = Math.abs(z);
  // The corners between the sides are rounded a little.
  const k = 0.012;
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  const side = (Math.max(a, b) + h * h * k * 0.25 - r) * 0.98;
  const end = Math.abs(y + 0.01) - 0.115;
  const e = 0.01;
  return (
    Math.hypot(Math.max(side + e, 0), Math.max(end + e, 0)) +
    Math.min(0, Math.max(side, end) + e) -
    e
  );
};
/** That helmet with blocks let into its top, in the second paint. */
const helmet = (
  ...blocks: [at: [number, number, number], half: [number, number, number]][]
): Skull => {
  const tops = blocks.map(([at, half]) => box(at, half, 0.007));
  const block = (x: number, y: number, z: number) => Math.min(...tops.map((f) => f(x, y, z)));
  return {
    whole: (x, y, z) => Math.min(sixSides(x, y, z), block(x, y, z)),
    carved: (d, x, y, z) => {
      if (block(x, y, z) < 0.004) return d;
      // One seam round the chin, one behind the face.
      const q = line(d, y + 0.078);
      return y > -0.078 ? line(q, z + 0.03) : q;
    },
    second: (x, y, z) => (block(x, y, z) < 0.0015 ? 1 : 0),
    eye: 0.004,
    size: 1,
    low: -0.045,
    mouth: -0.084,
    ear: [0.004, -0.006],
    reach: [0.13, 0.18, 0.15],
  };
};
/** One long block over the crown, from the brow to the back. */
const helm = helmet([
  [0, 0.112, -0.004],
  [0.023, 0.05, 0.118],
]);
/** Two rails side by side. */
const rails = helmet(
  [
    [0.036, 0.108, -0.006],
    [0.0125, 0.036, 0.1],
  ],
  [
    [-0.036, 0.108, -0.006],
    [0.0125, 0.036, 0.1],
  ],
);
/** One block across, wider than the head. */
const beamed = helmet([
  [0, 0.108, 0.004],
  [0.098, 0.034, 0.024],
]);

export const SKULLS = {
  bell,
  crate,
  hound,
  boiler,
  hammer,
  lantern,
  cage,
  parted,
  mask,
  block,
  anvil,
  bulldog,
  dropjaw,
  snout,
  plough,
  tin,
  helm,
  rails,
  beamed,
};
/** The skulls whose own shape is the mouth. */
export const MOUTHED = ['bulldog', 'dropjaw', 'snout', 'plough', 'tin'] as const;
export type SkullKind = keyof typeof SKULLS;
export const SKULL_KINDS = Object.keys(SKULLS) as SkullKind[];

/**
 * The same skull without its lower part, a smaller head that stops under the eyes (asked 2026-12-27: "have
 * the heads without that lower compartment, so they look a bit more smaller heads").
 */
export function shorten(k: Skull): Skull {
  const low = k.low ?? k.eye - 0.056 * k.size;
  return {
    ...k,
    whole: (x, y, z) => edge(k.whole(x, y, z), low - y, 0.01),
    mouth: low,
    ear: [Math.max(k.ear[0], low + 0.046), k.ear[1]],
    below: undefined,
    low,
  };
}
/** How something worn on a head leans (rad): up on its left (+x), and up in front. */
export interface Lean {
  side: number;
  back: number;
}

/** The same skull cut flat over its eyes, for a glass dome to stand on. */
export function cropped(k: Skull, lean: Lean = { side: 0, back: 0 }): Skull {
  const high = k.eye + 0.054 * k.size;
  const [side, back] = [Math.tan(lean.side), Math.tan(lean.back)];
  return {
    ...k,
    whole: (x, y, z) => edge(k.whole(x, y, z), y - high - side * x - back * z, 0.006),
    more: undefined,
    high,
  };
}
/** The height of a skull's underside, over the neck. */
export const under = (k: Skull) => meet(k.whole, V(0, -0.2, -0.012), V(0, 1, 0), 0.3)?.y ?? k.mouth;

/** A window a face wants: under 0 inside it. */
export type Window = (x: number, y: number) => number;

/** A skull with a face's window cut in it, a raised frame round that, and its own lines. */
export function skullSkin(s: Site, k: Skull, win: Window | null): THREE.BufferGeometry {
  const { p, t } = s;
  const [X, Y, Z] = k.reach ?? [0.112, 0.15, 0.13];
  const f: Solid = (x, y, z) => {
    let d = k.whole(x, y, z);
    if (k.carved) d = k.carved(d, x, y, z);
    if (win && z > 0) {
      const w = win(x, y);
      if (d < 0.02)
        d -= 0.006 * smooth(0.011, 0.007, w) * smooth(-0.001, 0.002, 0.02 - Math.abs(d));
      d = cut(d, w, 0.018);
    }
    return d;
  };
  const [plate, second, dark, soot] = [t.plate, t.second, t.dark, '#0d0907'].map(C);
  const band = t.stripe ? C(t.stripe) : null;
  return skinOf(f, [-X, -Y, -Z], [X, Y, Z], p.cell(0.0026, 2.6), (x, y, z) => {
    const w = win && z > 0 ? win(x, y) : 1;
    if (w < -0.001) return soot;
    const c = plate.clone().lerp(second, k.second?.(x, y, z) ?? 0);
    if (band && Math.abs(x) < 0.0165 && y > k.eye) c.copy(band);
    c.lerp(dark, Math.max(smooth(0.011, 0.0075, w), smooth(-0.003, -0.0055, k.whole(x, y, z))));
    return c.lerp(soot, smooth(0.001, -0.001, w));
  });
}

/** The skull's own middle line, 0 at the brow, 0.5 on top, 1 at the nape, for a crest. */
export const crownOf = (k: Skull) => (u: number) => {
  const a = u * Math.PI;
  const d = V(0, Math.sin(a), Math.cos(a));
  const c = V(0, 0.03, -0.012);
  return meet(k.whole, c.clone().addScaledVector(d, 0.22), d.clone().negate()) ?? c;
};

/** A plain turned stand, for a part that is shown on its own. */
export const stand = (s: Site, g: THREE.Object3D) =>
  turned(
    s,
    g,
    [
      [0.05, 0],
      [0.05, 0.004],
      [0.012, 0.01],
      [0.01, 0.05],
    ],
    s.p.worn(s.t.dark),
  );
