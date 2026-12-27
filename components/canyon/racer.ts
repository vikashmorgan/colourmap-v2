/**
 * Number Seven, who races the canyon (docs/specs/drive-canyon-crew.md): a head drawn out behind like an
 * old record car, one band of dark glass round the front of it, a pale sheepskin jacket and a long
 * scarf in the wind.
 */

import * as THREE from 'three';
import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import { ease, mix, noise, sheet } from '@/components/mothership/tailor';
import { mesh } from '@/components/pirates/paint';
import { finish, type RobotHead } from '@/components/robots/head';
import { bar, hang, pipe, ring, type Site, shop, slab, type Tone } from '@/components/robots/kit';
import { NECKS } from '@/components/robots/necks';
import { blowing, wound } from './cloth';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TURN = Math.PI * 2;

export const SEVEN: Tone = {
  plate: '#cfc4ac',
  second: '#6a2620',
  dark: '#2a211b',
  trim: '#a9743f',
  pad: '#4a3527',
  light: null,
  painted: true,
};
const SCARF = { base: '#5c211d', worn: '#965040', deep: '#260a0a' };

const [NOSE, TAIL] = [0.128, -0.225];
/** On the head: `a` round from the top (+ to its left), `z` along it, `off` above the paint. */
const on = (a: number, z: number, off = 0) => {
  const front = Math.sqrt(Math.max(0, 1 - Math.max(0, (z - 0.0) / NOSE) ** 2.3));
  const back = Math.max(0, 1 - Math.max(0, -z / -TAIL) ** 1.7);
  const r = front * back;
  // Flat under the jaw, and the tail rises a little.
  const low = Math.max(0, -Math.cos(a));
  const y = 0.022 + 0.035 * ease(z, 0, TAIL);
  return V(
    Math.sin(a) * (0.1 * r + off) * (1 - 0.16 * low),
    y + Math.cos(a) * (mix(0.112, 0.128, low * (z > 0 ? 1 : 1 + z / 0.225)) * r + off),
    z,
  );
};
/** Rings close together where the nose turns in. */
const along = (v: number) =>
  mix(NOSE, TAIL, v < 0.35 ? 0.36 * (v / 0.35) ** 2.2 : mix(0.36, 1, (v - 0.35) / 0.65));

/** The skin at height `y`, `a` round it from straight ahead (+ to its left), `off` above the paint. */
const skin = (a: number, y: number, off = 0) => {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  let [lo, hi] = [0, 0.25];
  for (let i = 0; i < 16; i++) {
    const r = (lo + hi) / 2;
    const [x, z] = [s * r, c * r];
    const mid = on(0, z).lerp(on(Math.PI, z), 0.5);
    const up = Math.atan2(x, y - mid.y);
    const far = z < NOSE && z > TAIL ? on(up, z).sub(mid).length() : 0;
    if (Math.hypot(x, y - mid.y) < far) lo = r;
    else hi = r;
  }
  return V(s * (lo + off), y, c * (lo + off));
};

/** The band of glass: `u` from its right ear to its left, `v` down it. */
const band = (u: number, v: number, off: number) => {
  const x = u * 2 - 1;
  // Round at both ends.
  const half = 0.032 * Math.sqrt(Math.max(0, 1 - Math.abs(x) ** 6));
  return skin(x * 1.32, 0.04 + mix(half, -half, v) + 0.006 * x * x, off);
};

/** A seven, cut from plate. */
const seven = () => {
  const n = new THREE.Shape();
  n.moveTo(-0.019, 0.026);
  n.lineTo(0.02, 0.026);
  n.lineTo(0.02, 0.016);
  n.lineTo(0.001, -0.027);
  n.lineTo(-0.012, -0.027);
  n.lineTo(0.006, 0.0145);
  n.lineTo(-0.019, 0.0145);
  return n;
};

function head(env: THREE.Texture | null, fine: boolean): RobotHead {
  const g = new THREE.Group();
  const s: Site = { p: shop(env, fine), g, t: SEVEN };
  const { p, t } = s;
  mesh(
    sheet(
      (u, v) => on(u * TURN, along(v)),
      [p.n(96), p.n(56)],
      {
        base: t.plate,
        // Red from the jaw down.
        dye: (u) => (Math.abs(u - 0.5) < 0.17 ? t.second : t.plate),
      },
      true,
    ),
    p.skin(true),
    g,
  );
  mesh(
    sheet((u, v) => band(u, v, 0.004), [p.n(64), p.n(14)], { base: '#ffffff' }),
    p.black(),
    g,
  );
  const rim = [
    ...Array.from({ length: 40 }, (_, i) => band(0.004 + (i / 40) * 0.992, 0, 0.004)),
    ...Array.from({ length: 40 }, (_, i) => band(0.996 - (i / 40) * 0.992, 1, 0.004)),
  ];
  pipe(s, g, rim, 0.0052, p.worn(t.trim), true);
  // The fin, from the crown to past the tail.
  const fin = new THREE.Shape();
  fin.moveTo(0.03, 0.1);
  fin.quadraticCurveTo(-0.06, 0.2, -0.17, 0.212);
  fin.lineTo(-0.262, 0.2);
  fin.quadraticCurveTo(-0.24, 0.12, -0.212, 0.06);
  fin.lineTo(-0.1, 0.05);
  const blade = hang(g, V(0.005, 0, 0));
  blade.rotation.y = -Math.PI / 2;
  slab(s, blade, fin, 0.01, p.worn(t.second, true), 0.0025);
  // His number, on both sides.
  for (const x of [-1, 1]) {
    const a = x * 1.5;
    const at = on(a, -0.062, 0.001);
    const disc = hang(g, at, V(x, 0.05, -0.3));
    bar(s, disc, 0.042, -0.012, 0.004, p.worn('#33271f', true), 44);
    ring(s, disc, 0.042, 0.0028, 0.003, p.worn(t.trim));
    const n = slab(s, disc, seven(), 0.0015, p.worn(t.plate, true), 0.0004);
    n.position.z = 0.004;
  }
  for (const y of [-0.05, -0.062, -0.074])
    pipe(
      s,
      g,
      Array.from({ length: 9 }, (_, i) => skin(mix(-0.26, 0.26, i / 8), y, 0.0005)),
      0.0026,
      p.worn(t.dark),
    );
  NECKS.bellows(s, g);
  g.scale.setScalar(1.16);
  return finish(g);
}

function extra(b: Fitted) {
  wound(
    b.chest,
    b.mats,
    [
      [0.65, 0.098, 0.032, 0.02],
      [0.615, 0.122, 0.036, 0.05],
    ],
    SCARF,
    8,
  );
  // Two ends of it behind him: they hang when he stands and fly when he rides.
  const tails = [0, 1].map((i) =>
    blowing(
      b.chest,
      b.mats,
      'scarf',
      (u, v, t, w) => {
        const long = (i ? 0.86 : 1.05) * v;
        const lift = mix(0.4, 1.25, w) + 0.12 * Math.sin(t * 0.8 + i);
        const wave = ease(v, 0, 0.4) * Math.sin(t * (4.4 + w * 3) - v * 7 + i * 1.7);
        const wide = mix(0.05, 0.085, v);
        // Over the collar first, then down his back or out behind him.
        const over = ease(v, 0, 0.2);
        return V(
          (i ? -0.05 : 0.03) + (u - 0.5) * wide * 2 + (i ? -1 : 1) * 0.12 * v + 0.05 * wave * v,
          0.7 +
            0.045 * Math.sin(over * Math.PI) -
            Math.cos(lift) * Math.max(0, long - 0.12) +
            0.05 * wave * Math.sin(lift) +
            0.012 * noise(u * 9 + i, 4) * ease(v, 0.94, 1),
          -0.07 -
            0.19 * over -
            Math.sin(lift) * Math.max(0, long - 0.12) +
            0.05 * wave * Math.cos(lift) +
            0.016 * Math.sin(u * 8 + v * 5),
        );
      },
      [10, 40],
      { ...SCARF, dye: (_, v) => (v > 0.86 && v < 0.93 ? '#cdbf9f' : SCARF.base) },
    ),
  );
  return (t: number, w: number) => {
    for (const f of tails) f(t, w);
  };
}

export const racer: RobotChoice = {
  own: { tone: SEVEN, head },
  extra,
  look: { plate: 'keel', jacket: { base: '#a58a63', worn: '#d6c19a', deep: '#54402a' } },
  cut: 'boots',
  cloth: 'leader',
};
