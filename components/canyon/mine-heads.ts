/**
 * Heads of the robots who live in the abandoned mine (docs/specs/drive-canyon-crew.md). Asked
 * 2026-12-27: "miner helmets, miner head for the robots in the mines that have their own style … their
 * whole aesthetic. They look very ragged." Each is one old thing of the mine, dented and black with
 * soot. In metres, the middle of the skull at 0, 0, 0, facing +z.
 */

import * as THREE from 'three';
import { mix, noise, sheet, through } from '@/components/mothership/tailor';
import { mesh } from '@/components/pirates/paint';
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
  slab,
  type Tone,
  turned,
} from '@/components/robots/kit';
import { NECKS } from '@/components/robots/necks';
import { amber, port } from './glass';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TURN = Math.PI * 2;
const UP = V(0, 1, 0);

export const MINE: Tone = {
  plate: '#54443a',
  second: '#7f6230',
  dark: '#1f1916',
  trim: '#80603c',
  pad: '#2b2521',
  light: '#ffb65a',
  painted: true,
};
const [SOOT, RUST] = [new THREE.Color('#241c17'), new THREE.Color('#6a3418')];

/** Where something hit it: round from the front, how high, how wide and how deep (m). */
type Dent = [a: number, y: number, wide: number, deep: number];

interface Shell {
  /** Out and up, from the top down. */
  line: [r: number, y: number][];
  color: string;
  dents?: Dent[];
  /** How much further out it is in front (m). */
  front?: (a: number, v: number) => number;
  seed?: number;
  /** How far soot and rust have run down it, 0 (not at all) to 1. */
  streaks?: number;
}

/** Beaten sheet metal: turned, then knocked about; soot on it from above and rust from below. */
export function beaten(
  s: Site,
  g: THREE.Object3D,
  { line, color, dents = [], front, seed = 0, streaks = 0 }: Shell,
) {
  const { p } = s;
  const fall = through(line);
  const base = new THREE.Color(color);
  const c = new THREE.Color();
  const at = (u: number, v: number) => {
    const a = u * TURN;
    const { x, y } = fall(v);
    let r = x * (1 + 0.012 * noise(Math.sin(a) * 1.6 + seed, y * 14, Math.cos(a) * 1.6));
    for (const [da, dy, wide, deep] of dents) {
      const off = Math.atan2(Math.sin(a - da), Math.cos(a - da)) * Math.max(x, 0.04);
      r -= deep * Math.exp(-(off * off + (y - dy) ** 2) / (wide * wide));
    }
    r = Math.max(0, r) + (front?.(a, v) ?? 0);
    return V(Math.sin(a) * r, y, Math.cos(a) * r);
  };
  const dye = (u: number, v: number) => {
    const a = u * TURN;
    const n = noise(Math.sin(a) * 2.4 + seed, v * 3.2, Math.cos(a) * 2.4);
    c.copy(base).lerp(SOOT, Math.min(0.85, Math.max(0, 0.9 * (1 - v * 2) + 0.75 * n)));
    c.lerp(RUST, Math.max(0, (v - 0.55) * 0.7 - 0.5 * n));
    if (streaks) {
      const [sx, sz] = [Math.sin(a), Math.cos(a)];
      const run =
        noise(sx * 4 + seed, v * 1.3, sz * 4) + 0.5 * noise(sx * 11, v * 2.2, sz * 11 + seed);
      const stain = noise(sx * 5, v * 9, sz * 5 + seed);
      c.lerp(SOOT, streaks * Math.max(0, Math.min(0.85, 0.25 + 0.8 * run)));
      c.lerp(RUST, streaks * Math.max(0, Math.min(0.7, 0.9 * stain)));
    }
    return `#${c.getHexString()}`;
  };
  return mesh(sheet(at, [p.n(96), p.n(60)], { base: color, dye }, true), p.skin(true), g);
}

/** A plate riveted over a hole. */
function patch(s: Site, at: THREE.Vector3, way: THREE.Vector3, w: number, h: number, turn: number) {
  const { p, t } = s;
  const g = hang(hang(s.g, at, way), V(0, 0, 0));
  g.rotation.z = turn;
  const f = new THREE.Shape();
  f.moveTo(-w, -h);
  f.lineTo(w, -h * 0.9);
  f.lineTo(w * 0.94, h);
  f.lineTo(-w * 0.9, h * 0.92);
  slab(s, g, f, 0.004, p.worn('#58483a'), 0.001);
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      bead(s, g, 0.0042, V(x * w * 0.74, y * h * 0.72, 0.0055), p.worn(t.trim));
}

/** A naked flame with its light round it; `update` lets it flicker. */
function flame(s: Site, g: THREE.Object3D, at: THREE.Vector3, k: number) {
  const o = hang(g, at);
  o.userData.moving = true;
  const tongue = new THREE.LatheGeometry(
    [
      [0, 0],
      [0.011, 0.012],
      [0.0125, 0.024],
      [0.007, 0.048],
      [0, 0.07],
    ].map(([x, y]) => new THREE.Vector2(x * k, y * k)),
    16,
  );
  mesh(tongue, s.p.glow('#ffc45a', 2.2), o);
  const light = mesh(new THREE.SphereGeometry(0.05 * k, 20, 14), s.p.aura('#ff9a2e', 0.7), o);
  light.position.y = 0.026 * k;
  light.renderOrder = 4;
  return (t: number) => {
    o.scale.set(1, 1 + 0.12 * Math.sin(t * 11) + 0.08 * Math.sin(t * 17.3 + 1), 1);
    o.rotation.z = 0.08 * Math.sin(t * 3.1);
  };
}

/** A pot of iron with a jaw, for what is worn on it. */
const pot = (s: Site, seed: number) =>
  beaten(s, s.g, {
    line: [
      [0, 0.13],
      [0.07, 0.12],
      [0.102, 0.07],
      [0.106, 0],
      [0.094, -0.06],
      [0.064, -0.1],
      [0, -0.108],
    ],
    color: s.t.plate,
    dents: [
      [1.5, -0.03, 0.035, 0.014],
      [-2.2, 0.02, 0.04, 0.016],
    ],
    seed,
  });

type Build = (s: Site) => ((t: number) => void) | undefined;

export const MINE_HEADS = {
  /** A miner's steel hat, and the lamp on its brow. */
  hardhat(s) {
    const { p, t, g } = s;
    pot(s, 1);
    for (const x of [-1, 1])
      port(s, hang(g, V(x * 0.044, -0.008, 0.087), V(x * 0.36, 0, 1)), 0.031, p.black());
    const hat = hang(g, V(0, 0.012, 0));
    hat.rotation.x = -0.09;
    beaten(s, hat, {
      line: [
        [0, 0.158],
        [0.06, 0.15],
        [0.106, 0.112],
        [0.123, 0.06],
        [0.127, 0.044],
        [0.15, 0.036],
        [0.166, 0.028],
        [0.164, 0.024],
      ],
      color: t.second,
      dents: [
        [2.3, 0.1, 0.034, 0.02],
        [-0.9, 0.12, 0.028, 0.014],
      ],
      // The brim is longest over the eyes.
      front: (a, v) => (v > 0.6 ? (v - 0.6) * 0.06 * Math.max(0, Math.cos(a)) ** 2 : 0),
      seed: 4,
    });
    const comb = Array.from({ length: 15 }, (_, i) => {
      const a = mix(-1.25, 1.25, i / 14);
      return V(0, 0.05 + Math.cos(a) * 0.111, -Math.sin(a) * 0.113);
    });
    pipe(s, hat, comb, 0.007, p.worn(t.second, true));
    const dish = hang(hat, V(0, 0.1, 0.112), V(0, 0.1, 1));
    turned(
      s,
      dish,
      [
        [0, 0.004],
        [0.018, 0.006],
        [0.036, 0.02],
        [0.046, 0.04],
        [0.049, 0.039],
        [0.04, 0.012],
        [0.018, -0.006],
        [0.016, -0.03],
      ],
      p.worn(t.trim, false, 0.22),
      56,
    );
    bead(s, dish, 0.012, V(0, 0, 0.018), p.glow('#ffd58a', 2.6));
    const light = mesh(new THREE.SphereGeometry(0.043, 24, 16), p.aura('#ff9a2e', 0.6), dish);
    light.position.z = 0.02;
    light.renderOrder = 4;
    return undefined;
  },

  /** An ore bucket, upside down. He looks out through a slot. */
  bucket(s) {
    const { p, t, g } = s;
    const wide = (y: number) => mix(0.096, 0.126, (0.145 - y) / 0.27);
    beaten(s, g, {
      line: [
        [0, 0.137],
        [0.085, 0.138],
        [0.094, 0.146],
        [0.098, 0.14],
        [wide(0.08), 0.08],
        [wide(0), 0],
        [wide(-0.08), -0.08],
        [wide(-0.12), -0.12],
        [0.121, -0.122],
      ],
      color: '#665640',
      dents: [
        [2.7, 0.03, 0.045, 0.024],
        [-1.35, -0.03, 0.036, 0.018],
        [0.75, -0.075, 0.026, 0.01],
      ],
      seed: 9,
    });
    for (const y of [0.1, -0.1])
      ring(s, hang(g, V(0, y, 0), UP), wide(y) + 0.002, 0.0055, 0, p.worn(t.dark));
    const slot = (u: number, v: number, off: number) => {
      const x = u * 2 - 1;
      const y = 0.022 + mix(0.021, -0.021, v) * Math.max(0, 1 - Math.abs(x) ** 8) ** 0.5;
      const r = wide(y) + off;
      return V(Math.sin(x * 0.86) * r, y, Math.cos(x * 0.86) * r);
    };
    mesh(
      sheet((u, v) => slot(u, v, 0.002), [p.n(48), 6], { base: '#ffffff' }),
      p.black(),
      g,
    );
    pipe(
      s,
      g,
      [
        ...Array.from({ length: 30 }, (_, i) => slot(i / 30, 0, 0.002)),
        ...Array.from({ length: 30 }, (_, i) => slot(1 - i / 30, 1, 0.002)),
      ],
      0.004,
      p.worn(t.dark),
      true,
    );
    for (const x of [-1, 1]) {
      const at = slot(0.5 + x * 0.22, 0.5, 0.001);
      const eye = bead(s, g, 0.0135, at, p.glow('#ff9a35', 2));
      eye.scale.z = 0.5;
      eye.rotation.y = x * 0.38;
    }
    // Its handle hangs under his chin.
    for (const x of [-1, 1])
      bar(s, hang(g, V(x * 0.118, -0.088, 0), V(x, 0, 0)), 0.012, 0, 0.016, p.worn(t.trim), 16);
    const bail = Array.from({ length: 21 }, (_, i) => {
      const a = mix(-Math.PI / 2, Math.PI / 2, i / 20);
      return V(Math.sin(a) * 0.131, -0.09 - Math.cos(a) * 0.045, Math.cos(a) * 0.145);
    });
    pipe(s, g, bail, 0.0045, p.worn(t.dark));
    patch(s, V(0.112, 0.02, -0.03), V(1, 0.1, -0.25), 0.026, 0.032, 0.2);
    return undefined;
  },

  /** A gallery lamp in its cage: the light is all the face there is. */
  lamp(s) {
    const { p, t, g } = s;
    beaten(s, g, {
      line: [
        [0, 0.158],
        [0.03, 0.156],
        [0.05, 0.134],
        [0.1, 0.112],
        [0.108, 0.094],
        [0.1, 0.09],
      ],
      color: t.second,
      dents: [[0.6, 0.11, 0.03, 0.014]],
      seed: 2,
    });
    beaten(s, g, {
      line: [
        [0.08, -0.07],
        [0.104, -0.074],
        [0.106, -0.096],
        [0.07, -0.118],
        [0, -0.122],
      ],
      color: t.plate,
      seed: 6,
    });
    const up = hang(g, V(0, 0, 0), UP);
    const jar: [number, number][] = [
      [0.066, -0.076],
      [0.083, -0.045],
      [0.088, 0.005],
      [0.082, 0.06],
      [0.068, 0.094],
    ];
    turned(
      s,
      up,
      jar.map(([r, y]) => [r * 0.93, y]),
      amber(p.env),
      56,
    );
    turned(s, up, jar, p.shine(), 56).renderOrder = 3;
    const wire = p.worn(t.dark);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TURN;
      const [sx, cz] = [Math.sin(a), Math.cos(a)];
      const rib = [
        [0.094, 0.1],
        [0.108, 0.06],
        [0.112, 0.005],
        [0.108, -0.05],
        [0.096, -0.084],
      ].map(([r, y]) => V(sx * r, y, cz * r));
      pipe(s, g, rib, 0.0046, wire);
    }
    for (const [y, r] of [
      [0.05, 0.11],
      [-0.035, 0.111],
    ])
      ring(s, up, r, 0.0042, y, wire);
    const hook = hang(g, V(0, 0.176, 0));
    ring(s, hook, 0.022, 0.0044, 0, p.worn(t.trim));
    return undefined;
  },

  /** A birdcage, and the canary that tells good air from bad. */
  canary(s) {
    const { p, t, g } = s;
    const wire = p.worn(t.trim);
    const up = hang(g, V(0, 0, 0), UP);
    const side = (k: number): [number, number] => {
      const y = mix(-0.095, 0.165, k);
      return [0.112 * Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 0.03) / 0.135) ** 2)), y];
    };
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) / 16) * TURN;
      const rib = Array.from({ length: 13 }, (_, j) => {
        const [r, y] = side(j / 12);
        // Somebody has bent two of them.
        const bent = i === 3 || i === 12 ? 0.014 * Math.sin((j / 12) * Math.PI) : 0;
        return V(Math.sin(a) * (r + bent), y, Math.cos(a) * (r + bent));
      });
      pipe(s, g, rib, 0.0028, wire);
    }
    for (const k of [0.32, 0.56]) ring(s, up, side(k)[0] + 0.001, 0.004, side(k)[1], wire);
    beaten(s, g, {
      line: [
        [0, -0.07],
        [0.106, -0.072],
        [0.12, -0.076],
        [0.122, -0.1],
        [0.08, -0.118],
        [0, -0.122],
      ],
      color: t.second,
      dents: [[0.5, -0.09, 0.03, 0.012]],
      seed: 3,
    });
    ring(s, hang(g, V(0, 0.184, 0)), 0.02, 0.0042, 0, wire);
    pipe(s, g, [V(-0.105, -0.022, 0.012), V(0.105, -0.022, 0.012)], 0.004, p.pad('#5a3d25'));
    const bird = hang(g, V(0, 0.018, 0.014));
    bird.userData.moving = true;
    const [feather, wing] = [p.pad('#e0a51c'), p.pad('#b97e12')];
    const ball = (
      on: THREE.Object3D,
      size: THREE.Vector3,
      at: THREE.Vector3,
      m: THREE.Material,
    ) => {
      const o = mesh(new THREE.SphereGeometry(1, p.n(28), p.n(20)), m, on);
      o.scale.copy(size);
      o.position.copy(at);
      return o;
    };
    ball(bird, V(0.034, 0.042, 0.038), V(0, 0, 0), feather);
    for (const x of [-1, 1]) {
      ball(bird, V(0.009, 0.03, 0.03), V(x * 0.032, 0, -0.01), wing).rotation.x = 0.5;
      pipe(s, bird, [V(x * 0.012, -0.036, 0), V(x * 0.013, -0.046, 0.002)], 0.0024, p.worn(t.dark));
    }
    const tail = hang(bird, V(0, -0.02, -0.03), V(0, -0.55, -1));
    const fan = new THREE.Shape();
    fan.moveTo(-0.008, 0);
    fan.lineTo(-0.013, 0.05);
    fan.lineTo(0.013, 0.05);
    fan.lineTo(0.008, 0);
    slab(s, tail, fan, 0.004, wing).rotation.x = Math.PI / 2;
    const brow = hang(bird, V(0, 0.046, 0.012));
    brow.userData.moving = true;
    ball(brow, V(0.026, 0.026, 0.026), V(0, 0, 0), feather);
    for (const x of [-1, 1]) bead(s, brow, 0.0058, V(x * 0.017, 0.005, 0.0185), p.black());
    turned(
      s,
      hang(brow, V(0, -0.004, 0.022), V(0, -0.1, 1)),
      [
        [0.0085, 0],
        [0.005, 0.01],
        [0, 0.02],
      ],
      p.worn('#c4622a', true),
      16,
    );
    return (time) => {
      // A bird looks in jerks: it holds, then turns at once.
      const beat = Math.floor(time * 1.4);
      const way = (i: number) => 0.8 * Math.sin(i * 12.9);
      brow.rotation.y = mix(way(beat - 1), way(beat), Math.min(1, (time * 1.4 - beat) * 7));
      const hop = Math.max(0, Math.sin(time * 0.9) - 0.94) / 0.06;
      bird.position.y = 0.018 + 0.012 * hop * Math.abs(Math.sin(time * 14));
    };
  },

  /** A leather cap with a candle stuck on it, over one black glass. */
  candle(s) {
    const { p, t, g } = s;
    pot(s, 7);
    port(s, hang(g, V(0, -0.008, 0.086), V(0, 0, 1)), 0.05, p.black());
    beaten(s, g, {
      line: [
        [0, 0.142],
        [0.05, 0.138],
        [0.096, 0.112],
        [0.115, 0.074],
        [0.117, 0.05],
        [0.113, 0.048],
      ],
      color: '#4a3323',
      dents: [
        [2.6, 0.11, 0.04, 0.02],
        [0.9, 0.12, 0.03, 0.01],
      ],
      seed: 12,
    }).material = p.pad('#4a3323');
    ring(s, hang(g, V(0, 0.052, 0), UP), 0.117, 0.006, 0, p.pad('#3a281b'));
    const wax = p.pad('#d8c39a');
    const stub = hang(g, V(0.02, 0.128, 0.04), V(0.06, 1, 0.1));
    turned(
      s,
      stub,
      [
        [0.034, -0.008],
        [0.026, 0.006],
        [0.017, 0.014],
        [0.0155, 0.062],
        [0.012, 0.066],
        [0, 0.062],
      ],
      wax,
      28,
    );
    for (const [a, long] of [
      [0.2, 0.034],
      [2.1, 0.046],
      [4, 0.03],
    ]) {
      const [x, y] = [Math.cos(a) * 0.0155, Math.sin(a) * 0.0155];
      pipe(s, stub, [V(x, y, 0.063), V(x * 1.08, y * 1.08, 0.063 - long)], 0.0034, wax);
      bead(s, stub, 0.0046, V(x * 1.08, y * 1.08, 0.063 - long), wax);
    }
    pipe(s, stub, [V(0, 0, 0.06), V(0.001, 0, 0.074)], 0.0014, p.worn(t.dark));
    return flame(s, g, stub.localToWorld(V(0, 0, 0.068)), 0.85);
  },

  /** A square signal box off the rails, with one big light in its door. */
  box(s) {
    const { p, t, g } = s;
    const f = new THREE.Shape();
    const [w, h, r] = [0.108, 0.108, 0.026];
    f.moveTo(-w + r, -h);
    f.lineTo(w - r, -h);
    f.quadraticCurveTo(w, -h, w, -h + r);
    f.lineTo(w * 0.985, h - r);
    f.quadraticCurveTo(w * 0.985, h, w - r, h);
    f.lineTo(-w + r, h * 0.985);
    f.quadraticCurveTo(-w, h, -w, h - r);
    f.lineTo(-w, -h + r);
    f.quadraticCurveTo(-w, -h, -w + r, -h);
    const at = hang(g, V(0, 0.014, -0.095));
    slab(s, at, f, 0.168, p.worn('#70582e', true), 0.006);
    const door = hang(at, V(0, 0, 0.176));
    door.scale.set(0.86, 0.86, 1);
    slab(s, door, f, 0.008, p.worn(t.plate, true), 0.002);
    port(s, hang(at, V(0, 0, 0.196)), 0.06, amber(p.env));
    bolts(s, at, 4, 0.108, 0.187, 0.0055, p.worn(t.trim));
    for (const y of [-0.05, 0.05])
      bar(s, hang(at, V(-0.106, y - 0.016, 0.178), UP), 0.0075, 0, 0.032, p.worn(t.dark), 14);
    // Smoke went out by the little roof.
    const roof = hang(at, V(0, 0.112, 0.084), UP);
    turned(
      s,
      roof,
      [
        [0.05, 0],
        [0.05, 0.016],
        [0.066, 0.02],
        [0.03, 0.042],
        [0, 0.044],
      ],
      p.worn(t.dark),
      36,
    );
    patch(s, V(0.114, -0.03, -0.02), V(1, 0, 0), 0.034, 0.028, 0.12);
    patch(s, V(-0.114, 0.04, -0.04), V(-1, 0, 0), 0.026, 0.034, -0.1);
    return undefined;
  },
} satisfies Record<string, Build>;

export type MineHead = keyof typeof MINE_HEADS;
export const MINE_HEAD_KINDS = Object.keys(MINE_HEADS) as MineHead[];

/** One of them on a rubber neck. */
export function mineHead(kind: MineHead, env: THREE.Texture | null, fine: boolean): RobotHead {
  const g = new THREE.Group();
  const s: Site = { p: shop(env, fine), g, t: MINE };
  const live = (MINE_HEADS[kind] as Build)(s);
  NECKS.bellows(s, g);
  g.scale.setScalar(1.12);
  const made = finish(g);
  return {
    ...made,
    update(t) {
      made.update(t);
      live?.(t);
    },
  };
}
