/**
 * Skulls the Scavengers wear for heads (docs/specs/drive-scavengers.md). Asked 2026-12-29 by Vikash: "a
 * few skull-looking heads … more like robot ones, and one that feels like a real one … They can float
 * above the neck, without the neck". Four of metal and one of bone; a floating one has no neck.
 */

import * as THREE from 'three';
import {
  body,
  carve,
  egg,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
  V,
} from '@/components/dali/solids';
import { noise } from '@/components/mothership/tailor';
import { box, C, cut, mesh } from '@/components/pirates/paint';
import { finish, type RobotHead } from '@/components/robots/head';
import {
  bar,
  bead,
  bolts,
  hang,
  pipe,
  ring,
  type Site,
  shop,
  type Tone,
} from '@/components/robots/kit';
import { NECKS } from '@/components/robots/necks';

const tone = (plate: string, second: string, light: string | null, painted: boolean): Tone => ({
  plate,
  second,
  dark: '#29201a',
  trim: '#8f6238',
  pad: '#3a281c',
  light,
  painted,
});

export const SKULL_TONES = {
  grin: tone('#a39a8e', '#6e655c', null, false),
  grille: tone('#7c3423', '#4a2219', null, true),
  furnace: tone('#b07a2c', '#6d4520', '#ff7a1e', true),
  cyclops: tone('#a2937a', '#6c5a42', null, true),
  bone: tone('#d9c49c', '#8a6a42', '#ff6a1a', false),
} satisfies Record<string, Tone>;
export type SkullName = keyof typeof SKULL_TONES;

/** How far above the body a floating skull hangs. */
const FLOAT = 0.012;
/** A bare skull is narrower than a head in its plates, so it is made a little bigger than life. */
const BIG = 1.2;

/** A real hole, all the way in, its edge `k` round. */
export const hole = (d: number, g: number, k: number) => carve(d, -g, k);
/** A thin line all round, over the crown. */
export const groove = (d: number, g: number) => cut(d, Math.abs(g) - 0.0014, 0.003);

export const both = (make: (q: number) => [Solid, number][]) => [-1, 1].flatMap(make);

/* ── The solids ───────────────────────────────────────────── */

/** A human skull without its lower jaw: brow, cheekbones, the arch back to the ear, the upper jaw. */
export const human: Solid = body([
  [egg([0, 0.047, -0.028], [0.077, 0.083, 0.1]), 0],
  [egg([0, 0.044, 0.022], [0.065, 0.06, 0.058]), 0.04],
  ...both((q) => [
    [rod([q * 0.012, 0.039, 0.084], [q * 0.06, 0.037, 0.058], 0.0125, 0.0115), 0.02],
    [rod([q * 0.063, 0.036, 0.05], [q * 0.067, -0.018, 0.044], 0.0085, 0.01), 0.012],
    [rod([q * 0.036, -0.034, 0.058], [q * 0.067, -0.024, 0.044], 0.011, 0.0125), 0.016],
    [rod([q * 0.063, -0.019, 0.044], [q * 0.079, -0.013, 0.002], 0.009, 0.0062), 0.01],
    [rod([q * 0.079, -0.013, 0.002], [q * 0.069, -0.01, -0.03], 0.0062, 0.008), 0.012],
  ]),
  [rod([0, 0.034, 0.078], [0, 0.004, 0.086], 0.0095, 0.006), 0.012],
  [box([0, -0.046, 0.043], [0.036, 0.034, 0.036], 0.02), 0.02],
]);

export const round = (d: number, x: number, y: number, z: number) => {
  const a = Math.abs(x);
  // The hollow of the temple, behind the cheekbone.
  let q = hole(d, egg([0.09, 0.006, 0.014], [0.023, 0.036, 0.034])(a, y, z), 0.014);
  q = hole(
    q,
    box([0.0355, 0.004, 0.08], [0.0245, 0.0235, 0.052], 0.0165)(a, y + 0.12 * (a - 0.0355), z),
    0.005,
  );
  // The nose: a pear, all the way in, a thin bone down its middle.
  const pear = rod([0.0072, -0.031, 0], [0.001, -0.006, 0], 0.0082, 0.0042)(a, y, 0);
  return hole(q, Math.max(pear, 0.05 - z, 0.0011 - a), 0.003);
};

/** Lower jaw of bone: chin, body, and the branch up to the ear. */
export const mandible: Solid = body([
  [box([0, -0.112, 0.058], [0.025, 0.016, 0.014], 0.011), 0],
  [rod([-0.018, -0.1, 0.056], [0.018, -0.1, 0.056], 0.011), 0.014],
  ...both((q) => [
    [rod([q * 0.02, -0.104, 0.056], [q * 0.055, -0.094, 0.004], 0.0135, 0.0125), 0.014],
    [rod([q * 0.055, -0.094, 0.004], [q * 0.066, -0.03, -0.012], 0.0125, 0.0085), 0.014],
  ]),
]);

/** The same skull as a machine shop would cut it: flat planes, hard corners. */
const crate: Solid = body([
  [box([0, 0.046, -0.014], [0.082, 0.08, 0.094], 0.026), 0],
  [box([0, 0.036, 0.062], [0.076, 0.016, 0.026], 0.008), 0.012],
  ...both((q) => [[box([q * 0.058, -0.02, 0.046], [0.022, 0.02, 0.032], 0.009), 0.012]]),
  [box([0, -0.03, 0.044], [0.046, 0.05, 0.038], 0.012), 0.014],
]);

/** One great socket in the middle. */
const giant: Solid = body([
  [egg([0, 0.046, -0.02], [0.084, 0.088, 0.1]), 0],
  [rod([-0.04, 0.068, 0.07], [0.04, 0.068, 0.07], 0.017), 0.024],
  ...both((q) => [
    [rod([q * 0.052, 0.01, 0.056], [q * 0.05, -0.034, 0.05], 0.018, 0.014), 0.02],
    [rod([q * 0.052, -0.03, 0.05], [q * 0.08, -0.014, -0.012], 0.012, 0.009), 0.014],
  ]),
  [box([0, -0.052, 0.044], [0.045, 0.032, 0.038], 0.018), 0.022],
]);

/* ── Pieces ───────────────────────────────────────────────── */

const LO: P3 = [-0.105, -0.14, -0.145];
const HI: P3 = [0.105, 0.15, 0.115];

export const skin = (s: Site, f: Solid, colour: (x: number, y: number, z: number) => THREE.Color) =>
  skinOf(f, LO, HI, s.p.fine ? 0.0026 : 0.0076, colour);

/** Paint, and the second colour behind the line `at`. */
const twoTone =
  (t: Tone, second: (x: number, y: number, z: number) => number, holes: Solid) =>
  (x: number, y: number, z: number) =>
    C(t.plate)
      .clone()
      .lerp(C(t.second), second(x, y, z))
      .lerp(C('#1a100a'), smooth(0.004, 0.012, holes(x, y, z)));

/** How deep a point is in what was cut out of a skull. */
export const inside =
  (whole: Solid): Solid =>
  (x, y, z) =>
    -whole(x, y, z);

/** A row of teeth along the front of a jaw: `n` of them, `w` to each side, their roots at `y`. */
export function teeth(
  s: Site,
  g: THREE.Object3D,
  row: { n: number; w: number; y: number; z: number; deep: number; high: number; up?: boolean },
  m: THREE.Material,
  square = false,
) {
  const { n, w, y, z, deep, high, up } = row;
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * 2 - 1;
    const a = u * 1.25;
    const wide = ((w * 2.35) / n) * (square ? 0.4 : 0.47);
    // The eye teeth are the long ones.
    const long = high * (square ? 1 : Math.abs(Math.abs(u) - 0.42) < 0.09 ? 1.25 : 1);
    const f = box([0, 0, 0], [wide, long / 2, square ? 0.006 : 0.0048], square ? 0.0016 : 0.0034);
    const h = s.p.fine ? 0.0011 : 0.0036;
    const e = 0.004;
    const geo = skinOf(
      (px, py, pz) => f(px * (1 + (up ? -py : py) * (square ? 0 : -14)), py, pz) * 0.8,
      [-wide - e, -long / 2 - e, -0.01],
      [wide + e, long / 2 + e, 0.01],
      h,
    );
    const o = mesh(geo, m, g);
    o.position.set(
      (Math.sin(a) / Math.sin(1.25)) * w,
      y + (up ? long / 2 : -long / 2),
      z + deep * Math.cos(a),
    );
    o.rotation.y = a * 0.85;
  }
}

/** Black glass at the back of both sockets, in the shade of the brow. */
function sunk(s: Site, g: THREE.Object3D, at: THREE.Vector3, r: number) {
  for (const q of [-1, 1]) {
    const glass = mesh(new THREE.SphereGeometry(r, s.p.n(34), s.p.n(22)), s.p.black(), g);
    glass.position.set(q * at.x, at.y, at.z);
    glass.scale.z = 0.7;
  }
}

/** A light deep in a hole. */
export function ember(s: Site, g: THREE.Object3D, at: THREE.Vector3, r: number, k = 3) {
  if (!s.t.light) return;
  bead(s, g, r, at, s.p.glow(s.t.light, k));
  bead(s, g, r * 2.4, at, s.p.aura(s.t.light, 0.55)).castShadow = false;
}

/** The disc a jaw turns on, both sides. */
export function hinges(s: Site, x: number, y: number, z: number, r: number) {
  const { p, t, g } = s;
  for (const q of [-1, 1]) {
    const o = hang(g, V(q * x, y, z), V(q, 0, 0));
    bar(s, o, r, -0.012, 0.006, p.worn(t.dark));
    ring(s, o, r * 0.82, r * 0.13, 0.006, p.worn(t.trim));
    bar(s, o, r * 0.36, 0.004, 0.012, p.worn(t.trim), 6);
  }
}

/** The lower jaw hangs open by `open` radians, from the ear. */
export const hungOpen = (g: THREE.Group, at: THREE.Vector3, open: number) => {
  const pin = hang(g, at);
  pin.rotation.x = open;
  return hang(pin, at.clone().negate());
};

/* ── The five ─────────────────────────────────────────────── */

type Build = (s: Site) => void;

const BUILD: Record<SkullName, Build> = {
  /** Bare steel, black glass, and a jaw that two rods pull. Floats. */
  grin(s) {
    const { p, t, g } = s;
    const f: Solid = (x, y, z) => {
      let d = round(human(x, y, z), x, y, z);
      if (z < 0.05) d = groove(d, y - 0.066 - z * 0.12);
      return d;
    };
    const steel = p.skin(false);
    mesh(
      skin(
        s,
        f,
        twoTone(t, (_x, y, z) => smooth(0.0658, 0.0662, y - z * 0.12), inside(human)),
      ),
      steel,
      g,
    );
    sunk(s, g, V(0.0355, 0.004, 0.046), 0.0275);
    const jaw = hungOpen(g, V(0, -0.02, -0.012), 0.16);
    mesh(
      skin(s, mandible, () => C(t.second)),
      steel,
      jaw,
    );
    const tooth = p.worn('#c9beae', false, 0.24);
    teeth(s, g, { n: 10, w: 0.034, y: -0.068, z: 0.028, deep: 0.05, high: 0.021 }, tooth);
    teeth(
      s,
      jaw,
      { n: 10, w: 0.032, y: -0.099, z: 0.022, deep: 0.046, high: 0.02, up: true },
      tooth,
    );
    hinges(s, 0.07, -0.018, -0.012, 0.017);
    for (const q of [-1, 1])
      pipe(
        s,
        g,
        [V(q * 0.069, -0.022, 0.034), V(q * 0.054, -0.092, 0.018)],
        0.0042,
        p.worn(t.trim),
      );
  },

  /** A box of a skull; his teeth are the bars of a radiator. */
  grille(s) {
    const { p, t, g } = s;
    const holes = (d: number, x: number, y: number, z: number) => {
      const a = Math.abs(x);
      let q = hole(d, box([0.036, 0.0, 0.08], [0.024, 0.0185, 0.034], 0.005)(a, y, z), 0.003);
      q = hole(
        q,
        Math.max(a * 1.7 + (y - 0.004) * 0.8, -y - 0.036, 0.052 - z) * 0.55 - 0.001,
        0.003,
      );
      q = hole(q, box([0, -0.063, 0.082], [0.037, 0.0165, 0.018], 0.003)(x, y, z), 0.003);
      return z < 0.034 ? groove(q, z - 0.012) : q;
    };
    mesh(
      skin(
        s,
        (x, y, z) => holes(crate(x, y, z), x, y, z),
        twoTone(t, (_x, _y, z) => smooth(0.0125, 0.0115, z), inside(crate)),
      ),
      p.skin(true),
      g,
    );
    sunk(s, g, V(0.036, 0, 0.05), 0.027);
    for (let i = 0; i < 7; i++) {
      const x = ((i - 3) / 3) * 0.0315;
      bar(s, hang(g, V(x, -0.081, 0.075), V(0, 1, 0)), 0.0038, 0, 0.036, p.worn('#b3a797'), 14);
    }
    for (const q of [-1, 1])
      for (const y of [0.088, 0.036])
        bar(s, hang(g, V(q * 0.056, y, 0.074), V(0, 0, 1)), 0.0064, 0, 0.018, p.worn(t.trim), 6);
    hinges(s, 0.08, -0.018, 0.008, 0.021);
    NECKS.rams(s, g);
  },

  /** No jaw, no neck, and a fire inside. */
  furnace(s) {
    const { p, t, g } = s;
    // Hollow, and open underneath, so the fire shows from below.
    const f: Solid = (x, y, z) => {
      let d = round(human(x, y, z), x, y, z);
      d = hole(d, egg([0, 0.035, -0.012], [0.058, 0.064, 0.08])(x, y, z), 0.004);
      d = hole(d, box([0, -0.05, -0.02], [0.03, 0.05, 0.05], 0.02)(x, y, z), 0.006);
      return z < 0.04 ? groove(d, Math.abs(x) - 0.026) : d;
    };
    mesh(
      skin(
        s,
        f,
        twoTone(
          t,
          (x, _y, z) => (z < 0.04 ? smooth(0.0265, 0.0255, Math.abs(x)) : 0),
          () => -1,
        ),
      ),
      p.skin(true),
      g,
    );
    mesh(
      new THREE.SphereGeometry(0.036, p.n(24), p.n(16)),
      p.glow('#ff4a0a', 1.15),
      g,
    ).position.set(0, 0.008, 0.012);
    // The heat in the two sockets.
    for (const q of [-1, 1])
      bead(s, g, 0.03, V(q * 0.036, 0.004, 0.05), p.aura('#ff6a1a', 0.7)).castShadow = false;
    teeth(
      s,
      g,
      { n: 8, w: 0.035, y: -0.06, z: 0.026, deep: 0.052, high: 0.036 },
      p.worn('#6b5a48'),
      true,
    );
    bolts(s, hang(g, V(0, 0.082, 0.052), V(0, 0.55, 1)), 2, 0.03, -0.002, 0.005, p.worn(t.trim));
  },

  /** One great eye of black glass where a skull has two. Floats. */
  cyclops(s) {
    const { p, t, g } = s;
    const holes = (d: number, x: number, y: number, z: number) => {
      let q = hole(d, Math.max(Math.hypot(x, y - 0.026) - 0.041, 0.03 - z), 0.006);
      q = hole(
        q,
        Math.max(
          rod([0.0075, -0.041, 0], [0.002, -0.027, 0], 0.0065, 0.003)(Math.abs(x), y, 0),
          0.05 - z,
          0.0011 - Math.abs(x),
        ),
        0.003,
      );
      return z < 0.034 ? groove(q, z + 0.012) : q;
    };
    mesh(
      skin(
        s,
        (x, y, z) => holes(giant(x, y, z), x, y, z),
        twoTone(t, (_x, _y, z) => smooth(-0.0115, -0.0125, z), inside(giant)),
      ),
      p.skin(true),
      g,
    );
    const glass = mesh(new THREE.SphereGeometry(0.045, p.n(44), p.n(28)), p.black(), g);
    glass.position.set(0, 0.024, 0.044);
    glass.scale.z = 0.62;
    ring(s, hang(g, V(0, 0.026, 0.052)), 0.0415, 0.0042, 0, p.worn(t.trim));
    teeth(
      s,
      g,
      { n: 7, w: 0.042, y: -0.066, z: 0.026, deep: 0.054, high: 0.048 },
      p.worn('#8d8172'),
      true,
    );
    hinges(s, 0.079, -0.012, -0.012, 0.018);
  },

  /** A real one, of bone, from somebody who came here before the robots. Floats. */
  bone(s) {
    const { p, t, g } = s;
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.62,
      metalness: 0,
      envMapIntensity: 0.7,
    });
    const rough = (x: number, y: number, z: number) =>
      0.0011 * noise(x * 60, y * 60, z * 60) + 0.0005 * noise(x * 190, y * 190, z * 190);
    const age = (x: number, y: number, z: number, deep: number) => {
      const c = C(t.plate).clone();
      const stain = 0.5 + 0.5 * noise(x * 26 + 3, y * 26, z * 26);
      const fine = 0.5 + 0.5 * noise(x * 120, y * 120, z * 120);
      c.lerp(C('#e2cfa4'), 0.6 * smooth(0.03, 0.12, y) * (1 - stain));
      c.lerp(C(t.second), 0.95 * stain * stain + 0.3 * fine);
      // Sand and time collect low down, and in every hollow.
      c.lerp(C('#6a3c1e'), 0.6 * smooth(0.05, -0.1, y) * (0.3 + stain));
      return c.lerp(C('#1c100a'), 0.97 * smooth(0.001, 0.012, deep));
    };
    const f: Solid = (x, y, z) => round(human(x, y, z), x, y, z) + rough(x, y, z);
    mesh(
      skin(s, f, (x, y, z) => age(x, y, z, -human(x, y, z))),
      mat,
      g,
    );
    const jaw = hungOpen(g, V(0, -0.02, -0.012), 0.2);
    mesh(
      skin(
        s,
        (x, y, z) => mandible(x, y, z) + rough(x, y, z),
        (x, y, z) => age(x, y, z, 0),
      ),
      mat,
      jaw,
    );
    const tooth = new THREE.MeshStandardMaterial({ color: '#cdb283', roughness: 0.38 });
    teeth(s, g, { n: 12, w: 0.034, y: -0.068, z: 0.028, deep: 0.05, high: 0.02 }, tooth);
    teeth(
      s,
      jaw,
      { n: 12, w: 0.032, y: -0.099, z: 0.022, deep: 0.046, high: 0.019, up: true },
      tooth,
    );
    for (const q of [-1, 1]) ember(s, g, V(q * 0.033, 0.006, 0.038), 0.0042, 3.4);
    // What it is held by, from inside.
    bar(s, hang(g, V(0, -0.055, -0.03), V(0, 1, 0)), 0.012, 0, 0.03, p.worn(t.dark));
  },
};

/** Those with no neck: they hang in the air over the body. */
export const FLOATING: ReadonlySet<SkullName> = new Set(['grin', 'furnace', 'cyclops', 'bone']);

export function skullHead(name: SkullName, env: THREE.Texture | null, fine = true): RobotHead {
  const g = new THREE.Group();
  BUILD[name]({ p: shop(env, fine), g, t: SKULL_TONES[name] });
  const head = finish(g);
  if (FLOATING.has(name)) g.scale.setScalar(BIG);
  if (!FLOATING.has(name)) return head;
  const group = new THREE.Group();
  group.add(head.group);
  head.group.position.y = FLOAT;
  return {
    ...head,
    group,
    /** It never hangs quite still. */
    update(time) {
      head.update(time);
      head.group.position.y = FLOAT + 0.008 * Math.sin(time * 2.1);
      head.group.rotation.z = 0.035 * Math.sin(time * 1.3);
    },
  };
}
