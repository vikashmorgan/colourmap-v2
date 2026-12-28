/**
 * Heads of the small robots (docs/specs/drive-small-robots.md). Big for their bodies, each one old thing
 * with eyes. Our own designs, after six pictures of tin robots Vikash sent 2026-12-28. Metres: the neck
 * comes in at 0, 0, 0 from below, and it looks along +z.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import {
  bar,
  bead,
  bolts,
  hang,
  lamp,
  lens,
  pipe,
  ring,
  type Site,
  slab,
  turned,
} from '@/components/robots/kit';
import type { SmallBuild } from '@/lib/art/small-robots';
import { belly, card, pot, screw, skin, TURN, tin, UP, V } from './shapes';

/** Where a hat sits: the height of its rim, and half the head's width and depth there. */
export interface Crown {
  y: number;
  wide: number;
  deep: number;
  /** How far over the rim the skull goes. */
  high: number;
}

/** The glass of an eye: lit from behind, or dark. */
function eyeGlass(s: Site, g: THREE.Object3D, r: number, z = 0) {
  const { p, t } = s;
  const glass = mesh(
    new THREE.SphereGeometry(r * 1.5, p.n(28), p.n(12), 0, TURN, 0, 0.73),
    p.black(),
    g,
  );
  glass.rotation.x = Math.PI / 2;
  glass.position.z = z - r * 1.12;
  if (!t.light) return;
  bar(s, g, r * 0.5, z + r * 0.18, z + r * 0.31, lamp(s, 1.5), 28);
  bead(s, g, r * 0.2, V(0, 0, z + r * 0.36), lamp(s, 2.6));
}

/** An eye like a big pale window: its light fills it. */
function moon(s: Site, g: THREE.Object3D, r: number) {
  const { p, t } = s;
  turned(
    s,
    g,
    [
      [r * 1.2, -r * 0.5],
      [r * 1.2, r * 0.14],
      [r * 1.1, r * 0.24],
      [r, r * 0.16],
      [r, 0],
    ],
    p.worn(t.dark),
    44,
  );
  ring(s, g, r * 1.1, r * 0.05, r * 0.23, p.worn(t.trim));
  const m = new THREE.MeshStandardMaterial({
    color: t.light ? '#cdb48e' : '#2a211b',
    emissive: t.light ?? '#000000',
    emissiveIntensity: t.light ? 0.2 : 0,
    roughness: 0.16,
    metalness: 0,
    envMap: p.env,
  });
  const glass = mesh(new THREE.SphereGeometry(r * 1.9, p.n(32), p.n(10), 0, TURN, 0, 0.555), m, g);
  glass.rotation.x = Math.PI / 2;
  glass.position.z = -r * 1.56;
}

/** A thin aerial with two kinks in it. */
function kinked(s: Site, from: THREE.Vector3, pts: [number, number, number][], k = 1) {
  const { p, t } = s;
  const wire = p.worn(t.trim);
  const all = [from, ...pts.map(([x, y, z]) => V(from.x + x, from.y + y, from.z + z))];
  for (let i = 1; i < all.length; i++) {
    pipe(s, s.g, [all[i - 1], all[i]], 0.0032 * k, wire);
    if (i < all.length - 1) bead(s, s.g, 0.0036 * k, all[i], wire);
  }
  bead(s, s.g, 0.0115 * k, all[all.length - 1], wire);
}

const neck = (s: Site, r: number, high: number) => {
  const o = hang(s.g, V(0, -0.035, 0), UP);
  bar(s, o, r, 0, high + 0.035, s.p.worn(s.t.dark), 24);
  for (let i = 0; i < 4; i++) ring(s, o, r + 0.002, 0.0042, 0.006 + i * 0.0105, s.p.worn(s.t.trim));
};

export const SMALL_HEAD: Record<SmallBuild['head'], (s: Site) => Crown> = {
  /** An enamel stew pot upside down, and field glasses on a brass strap bent over its brow. */
  pot(s) {
    const { p, t, g } = s;
    neck(s, 0.018, 0.04);
    const paint = p.worn(t.second, true);
    const o = hang(g, V(0, 0.035, -0.005));
    o.scale.set(1, 1, 1.13);
    pot(
      s,
      o,
      [
        [0, 0.004],
        [0.118, 0],
        [0.133, -0.003],
        [0.136, 0.004],
        [0.131, 0.01],
        ...belly([
          [0.13, 0.012],
          [0.132, 0.05],
          [0.12, 0.1],
          [0.082, 0.143],
          [0.034, 0.16],
          [0, 0.162],
        ]),
      ],
      paint,
      60,
    );
    for (let i = 0; i < 14; i++) {
      const a = ((i + 0.5) / 14) * TURN;
      bead(s, o, 0.0048, V(Math.sin(a) * 0.1315, 0.026, Math.cos(a) * 0.1315), p.worn(t.trim));
    }
    const brass = p.worn(t.trim);
    // The strap: from a nut on the crown, out over the brow and down.
    const line = [
      [0.196, 0.0],
      [0.215, 0.05],
      [0.212, 0.115],
      [0.175, 0.17],
      [0.13, 0.186],
    ].map(([y, z]) => V(0, y, z));
    const curve = new THREE.CatmullRomCurve3(line);
    skin(s, g, (u, v) => curve.getPoint(u).add(V((v - 0.5) * 0.032, 0, 0)), [36, 2], brass);
    bar(s, hang(g, V(0, 0.186, 0), UP), 0.017, 0, 0.02, brass, 6);
    bar(s, hang(g, V(0, 0.2, 0), UP), 0.008, 0, 0.016, p.worn('#8b7f70'), 14);
    const bridge = hang(g, V(0, 0.125, 0.19));
    pipe(
      s,
      bridge,
      [V(-0.052, -0.014, 0), V(-0.02, 0.016, 0.004), V(0.02, 0.016, 0.004), V(0.052, -0.014, 0)],
      0.0085,
      p.worn('#9a9086'),
    );
    screw(s, bridge, V(0, 0.018, 0.01), 0.011);
    for (const x of [-1, 1]) {
      const e = hang(g, V(x * 0.056, 0.092, 0.135), V(x * 0.06, -0.03, 1));
      turned(
        s,
        e,
        [
          [0, -0.02],
          [0.028, -0.02],
          [0.031, 0.01],
          [0.034, 0.05],
        ],
        p.worn('#6a4a30'),
        36,
      );
      turned(
        s,
        e,
        [
          [0.034, 0.05],
          [0.042, 0.054],
          [0.044, 0.08],
          [0.04, 0.086],
          [0.036, 0.082],
          [0.033, 0.06],
        ],
        p.worn('#a29a90'),
        44,
      );
      eyeGlass(s, e, 0.0335, 0.064);
    }
    return { y: 0.1, wide: 0.136, deep: 0.154, high: 0.1 };
  },

  /** Half a globe on a plate, a seam of rivets, and two eyes like moons. */
  dome(s) {
    const { p, t, g } = s;
    neck(s, 0.013, 0.05);
    const paint = p.worn(t.plate, true);
    const o = hang(g, V(0, 0.045, 0));
    o.scale.set(1.12, 1, 0.94);
    pot(
      s,
      o,
      [
        [0, 0],
        [0.156, 0],
        [0.16, 0.005],
        [0.156, 0.011],
        [0.14, 0.012],
        ...belly([
          [0.139, 0.013],
          [0.141, 0.05],
          [0.122, 0.105],
          [0.075, 0.142],
          [0, 0.156],
        ]),
      ],
      paint,
      60,
    );
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TURN;
      bead(s, o, 0.005, V(Math.sin(a) * 0.148, -0.003, Math.cos(a) * 0.148), p.worn(t.dark));
    }
    // The seam that holds its two halves.
    const seam = (a: number, r = 0) =>
      V(0, 0.047 + Math.sin(a) * (0.154 + r), Math.cos(a) * (0.133 + r));
    skin(
      s,
      g,
      (u, v) => seam(u * 2.9 + 0.06, 0.0035).add(V((v - 0.5) * 0.03, 0, 0)),
      [40, 2],
      p.worn(t.second, true),
    );
    for (let i = 0; i < 11; i++) bead(s, g, 0.0055, seam(0.16 + i * 0.27, 0.005), p.worn(t.trim));
    for (const x of [-1, 1])
      moon(s, hang(g, V(x * 0.076, 0.108, 0.106), V(x * 0.34, 0.1, 1)), 0.044);
    if (!s.covered) {
      kinked(s, V(-0.158, 0.075, 0), [
        [-0.03, 0.01, 0],
        [-0.045, 0.1, -0.01],
        [-0.075, 0.115, -0.01],
        [-0.085, 0.19, -0.015],
      ]);
      kinked(s, V(0.158, 0.075, 0), [
        [0.03, 0.035, 0],
        [0.012, 0.085, 0],
        [0.026, 0.115, 0],
      ]);
    }
    for (const x of [-1, 1])
      bar(s, hang(g, V(x * 0.15, 0.075, 0), V(x, 0, 0)), 0.017, 0, 0.018, p.worn(t.dark), 20);
    return { y: 0.146, wide: 0.142, deep: 0.122, high: 0.056 };
  },

  /** A film drum on its side, a deep round mouth of glass, and spectacles that do not sit straight. */
  drum(s) {
    const { p, t, g } = s;
    neck(s, 0.021, 0.02);
    const o = hang(g, V(0, 0.105, -0.01));
    turned(
      s,
      o,
      [
        [0, -0.1],
        [0.05, -0.098],
        [0.086, -0.082],
        [0.1, -0.05],
        [0.103, 0.0],
      ],
      p.worn(t.plate, true),
      60,
    );
    turned(
      s,
      o,
      [
        [0.103, 0],
        [0.106, 0.004],
        [0.107, 0.075],
        [0.102, 0.094],
        [0.088, 0.1],
        [0.084, 0.09],
        [0.066, 0.07],
        [0.058, 0.066],
        [0.05, 0.05],
        [0, 0.048],
      ],
      p.worn('#8f867c'),
      60,
    );
    ring(s, o, 0.105, 0.0045, 0.002, p.worn(t.trim));
    ring(s, o, 0.06, 0.005, 0.07, p.worn(t.dark));
    eyeGlass({ ...s, t: { ...t, light: null } }, o, 0.05, 0.062);
    const brass = p.worn(t.trim);
    const line = [
      [0.108, -0.01],
      [0.128, 0.05],
      [0.112, 0.112],
      [0.07, 0.135],
    ].map(([y, z]) => V(0.012, y, z));
    const curve = new THREE.CatmullRomCurve3(line);
    skin(s, o, (u, v) => curve.getPoint(u).add(V((v - 0.5) * 0.02, 0, 0)), [30, 2], brass);
    const specs = hang(o, V(0.012, 0.045, 0.133));
    specs.rotation.z = 0.12;
    pipe(s, specs, [V(-0.02, 0, 0), V(0, 0.01, 0.002), V(0.02, 0, 0)], 0.005, brass);
    for (const x of [-1, 1]) {
      const e = hang(specs, V(x * 0.049, -0.006, 0), V(x * 0.08, -0.04, 1));
      turned(
        s,
        e,
        [
          [0.032, -0.008],
          [0.038, -0.006],
          [0.04, 0.006],
          [0.036, 0.013],
          [0.032, 0.009],
        ],
        p.worn('#2c2622'),
        40,
      );
      eyeGlass(s, e, 0.031, 0.0);
    }
    // Wing nuts on top, a pull at each ear.
    if (!s.covered)
      for (const [x, z] of [
        [-0.02, -0.04],
        [-0.035, 0.005],
      ]) {
        const n = hang(o, V(x, 0.1, z), UP);
        bar(s, n, 0.006, 0, 0.016, brass, 12);
        for (const q of [-1, 1]) {
          const w = mesh(new THREE.SphereGeometry(0.009, p.n(14), p.n(10)), p.worn('#a29a90'), n);
          w.position.set(q * 0.01, 0, 0.018);
          w.scale.set(0.9, 0.24, 1);
        }
      }
    for (const x of [-1, 1]) {
      const e = hang(o, V(x * 0.1, -0.01, -0.02), V(x, 0, 0));
      turned(
        s,
        e,
        [
          [0.026, -0.004],
          [0.026, 0.008],
          [0.015, 0.018],
          [0.009, 0.03],
          [0, 0.031],
        ],
        brass,
        24,
      );
      const rod = hang(e, V(0, 0, 0.024), V(0, 1, x * 0.0 + 0.35));
      bar(s, rod, 0.0026, 0, 0.068, brass, 8);
      bar(s, hang(rod, V(0, 0, 0.066)), 0.0095, 0, 0.007, p.worn('#6d6359'), 18);
    }
    return { y: 0.15, wide: 0.112, deep: 0.112, high: 0.062 };
  },

  /** A tea tin with a lid, two eyes that are not a pair, a cork for each ear. */
  box(s) {
    const { p, t, g } = s;
    neck(s, 0.02, 0.03);
    const paint = p.worn(t.plate, true);
    tin(s, g, V(0, 0.1, 0), [0.232, 0.152, 0.186], 0.044, paint, 0.012);
    tin(s, g, V(0, 0.171, 0), [0.242, 0.04, 0.196], 0.02, p.worn(t.second, true), 0.01);
    // A plate riveted over the lower part of the face, bent into a smile.
    const jaw = new THREE.Shape();
    jaw.moveTo(-0.095, 0.01);
    jaw.quadraticCurveTo(0, -0.018, 0.095, 0.01);
    jaw.lineTo(0.09, -0.028);
    jaw.quadraticCurveTo(0, -0.038, -0.09, -0.028);
    slab(s, hang(g, V(0, 0.062, 0.093)), jaw, 0.003, p.worn(t.dark), 0.0012);
    for (const x of [-0.08, -0.03, 0.03, 0.08])
      bead(s, g, 0.0038, V(x, 0.05 + x * x * 0.8, 0.0975), p.worn(t.trim));
    for (const [x, r] of [
      [-0.05, 0.042],
      [0.054, 0.033],
    ]) {
      const e = hang(g, V(x, 0.116, 0.093));
      turned(
        s,
        e,
        [
          [r * 1.28, -0.01],
          [r * 1.28, 0.012],
          [r * 1.14, 0.022],
          [r, 0.018],
          [r, 0],
        ],
        p.worn(x < 0 ? t.trim : '#8f867c'),
        44,
      );
      eyeGlass(s, e, r, 0.008);
    }
    for (const x of [-1, 1]) {
      const e = hang(g, V(x * 0.114, 0.105, 0), V(x, 0, 0));
      turned(
        s,
        e,
        [
          [0.026, -0.004],
          [0.026, 0.01],
          [0.016, 0.014],
          [0.016, 0.03],
        ],
        p.worn(t.dark),
        24,
      );
      turned(
        s,
        e,
        [
          [0.016, 0.028],
          [0.027, 0.03],
          [0.03, 0.045],
          [0.028, 0.06],
          [0.02, 0.066],
          [0, 0.067],
        ],
        p.worn(t.second, true),
        28,
      );
    }
    if (!s.covered)
      for (const [x, h, lean] of [
        [-0.05, 0.085, -0.12],
        [0.045, 0.06, 0.2],
      ]) {
        const a = hang(g, V(x, 0.19, -0.01), V(lean, 1, 0));
        turned(
          s,
          a,
          [
            [0.01, 0],
            [0.01, 0.008],
            [0.004, 0.014],
            [0.0026, h],
          ],
          p.worn(t.trim),
          14,
        );
        turned(
          s,
          a,
          [
            [0.003, h - 0.004],
            [0.0105, h + 0.002],
            [0.0125, h + 0.014],
            [0.008, h + 0.026],
            [0, h + 0.029],
          ],
          p.worn(t.second, true),
          20,
        );
      }
    return { y: 0.156, wide: 0.124, deep: 0.102, high: 0.036 };
  },

  /** A wide low hood with a brim, and under it one eye that sees more than the other. */
  shell(s) {
    const { p, t, g } = s;
    neck(s, 0.03, 0.02);
    turned(
      s,
      hang(g, V(0, 0, 0), UP),
      [
        [0, 0.012],
        [0.088, 0.012],
        [0.1, 0.022],
        [0.1, 0.075],
        [0.09, 0.085],
      ],
      p.worn(t.dark),
      48,
    );
    // The hood: its brim goes out to the sides, and lifts over each eye.
    const hood = (u: number, v: number) => {
      const a = u * TURN;
      const [sx, cz] = [Math.sin(a), Math.cos(a)];
      const out = v * v * (3 - 2 * v);
      const brim = Math.max(0, (v - 0.72) / 0.28);
      const wide =
        0.128 * Math.sin(Math.min(1, v / 0.72) * (Math.PI / 2)) +
        brim ** 1.1 * (0.028 + 0.034 * sx * sx);
      const brow = 0.026 * Math.max(0, cz) * Math.exp(-(((Math.abs(sx) - 0.42) / 0.26) ** 2)) * out;
      return V(
        sx * wide * 1.06,
        0.168 - 0.098 * (1 - Math.cos(Math.min(1, v / 0.72) * (Math.PI / 2))) - 0.012 * brim + brow,
        cz * wide * 0.96,
      );
    };
    skin(s, g, hood, [84, 34], p.worn(t.plate, true));
    pipe(
      s,
      g,
      Array.from({ length: 48 }, (_, i) => hood(i / 48, 1)),
      0.0035,
      p.worn(t.plate, true),
      true,
    );
    for (let i = 0; i < 20; i++)
      bead(s, g, 0.0046, hood((i + 0.5) / 20, 0.86).add(V(0, 0.002, 0)), p.worn(t.trim));
    for (const [x, r] of [
      [-0.052, 0.027],
      [0.046, 0.042],
    ]) {
      const e = hang(g, V(x, 0.064 + r * 0.24, 0.092), V(x * 1.2, 0.02, 1));
      turned(
        s,
        e,
        [
          [r * 1.3, -0.03],
          [r * 1.34, 0.01],
          [r * 1.2, 0.022],
          [r, 0.016],
          [r, 0],
        ],
        p.worn('#8f867c'),
        40,
      );
      eyeGlass(s, e, r, 0.006);
    }
    return { y: 0.112, wide: 0.13, deep: 0.122, high: 0.058 };
  },

  /** A short pipe with a lid, and an eye on a bent tube that comes out of the top. */
  scope(s) {
    const { p, t, g } = s;
    neck(s, 0.018, 0.03);
    pot(
      s,
      g,
      [
        [0, 0.024],
        [0.07, 0.024],
        [0.09, 0.032],
        [0.094, 0.044],
        [0.094, 0.13],
        [0.1, 0.133],
        [0.1, 0.143],
        [0.09, 0.146],
        [0.06, 0.158],
        [0, 0.162],
      ],
      p.worn(t.plate, true),
      52,
    );
    ring(s, hang(g, V(0, 0.05, 0), UP), 0.095, 0.0045, 0, p.worn(t.dark));
    // A grille to breathe through, and a dent of a mouth.
    for (let i = 0; i < 5; i++) {
      const a = -0.44 + i * 0.22;
      pipe(
        s,
        g,
        [
          V(Math.sin(a) * 0.095, 0.064, Math.cos(a) * 0.095),
          V(Math.sin(a) * 0.095, 0.094, Math.cos(a) * 0.095),
        ],
        0.0052,
        p.worn(t.dark),
      );
    }
    const tube = [
      V(-0.028, 0.15, -0.02),
      V(-0.028, 0.2, -0.02),
      V(-0.028, 0.246, -0.012),
      V(-0.028, 0.262, 0.03),
      V(-0.028, 0.262, 0.062),
    ];
    pipe(s, g, tube, 0.021, p.worn(t.second, true));
    for (const y of [0.164, 0.215])
      ring(s, hang(g, V(-0.028, y, -0.02), UP), 0.0225, 0.0045, 0, p.worn(t.trim));
    const e = hang(g, V(-0.028, 0.262, 0.05), V(0.05, -0.12, 1));
    turned(
      s,
      e,
      [
        [0.022, 0],
        [0.036, 0.006],
        [0.046, 0.03],
        [0.046, 0.044],
        [0.04, 0.049],
        [0.036, 0.04],
      ],
      p.worn(t.trim),
      44,
    );
    eyeGlass(s, e, 0.037, 0.034);
    // Its other eye never opened: a bolted lid.
    const shut = hang(g, V(0.036, 0.112, 0.086), V(0.4, 0, 1));
    bar(s, shut, 0.021, -0.006, 0.008, p.worn('#6d6359'), 28);
    bolts(s, shut, 4, 0.0145, 0.01, 0.0036, p.worn(t.trim));
    lens(s, hang(g, V(-0.036, 0.112, 0.08), V(-0.4, 0, 1)), V(0, 0, 0.004), 0.017, !!t.light, 0.8);
    return { y: 0.118, wide: 0.1, deep: 0.1, high: 0.046 };
  },

  /** A kitchen radio, cloth over its voice, and its two dials for eyes. */
  radio(s) {
    const { p, t, g } = s;
    neck(s, 0.021, 0.026);
    const arch = new THREE.Shape();
    arch.moveTo(-0.118, 0);
    arch.lineTo(0.118, 0);
    arch.lineTo(0.118, 0.075);
    arch.absellipse(0, 0.075, 0.118, 0.1, 0, Math.PI, false, 0);
    arch.lineTo(-0.118, 0);
    const body = slab(s, hang(g, V(0, 0.028, 0)), arch, 0.13, p.worn(t.plate, true), 0.012);
    body.position.z = -0.075;
    // The cloth, with bars before it.
    const cloth = new THREE.Shape();
    cloth.moveTo(-0.078, 0);
    cloth.lineTo(0.078, 0);
    cloth.lineTo(0.078, 0.006);
    cloth.absellipse(0, 0.006, 0.078, 0.052, 0, Math.PI, false, 0);
    const face = hang(g, V(0, 0.124, 0.068));
    slab(s, face, cloth, 0.0015, p.pad('#b08d5a'), 0.0006);
    for (const x of [-0.052, -0.026, 0, 0.026, 0.052]) {
      const top = 0.006 + 0.052 * Math.sqrt(1 - (x / 0.078) ** 2);
      pipe(s, face, [V(x, -0.002, 0.004), V(x, top, 0.004)], 0.0036, p.worn(t.second, true));
    }
    for (const x of [-1, 1]) {
      const e = hang(g, V(x * 0.056, 0.084, 0.066), V(x * 0.05, 0, 1));
      turned(
        s,
        e,
        [
          [0.043, -0.004],
          [0.043, 0.012],
          [0.038, 0.02],
          [0.033, 0.016],
          [0.033, 0],
        ],
        p.worn(t.trim),
        44,
      );
      eyeGlass(s, e, 0.033, 0.006);
      for (let i = 0; i < 9; i++) {
        const a = -2.1 + (i / 8) * 4.2;
        bead(
          s,
          e,
          0.0021,
          V(Math.sin(a) * 0.049, Math.cos(a) * 0.049, 0.004),
          p.worn(t.second, true),
        );
      }
      bar(
        s,
        hang(g, V(x * 0.124, 0.085, -0.01), V(x, 0, 0)),
        0.024,
        0,
        0.022,
        p.worn(t.second, true),
        14,
      );
    }
    slab(s, hang(g, V(0, 0.047, 0.0675)), card(0.05, 0.012, 0.005), 0.002, p.black(), 0.0005);
    if (!s.covered) {
      const a = hang(g, V(0.07, 0.17, -0.045), V(0.5, 1, -0.1));
      for (const [r, z0, z1] of [
        [0.0052, 0, 0.055],
        [0.0038, 0.05, 0.11],
        [0.0024, 0.105, 0.17],
      ])
        bar(s, a, r, z0, z1, p.worn('#a29a90'), 10);
      bead(s, a, 0.006, V(0, 0, 0.171), p.worn(t.trim));
    }
    return { y: 0.142, wide: 0.124, deep: 0.088, high: 0.064 };
  },
};
