/**
 * Helmets worn over the whole head (docs/specs/drive-robot-builder.md): a shell in the robot's own paint and
 * one big black glass. In the head's space (head.ts); the neck goes up into them.
 *
 * `rider`, asked 2026-12-27 with a picture of somebody on a jet bike: "we can also make a head that has a
 * helmet". `space`, of the same evening: "that Chrome space robots, as we had, but adapted to the modern
 * robot shape" = the helmet he picked on 2026-12-24 for the first main character (rim-helmet.ts), round,
 * its glass in a thin line of light, at the size of these heads. `racer`, of 2026-12-28: the helmets of the
 * old racers in the canyon, asked for with "the helmets, etc." on the bodies of the pack.
 */

import * as THREE from 'three';
import { body, egg, type Solid, skinOf, smooth, V } from '@/components/dali/solids';
import { sheet } from '@/components/mothership/tailor';
import { box, C, mesh } from '@/components/pirates/paint';
import { bar, bolts, hang, lamp, meet, pipe, ring, type Site, slab, turned } from './kit';

const MIDDLE = -0.012;

/** On a shell, `a` round it from the front at the height y, `off` above it. */
const on = (shell: Solid) => (a: number, y: number, off: number) => {
  const way = V(Math.sin(a), 0, Math.cos(a));
  const from = V(0, y, MIDDLE).addScaledVector(way, 0.24);
  const q = meet(shell, from, way.clone().negate(), 0.24) ?? V(0, y, MIDDLE);
  return q.addScaledVector(way, off);
};

/** The window in a shell. */
interface Window {
  /** How far round it goes to each side (radians), and how square its ends are. */
  wide: number;
  square: number;
  /** Its lower and upper edge; at its ends each comes in by `tight`. */
  low: number;
  high: number;
  tight: [number, number];
}
/** Points of a window: `u` across, `v` up, `off` the shell; `more` widens it all round. */
const pane =
  (shell: Solid, w: Window) =>
  (u: number, v: number, off: number, more = 0) => {
    const q = u * 2 - 1;
    const end = Math.max(0, 1 - Math.abs(q) ** w.square) ** (1 / (w.square > 3.5 ? w.square : 2));
    const [low, high] = [w.low + w.tight[0] * q * q, w.high - w.tight[1] * q * q];
    const half = ((high - low) / 2) * end + more;
    return on(shell)(q * (w.wide + more * 9), (low + high) / 2 + (v * 2 - 1) * half, off);
  };

/** The frame round a window, and the black glass a little out of it. */
function glaze(s: Site, at: ReturnType<typeof pane>, frame: number) {
  const { p } = s;
  const lay = (off: number, more: number, bulge: number, m: THREE.Material) => {
    const g = sheet(
      (u, v) => at(u, v, off + bulge * Math.sin(Math.PI * v) * Math.sin(Math.PI * u), more),
      [p.n(56), p.n(20)],
      { base: '#ffffff' },
    );
    g.deleteAttribute('uv');
    g.deleteAttribute('color');
    mesh(g, m, s.g);
  };
  lay(0.0035, frame, 0, p.pad('#2b211b'));
  lay(0.006, 0, 0.006, p.black());
}
/** The upper or the lower edge of a window. */
const edge = (at: ReturnType<typeof pane>, v: number) =>
  Array.from({ length: 40 }, (_, i) => at(0.004 + (i / 39) * 0.992, v, 0.006));

/** The rider's: round, a little longer than wide, with a chin that comes forward; open underneath. */
const RIDER: Solid = (() => {
  const all = body([
    [egg([0, 0.034, -0.014], [0.122, 0.13, 0.142]), 0],
    [box([0, -0.062, 0.05], [0.082, 0.052, 0.072], 0.045), 0.045],
  ]);
  return (x, y, z) => Math.max(all(x, y, z), -0.112 - y + 0.1 * Math.max(0, -z));
})();

function rider(s: Site) {
  const { p, t } = s;
  const [plate, second, dark] = [t.plate, t.second, t.dark].map(C);
  const shell = skinOf(
    RIDER,
    [-0.14, -0.13, -0.17],
    [0.14, 0.18, 0.15],
    p.cell(0.0036, 2),
    (_x, y, z) => {
      const c = plate.clone();
      // The lower edge is dark all round, and the back of the neck is in the second paint.
      c.lerp(second, smooth(-0.045, -0.049, y + 0.35 * Math.max(0, z + 0.02)));
      c.lerp(dark, smooth(-0.092, -0.096, y));
      // One line from ear to ear, where the two halves of the shell meet.
      return c.lerp(
        dark,
        0.8 * smooth(0.0022, 0.0012, Math.abs(z + 0.036)) * smooth(0.02, 0.03, y),
      );
    },
  );
  mesh(shell, p.skin(t.painted), s.g);

  // The glass, all the way to the temples.
  const at = pane(RIDER, {
    wide: 1.42,
    square: 3.4,
    low: -0.036,
    high: 0.092,
    tight: [0.014, 0.03],
  });
  glaze(s, at, 0.011);
  for (const v of [0, 1]) pipe(s, s.g, edge(at, v), 0.0036, p.worn(t.dark));

  for (const side of [1, -1]) {
    // The hinge of the glass.
    const c = on(RIDER)(side * 1.5, 0.026, 0);
    const o = hang(s.g, c, V(side, 0, 0.06));
    bar(s, o, 0.026, -0.012, 0.009, p.worn(t.dark), 32);
    ring(s, o, 0.0245, 0.0026, 0.009, p.worn(t.trim));
    bar(s, o, 0.011, 0.006, 0.0125, p.worn(t.trim), 6);
    // Three slots to breathe through, beside the chin.
    for (let i = 0; i < 3; i++) {
      const q = on(RIDER)(side * (0.24 + i * 0.13), -0.071, 0.0005);
      const slot = new THREE.Shape();
      slot.absellipse(0, 0, 0.0042, 0.011, 0, Math.PI * 2);
      const way = V(Math.sin(side * (0.24 + i * 0.13)), 0, Math.cos(0.24 + i * 0.13));
      slab(s, hang(s.g, q, way), slot, 0.002, p.pad('#1a120d'), 0.0004);
    }
  }
}

/** The space one: as good as a ball, cut flat over its collar. */
const SPACE: Solid = (() => {
  const all = egg([0, 0.03, MIDDLE], [0.146, 0.148, 0.15]);
  return (x, y, z) => Math.max(all(x, y, z), -0.096 - y);
})();

function space(s: Site) {
  const { p, t } = s;
  const [plate, dark] = [t.plate, t.dark].map(C);
  const shell = skinOf(
    SPACE,
    [-0.16, -0.11, -0.175],
    [0.16, 0.19, 0.15],
    p.cell(0.0036, 2),
    (_x, y, z) =>
      plate
        .clone()
        .lerp(dark, 0.8 * smooth(0.0022, 0.0012, Math.abs(z + 0.05)) * smooth(0, 0.01, y)),
  );
  mesh(shell, p.skin(t.painted), s.g);
  const at = pane(SPACE, { wide: 1.02, square: 4, low: -0.052, high: 0.112, tight: [0, 0] });
  glaze(s, at, 0.007);
  // The line of light round the glass, and a thin one at the nape.
  for (const v of [0, 1]) pipe(s, s.g, edge(at, v), 0.0042, lamp(s, 1.7));
  const nape = Array.from({ length: 24 }, (_, i) =>
    on(SPACE)(2.3 + (i / 23) * 1.68, -0.056, 0.001),
  );
  pipe(s, s.g, nape, 0.003, lamp(s, 1.7));
  for (const side of [1, -1]) {
    const o = hang(s.g, on(SPACE)(side * 1.62, 0.026, 0), V(side, 0, 0));
    bar(s, o, 0.034, -0.012, 0.014, p.worn(t.dark), 36);
    ring(s, o, 0.0325, 0.003, 0.0135, p.worn(t.plate, t.painted));
    bar(s, o, 0.014, 0.008, 0.018, p.worn(t.trim), 28);
  }
  // It stands in a thick collar.
  const foot = hang(s.g, V(0, -0.098, MIDDLE), V(0, 1, 0));
  const round: [number, number][] = Array.from({ length: 13 }, (_, i) => {
    const a = -Math.PI / 2 + (i / 12) * Math.PI;
    return [0.1 + 0.019 * Math.cos(a), 0.019 * Math.sin(a)];
  });
  turned(s, foot, [[0.03, -0.019], ...round, [0.03, 0.019]], p.worn(t.plate, t.painted), 56);
}

/** The old racers' (docs/specs/drive-canyon-race.md): a round shell with a stripe over it and a short peak,
 * its chin guard bolted on. */
const RACER: Solid = (() => {
  const all = body([
    [egg([0, 0.036, -0.012], [0.128, 0.132, 0.14]), 0],
    [box([0, -0.066, 0.062], [0.084, 0.034, 0.062], 0.03), 0.03],
  ]);
  return (x, y, z) => Math.max(all(x, y, z), -0.106 - y);
})();

function racer(s: Site) {
  const { p, t } = s;
  const [plate, second, dark] = [t.plate, t.stripe ?? t.second, t.dark].map(C);
  const shell = skinOf(
    RACER,
    [-0.145, -0.12, -0.17],
    [0.145, 0.185, 0.15],
    p.cell(0.0036, 2),
    (x, y, z) => {
      const c = plate.clone();
      // Two stripes over the crown, a wide one and a thin one beside it on each side.
      const a = Math.abs(x);
      const up = smooth(0.03, 0.036, y);
      c.lerp(second, up * smooth(0.0275, 0.026, a));
      c.lerp(second, up * smooth(0.0335, 0.035, a) * smooth(0.041, 0.0395, a));
      c.lerp(second, smooth(-0.043, -0.047, y));
      return c.lerp(
        dark,
        smooth(-0.09, -0.094, y) +
          0.7 * smooth(0.002, 0.001, Math.abs(y + 0.044)) * smooth(-0.02, 0, z),
      );
    },
  );
  mesh(shell, p.skin(t.painted), s.g);
  const at = pane(RACER, { wide: 1.3, square: 4, low: -0.034, high: 0.06, tight: [0.006, 0.01] });
  glaze(s, at, 0.009);
  for (const v of [0, 1]) pipe(s, s.g, edge(at, v), 0.0042, p.worn(t.trim));
  // One bar of light behind the glass, as the other robots of the canyon have.
  if (t.light)
    pipe(
      s,
      s.g,
      Array.from({ length: 24 }, (_, i) => at(0.14 + (i / 23) * 0.72, 0.44, 0.0135)),
      0.0062,
      lamp(s, 2.4),
    );
  // The peak: a short curved roof over the glass.
  const brow = (u: number, out: number, up: number) => {
    const a = (u * 2 - 1) * 1.12;
    const q = on(RACER)(a, 0.066 + up, 0);
    return q.add(V(Math.sin(a), 0, Math.cos(a)).multiplyScalar(out * Math.cos(a * 0.9)));
  };
  const peak = sheet((u, v) => brow(u, 0.062 * v, 0.012 - 0.016 * v * v), [p.n(48), p.n(8)], {
    base: '#ffffff',
  });
  peak.deleteAttribute('uv');
  peak.deleteAttribute('color');
  mesh(peak, p.worn(t.stripe ?? t.second, t.painted), s.g);
  pipe(
    s,
    s.g,
    Array.from({ length: 32 }, (_, i) => brow(i / 31, 0.062, -0.004)),
    0.0034,
    p.worn(t.dark),
  );
  for (const side of [1, -1]) {
    const o = hang(s.g, on(RACER)(side * 1.5, 0.014, 0), V(side, 0, 0.08));
    bar(s, o, 0.03, -0.012, 0.01, p.worn(t.trim), 32);
    bar(s, o, 0.018, 0.008, 0.015, p.worn(t.dark), 24);
    bolts(s, o, 5, 0.024, 0.011, 0.0028, p.worn(t.dark));
    for (let i = 0; i < 3; i++) {
      const a = side * (0.12 + i * 0.16);
      const slot = new THREE.Shape();
      slot.absellipse(0, 0, 0.0045, 0.0125, 0, Math.PI * 2);
      const way = V(Math.sin(a), 0, Math.cos(a));
      slab(s, hang(s.g, on(RACER)(a, -0.068, 0.0005), way), slot, 0.002, p.pad('#1a120d'), 0.0004);
    }
  }
}

export const HELMETS = { rider, space, racer } satisfies Record<string, (s: Site) => void>;
export type HelmetKind = keyof typeof HELMETS;
