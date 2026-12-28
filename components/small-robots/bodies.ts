/**
 * Bodies of the small robots (docs/specs/drive-small-robots.md). Metres: the hips at 0, 0, 0, the
 * shoulders at BONES.shoulder, the neck at BONES.neck, facing +z.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import {
  bar,
  bead,
  bolts,
  cog,
  hang,
  lens,
  pipe,
  ring,
  type Site,
  slab,
  turned,
} from '@/components/robots/kit';
import { BONES } from '@/lib/art/small-gaits';
import type { SmallBuild } from '@/lib/art/small-robots';
import { belly, card, coil, pot, screw, skin, tin, UP, V } from './shapes';

/** Half its width and its depth to the back at the shoulders: where straps and packs go. */
export interface Trunk {
  half: number;
  front: number;
  back: number;
  /** How far from the middle a strap goes over it; 0 when it has a harness already. */
  strap: number;
}

const [, NECK] = BONES.neck;

/** An axle through the hips, a gear at each end, and the socket of each shoulder. */
function joints(s: Site, r: number, reach: number) {
  const { p, t, g } = s;
  const [x, y] = BONES.hip;
  const axle = hang(g, V(-x - 0.006, y, 0), V(1, 0, 0));
  bar(s, axle, 0.021, 0, 2 * x + 0.012, p.worn(t.dark), 24);
  for (const k of [-1, 1]) {
    const w = hang(g, V(k * (x - 0.026), y, 0), V(k, 0, 0));
    cog(s, w, 0.036, 16, 0.01, p.worn('#7a5230'), 0);
    const [sx, sy] = BONES.shoulder;
    const o = hang(g, V(k * reach, sy, 0), V(k, 0, 0));
    turned(
      s,
      o,
      [
        [r, -0.02],
        [r, sx - reach - 0.012],
        [r * 0.78, sx - reach + 0.012],
        [0, sx - reach + 0.013],
      ],
      p.worn(t.second, true),
      36,
    );
    ring(s, o, r * 0.62, 0.003, sx - reach + 0.013, p.worn(t.trim));
    screw(s, o, V(0, 0, sx - reach + 0.013), r * 0.36, undefined, k);
  }
}

/** A dial with a hand on it, like a small clock. */
function dial(s: Site, g: THREE.Object3D, r: number, hour = 2.4) {
  const { p, t } = s;
  turned(
    s,
    g,
    [
      [r * 1.16, -0.004],
      [r * 1.16, 0.006],
      [r * 1.05, 0.011],
      [r, 0.007],
    ],
    p.worn(t.trim),
    40,
  );
  const face = mesh(new THREE.CircleGeometry(r * 1.02, p.n(36)), p.pad('#d6c594'), g);
  face.position.z = 0.0045;
  const ink = p.metal('#1c130d', 0, 0.8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const m = mesh(new THREE.BoxGeometry(r * 0.05, r * (i % 3 ? 0.12 : 0.22), 0.001), ink, g);
    m.position.set(Math.sin(a) * r * 0.82, Math.cos(a) * r * 0.82, 0.0055);
    m.rotation.z = -a;
  }
  for (const [a, long] of [
    [hour, 0.5],
    [0.1, 0.72],
  ]) {
    const m = mesh(new THREE.BoxGeometry(r * 0.08, r * long, 0.0012), ink, g);
    m.position.set(Math.sin(a) * r * long * 0.45, Math.cos(a) * r * long * 0.45, 0.0066);
    m.rotation.z = -a;
  }
  bead(s, g, r * 0.1, V(0, 0, 0.007), p.worn(t.trim));
}

/** A maker's plate that nobody can read any more. */
function plate(s: Site, g: THREE.Object3D, w: number, h: number) {
  const { p, t } = s;
  slab(s, g, card(w, h, 0.004), 0.002, p.worn(t.dark), 0.0008);
  for (const [y, k] of [
    [0.22, 0.7],
    [-0.02, 0.5],
    [-0.24, 0.6],
  ]) {
    const m = mesh(new THREE.BoxGeometry(w * k, h * 0.09, 0.0008), p.worn(t.trim), g);
    m.position.set(-w * 0.06, y * h, 0.0032);
  }
  for (const x of [-1, 1]) bead(s, g, 0.0028, V(x * w * 0.42, 0, 0.003), p.worn(t.trim));
}

export const SMALL_BODY: Record<SmallBuild['body'], (s: Site) => Trunk> = {
  /** A painted washtub with a lid, on a ring of wood. */
  barrel(s) {
    const { p, t, g } = s;
    joints(s, 0.034, 0.096);
    pot(
      s,
      g,
      [
        [0, 0.018],
        [0.078, 0.018],
        [0.082, 0.024],
        [0.084, 0.05],
        [0.08, 0.056],
      ],
      p.pad('#6e3d1f'),
      44,
    );
    for (let i = 0; i < 7; i++)
      bar(
        s,
        hang(
          g,
          V(Math.sin(i * 0.9) * 0.082, 0.036, Math.cos(i * 0.9) * 0.082),
          V(Math.sin(i * 0.9), 0, Math.cos(i * 0.9)),
        ),
        0.006,
        -0.002,
        0.0025,
        p.metal('#120c08', 0, 0.9),
        12,
      );
    pot(
      s,
      g,
      belly(
        [
          [0.076, 0.056],
          [0.094, 0.082],
          [0.114, 0.15],
          [0.118, 0.2],
          [0.106, 0.243],
          [0.098, 0.25],
        ],
        24,
      ),
      p.worn(t.plate, true),
      60,
    );
    pot(
      s,
      g,
      [
        [0.1, 0.247],
        [0.108, 0.25],
        [0.108, 0.258],
        [0.1, 0.262],
        [0.07, 0.268],
        [0.066, 0.274],
        [0.03, 0.277],
        [0, 0.278],
      ],
      p.worn(t.second, true),
      52,
    );
    bar(s, hang(g, V(0, 0.27, 0.01), UP), 0.022, 0, NECK - 0.27, p.worn(t.dark), 24);
    for (const x of [-1, 1]) {
      const o = hang(g, V(x * 0.05, 0.2, 0.104), V(x * 0.45, 0, 1));
      turned(
        s,
        o,
        [
          [0.013, -0.004],
          [0.013, 0.003],
          [0.007, 0.006],
          [0.006, 0.013],
          [0, 0.014],
        ],
        p.worn('#9a9086'),
        20,
      );
    }
    plate(s, hang(g, V(0.03, 0.135, 0.1055), V(0.27, -0.2, 1)), 0.07, 0.042);
    return { half: 0.116, front: 0.116, back: 0.114, strap: 0.06 };
  },

  /** A travelling clock in a leather harness, in a tray it was sold with. */
  trunk(s) {
    const { p, t, g } = s;
    joints(s, 0.03, 0.09);
    tin(s, g, V(0, 0.052, 0), [0.216, 0.066, 0.174], 0.012, p.worn(t.plate, true), 0.006);
    tin(s, g, V(0, 0.166, 0), [0.186, 0.196, 0.142], 0.034, p.worn(t.plate, true), 0.012);
    bar(s, hang(g, V(0, 0.26, 0.01), UP), 0.021, 0, NECK - 0.26, p.worn(t.dark), 6);
    const face = hang(g, V(0, 0.176, 0.07));
    tin(s, face, V(0, 0, 0.004), [0.094, 0.104, 0.018], 0.012, p.worn(t.dark), 0.004);
    dial(s, hang(face, V(0, 0, 0.012)), 0.036);
    const strap = p.pad(t.second);
    for (const x of [-1, 1]) {
      const line = [
        [0.088, 0.077],
        [0.24, 0.077],
        [0.27, 0.06],
        [0.272, 0],
        [0.27, -0.06],
        [0.24, -0.077],
        [0.088, -0.077],
      ].map(([y, z]) => V(x * 0.068, y, z));
      const c = new THREE.CatmullRomCurve3(line, false, 'catmullrom', 0.2);
      for (const lift of [0, 0.0028])
        skin(
          s,
          g,
          (u, v) => {
            const q = c.getPoint(u);
            const o = V(0, q.y - 0.17, q.z)
              .normalize()
              .multiplyScalar(lift);
            return q.add(o).add(V((v - 0.5) * 0.024, 0, 0));
          },
          [56, 2],
          strap,
        );
      for (const y of [0.115, 0.215]) bead(s, g, 0.0042, V(x * 0.068, y, 0.08), p.worn(t.trim));
      const b = hang(g, V(x * 0.068, 0.098, 0.082));
      pipe(
        s,
        b,
        [V(-0.016, -0.011, 0), V(0.016, -0.011, 0), V(0.016, 0.011, 0), V(-0.016, 0.011, 0)],
        0.0026,
        p.worn('#b0a698'),
        true,
      );
    }
    plate(s, hang(g, V(0, 0.05, 0.088)), 0.09, 0.03);
    return { half: 0.093, front: 0.08, back: 0.08, strap: 0 };
  },

  /** A biscuit tin in two paints, the back of a wireless set into its front. */
  tin(s) {
    const { p, t, g } = s;
    joints(s, 0.029, 0.09);
    tin(s, g, V(0, 0.148, 0), [0.19, 0.236, 0.136], 0.026, p.worn(t.plate, true), 0.01);
    tin(s, g, V(0, 0.258, 0), [0.198, 0.028, 0.144], 0.012, p.worn(t.second, true), 0.006);
    for (const x of [-1, 1])
      slab(
        s,
        hang(g, V(x * 0.0945, 0.14, 0), V(x, 0, 0)),
        card(0.094, 0.16, 0.012),
        0.0025,
        p.worn(t.second, true),
        0.001,
      );
    bar(s, hang(g, V(0, 0.268, 0.01), UP), 0.02, 0, NECK - 0.268, p.worn(t.dark), 24);
    const o = hang(g, V(0, 0.15, 0.067));
    slab(s, o, card(0.112, 0.142, 0.014), 0.004, p.worn('#8a7f72'), 0.002);
    for (const [x, y, r] of [
      [-0.024, 0.036, 0.019],
      [0.03, 0.026, 0.014],
      [-0.03, -0.034, 0.013],
      [0.022, -0.036, 0.017],
    ]) {
      const k = hang(o, V(x, y, 0.006));
      turned(
        s,
        k,
        [
          [r * 1.2, 0],
          [r * 1.2, 0.004],
          [r, 0.006],
          [r * 0.94, 0.018],
          [r * 0.7, 0.021],
          [0, 0.0215],
        ],
        p.worn(r > 0.016 ? t.trim : t.dark),
        28,
      );
    }
    pipe(
      s,
      o,
      [
        V(-0.024, 0.036, 0.022),
        V(0.0, 0.012, 0.04),
        V(0.004, -0.016, 0.036),
        V(0.022, -0.036, 0.022),
      ],
      0.0042,
      p.pad('#8a2f1e'),
    );
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        screw(s, o, V(x * 0.047, y * 0.062, 0.006), 0.0055, undefined, x + y);
    return { half: 0.096, front: 0.072, back: 0.07, strap: 0.066 };
  },

  /** A bell that no longer rings, over a round bowl. */
  bell(s) {
    const { p, t, g } = s;
    joints(s, 0.026, 0.066);
    pot(
      s,
      g,
      [
        [0, -0.028],
        ...belly(
          [
            [0.03, -0.027],
            [0.066, -0.004],
            [0.079, 0.034],
            [0.074, 0.05],
          ],
          12,
        ),
        [0.05, 0.062],
        [0.05, 0.08],
      ],
      p.worn(t.second, true),
      44,
    );
    ring(s, hang(g, V(0, 0.064, 0), UP), 0.054, 0.006, 0, p.worn(t.dark));
    pot(
      s,
      g,
      [
        [0.06, 0.09],
        [0.112, 0.078],
        [0.118, 0.08],
        [0.119, 0.088],
        ...belly(
          [
            [0.108, 0.094],
            [0.098, 0.12],
            [0.088, 0.17],
            [0.078, 0.222],
            [0.054, 0.258],
            [0.026, 0.27],
          ],
          20,
        ),
        [0, 0.272],
      ],
      p.worn(t.plate, true),
      56,
    );
    ring(s, hang(g, V(0, 0.108, 0), UP), 0.103, 0.003, 0, p.worn(t.trim));
    bar(s, hang(g, V(0, 0.262, 0.01), UP), 0.015, 0, NECK - 0.262, p.worn(t.dark), 20);
    const o = hang(g, V(0, 0.196, 0.081), V(0, 0.16, 1));
    turned(
      s,
      o,
      [
        [0.016, -0.004],
        [0.016, 0.004],
        [0.01, 0.01],
        [0, 0.011],
      ],
      p.worn(t.trim),
      24,
    );
    pipe(
      s,
      g,
      [V(-0.034, 0.222, 0.069), V(0, 0.236, 0.071), V(0.034, 0.222, 0.069)],
      0.0036,
      p.worn(t.dark),
    );
    return { half: 0.084, front: 0.09, back: 0.09, strap: 0.042 };
  },

  /** An oil can of riveted sheets, a grille and a small fan in its chest. */
  can(s) {
    const { p, t, g } = s;
    joints(s, 0.032, 0.098);
    pot(
      s,
      g,
      [
        [0, 0.02],
        [0.092, 0.02],
        [0.103, 0.028],
        [0.106, 0.034],
        [0.106, 0.138],
        [0.11, 0.14],
        [0.11, 0.148],
        [0.106, 0.15],
        [0.106, 0.246],
        [0.112, 0.25],
        [0.112, 0.26],
        [0.1, 0.266],
        [0.05, 0.274],
        [0, 0.275],
      ],
      p.worn(t.plate, true),
      60,
    );
    for (let i = 0; i < 5; i++) {
      const a = 0.38 + (i / 5) * Math.PI * 2;
      const at = (y: number, r = 0.1075) => V(Math.sin(a) * r, y, Math.cos(a) * r);
      skin(
        s,
        g,
        (u, v) =>
          V(
            Math.sin(a + (v - 0.5) * 0.16) * 0.1078,
            0.036 + u * 0.208,
            Math.cos(a + (v - 0.5) * 0.16) * 0.1078,
          ),
        [4, 4],
        p.worn(t.second, true),
      );
      for (let k = 0; k < 6; k++) bead(s, g, 0.0046, at(0.05 + k * 0.036), p.worn(t.trim));
    }
    bar(s, hang(g, V(0, 0.268, 0.01), UP), 0.036, 0, NECK - 0.268, p.worn(t.dark), 28);
    const o = hang(g, V(-0.006, 0.196, 0.1055));
    turned(
      s,
      o,
      [
        [0.03, -0.012],
        [0.03, 0.006],
        [0.025, 0.009],
        [0.024, 0],
      ],
      p.worn('#8f867c'),
      36,
    );
    bar(s, o, 0.024, -0.004, 0.0, p.metal('#0f0a07', 0.2, 0.8), 28);
    for (const x of [-0.014, -0.005, 0.005, 0.014])
      pipe(
        s,
        o,
        [V(x, -0.02 + Math.abs(x) * 0.3, 0.004), V(x, 0.02 - Math.abs(x) * 0.3, 0.004)],
        0.0032,
        p.worn('#a29a90'),
      );
    const f = hang(g, V(0.056, 0.178, 0.089), V(0.56, 0, 1));
    ring(s, f, 0.017, 0.0036, 0.003, p.worn(t.trim));
    cog(s, f, 0.013, 6, 0.003, p.worn('#8f867c'), 0);
    pipe(
      s,
      g,
      [V(0.018, 0.172, 0.106), V(0.032, 0.155, 0.116), V(0.05, 0.156, 0.098)],
      0.0042,
      p.pad('#c08a24'),
    );
    return { half: 0.108, front: 0.114, back: 0.112, strap: 0.062 };
  },

  /** A float from the sea, with a porthole in its belly and a light behind it. */
  ball(s) {
    const { p, t, g } = s;
    joints(s, 0.028, 0.098);
    const o = hang(g, V(0, 0.146, 0));
    o.scale.set(1, 1.04, 0.96);
    pot(
      s,
      o,
      belly(
        [
          [0, -0.118],
          [0.05, -0.107],
          [0.094, -0.072],
          [0.118, 0],
          [0.094, 0.072],
          [0.05, 0.107],
          [0, 0.118],
        ],
        30,
      ),
      p.worn(t.plate, true),
      60,
    );
    ring(s, hang(o, V(0, 0, 0), UP), 0.119, 0.0055, 0, p.worn(t.second, true));
    bar(s, hang(g, V(0, 0.258, 0.01), UP), 0.025, 0, NECK - 0.258, p.worn(t.dark), 24);
    const e = hang(g, V(0, 0.148, 0.1), V(0, 0.04, 1));
    turned(
      s,
      e,
      [
        [0.062, -0.012],
        [0.062, 0.012],
        [0.056, 0.019],
        [0.045, 0.016],
        [0.043, 0.004],
      ],
      p.worn(t.trim),
      48,
    );
    bolts(s, e, 8, 0.0535, 0.0165, 0.0046, p.worn(t.dark));
    lens(s, e, V(0, 0, 0.006), 0.04, !!t.light, 0.2);
    // What is left of the net it hung in.
    coil(s, hang(g, V(0, 0.254, 0), UP), 0.036, 0.004, 0.012, 2.6, p.pad('#8a6a42'));
    return { half: 0.112, front: 0.112, back: 0.11, strap: 0.058 };
  },
};
