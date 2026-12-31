/** The blue aliens': one tent of violet, rose and orange cloth over carpets and cushions, a half circle
 * of amplifiers with their valves glowing, racks of electric guitars, and everybody in a good mood. */

import * as THREE from 'three';
import type { AlienName } from '@/components/aliens/looks';
import { electricGuitar } from '@/components/band/guitars';
import { ball, inAt, lathe, microphone } from '@/components/jazz/furniture';
import { Kit, place, tube } from '@/components/lake/kit';
import type { GroovyKind } from '@/components/mothership/groovy';
import type { RobotChoice } from '@/components/mothership/rebel-robot';
import { join } from '@/components/pirates/paint';
import { shop } from '@/components/robots/kit';
import { BIKE, STAGES, TALKER } from '@/lib/art/space-race-stations';
import type { CampForge } from '../canyon-camp';
import { carpet } from '../carpets';
import { cushion } from '../lounge-things';
import { inAir } from '../mars-air';
import { family, mushrooms } from '../mushrooms';
import { bulbs, V } from '../town-kit';
import { AKIMBO, cheer, idle, kneeling, type Person, robot, STAND } from './people';
import { BACK, deck, FRONT, type StationLook, UP } from './plot';

const alien = (who: AlienName, groovy: GroovyKind, more: RobotChoice = {}): RobotChoice => ({
  alien: who,
  groovy,
  cut: 'straight',
  cloth: 'plum',
  ...more,
});
/** He plays in the air: his right hand strums what is not there. */
const strums = (t: number) => {
  const s = Math.sin(t * 5.2);
  const sway = Math.sin(t * 1.3);
  return {
    seat: null,
    lean: -0.06 + 0.05 * sway,
    twist: 0.14 * sway,
    look: [0.1 + 0.08 * Math.sin(t * 2.6), 0.25 * sway, 0.12 * sway] as [number, number, number],
    hands: [
      [0.44, 1.36 + 0.03 * Math.sin(t * 1.7), 0.32],
      [-0.06, 1.06 + 0.07 * s, 0.3],
    ] as [[number, number, number], [number, number, number]],
  };
};

/** Who is here, and what each has over his eyes. */
export const ALIENS_HERE = {
  frond: alien('twin', 'waves', { shades: 'surf' }),
  pine: alien('pine', 'daisy', { cloth: 'tobacco', shades: 'weld' }),
  quiff: alien('quiff', 'swirl', { shades: 'speed' }),
  finring: alien('finring', 'suede', { cloth: 'jeans', shades: 'surf' }),
  trio: alien('trio', 'vine', { cloth: 'tobacco', shades: 'weld' }),
} satisfies Record<string, RobotChoice>;

const people: Person[] = [
  {
    name: 'frond',
    at: TALKER.at,
    yaw: TALKER.yaw,
    make: robot(ALIENS_HERE.frond, {
      pose: idle({
        ...STAND,
        hands: [
          [0.3, 1.02, 0.3],
          [-0.24, 1.2, 0.4],
        ],
      }),
    }),
  },
  {
    name: 'pine',
    at: [-3, UP, -1.9],
    yaw: -0.7,
    make: robot(ALIENS_HERE.pine, {
      pose: kneeling(1),
    }),
  },
  {
    name: 'quiff',
    at: [-0.1, UP, 4.7],
    yaw: -2,
    make: robot(ALIENS_HERE.quiff, { pose: strums }),
    curious: true,
  },
  {
    name: 'finring',
    at: [-7.6, UP, -6.2],
    yaw: -0.9,
    make: robot(ALIENS_HERE.finring, {
      pose: idle(AKIMBO, 5),
    }),
    curious: true,
    spare: true,
  },
  {
    name: 'trio',
    at: [0.8, UP, -6.4],
    yaw: -1,
    make: robot(ALIENS_HERE.trio, { pose: cheer(2) }),
    spare: true,
  },
];

/** Asked 2026-12-30: "you can make purple mushroom lamps all around the alien room". Where each stands,
 * how tall it is, how wide its cap, and the floor under it where that is the sand beside the ramp. The
 * bikers' containers begin past z = 10. */
export const MUSHROOMS: [x: number, z: number, high: number, wide: number, floor?: number][] = [
  [8.7, 1.5, 3.7, 1.15],
  [8.5, 4.6, 2.3, 0.8],
  [8.8, 7.5, 3.2, 1.05],
  [6.6, 9.3, 2.5, 0.9],
  [0.6, 9.4, 1.7, 0.7],
  [-1.4, 10, 3, 1],
  [-4.9, 9.8, 1.5, 0.6],
  [-9, 5.6, 1.7, 0.65],
  [6, -10.1, 2, 0.75],
  [1.4, -10, 3.4, 1.1],
  [-2, -10.1, 1.9, 0.75],
  [-5.2, -9.8, 2.8, 0.95],
  [-9, -9.2, 1.8, 0.7],
  [-9.3, -4.7, 0.9, 0.42],
  [-12.2, 5.1, 1.7, 0.62, -0.2],
  [-15.2, 5.2, 1.1, 0.45, -0.2],
  [-12.6, -5.1, 1.2, 0.5, -0.2],
];
/** Lamps that grew there: each a big mushroom with young ones round its foot (`mushrooms.ts`). */
const grown = (env: THREE.Texture | null, fine: boolean) =>
  mushrooms(
    MUSHROOMS.flatMap(([x, z, high, wide, floor = UP], nr) =>
      family([x, floor - UP, z], high, wide, nr),
    ),
    env,
    fine,
  );

/** How wide the carpet on its top is (m). */
const CIRCLE = 3.95;
/** The round stage the bike floats over: a black base in three steps, a tube of violet neon round each. The
 * carpet on it is `moquette`. */
function stage(f: CampForge) {
  const steps = STAGES.aliens;
  if (!steps) return;
  const { wide, step } = steps;
  const [x, , z] = BIKE.at;
  const seg = 96;
  const ring = (r: number, thick: number, y: number, colour: string) =>
    f.glowing(colour, () =>
      f.add(
        new THREE.TorusGeometry(r, thick, 8, seg).rotateX(Math.PI / 2).translate(x, y, z),
        'neon',
      ),
    );
  for (const [i, r] of wide.entries()) {
    const top = UP + step * (i + 1);
    // Its edge stands out a little over the neon, so that the light falls on the step below.
    f.dyed('#17121c', () =>
      f.turned(
        [
          [r - 0.09, 0],
          [r - 0.09, step - 0.07],
          [r, step - 0.06],
          [r, step - 0.01],
          [r - 0.02, step],
          [0, step],
        ],
        [x, top - step, z],
        'iron',
        { seg },
      ),
    );
    ring(r - 0.05, 0.05, top - step * 0.52, '#b44cff');
  }
}

/** Asked 2026-12-31: "the amps organized in a bit of a semi circle a bit convexe. Not square". They stand on
 * an arc and look in to its middle, highest in the middle too; the guitars' racks go on at its two ends. */
const AMPS = { middle: [1.2, -3.2], far: 6.2, from: -1.2, step: 0.367, high: [1, 2, 3, 3, 2, 1] };
/** A place on that arc, turned so that its front (-x) looks in to the middle. */
const onArc = (a: number, far: number): [x: number, y: number, z: number, turn: number] => [
  AMPS.middle[0] + Math.cos(a) * far,
  0,
  AMPS.middle[1] + Math.sin(a) * far,
  -a,
];

/** One amplifier: its cloth front, its cone, a lit panel with knobs; on the top one, its valves. */
function amplifier(f: CampForge, y: number, nr: number, top: boolean) {
  f.dyed(['#4a2a5c', '#2a1a16', '#7a3420', '#2a1a16'][nr % 4], () =>
    f.box([1.3, 1.65, 2], [0, y, 0], 'copper', { plate: 40 }),
  );
  f.dyed('#a88a5c', () => f.box([0.08, 1.05, 1.76], [-0.68, y + 0.1, 0], 'sand', { plate: 0.5 }));
  f.at(-0.72, y + 0.62, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2), () =>
    f.shaft([0.42, 0.42, 0.05], [0, 0, 0], 'iron', { seg: 22 }),
  );
  f.dyed('#d9b878', () => f.box([0.08, 0.26, 1.76], [-0.68, y + 1.27, 0], 'sand', { plate: 40 }));
  for (let k = 0; k < 5; k++)
    f.shaft([0.05, 0.05, 0.12], [-0.76, y + 1.34, -0.6 + k * 0.3], k === 4 ? 'neon' : 'iron', {
      seg: 8,
    });
  if (top)
    for (let k = 0; k < 4; k++)
      f.shaft([0.09, 0.07, 0.36], [-0.2, y + 1.65, -0.6 + k * 0.4], 'neon', { seg: 8 });
}

function build(f: CampForge) {
  deck(f, 'burnt', 'sand', 3);
  // Five masts, the sails between them laid one over the other.
  const masts: [number, number, number][] = [
    [5.6, 14.6, 0],
    [1, 9.2, -8.4],
    [1, 9.2, 8.4],
    [FRONT + 1.4, 7.4, -10.4],
    [FRONT + 1.4, 7.4, 10.4],
    [BACK, 7.2, -10],
    [BACK, 7.2, 10],
  ];
  for (const [x, y, z] of masts) {
    f.bar(V(x, 0, z), V(x, y + 1.3, z), 0.22, 'sand', 8);
    f.add(new THREE.SphereGeometry(0.34, 14, 10).translate(x, y + 1.5, z), 'neon');
    f.lamp(x, y + 1.4, z, 9, 1, 3.4);
  }
  const at = (i: number, down = 0) => V(masts[i][0], masts[i][1] - down, masts[i][2]);
  const [left, right] = [V(FRONT + 0.4, 8.8, -4.7), V(FRONT + 0.4, 8.8, 4.7)];
  // Asked 2026-12-31: "their tent full as one so pieces connect not open between colours".
  f.tent(at(0, 0.3), [left, right, at(4), at(2), at(6), at(5), at(1), at(3)], {
    dyes: ['tangerine', 'rose', 'violet', 'tangerine', 'violet', 'tangerine', 'violet', 'rose'],
    sag: 1.1,
    loose: 0.7,
  });
  // Its lanes of light: small warm lamps along the seams.
  bulbs(f, [masts[0][0], masts[0][1] - 0.6, 0], [FRONT + 0.4, 8.5, 0], 1.2);
  bulbs(f, [masts[0][0], masts[0][1] - 0.6, 0], [masts[3][0], 7.2, masts[3][2]], 1.2);
  bulbs(f, [masts[0][0], masts[0][1] - 0.6, 0], [masts[4][0], 7.2, masts[4][2]], 1.2);
  // Its middle front is held up on two thin poles that lean out, and a wire of lamps goes along it.
  for (const p of [left, right])
    f.bar(V(p.x + 0.6, 0, p.z * 1.04), p.clone().setY(9.6), 0.13, 'sand', 6);
  bulbs(f, [left.x, 8.6, left.z], [right.x, 8.6, right.z], 1.1);
  // Its back wall: one cloth too, hung from the edge of the roof, one colour sewn to the next.
  f.cloth(at(5), at(6), 6.2, 'violet', 1, 0, {
    dyes: ['violet', 'rose', 'tangerine', 'wine', 'violet', 'tangerine', 'rose', 'violet'],
    loose: 0.5,
    fine: 1.3,
    woven: true,
  });
  f.cable([BACK - 0.2, 7.3, -10], [BACK - 0.2, 7.3, 10], 0.1, 0.05);
  // Carpets, over and across each other.
  for (const [i, [x, z, w, l, a]] of [
    [3.4, -5, 5, 8, 1.7],
    [3, 5.4, 5, 7.6, 0.2],
    [-6.6, -7.2, 3.6, 5.6, 1.45],
    [-6.4, 7.6, 3.6, 5.4, 1.75],
  ].entries())
    f.at(x, UP + 0.02 + i * 0.015, z, a, () =>
      carpet(f, w, l, {
        seed: i + 4,
        design: (['boujad', 'kilim', 'beni', 'shepherd'] as const)[i],
      }),
    );
  stage(f);
  for (const [i, high] of AMPS.high.entries())
    f.at(...onArc(AMPS.from + i * AMPS.step, AMPS.far), () => {
      for (let j = 0; j < high; j++) amplifier(f, UP + j * 1.75, i + j, j === high - 1);
    });
  f.lamp(6, UP + 5, -5.6, 10, 1.6, 4);
  // What falls out of the mushrooms' gills.
  for (const [x, z, high, wide, floor = UP] of MUSHROOMS)
    if (wide > 0.6) f.lamp(x, floor + high - 0.2, z, 6 + wide * 3, 1.2, 0);
}

const wool = (colour: string) => ({ colour, metal: 0, rough: 0.95, wood: -1 });
const brass = { colour: '#c08a34', metal: 1, rough: 0.26 };
const B = 1.476;

/** Its skin: matt black on the steps. Like flat ground it takes neither the dust nor
 * the warm rim of light that lies on whatever is seen edge-on, or its black would be brown. */
function skinned(env: THREE.Texture | null, fine: boolean): THREE.Object3D[] {
  const steps = STAGES.aliens;
  if (!steps) return [];
  const { wide, step } = steps;
  const [x, , z] = BIKE.at;
  const over = 0.012;
  const k = new Kit(false);
  const plain = { metal: 0, rough: 1, wood: -1 };
  const laid = (colour: string, line: [number, number][]) =>
    k.add(lathe(line, 96), { ...plain, colour }, place(x, 0, z));
  for (const [i, r] of wide.entries()) {
    const top = step * (i + 1) + over;
    laid('#0a070d', [
      [r + over, top - 0.07],
      [r + over, top - 0.012],
      [r - 0.01, top],
      [(wide[i + 1] ?? CIRCLE + 0.1) - 0.1, top],
    ]);
  }
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0,
    roughness: 0.9,
    envMap: env,
    envMapIntensity: 0.6,
    side: THREE.DoubleSide,
  });
  return [
    new THREE.Mesh(k.done(), inAir(m, { flat: true, ownSand: true })),
    moquette(CIRCLE, step * wide.length, x, z, env, fine),
  ];
}

/** Where the hairs of a carpet stand: how high each place of a square of it reaches, 0 to 1. */
function pile(): THREE.DataTexture {
  const n = 256;
  const data = new Uint8Array(n * n * 4);
  let seed = 7;
  const chance = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const high = new Float32Array(n * n);
  // Tufts side by side, each a small round hill; the square goes on over its own edges.
  for (let i = 0; i < 5200; i++) {
    const [x, y, r, h] = [chance() * n, chance() * n, 1.7 + 1.5 * chance(), 0.5 + 0.5 * chance()];
    for (let v = Math.floor(y - r); v <= y + r; v++)
      for (let u = Math.floor(x - r); u <= x + r; u++) {
        const d = Math.hypot(u - x, v - y) / r;
        const at = ((v + n) % n) * n + ((u + n) % n);
        if (d < 1) high[at] = Math.max(high[at], h * (1 - d * d));
      }
  }
  high.forEach((h, i) => {
    data.set([255, 255, 255, h * 255], i * 4);
  });
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** One thick purple carpet, plain, `r` wide. Asked 2026-12-31: "make it one purple moquette carpet. Without
 * three circles". Its pile is made of thin layers, each with fewer hairs than the one below. */
function moquette(
  r: number,
  y: number,
  x: number,
  z: number,
  env: THREE.Texture | null,
  fine: boolean,
): THREE.Object3D {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const hairs = pile();
  const thick = 0.032;
  const layers = fine ? 12 : 5;
  const [deep, tip] = [new THREE.Color('#2a0c5e'), new THREE.Color('#8a4be8')];
  for (let i = 0; i <= layers; i++) {
    const k = i / layers;
    // Rounded at its edge, as anything thick and soft is.
    const wide = r - 0.05 * k ** 3;
    const flat = new THREE.RingGeometry(0, wide, 80, 16).rotateX(-Math.PI / 2);
    const { position: at, uv } = flat.attributes;
    const colour = new Float32Array(at.count * 3);
    const c = new THREE.Color();
    for (let v = 0; v < at.count; v++) {
      const [px, pz] = [at.getX(v), at.getZ(v)];
      uv.setXY(v, px / 0.7, pz / 0.7);
      // Trodden and brushed this way and that: broad, soft patches of light and dark.
      const brushed = Math.sin(px * 1.7 + 1.3 * Math.sin(pz * 1.1)) * Math.cos(pz * 1.5 - px * 0.6);
      c.copy(deep)
        .lerp(tip, k)
        .multiplyScalar(1 + 0.16 * brushed);
      c.toArray(colour, v * 3);
    }
    flat.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0,
      roughness: 1,
      envMap: env,
      envMapIntensity: 0.5,
      ...(i && { map: hairs, alphaTest: 0.12 + 0.6 * k }),
    });
    const layer = new THREE.Mesh(flat, inAir(m, { flat: true, ownSand: true }));
    layer.position.y = 0.008 + k * thick;
    g.add(layer);
  }
  return g;
}

/** Asked 2026-12-31: "a few electric guitars on racks next to the amps". Where each rack stands, and the
 * paint of the guitars on it, the player's own yellow one first. */
const RACKS: { at: ReturnType<typeof onArc>; paints: string[] }[] = [
  { at: onArc(1.08, 6.1), paints: ['#f0a800', '#a01c14', '#2c7f7c'] },
  { at: [0.7, 0, -8.7, 1.1], paints: ['#e6d3a2', '#6a2ca0', '#d8601c'] },
];
const APART = 0.72;

/** A rack: a rail with felt they stand on, a rail their necks lean on, two feet at each end. */
function rack(k: Kit, [x, , z, turn]: ReturnType<typeof onArc>, n: number) {
  const r = inAt(k, place(x, 0, z, turn));
  const long = n * APART + 0.1;
  const across = (thick: number) => tube(thick, thick, long, 10).rotateX(Math.PI / 2);
  r.add(across(0.035), brass, 0.42, 1.36, 0);
  r.add(across(0.06), wool('#2a1420'), -0.12, 0.24, 0);
  r.add(across(0.035), brass, 0.12, 0.24, 0);
  for (const s of [-1, 1]) {
    r.add(
      tube(0.035, 0.035, 1.28, 10)
        .rotateZ(-0.24)
        .translate(0.27, 0.74, (s * long) / 2),
      brass,
    );
    r.add(
      tube(0.035, 0.035, 0.95, 10)
        .rotateZ(Math.PI / 2)
        .translate(0.16, 0.04, (s * long) / 2),
      brass,
    );
    r.add(tube(0.035, 0.035, 0.24, 10).translate(0.12, 0.13, (s * long) / 2), brass);
  }
}

function things(k: Kit) {
  for (const { at, paints } of RACKS) rack(k, at, paints.length);
  // Cushions, in a half ring round a low brass table.
  const [x, z] = [3.6, 6.4];
  const hues = ['#6a3492', '#b04468', '#cc6424', '#c79a2e', '#3a6a8a', '#8a2a4a', '#7a3a9a'];
  for (let i = 0; i < 9; i++) {
    const a = -0.9 + (i / 8) * 3.6;
    const g = cushion(1.05, 0.42, 1.05);
    k.add(g, wool(hues[i % 7]), place(x + Math.cos(a) * 2.1, 0.2, z + Math.sin(a) * 2.1, -a, 1.25));
    if (i % 2)
      k.add(
        cushion(0.8, 0.36, 0.8),
        wool(hues[(i + 3) % 7]),
        new THREE.Matrix4()
          .makeRotationZ(-1)
          .setPosition(x + Math.cos(a) * 2.7, 0.72, z + Math.sin(a) * 2.7),
      );
  }
  const table = inAt(k, place(x, 0, z, 0, B));
  table.add(
    lathe(
      [
        [0, 0],
        [0.3, 0],
        [0.12, 0.08],
        [0.06, 0.24],
        [0.1, 0.34],
        [0.56, 0.37],
        [0.58, 0.4],
        [0, 0.4],
      ],
      36,
    ),
    brass,
  );
  table.add(
    lathe(
      [
        [0, 0],
        [0.09, 0],
        [0.14, 0.09],
        [0.1, 0.2],
        [0.04, 0.27],
        [0.05, 0.3],
        [0, 0.32],
      ],
      20,
    ),
    brass,
    0.1,
    0.4,
  );
  for (const a of [0.6, 2, 3.4, 4.6])
    table.add(
      tube(0.045, 0.032, 0.09, 12),
      { colour: '#cc6424', metal: 0, rough: 0.1, glow: 0.5, wood: -1 },
      Math.cos(a) * 0.4,
      0.445,
      Math.sin(a) * 0.4,
    );
  // Two lamps of slow wax.
  for (const [lx, lz, c] of [
    [6.9, 5, '#ff5a2a'],
    [6.9, 7.4, '#d04aff'],
  ] as const) {
    const l = inAt(k, place(lx, 0, lz, 0, B));
    l.add(
      lathe(
        [
          [0, 0],
          [0.16, 0],
          [0.09, 0.2],
          [0.11, 0.26],
          [0, 0.26],
        ],
        24,
      ),
      brass,
    );
    l.add(
      lathe(
        [
          [0, 0.26],
          [0.1, 0.26],
          [0.13, 0.4],
          [0.07, 0.84],
          [0, 0.84],
        ],
        24,
      ),
      { colour: c, metal: 0, rough: 0.08, glow: 0.55, wood: -1 },
    );
    for (let i = 0; i < 4; i++)
      l.add(
        ball(0.045 + 0.015 * (i % 2), 12),
        { colour: '#ffd08a', metal: 0, rough: 0.2, glow: 1.6, wood: -1 },
        0.03 * Math.sin(i * 2),
        0.36 + i * 0.12,
        0.09,
      );
    l.add(
      lathe(
        [
          [0, 0.98],
          [0.02, 0.98],
          [0.075, 0.83],
          [0, 0.83],
        ],
        20,
      ),
      brass,
    );
  }
  microphone(k, place(1.4, 0, 0.8, -1.7, B), 1.55);
  // Flowers of tin in a jar.
  const jar = inAt(k, place(-8.4, 0, 9.4, 0, B));
  jar.add(
    lathe(
      [
        [0, 0],
        [0.16, 0],
        [0.22, 0.2],
        [0.12, 0.42],
        [0.15, 0.48],
        [0, 0.48],
      ],
      20,
    ),
    { colour: '#3a6a8a', metal: 0, rough: 0.25, wood: -1 },
  );
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    const [fx, fy, fz] = [Math.cos(a) * 0.22, 0.9 + 0.12 * (i % 3), Math.sin(a) * 0.22];
    jar.add(
      tube(0.008, 0.008, fy - 0.4, 5),
      { colour: '#4d6a2c', metal: 0, rough: 0.8, wood: -1 },
      fx * 0.8,
      (fy + 0.4) / 2,
      fz * 0.8,
    );
    for (let p = 0; p < 6; p++)
      jar.add(
        ball(0.05, 8).scale(1, 0.4, 1),
        wool(hues[i % 4]),
        fx + Math.cos(p * 1.05) * 0.07,
        fy,
        fz + Math.sin(p * 1.05) * 0.07,
      );
    jar.add(ball(0.035, 8), wool('#e8b83a'), fx, fy + 0.015, fz);
  }
}

function extras(env: THREE.Texture | null, fine: boolean): THREE.Object3D[] {
  // Seen from some way off: the light ones will do, and a phone has one less on each rack.
  const p = shop(env, false);
  const held = RACKS.map(({ at: [x, , z, turn], paints }) => {
    const all = new THREE.Group();
    for (const [i, paint] of paints.slice(0, fine ? 3 : 2).entries()) {
      const g = electricGuitar(p, paint).group;
      // Neck up, strings to the front, leaning back on the rail.
      g.rotation.set(-0.24, -Math.PI / 2, Math.PI / 2, 'YXZ');
      g.scale.setScalar(1.7);
      g.position.set(0, 0.81, (i - (paints.length - 1) / 2) * APART);
      all.add(g);
    }
    join(all);
    all.rotation.y = turn;
    all.position.set(x, 0, z);
    return all;
  });
  return [...held, grown(env, fine), ...skinned(env, fine)];
}

export const aliens: StationLook = {
  id: 'aliens',
  tones: { sand: '#c9a070', copper: '#8a4a5c', burnt: '#5a3442', iron: '#2a1c26' },
  lights: { neon: ['#ffb060', 1.25], window: ['#ff9a5a', 0.9], deep: ['#e05aa0', 0.9] },
  racer: 'velvet',
  build,
  things,
  extras,
  people,
};
