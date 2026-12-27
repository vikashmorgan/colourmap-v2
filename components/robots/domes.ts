/**
 * A glass dome where the top of a robot's head was, and who lives in it (docs/specs/drive-robot-heads.md).
 * Asked 2026-12-27: "with a glass dome on top. Some of those with like a brain inside the glass dome, or a
 * frog inside the glass dome."
 */

import type * as THREE from 'three';
import { body, egg, rod, type Solid, skinOf, smooth, V } from '@/components/dali/solids';
import { C, mesh } from '@/components/pirates/paint';
import { bar, bead, beside, blown, hang, meet, ring, type Site } from './kit';
import type { Skull } from './skulls';

type Guest = (s: Site, o: THREE.Object3D) => void;

/** Half a brain on each side of a deep furrow, folded all over. */
const brainSolid: Solid = (x, y, z) => {
  const half = (q: number) => egg([q * 0.0168, 0.026, -0.001], [0.0225, 0.0265, 0.039])(x, y, z);
  const d = Math.min(half(-1), half(1));
  if (d > 0.006) return d;
  const [a, b, c] = [x * 245, y * 245, z * 245];
  const bend = Math.sin(a * 0.9 + 1.3 * Math.sin(c * 0.7)) + Math.sin(b * 0.8 + 1.7 * Math.sin(a));
  const fold = Math.abs(Math.sin(c * 0.62 + 1.25 * bend + Math.sign(x)));
  return d + 0.0034 * (1 - smooth(0, 0.62, fold));
};
const brain: Guest = (s, o) => {
  const { p } = s;
  const [high, low] = [C('#c9827a'), C('#5a2420')];
  const plain = (x: number, y: number, z: number) =>
    Math.min(
      ...[-1, 1].map((q) => egg([q * 0.0168, 0.026, -0.001], [0.0225, 0.0265, 0.039])(x, y, z)),
    );
  mesh(
    skinOf(
      brainSolid,
      [-0.044, -0.004, -0.044],
      [0.044, 0.058, 0.044],
      p.cell(0.0013, 2.9),
      (x, y, z) => low.clone().lerp(high, smooth(-0.0036, -0.0006, plain(x, y, z))),
    ),
    p.flesh(),
    o,
  );
  // The stem it stands on, and the two wires into the head.
  bar(s, hang(o, V(0, 0, -0.008), V(0, 1, 0)), 0.011, -0.004, 0.012, p.pad('#8a5248'), 20);
};

/** A small green frog that sits and looks out. */
const frogParts = body([
  [egg([0, 0.02, -0.008], [0.021, 0.0185, 0.0265]), 0],
  [egg([0, 0.0345, 0.0125], [0.0205, 0.0125, 0.0185]), 0.008],
  ...[-1, 1].flatMap((q): [Solid, number][] => [
    // Eyes, the folded hind leg with its long foot, the front leg with its hand.
    [egg([q * 0.0125, 0.0455, 0.0125], [0.0072, 0.0072, 0.0072]), 0.003],
    [egg([q * 0.0225, 0.0125, -0.014], [0.0085, 0.0115, 0.0175]), 0.004],
    [rod([q * 0.024, 0.003, -0.016], [q * 0.031, 0.0022, 0.007], 0.0034, 0.0024), 0.003],
    [rod([q * 0.0155, 0.021, 0.013], [q * 0.0215, 0.003, 0.0205], 0.0042, 0.0028), 0.004],
    ...[-0.5, 0, 0.5].map((a): [Solid, number] => [
      rod(
        [q * 0.0215, 0.0022, 0.0205],
        [q * (0.0215 + 0.0075 * Math.sin(a + 0.35)), 0.0016, 0.0205 + 0.0075 * Math.cos(a)],
        0.0016,
        0.0018,
      ),
      0.0014,
    ]),
  ]),
]);
/** The wide line of its mouth. */
const smile = (x: number, y: number, z: number) =>
  Math.max(Math.abs(y - 0.0315 - 7 * x * x) - 0.0006, 0.012 - z);
const frog: Guest = (s, o) => {
  const { p } = s;
  const [back, belly, spot, dark] = ['#6f9440', '#d9cf9a', '#3f5c28', '#26351a'].map(C);
  mesh(
    skinOf(
      (x, y, z) =>
        Math.max(frogParts(x, y, z), -Math.max(smile(x, y, z), -(frogParts(x, y, z) + 0.0016))),
      [-0.038, -0.002, -0.042],
      [0.038, 0.058, 0.038],
      p.cell(0.0013, 2.6),
      (x, y, z) => {
        const c = back.clone();
        const spots =
          Math.sin(x * 330 + 2) * Math.sin(z * 290 + 1) + 0.4 * Math.sin(x * 160 - z * 245);
        c.lerp(spot, 0.85 * smooth(0.55, 0.8, spots) * smooth(0.02, 0.03, y));
        c.lerp(
          belly,
          smooth(0.031, 0.027, y - 7 * x * x) *
            smooth(0.004, 0.014, z) *
            smooth(0.018, 0.013, Math.abs(x)),
        );
        return c.lerp(dark, smooth(0.0012, 0.0002, smile(x, y, z)));
      },
    ),
    p.flesh(),
    o,
  );
  // Copper round a black middle, looking out to both sides.
  for (const q of [-1, 1]) {
    const e = hang(o, V(q * 0.0125, 0.0458, 0.0125), V(q * 0.62, 0.08, 1));
    bead(s, e, 0.0052, V(0, 0, 0.0028), p.metal('#a4541f', 0.3, 0.25));
    const black = bead(s, e, 0.0034, V(0, 0, 0.0056), p.black());
    black.scale.set(1.25, 0.8, 0.85);
  }
};

export const DOMES = { empty: () => {}, brain, frog } satisfies Record<string, Guest>;
export type DomeKind = keyof typeof DOMES;
export const DOME_KINDS = Object.keys(DOMES) as DomeKind[];

/** Puts the dome on a skull that `cropped` (skulls.ts) has cut flat, as wide as that skull lets it be. */
export function putDome(s: Site, k: Skull, kind: DomeKind) {
  const { p, t } = s;
  const y = k.high ?? 0;
  const [z0, low] = [-0.006, y - 0.012];
  const reach = (q: number) =>
    Math.abs((meet(k.whole, V(0, low, q * 0.25), V(0, 0, -q), 0.3)?.z ?? 0) - z0);
  const r = Math.min(beside(k.whole, 1, low, z0), reach(1), reach(-1), 0.082) - 0.01;
  const o = hang(s.g, V(0, y, z0), V(0, 1, 0));
  // A rubber seat, a brass ring over it, a dark floor.
  bar(s, o, r + 0.004, -0.006, 0.004, p.pad(t.pad), 48);
  ring(s, o, r, 0.0042, 0.0055, p.worn('#b98a52'));
  bar(s, o, r - 0.003, 0, 0.0052, p.worn(t.dark), 40);
  const inside = hang(s.g, V(0, y + 0.0052, z0));
  inside.scale.setScalar(Math.min(1.25, (r - 0.004) / (kind === 'frog' ? 0.047 : 0.0425)));
  DOMES[kind](s, inside);
  const wall = 0.012;
  const line = Array.from({ length: p.n(18) + 1 }, (_, i): [number, number] => {
    const a = (i / p.n(18)) * (Math.PI / 2);
    return [(r - 0.0015) * Math.cos(a), wall + (r + 0.006) * Math.sin(a)];
  });
  blown(s, o, [[r - 0.0015, 0.004], ...line]);
  if (kind === 'empty') bead(s, o, 0.0062, V(0, 0, wall + r + 0.008), p.worn('#b98a52'));
}
