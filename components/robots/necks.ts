/** Necks (docs/specs/drive-robot-heads.md): from under the skull at -0.1 down to -0.215, where a body begins. */

import * as THREE from 'three';
import { V } from '@/components/dali/solids';
import { mesh } from '@/components/pirates/paint';
import { bar, bead, hang, lamp, pipe, ring, type Site, turned } from './kit';

type Neck = (s: Site, g: THREE.Group) => void;
/** Down along the neck: 0 inside the skull, 0.145 at the body. */
const down = (g: THREE.Object3D, x = 0, z = 0) => hang(g, V(x, -0.07, -0.012 + z), V(0, -1, 0));

/** A rubber bellows between two rings. */
const bellows: Neck = (s, g) => {
  const { p, t } = s;
  const o = down(g);
  const line: [number, number][] = Array.from({ length: 41 }, (_, i) => [
    0.041 + 0.0055 * Math.cos((i / 40) * Math.PI * 14),
    0.02 + (i / 40) * 0.115,
  ]);
  turned(s, o, line, p.pad(t.pad));
  for (const z of [0.048, 0.136]) ring(s, o, 0.044, 0.0046, z, p.worn(t.trim));
};

/** Four pistons round a dark post. */
const rams: Neck = (s, g) => {
  const { p, t } = s;
  bar(s, down(g), 0.02, 0, 0.145, p.worn(t.dark));
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const o = down(g, Math.cos(a) * 0.036, Math.sin(a) * 0.034);
    bar(s, o, 0.0055, 0, 0.145, p.worn(t.trim, false, 0.14), 16);
    bar(s, o, 0.0105, 0.082, 0.145, p.worn(t.plate, t.painted), 20);
    ring(s, o, 0.0104, 0.0018, 0.084, p.worn(t.dark));
  }
  bar(s, down(g), 0.052, 0.136, 0.146, p.worn(t.dark));
};

/** A bare spine: six bones on a lit cord. */
const spine: Neck = (s, g) => {
  const { p, t } = s;
  const o = down(g);
  bar(s, o, 0.0125, 0, 0.145, lamp(s, 1.2), 16);
  for (let i = 0; i < 6; i++) {
    const b = hang(o, V(0, 0, 0.022 + i * 0.022));
    turned(
      s,
      b,
      [
        [0.014, -0.0075],
        [0.028, -0.0065],
        [0.031, 0],
        [0.028, 0.0065],
        [0.014, 0.0075],
      ],
      p.worn(i % 2 ? t.trim : t.plate, i % 2 === 0 && t.painted),
    );
    // The bone's own spur, behind, and one to each side.
    for (const [a, L] of [
      [0, 0.032],
      [2.2, 0.018],
      [-2.2, 0.018],
    ]) {
      const c = mesh(new THREE.ConeGeometry(0.0068, L, 5), p.worn(t.dark), b);
      c.position.set(Math.sin(a) * (0.028 + L / 3), Math.cos(a) * (0.028 + L / 3), 0);
      c.rotation.z = -a;
    }
  }
  bar(s, o, 0.046, 0.137, 0.146, p.worn(t.dark));
};

/** A bundle of cables, as if pulled out of a wall. */
const cables: Neck = (s, g) => {
  const { p, t } = s;
  const cols = [t.dark, t.pad, t.dark, '#a9632f', t.dark, t.second, t.dark, t.pad, t.dark];
  cols.forEach((c, i) => {
    const a = (i / cols.length) * Math.PI * 2;
    const at = (r: number, w: number, y: number) =>
      V(Math.cos(a + w) * r, y, -0.012 + Math.sin(a + w) * r);
    pipe(
      s,
      g,
      [
        at(0.026, 0, -0.07),
        at(0.034, 0.25, -0.12),
        at(0.04 + (i % 3) * 0.004, 0.55, -0.165),
        at(0.034, 0.9, -0.215),
      ],
      0.0092 - (i % 3) * 0.0016,
      i === 3 ? p.worn(c, false, 0.28) : p.pad(c),
    );
  });
  bar(s, down(g), 0.018, 0, 0.145, p.worn(t.dark));
  ring(s, down(g), 0.043, 0.0042, 0.098, p.worn(t.trim));
  bar(s, down(g), 0.047, 0.137, 0.146, p.worn(t.dark));
};

/** One thin stalk with a ball in the middle: the head can look anywhere. */
const stalk: Neck = (s, g) => {
  const { p, t } = s;
  const o = down(g);
  turned(
    s,
    o,
    [
      [0.034, 0.03],
      [0.034, 0.048],
      [0.014, 0.058],
      [0.012, 0.145],
    ],
    p.worn(t.trim, false, 0.22),
  );
  bead(s, o, 0.0235, V(0, 0, 0.09), p.worn(t.plate, t.painted));
  ring(s, o, 0.0238, 0.0024, 0.09, p.worn(t.dark));
  turned(
    s,
    o,
    [
      [0.014, 0.12],
      [0.04, 0.136],
      [0.046, 0.146],
      [0, 0.146],
    ],
    p.worn(t.dark),
  );
};

/** A deep iron collar, bolted, the head sunk into it. */
const collar: Neck = (s, g) => {
  const { p, t } = s;
  const o = down(g);
  bar(s, o, 0.04, 0, 0.146, p.pad(t.pad));
  turned(
    s,
    o,
    [
      [0.06, 0.066],
      [0.066, 0.064],
      [0.069, 0.07],
      [0.08, 0.13],
      [0.08, 0.146],
      [0.06, 0.146],
      [0.056, 0.076],
      [0.06, 0.066],
    ],
    p.worn(t.second, t.painted),
  );
  ring(s, o, 0.0655, 0.0034, 0.067, p.worn(t.trim));
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    bar(
      s,
      hang(
        o,
        V(Math.cos(a) * 0.074, Math.sin(a) * 0.074, 0.112),
        V(Math.cos(a), Math.sin(a), -0.15),
      ),
      0.0062,
      0,
      0.0085,
      p.worn(t.trim),
      6,
    );
  }
};

export const NECKS = { bellows, rams, spine, cables, stalk, collar };
export type NeckKind = keyof typeof NECKS;
export const NECK_KINDS = Object.keys(NECKS) as NeckKind[];
