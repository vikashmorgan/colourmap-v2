/**
 * A rider's helmet, worn over the whole head (docs/specs/drive-robot-builder.md). Asked 2026-12-27 with a
 * picture of somebody on a jet bike: "we can also make a head that has a helmet". A round shell in the
 * robot's own paint, one big black glass from temple to temple, a dark frame round it. In the head's
 * space (head.ts); the neck goes up into it.
 */

import * as THREE from 'three';
import { body, egg, type Solid, skinOf, smooth, V } from '@/components/dali/solids';
import { sheet } from '@/components/mothership/tailor';
import { box, C, mesh } from '@/components/pirates/paint';
import { bar, hang, meet, pipe, ring, type Site, slab } from './kit';

const MID = V(0, 0.02, -0.012);
/** The shell: round, a little longer than wide, with a chin that comes forward; open underneath. */
const SHELL: Solid = (() => {
  const all = body([
    [egg([0, 0.034, -0.014], [0.122, 0.13, 0.142]), 0],
    [box([0, -0.062, 0.05], [0.082, 0.052, 0.072], 0.045), 0.045],
  ]);
  return (x, y, z) => Math.max(all(x, y, z), -0.112 - y + 0.1 * Math.max(0, -z));
})();

/** On the shell, `a` round it from the front at the height y, `off` above it. */
function on(a: number, y: number, off: number) {
  const way = V(Math.sin(a), 0, Math.cos(a));
  const from = V(0, y, MID.z).addScaledVector(way, 0.24);
  const q = meet(SHELL, from, way.clone().negate(), 0.24) ?? V(0, y, MID.z);
  return q.addScaledVector(way, off);
}

/** The window: how far round it goes, and its lower and upper edge there. `more` widens it all round. */
const WIDE = 1.42;
const pane = (u: number, v: number, off: number, more = 0) => {
  const q = u * 2 - 1;
  const end = Math.sqrt(Math.max(0, 1 - Math.abs(q) ** 3.4));
  const [low, high] = [-0.036 + 0.014 * q * q, 0.092 - 0.03 * q * q];
  const mid = (low + high) / 2;
  const half = ((high - low) / 2) * end + more;
  return on(q * (WIDE + more * 9), mid + (v * 2 - 1) * half, off);
};

export function riderHelmet(s: Site) {
  const { p, t } = s;
  const [plate, second, dark] = [t.plate, t.second, t.dark].map(C);
  const shell = skinOf(
    SHELL,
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

  // The frame, and the glass a little out of it.
  const lay = (off: number, more: number, bulge: number, m: THREE.Material) => {
    const g = sheet(
      (u, v) => pane(u, v, off + bulge * Math.sin(Math.PI * v) * Math.sin(Math.PI * u), more),
      [p.n(56), p.n(20)],
      { base: '#ffffff' },
    );
    g.deleteAttribute('uv');
    g.deleteAttribute('color');
    return mesh(g, m, s.g);
  };
  lay(0.0035, 0.011, 0, p.pad('#2b211b'));
  lay(0.006, 0, 0.006, p.black());
  const edge = (v: number) =>
    Array.from({ length: 40 }, (_, i) => pane(0.004 + (i / 39) * 0.992, v, 0.006));
  for (const v of [0, 1]) pipe(s, s.g, edge(v), 0.0036, p.worn(t.dark));

  for (const side of [1, -1]) {
    // The hinge of the glass.
    const c = on(side * 1.5, 0.026, 0);
    const o = hang(s.g, c, V(side, 0, 0.06));
    bar(s, o, 0.026, -0.012, 0.009, p.worn(t.dark), 32);
    ring(s, o, 0.0245, 0.0026, 0.009, p.worn(t.trim));
    bar(s, o, 0.011, 0.006, 0.0125, p.worn(t.trim), 6);
    // Three slots to breathe through, beside the chin.
    for (let i = 0; i < 3; i++) {
      const q = on(side * (0.24 + i * 0.13), -0.071, 0.0005);
      const slot = new THREE.Shape();
      slot.absellipse(0, 0, 0.0042, 0.011, 0, Math.PI * 2);
      const way = V(Math.sin(side * (0.24 + i * 0.13)), 0, Math.cos(0.24 + i * 0.13));
      slab(s, hang(s.g, q, way), slot, 0.002, p.pad('#1a120d'), 0.0004);
    }
  }
}
