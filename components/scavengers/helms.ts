/**
 * More robot heads for the Scavengers (docs/specs/drive-scavengers.md). Asked 2026-12-30 by
 * Vikash, with eight pictures: "robotic helmets … for the scavengers, for different more skull and more
 * like robot heads. Don't imagine new robot shapes." So only heads, for the bodies there are. The pictures
 * gave the mood (corroded paint, rivets, lenses, breathing masks); every head is our own.
 */

import * as THREE from 'three';
import { body, egg, type P3, rod, type Solid, skinOf, smooth, V } from '@/components/dali/solids';
import { noise } from '@/components/mothership/tailor';
import { box, C, mesh } from '@/components/pirates/paint';
import { finish, type RobotHead } from '@/components/robots/head';
import {
  aerial,
  ahead,
  bar,
  bead,
  bolts,
  hang,
  meet,
  pipe,
  ring,
  type Site,
  shop,
  type Tone,
  turned,
} from '@/components/robots/kit';
import { NECKS } from '@/components/robots/necks';
import { dusty, rusty } from './rust';
import { both, ember, groove, hole, inside } from './skulls';

const tone = (plate: string, second: string, light: string | null): Tone => ({
  plate,
  second,
  dark: '#241c17',
  trim: '#7d5634',
  pad: '#33251c',
  light,
  painted: true,
});

export const HELM_TONES = {
  letterbox: tone('#85734a', '#6a2a20', null),
  porthole: tone('#8b857b', '#5d574f', null),
  owl: tone('#c4b8a0', '#4c6a66', '#ff3a16'),
  muzzle: tone('#b35c1e', '#a59c86', '#8fd4ff'),
  canopy: tone('#b5a98f', '#a65c22', '#ffc23a'),
  welder: tone('#4c5052', '#a85a1c', '#ffb02a'),
} satisfies Record<string, Tone>;
export type HelmName = keyof typeof HELM_TONES;

const LO: P3 = [-0.135, -0.15, -0.15];
const HI: P3 = [0.135, 0.18, 0.15];

type Paint = (x: number, y: number, z: number) => THREE.Color;

/** Paint that rust has eaten: `much` of it (0 to 1), more of it low down and where water ran. */
function corroded(
  t: Tone,
  much: number,
  holes: Solid = () => -1,
  second: (x: number, y: number, z: number) => number = () => 0,
): Paint {
  const rust = [C('#7d3f1b'), C('#3a2014'), C('#1a100a')];
  return (x, y, z) => {
    const broad = noise(x * 30, y * 24, z * 30) + 0.7 * noise(x * 110, y * 80, z * 110);
    const run = noise(x * 85, y * 11, z * 85);
    const eaten = 0.6 * broad + 0.35 * run + (much - 0.75) + 0.8 * smooth(0.06, -0.12, y) * much;
    return C(t.plate)
      .clone()
      .lerp(C(t.second), second(x, y, z))
      .lerp(rust[0], 0.8 * smooth(0.1, 0.2, eaten))
      .lerp(rust[1], 0.8 * smooth(0.28, 0.4, eaten))
      .lerp(rust[2], smooth(0.004, 0.014, holes(x, y, z)));
  };
}

const plate = (s: Site, f: Solid, paint: Paint, painted = true, g: THREE.Object3D = s.g) =>
  mesh(skinOf(f, LO, HI, s.p.fine ? 0.0027 : 0.0078, paint), s.p.skin(painted), g);

/** Rivets round a head at height `y`, on its skin, between two angles from the front. */
function rivets(
  s: Site,
  f: Solid,
  y: number,
  n: number,
  from = -Math.PI,
  to = Math.PI,
  r = 0.0042,
) {
  for (let i = 0; i < n; i++) {
    const a = from + ((i + 0.5) / n) * (to - from);
    const at = meet(
      f,
      V(Math.sin(a) * 0.22, y, Math.cos(a) * 0.22),
      V(-Math.sin(a), 0, -Math.cos(a)),
    );
    if (at) bead(s, s.g, r, at, s.p.worn(s.t.trim));
  }
}

/** A round eye in a deep ring, looking along `way`; lit, it is rings of light round a hot middle. */
function port(s: Site, at: THREE.Vector3, way: THREE.Vector3, r: number) {
  const { p, t } = s;
  const o = hang(s.g, at, way);
  turned(
    s,
    o,
    [
      [r * 1.02, -r * 0.7],
      [r * 1.34, -r * 0.7],
      [r * 1.34, r * 0.2],
      [r * 1.22, r * 0.36],
      [r * 1.04, r * 0.3],
      [r * 1.02, -r * 0.1],
    ],
    p.worn(t.dark),
  );
  ring(s, o, r * 1.24, r * 0.07, r * 0.32, p.worn(t.trim));
  const glass = mesh(new THREE.SphereGeometry(r * 1.03, p.n(32), p.n(20)), p.black(), o);
  glass.scale.z = 0.5;
  glass.position.z = -r * 0.32;
  if (!t.light) return;
  for (const k of [0.82, 0.58, 0.34])
    ring(
      s,
      o,
      r * k,
      r * 0.055,
      r * (0.2 - 0.32 + 0.33 * Math.sqrt(1 - k * k)),
      p.glow(t.light, 1.3),
    );
  bead(s, o, r * 0.16, V(0, 0, r * 0.2), p.glow(t.light, 3));
  bead(s, o, r * 0.95, V(0, 0, 0), p.aura(t.light, 0.4)).castShadow = false;
}

/** A drum on the ear, both sides. */
function drums(s: Site, x: number, y: number, z: number, r: number, m: THREE.Material) {
  const { p, t } = s;
  for (const q of [-1, 1]) {
    const o = hang(s.g, V(q * x, y, z), V(q, 0, 0));
    bar(s, o, r, -0.02, 0.012, p.worn(t.dark), 40);
    bar(s, o, r * 0.84, 0, 0.018, m, 40);
    ring(s, o, r * 0.84, r * 0.07, 0.017, p.worn(t.trim));
    bar(s, o, r * 0.3, 0.012, 0.025, p.worn(t.dark), 6);
  }
}

type Build = (s: Site) => void;

const BUILD: Record<HelmName, Build> = {
  /** He looks out through a letterbox; under it, two runners slope down to a bumper. */
  letterbox(s) {
    const { p, t, g } = s;
    const dome = body([
      [egg([0, 0.044, -0.02], [0.09, 0.078, 0.112]), 0],
      [box([0, 0.002, -0.014], [0.084, 0.036, 0.09], 0.03), 0.02],
      [box([0, 0.112, -0.03], [0.02, 0.014, 0.07], 0.008), 0.012],
    ]);
    const visor = box([0, 0.012, 0.076], [0.082, 0.0275, 0.044], 0.01);
    const slot = box([0, 0.012, 0.13], [0.068, 0.0145, 0.03], 0.004);
    plate(
      s,
      (x, y, z) => {
        let d = Math.min(dome(x, y, z) + 0, visor(x, y, z));
        d = hole(d, slot(x, y, z), 0.003);
        // Vents along both sides of the crown.
        const vent = box([0.074, 0.07, -0.03], [0.03, 0.0045, 0.04], 0.003);
        d = hole(d, Math.min(vent(Math.abs(x), y, z), vent(Math.abs(x), y + 0.015, z)), 0.002);
        return z < 0.03 ? groove(d, y - 0.036) : d;
      },
      corroded(
        t,
        0.42,
        inside((x, y, z) => Math.min(dome(x, y, z), visor(x, y, z))),
        (x, y) => (y > 0.05 ? smooth(0.0215, 0.0205, Math.abs(x)) : 0),
      ),
    );
    const glass = mesh(new THREE.BoxGeometry(0.136, 0.029, 0.01), p.black(), g);
    glass.position.set(0, 0.012, 0.102);
    drums(s, 0.086, 0.002, -0.026, 0.037, p.worn(t.second, true));
    plate(
      s,
      body([
        ...both((q): [Solid, number][] => [
          [rod([q * 0.082, -0.03, -0.01], [q * 0.058, -0.106, 0.086], 0.0125, 0.0125), 0.004],
          [rod([q * 0.078, -0.05, -0.012], [q * 0.054, -0.124, 0.08], 0.0095, 0.0095), 0.004],
        ]),
        [box([0, -0.115, 0.09], [0.068, 0.0165, 0.013], 0.005), 0.008],
      ]),
      corroded(t, 0.6),
    );
    // A small grille to talk through.
    plate(
      s,
      (x, y, z) => {
        const d = box([0, -0.062, 0.05], [0.034, 0.05, 0.038], 0.01)(x, y, z);
        const bars = Math.max(
          Math.abs(((((x + 0.055) / 0.011) % 1) - 0.5) * 0.011) - 0.0026,
          0.07 - z,
        );
        return hole(d, Math.max(bars, Math.abs(x) - 0.022, Math.abs(y + 0.058) - 0.03), 0.001);
      },
      corroded({ ...t, plate: t.dark }, 0.2),
    );
    bolts(s, hang(g, V(0, -0.115, 0.1), V(0, 0, 1)), 2, 0.05, 0.002, 0.006, p.worn(t.trim));
    for (const b of g.children.at(-1)?.children ?? []) b.position.y = 0;
  },

  /** A smooth kettle of steel, two portholes, and a breathing mask with slots. */
  porthole(s) {
    const { p, t, g } = s;
    const whole = body([
      [egg([0, 0.042, -0.014], [0.092, 0.092, 0.106]), 0],
      [box([0, -0.024, 0.012], [0.076, 0.056, 0.078], 0.045), 0.05],
    ]);
    plate(
      s,
      (x, y, z) => {
        const d = whole(x, y, z);
        const vent = box([0.09, 0.056, -0.05], [0.03, 0.0042, 0.034], 0.003);
        const v = [0, 0.014, 0.028].map((k) => vent(Math.abs(x), y + k, z));
        return hole(d, Math.min(...v), 0.002);
      },
      corroded(t, 0.12, inside(whole)),
      false,
    );
    // A low fin from the brow to the crown.
    plate(
      s,
      (x, y, z) => {
        const ridge = Math.hypot(y - 0.03, (z + 0.02) * 0.88) - 0.108;
        const reach = Math.max(z - 0.052, -0.09 - z);
        return Math.max(Math.abs(x) - 0.0065, ridge, reach, 0.09 - y) * 0.8;
      },
      corroded(t, 0.1, undefined, () => 1),
      false,
    );
    for (const q of [-1, 1]) {
      const y = 0.01;
      port(s, V(q * 0.036, y, ahead(whole, q * 0.036, y) - 0.001), V(q * 0.32, 0, 1), 0.0165);
    }
    const mask = body([
      [box([0, -0.076, 0.056], [0.046, 0.032, 0.05], 0.012), 0],
      ...both((q): [Solid, number][] => [
        [rod([q * 0.044, -0.076, 0.044], [q * 0.084, -0.062, -0.03], 0.02, 0.017), 0.016],
      ]),
    ]);
    plate(
      s,
      (x, y, z) => {
        const k = Math.abs(x) < 0.036 ? Math.abs(((x + 0.09) / 0.018) % 1) - 0.5 : 9;
        const slots = Math.max(Math.abs(k) * 0.018 - 0.0032, 0.094 - z, y + 0.056, -0.098 - y);
        return hole(mask(x, y, z), slots, 0.0015);
      },
      corroded(t, 0.2, inside(mask), () => 0.6),
      false,
    );
    for (const q of [-1, 1]) {
      const o = hang(g, V(q * 0.06, -0.082, 0.04), V(q, -0.35, 0.55));
      bar(s, o, 0.021, 0, 0.028, p.worn(t.dark), 28);
      for (const z of [0.01, 0.02]) ring(s, o, 0.021, 0.0022, z, p.worn(t.trim));
      bar(s, o, 0.012, 0.026, 0.032, p.worn(t.trim), 20);
    }
  },

  /** A round white ball with two great ringed eyes set wide apart. No mouth. */
  owl(s) {
    const { p, t, g } = s;
    const whole = body([
      [egg([0, 0.022, -0.012], [0.114, 0.114, 0.116]), 0],
      [egg([0, -0.05, 0.02], [0.07, 0.062, 0.07]), 0.04],
    ]);
    plate(
      s,
      (x, y, z) => {
        let d = groove(whole(x, y, z), y - 0.012);
        d = y > 0.012 ? groove(d, z + 0.012) : groove(d, x);
        return d;
      },
      // Flakes of an older paint show through the white.
      corroded(
        t,
        0.34,
        inside(whole),
        (x, y, z) => smooth(0.3, 0.36, noise(x * 46 + 9, y * 46, z * 46)) * smooth(0, 0.06, y),
      ),
    );
    for (const q of [-1, 1]) {
      const way = V(q * 0.62, 0.02, 0.85);
      const at =
        meet(whole, V(q * 0.13, 0.024, 0.18), way.clone().negate()) ?? V(q * 0.06, 0.02, 0.08);
      port(s, at.addScaledVector(way, -0.004), way, 0.0265);
    }
    rivets(s, whole, 0.004, p.fine ? 16 : 8, -2.6, 2.6, 0.003);
    drums(s, 0.108, 0.014, -0.03, 0.036, p.worn('#4a4742', false, 0.4));
    ring(s, hang(g, V(0, 0.014, -0.03), V(0, 0, 1)), 0.12, 0.0055, 0, p.worn(t.dark), Math.PI);
    aerial(s, g, V(-0.114, 0.02, -0.046), V(-0.19, 0.2, -0.1), 0.9);
  },

  /** An orange cap over a square jaw of another paint, two cold lights between them. */
  muzzle(s) {
    const { p, t, g } = s;
    const cap = body([
      [egg([0, 0.044, -0.014], [0.09, 0.086, 0.104]), 0],
      [box([0, 0.026, 0.03], [0.078, 0.03, 0.054], 0.022), 0.024],
    ]);
    plate(
      s,
      (x, y, z) => {
        const a = Math.abs(x);
        let d = cap(x, y, z);
        d = hole(d, box([0.036, 0.004, 0.09], [0.0215, 0.0135, 0.05], 0.013)(a, y, z), 0.004);
        d = z > -0.05 ? groove(d, a - 0.018 + (y < 0.05 ? 9 : 0)) : d;
        return Math.max(d, -0.02 - y);
      },
      corroded(t, 0.45, inside(cap)),
    );
    plate(s, egg([0, -0.004, -0.004], [0.07, 0.07, 0.078]), () => C(t.dark));
    for (const q of [-1, 1]) {
      bead(s, g, 0.017, V(q * 0.036, 0.004, 0.056), p.black());
      ember(s, g, V(q * 0.036, 0.004, 0.071), 0.0072, 2.2);
    }
    const jaw = body([
      [box([0, -0.07, 0.056], [0.052, 0.034, 0.042], 0.012), 0],
      [box([0, -0.042, 0.082], [0.026, 0.017, 0.022], 0.007), 0.008],
      ...both((q): [Solid, number][] => [
        [rod([q * 0.05, -0.08, 0.036], [q * 0.08, -0.03, -0.026], 0.019, 0.016), 0.014],
      ]),
    ]);
    plate(
      s,
      (x, y, z) => {
        let d = hole(
          jaw(x, y, z),
          box([0, -0.079, 0.1], [0.036, 0.0052, 0.03], 0.002)(x, y, z),
          0.002,
        );
        d = hole(d, box([0, -0.094, 0.1], [0.024, 0.0025, 0.03], 0.001)(x, y, z), 0.001);
        return d;
      },
      corroded({ ...t, plate: t.second }, 0.4, inside(jaw)),
    );
    drums(s, 0.082, 0.0, -0.028, 0.029, p.worn(t.second, true));
    for (const q of [-1, 1])
      pipe(
        s,
        g,
        [V(q * 0.09, -0.026, -0.04), V(q * 0.086, -0.09, -0.07), V(q * 0.036, -0.15, -0.045)],
        0.0065,
        p.pad(t.pad),
      );
  },

  /** A face of black glass, two sparks in it, under half a shell with a brim. */
  canopy(s) {
    const { p, t, g } = s;
    const glass = mesh(
      skinOf(
        body([
          [egg([0, 0.0, 0.0], [0.066, 0.09, 0.074]), 0],
          [egg([0, -0.05, 0.012], [0.044, 0.056, 0.054]), 0.03],
        ]),
        LO,
        HI,
        p.fine ? 0.003 : 0.0078,
      ),
      p.black(),
      g,
    );
    glass.name = 'face';
    for (const q of [-1, 1]) ember(s, g, V(q * 0.026, 0.004, 0.071), 0.0072, 2.4);
    // A chin strap of plate holds the glass.
    plate(
      s,
      (x, y, z) => {
        const out = Math.hypot(x / 0.07, (y + 0.012) / 0.103, (z - 0.004) / 0.077) - 1;
        const rim = Math.hypot(x / 0.052, (y - 0.002) / 0.072) - 1;
        return (
          Math.max(Math.abs(out) * 0.07 - 0.0045, -rim * 0.05, z < -0.005 ? 0.02 : 0, y - 0.05) *
          0.7
        );
      },
      corroded(t, 0.4),
    );
    const outer = egg([0, 0.036, -0.018], [0.118, 0.096, 0.13]);
    const shell: Solid = (x, y, z) => {
      const d = Math.max(outer(x, y, z), -egg([0, 0.03, -0.018], [0.109, 0.089, 0.121])(x, y, z));
      // Cut on a slope: open over the face, low on the neck.
      return Math.max(d, 0.044 - 0.0 - y - 0.46 * (0.05 - z) * (z < 0.05 ? 1 : 0.1));
    };
    plate(
      s,
      (x, y, z) => {
        const d = shell(x, y, z);
        return Math.min(groove(d, Math.abs(x) - 0.03), 9);
      },
      corroded(t, 0.42, undefined, (x, y, z) => {
        const a = Math.abs(x);
        return a > 0.0305 && a < 0.062 && z > -0.1 && y > 0.03 ? 1 : 0;
      }),
    );
    drums(s, 0.084, 0.006, -0.014, 0.024, p.worn(t.trim));
    aerial(s, g, V(-0.074, 0.09, -0.06), V(-0.094, 0.23, -0.08), 0.8);
    aerial(s, g, V(-0.06, 0.1, -0.075), V(-0.07, 0.19, -0.1), 0.7);
  },

  /** A welder's shield on a dark skull, a bar right round the eyes, one of them lit. */
  welder(s) {
    const { p, t, g } = s;
    const whole = body([
      [egg([0, 0.05, -0.022], [0.078, 0.078, 0.098]), 0],
      [box([0, 0.0, 0.0], [0.066, 0.05, 0.07], 0.024), 0.03],
      [box([0, -0.07, 0.034], [0.044, 0.034, 0.046], 0.016), 0.022],
    ]);
    plate(
      s,
      (x, y, z) => {
        let d = groove(whole(x, y, z), z + 0.03);
        const slits = Math.min(...[-0.062, -0.075, -0.088].map((k) => Math.abs(y - k) - 0.0024));
        d = hole(d, Math.max(slits, Math.abs(x) - 0.03, 0.06 - z), 0.001);
        return d;
      },
      corroded(t, 0.28, inside(whole)),
    );
    const band = box([0, 0.012, 0.012], [0.094, 0.0185, 0.09], 0.026);
    plate(
      s,
      (x, y, z) =>
        hole(band(x, y, z), box([0, 0.012, 0.11], [0.066, 0.0105, 0.03], 0.004)(x, y, z), 0.002),
      corroded({ ...t, plate: '#34312e' }, 0.25, inside(band)),
    );
    const eyes = mesh(new THREE.BoxGeometry(0.132, 0.022, 0.012), p.black(), g);
    eyes.position.set(0, 0.012, 0.085);
    ember(s, g, V(0.031, 0.012, 0.094), 0.0066, 2.6);
    // The shield, pushed up on his brow, bent down the middle.
    const shield: Solid = (x, y, z) => {
      const a = Math.abs(x);
      const face = z - (0.118 - 0.34 * a - 0.3 * (y - 0.03));
      const edge = Math.max(
        a - 0.062 + 0.18 * Math.max(0, y - 0.08),
        y - 0.142,
        0.036 - y - 0.12 * a,
      );
      return Math.max(Math.abs(face) - 0.0042, edge) * 0.8;
    };
    plate(
      s,
      shield,
      corroded(t, 0.45, undefined, (x, y) => (Math.abs(x) > 0.045 || y > 0.126 ? 0 : 1)),
    );
    for (const q of [-1, 1]) {
      pipe(
        s,
        g,
        [V(q * 0.05, 0.088, 0.075), V(q * 0.084, 0.07, 0.03), V(q * 0.092, 0.02, -0.02)],
        0.006,
        p.worn(t.trim),
      );
      pipe(
        s,
        g,
        [V(q * 0.036, -0.09, 0.066), V(q * 0.076, -0.1, 0.03), V(q * 0.06, -0.09, -0.05)],
        0.009,
        p.pad(t.pad),
      );
    }
    drums(s, 0.086, 0.012, -0.03, 0.024, p.worn(t.second, true));
  },
};

/** This one is eaten through; the others only have the desert on them. */
const RUSTED = new Set<HelmName>(['letterbox']);

/** The same rust, or the same sand, on his head and on the rest of him. */
export const weather = (name: HelmName, o: THREE.Object3D) => (RUSTED.has(name) ? rusty : dusty)(o);

export function helmHead(name: HelmName, env: THREE.Texture | null, fine = true): RobotHead {
  const g = new THREE.Group();
  // A little big for him, as the plain heads are: the face is what one sees of him.
  const skull = new THREE.Group();
  skull.scale.setScalar(1.16);
  g.add(skull);
  const s: Site = { p: shop(env, fine), g: skull, t: HELM_TONES[name] };
  NECKS[name === 'welder' ? 'rams' : 'bellows']({ ...s, g }, g);
  BUILD[name](s);
  weather(name, g);
  return finish(g);
}
