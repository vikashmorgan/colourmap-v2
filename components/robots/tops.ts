/** What stands on the crown (docs/specs/drive-robot-heads.md). Antennas are straight, as he asked. */

import * as THREE from 'three';
import { type Solid, V } from '@/components/dali/solids';
import { type BrushDye, romanBrush } from '@/components/mothership/roman-brush';
import { stuffs } from '@/components/mothership/tailor';
import { mesh } from '@/components/pirates/paint';
import {
  above,
  aerial,
  bar,
  bead,
  cog,
  hang,
  lamp,
  pipe,
  ring,
  type Site,
  slab,
  turned,
  turning,
} from './kit';
import { type LampKind, putLamp } from './lamps';
import { crownOf, type Skull } from './skulls';

type Top = (s: Site, k: Skull) => void;

const at = (on: Solid, x: number, z: number, off = 0) => V(x, above(on, x, z) + off, z);

/** Two straight antennas laid back, a short one beside each. */
const antennas: Top = (s, { whole }) => {
  for (const q of [-1, 1]) {
    const a = at(whole, q * 0.056, -0.034, -0.003);
    aerial(s, s.g, a, a.clone().add(V(q * 0.045, 0.2, -0.1)), 1, true);
    const b = at(whole, q * 0.04, -0.056, -0.003);
    aerial(s, s.g, b, b.clone().add(V(q * 0.02, 0.1, -0.07)), 0.8);
  }
};

/** One mast with cross bars, off to one side. */
const mast: Top = (s, { whole }) => {
  const { p, t } = s;
  const a = at(whole, -0.046, -0.02, -0.003);
  aerial(s, s.g, a, a.clone().add(V(0, 0.25, 0)), 1.35, true);
  [0.052, 0.042, 0.033, 0.024].forEach((w, i) => {
    pipe(
      s,
      s.g,
      [V(a.x - w, a.y + 0.105 + i * 0.032, a.z), V(a.x + w, a.y + 0.105 + i * 0.032, a.z)],
      0.0019,
      p.worn(t.trim),
    );
  });
};

/** A Roman brush, by the rebels' own maker. */
const brush =
  (dye: BrushDye): Top =>
  (s, k) => {
    s.g.add(romanBrush(stuffs(s.p.env), crownOf(k), s.p.fine, dye));
  };

/** Thin plates standing side by side from brow to nape. */
const comb: Top = (s, k) => {
  const { p, t } = s;
  const crown = crownOf(k);
  for (let i = -2; i <= 2; i++) {
    const high = 0.05 - 0.009 * Math.abs(i);
    const N = 30;
    const rim = (h: number, hump: boolean) =>
      Array.from({ length: N + 1 }, (_, j) => {
        const u = j / N;
        const w = 0.24 + u * 0.66;
        const c = crown(w).sub(V(0, 0.02, -0.012));
        const l = c.length();
        c.multiplyScalar(
          (l + (hump ? h * Math.sin(Math.PI * Math.min(1, u * 0.97 + 0.03)) ** 0.5 : h)) / l,
        );
        return new THREE.Vector2(c.z - 0.012, c.y + 0.02);
      });
    const o = new THREE.Group();
    o.rotation.y = -Math.PI / 2;
    o.position.x = i * 0.0145 + 0.0016;
    s.g.add(o);
    slab(
      s,
      o,
      new THREE.Shape([...rim(-0.016, false), ...rim(high, true).reverse()]),
      0.0032,
      p.worn(i % 2 ? t.trim : t.plate, i % 2 === 0 && t.painted),
      0.001,
    );
  }
};

/** Its thoughts in the open: wheels standing on the crown. */
const cogs: Top = (s, { whole }) => {
  const { p, t } = s;
  const c = at(whole, 0, -0.016);
  const base = hang(s.g, V(0, c.y - 0.014, c.z), V(0, 1, 0));
  turned(
    s,
    base,
    [
      [0.058, -0.012],
      [0.058, 0.01],
      [0.054, 0.014],
      [0, 0.014],
    ],
    p.worn(t.dark),
  );
  ring(s, base, 0.0575, 0.0024, 0.008, p.worn(t.trim));
  (
    [
      [0, 0.034, 0.05, 21, 0.5, 0],
      [0.021, 0.026, 0.031, 13, -0.8, 0.028],
      [-0.02, 0.022, 0.024, 11, 1.05, -0.03],
      [-0.02, 0.04, 0.016, 9, -1.4, 0.012],
    ] as const
  ).forEach(([x, y, r, n, w, z], i) => {
    const o = hang(s.g, V(x - 0.003, c.y + y - 0.012, c.z + z), V(1, 0, 0));
    cog(
      s,
      turning(hang(o, V(0, 0, 0)), w),
      r,
      n,
      0.0065,
      p.worn(i % 2 ? '#b87a40' : t.trim, false, 0.25),
      4,
    );
    bar(s, o, 0.0042, -0.01, 0.018, p.worn(t.dark), 14);
  });
};

/** A bell jar with three glowing valves in it. */
const jar: Top = (s, { whole }) => {
  const { p, t } = s;
  const c = at(whole, 0, -0.014, -0.012);
  const o = hang(s.g, c, V(0, 1, 0));
  turned(
    s,
    o,
    [
      [0.06, -0.012],
      [0.06, 0.012],
      [0.055, 0.017],
      [0, 0.017],
    ],
    p.worn(t.trim),
  );
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const h = 0.05 + i * 0.01;
    const v = hang(o, V(Math.cos(a) * 0.025, Math.sin(a) * 0.025, 0.016));
    bar(s, v, 0.0115, 0, 0.009, p.worn(t.dark), 24);
    for (const q of [-1, 1])
      pipe(s, v, [V(q * 0.006, 0, 0.008), V(q * 0.006, 0, h)], 0.0008, p.worn(t.trim));
    const coil = Array.from({ length: 40 }, (_, j) =>
      V(Math.cos(j * 0.9) * 0.0042, Math.sin(j * 0.9) * 0.0042, 0.012 + (j / 39) * (h - 0.018)),
    );
    pipe(s, v, coil, 0.0011, lamp(s, 2.6));
  }
  const g = turned(
    s,
    o,
    [
      [0.052, 0.015],
      [0.052, 0.062],
      [0.047, 0.082],
      [0.034, 0.098],
      [0.016, 0.105],
      [0, 0.106],
    ],
    p.clear(),
  );
  g.renderOrder = 2;
  bead(s, o, 0.0055, V(0, 0, 0.109), p.worn(t.trim));
};

/** A little radar that never stops turning. */
const radar: Top = (s, { whole }) => {
  const { p, t } = s;
  const c = at(whole, 0, -0.02, -0.004);
  const o = hang(s.g, c, V(0, 1, 0));
  turned(
    s,
    o,
    [
      [0.026, -0.008],
      [0.026, 0.008],
      [0.012, 0.014],
      [0.008, 0.045],
      [0, 0.045],
    ],
    p.worn(t.dark),
  );
  const head = turning(hang(o, V(0, 0, 0.045)), 1.2);
  bar(s, head, 0.011, -0.004, 0.012, p.worn(t.trim), 24);
  const d = hang(head, V(0, 0, 0.03), V(0, -1, 0.35));
  d.scale.x = 1.5;
  turned(
    s,
    d,
    [
      [0, -0.012],
      [0.016, -0.0105],
      [0.03, -0.005],
      [0.042, 0.004],
      [0.0425, 0.0065],
      [0.03, -0.0025],
      [0.016, -0.008],
      [0, -0.0095],
    ],
    p.worn(t.plate, t.painted),
  );
  pipe(s, d, [V(0, -0.028, 0), V(0, -0.012, 0.03), V(0, 0, 0.034)], 0.0019, p.worn(t.trim));
  bead(s, d, 0.0055, V(0, 0, 0.034), lamp(s));
};

/** Two chimneys, one taller. */
const stacks: Top = (s, { whole }) => {
  const { p, t } = s;
  for (const [q, L] of [
    [-1, 0.13],
    [1, 0.095],
  ]) {
    const o = hang(s.g, at(whole, q * 0.036, -0.036, -0.008), V(q * 0.13, 1, -0.32));
    turned(
      s,
      o,
      [
        [0.019, -0.01],
        [0.019, 0.01],
        [0.0135, 0.016],
        [0.0135, L - 0.02],
        [0.0175, L - 0.015],
        [0.0175, L],
        [0.014, L],
        [0.0125, L - 0.03],
        [0, L - 0.03],
      ],
      p.worn(t.trim, false, 0.36),
    );
    for (const z of [0.035, 0.042]) ring(s, o, 0.0138, 0.0019, z, p.worn(t.dark));
    bar(s, o, 0.012, L - 0.032, L - 0.024, lamp(s, 1.3), 20);
  }
};

/** A ring behind the head, on three rods: a saint, or a gong. */
const halo: Top = (s, { eye }) => {
  const { p, t } = s;
  const o = hang(s.g, V(0, eye + 0.035, -0.09));
  ring(s, o, 0.152, 0.0052, 0, p.worn(t.trim, false, 0.2));
  ring(s, o, 0.14, 0.0017, 0.002, lamp(s, 1.7));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    if (Math.sin(a) < -0.45) continue;
    const L = i % 2 ? 0.012 : 0.026;
    pipe(
      s,
      o,
      [
        V(Math.cos(a) * 0.155, Math.sin(a) * 0.155, 0),
        V(Math.cos(a) * (0.157 + L), Math.sin(a) * (0.157 + L), 0),
      ],
      0.0023,
      p.worn(t.trim),
    );
  }
  for (const a of [Math.PI / 2, -0.35, Math.PI + 0.35])
    pipe(
      s,
      o,
      [
        V(Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.03),
        V(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0),
      ],
      0.0036,
      p.worn(t.dark),
    );
};

/** A handle: somebody used to carry it about. */
const handle: Top = (s, { whole }) => {
  const { p, t } = s;
  const [a, b] = [at(whole, -0.05, -0.012, -0.004), at(whole, 0.05, -0.012, -0.004)];
  const y = above(whole, 0, -0.012) + 0.042;
  pipe(
    s,
    s.g,
    [
      a,
      V(-0.052, y - 0.012, -0.012),
      V(-0.036, y, -0.012),
      V(0, y + 0.001, -0.012),
      V(0.036, y, -0.012),
      V(0.052, y - 0.012, -0.012),
      b,
    ],
    0.0048,
    p.worn(t.trim),
  );
  bar(s, hang(s.g, V(-0.031, y + 0.001, -0.012), V(1, 0, 0)), 0.0098, 0, 0.062, p.pad(t.pad), 24);
  for (const q of [a, b])
    bar(s, hang(s.g, q, V(0, 1, 0)), 0.0115, -0.004, 0.009, p.worn(t.dark), 6);
};

/** A flat iron lid with a rim, worn like a hat. */
const lid: Top = (s, { whole }) => {
  const { p, t } = s;
  const top = above(whole, 0, -0.012);
  const o = hang(s.g, V(0, top - 0.03, -0.012), V(0.05, 1, 0.1));
  turned(
    s,
    o,
    [
      [0.06, 0.0],
      [0.142, -0.006],
      [0.147, -0.003],
      [0.146, 0.002],
      [0.082, 0.0085],
      [0.076, 0.013],
      [0.071, 0.052],
      [0.066, 0.058],
      [0.02, 0.063],
      [0, 0.063],
    ],
    p.worn(t.second, t.painted),
    64,
  );
  ring(s, o, 0.0775, 0.0042, 0.018, p.worn(t.trim));
  ring(s, o, 0.1465, 0.0024, -0.0005, p.worn(t.trim));
  bar(s, o, 0.0095, 0.06, 0.072, p.worn(t.trim), 24);
};

/** Two rods leaning apart, and a spark that climbs between them. */
const spark: Top = (s, { whole }) => {
  const { t } = s;
  for (const q of [-1, 1]) {
    const a = at(whole, q * 0.016, -0.016, -0.003);
    aerial(s, s.g, a, a.clone().add(V(q * 0.045, 0.165, -0.01)), 1.4);
  }
  if (!t.light) return;
  const y = above(whole, 0, -0.016);
  [0.07, 0.118].forEach((h, k) => {
    const w = 0.0155 + (h / 0.165) * 0.045;
    const line = Array.from({ length: 12 }, (_, i) => {
      const u = i / 11;
      const e = Math.sin(u * Math.PI);
      return V(
        (u * 2 - 1) * w,
        y + h + e * (0.018 + 0.0085 * Math.sin(i * 4.1 + k)),
        -0.02 + e * 0.007 * Math.cos(i * 5.3 + k),
      );
    });
    mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(line, false, 'catmullrom', 0.1),
        44,
        k ? 0.0014 : 0.002,
        5,
      ),
      lamp(s, 3),
      s.g,
    );
  });
};

/** A lamp that stands on top of the head. */
const light =
  (kind: LampKind, size: number): Top =>
  (s, { whole }) => {
    putLamp(s, kind, at(whole, 0, -0.012, -0.006), size);
  };

export const TOPS = {
  antennas,
  mast,
  brush: brush('sand'),
  brownBrush: brush('brown'),
  redBrush: brush('red'),
  comb,
  cogs,
  jar,
  radar,
  stacks,
  halo,
  handle,
  lid,
  spark,
  bulb: light('bulb', 0.62),
  valve: light('valve', 0.6),
};
export type TopKind = keyof typeof TOPS;
export const TOP_KINDS = Object.keys(TOPS) as TopKind[];
