/** What stands on the tables of the mafia's restaurant (docs/specs/drive-mafia-restaurant.md): linen,
 * plates of pasta, wine, bread, candles in old bottles. Each piece stands on y 0 at its own middle. */

import * as THREE from 'three';
import { type At, ball, box, inAt, LOOKS, lathe } from '@/components/jazz/furniture';
import {
  bend,
  hoop,
  type Kit,
  place,
  STUFF,
  type Stuff,
  TAU,
  tube,
  V,
} from '@/components/lake/kit';

export type Ware = Stuff;
export const WARE = {
  china: { colour: '#cfc6b4', metal: 0, rough: 0.14, wood: -1 },
  silver: { colour: '#c6c0b4', metal: 1, rough: 0.2, wood: -1 },
  wine: { colour: '#7a0410', metal: 0, rough: 0.05, glow: 0.35, wood: -1 },
  pasta: { colour: '#b99a5e', metal: 0, rough: 0.42, wood: -1 },
  sauce: { colour: '#8a1408', metal: 0, rough: 0.3, glow: 0.1, wood: -1 },
  basil: { colour: '#33421f', metal: 0, rough: 0.6, wood: -1 },
  crust: { colour: '#7d5a34', metal: 0, rough: 0.85, wood: -1 },
  wax: { colour: '#cfc2a4', metal: 0, rough: 0.5, glow: 0.12, wood: -1 },
  straw: { colour: '#8d7446', metal: 0, rough: 0.9, wood: 1 },
  bottle: { colour: '#10140e', metal: 0.1, rough: 0.06, wood: -1 },
  flame: { colour: '#ffe2ae', metal: 0, rough: 1, glow: 7, wood: -1 },
  oak: { colour: '#33271d', metal: 0, rough: 0.36, wood: 1 },
  dark: { colour: '#1d1611', metal: 0, rough: 0.3, wood: 1 },
  hide: { colour: '#1c1512', metal: 0, rough: 0.32, wood: -1 },
  card: { colour: '#c9bfa8', metal: 0, rough: 0.5, wood: -1 },
  ink: { colour: '#0c0a09', metal: 0, rough: 0.5, wood: -1 },
  tobacco: { colour: '#38230f', metal: 0, rough: 0.8, wood: -1 },
  ember: { colour: '#ff5a1c', metal: 0, rough: 1, glow: 3, wood: -1 },
} as const satisfies Record<string, Stuff>;

/**
 * A white cloth over a table: flat on top, then down in folds to `hem` over the floor. Square cloths stand
 * out in a cone at their corners. Its uv is its own flat place in metres.
 */
export function cloth(r: number, high: number, hem: number, round: boolean, seed = 0) {
  const n = 176;
  const top = [0, 0.4, 0.8, 0.97];
  const m = 16;
  const [at, uv, idx]: [number[], number[], number[]] = [[], [], []];
  const drop = high - hem;
  const rows = top.length + m;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const edge = round ? r : r / (Math.abs(s) ** 9 + Math.abs(c) ** 9) ** (1 / 9);
      const corner = round ? 0 : Math.max(0, (edge / r - 1) / 0.36);
      if (j < top.length) {
        const k = edge * top[j];
        at.push(s * k, high, c * k);
        uv.push(s * k, c * k);
        continue;
      }
      const u = (j - top.length + 1) / m;
      const folds = round ? 15 : 10;
      const wave =
        Math.sin(a * folds + seed + 0.9 * Math.sin(a * 3 + seed)) +
        0.4 * Math.sin(a * (folds * 2 + 3) + seed * 2);
      const soft = u ** 0.8 * (1 - 0.55 * corner);
      const out =
        0.012 * Math.min(1, u * 9) +
        (0.03 * wave + 0.035) * soft * (round ? 1.15 : 0.62) +
        0.1 * corner ** 2 * u;
      const k = edge + out;
      const y = high - 0.006 * Math.min(1, u * 9) - drop * u * (1 + 0.18 * corner);
      at.push(s * k, y, c * k);
      uv.push(s * (edge + drop * u), c * (edge + drop * u));
    }
  for (let j = 0; j < rows - 1; j++)
    for (let i = 0; i < n; i++) {
      const b = j * (n + 1) + i;
      idx.push(b, b + n + 1, b + 1, b + 1, b + n + 1, b + n + 2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const PLATE: [number, number][] = [
  [0, 0.006],
  [0.075, 0.006],
  [0.095, 0.016],
  [0.135, 0.024],
  [0.137, 0.021],
  [0.094, 0.01],
  [0.07, 0],
  [0, 0],
];
export const plate = (k: Kit, at: At, big = 1) => {
  const a = inAt(k, at);
  a.add(lathe(PLATE, 56), WARE.china, 0, 0, 0, 0, big);
  a.add(hoop(0.122 * big, 0.0011, 56), STUFF.gold, 0, 0.0228 * big);
};

/** Pasta, wound to a nest, with sauce and one leaf. */
export function pasta(k: Kit, at: At, seed = 1, left = 1) {
  const a = inAt(k, at);
  let s = seed * 9301 + 7;
  const lot = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  lot();
  const n = Math.round((k.fine ? 34 : 14) * left);
  for (let i = 0; i < n; i++) {
    const u = i / n;
    const r = (0.074 - 0.05 * u) * (0.85 + 0.3 * lot());
    const y = 0.014 + 0.05 * u + 0.008 * lot();
    const [ox, oz] = [(lot() - 0.5) * 0.028, (lot() - 0.5) * 0.028];
    const from = lot() * TAU;
    const tilt = (lot() - 0.5) * 0.36;
    const long = 3.4 + lot() * 2.4;
    const pts = Array.from({ length: 11 }, (_, j) => {
      const w = from + (j / 10) * long;
      const q = r * (1 + 0.1 * Math.sin(w * 2 + i));
      return V(
        ox + Math.cos(w) * q,
        Math.max(0.0125, y + Math.sin(w + i) * r * tilt),
        oz + Math.sin(w) * q,
      );
    });
    a.add(bend(pts, 0.0034, 0.012, 6), WARE.pasta);
  }
  a.add(ball(0.04, 24).scale(1, 0.42, 0.9), WARE.sauce, 0.004, 0.064 * (0.55 + 0.45 * left), 0);
  for (let i = 0; i < 9; i++) {
    const w = lot() * TAU;
    const r = 0.03 + 0.045 * lot();
    a.add(
      ball(0.011 + 0.007 * lot(), 10).scale(1, 0.55, 1),
      WARE.sauce,
      Math.cos(w) * r,
      (0.066 - 0.42 * r) * (0.6 + 0.4 * left),
      Math.sin(w) * r,
    );
  }
  for (const w of [0.4, 2.3])
    a.put(
      ball(0.02, 14).scale(1, 0.12, 0.55),
      WARE.basil,
      place(Math.cos(w) * 0.012, 0.083 * (0.55 + 0.45 * left), Math.sin(w) * 0.012, w),
    );
}

/** The bowl of a glass is thin air with light on it: it goes to `clear`. */
export function wineGlass(k: Kit, clear: Kit, at: At, full = 0.5) {
  const line: [number, number][] = [
    [0.036, 0.004],
    [0.012, 0.007],
    [0.004, 0.02],
    [0.0036, 0.085],
    [0.012, 0.096],
    [0.03, 0.112],
    [0.039, 0.14],
    [0.0385, 0.168],
    [0.034, 0.196],
  ];
  const a = inAt(clear, at);
  a.add(lathe(line, 30), WARE.silver);
  a.add(hoop(0.034, 0.0009, 30), WARE.silver, 0, 0.196);
  a.add(hoop(0.036, 0.0013, 30), WARE.silver, 0, 0.004);
  if (!full) return;
  const y = 0.104 + 0.06 * full;
  inAt(k, at).add(
    lathe(
      [
        [0, 0.1],
        [0.012, 0.1],
        [0.028, 0.113],
        [0.0365, 0.135],
        [0.037, y],
        [0, y],
      ],
      26,
    ),
    WARE.wine,
  );
}

export function carafe(k: Kit, clear: Kit, at: At) {
  const line: [number, number][] = [
    [0, 0.004],
    [0.048, 0.004],
    [0.056, 0.03],
    [0.05, 0.08],
    [0.022, 0.15],
    [0.019, 0.19],
    [0.028, 0.225],
  ];
  inAt(clear, at).add(lathe(line, 34), WARE.silver);
  inAt(k, at).add(
    lathe(
      [
        [0, 0.008],
        [0.046, 0.008],
        [0.053, 0.03],
        [0.047, 0.078],
        [0.034, 0.112],
        [0, 0.112],
      ],
      30,
    ),
    WARE.wine,
  );
}

/** A fork or a knife lying along z. */
export function fork(k: Kit, at: At) {
  const a = inAt(k, at);
  a.add(
    bend([V(0, 0.004, 0.1), V(0, 0.005, 0.03), V(0, 0.008, -0.04)], 0.0036, 0.01, 8),
    WARE.silver,
  );
  a.add(ball(0.0085, 14).scale(1, 0.4, 2), WARE.silver, 0, 0.004, 0.092);
  a.add(ball(0.0115, 14).scale(1, 0.3, 1.7), WARE.silver, 0, 0.008, -0.05);
  for (const x of [-0.0085, -0.0028, 0.0028, 0.0085])
    a.add(
      bend(
        [V(x, 0.008, -0.055), V(x * 1.05, 0.0055, -0.08), V(x, 0.0095, -0.104)],
        0.00145,
        0.01,
        6,
      ),
      WARE.silver,
    );
}
export function knife(k: Kit, at: At) {
  const a = inAt(k, at);
  a.add(ball(0.0065, 12).scale(1, 0.6, 7), WARE.silver, 0, 0.004, 0.055);
  a.add(box(0.014, 0.0018, 0.11), WARE.silver, 0, 0.003, -0.045);
  a.add(ball(0.007, 12).scale(1, 0.13, 2), WARE.silver, 0, 0.003, -0.1);
}

export function bread(k: Kit, at: At) {
  const a = inAt(k, at);
  a.add(
    lathe(
      [
        [0, 0.006],
        [0.08, 0.006],
        [0.115, 0.055],
        [0.118, 0.052],
        [0.085, 0],
        [0, 0],
      ],
      40,
    ),
    WARE.straw,
  );
  for (let i = 0; i < 4; i++)
    a.add(hoop(0.09 + i * 0.008, 0.005, 40), WARE.straw, 0, 0.014 + i * 0.013);
  for (const [x, z, w] of [
    [-0.03, 0.01, 0.5],
    [0.035, -0.02, 1.3],
    [0.01, 0.045, 2.4],
  ])
    a.put(ball(0.042, 18).scale(0.85, 0.72, 1.45), WARE.crust, place(x, 0.052, z, w));
}

/** A round flask in straw with a candle grown onto its neck. */
export function candle(k: Kit, at: At) {
  const a = inAt(k, at);
  a.add(
    lathe(
      [
        [0, 0],
        [0.05, 0],
        [0.063, 0.03],
        [0.062, 0.075],
        [0.038, 0.118],
        [0.018, 0.14],
        [0.0155, 0.2],
        [0.018, 0.205],
        [0, 0.21],
      ],
      34,
    ),
    WARE.bottle,
  );
  for (let i = 0; i < 9; i++) {
    const y = 0.008 + i * 0.0095;
    const r = 0.0535 + 0.0125 * Math.sin(((i + 1) / 10.5) * Math.PI);
    a.add(hoop(r, 0.0052, 40), WARE.straw, 0, y);
  }
  a.add(tube(0.0115, 0.0135, 0.075, 16), WARE.wax, 0, 0.24);
  for (let i = 0; i < 4; i++) {
    const w = (i / 4) * TAU + 0.3;
    const down = 0.012 + 0.05 * ((i * 0.618) % 1);
    const c = Math.cos(w);
    const s = Math.sin(w);
    a.add(
      bend(
        [
          V(c * 0.012, 0.268, s * 0.012),
          V(c * 0.0175, 0.215, s * 0.0175),
          V(c * 0.02, 0.205 - down * 0.6, s * 0.02),
          V(c * 0.03, 0.2 - down, s * 0.03),
        ],
        0.0042,
        0.012,
        7,
      ),
      WARE.wax,
    );
  }
  a.add(ball(0.0065, 12).scale(1, 2.5, 1), WARE.flame, 0, 0.296);
}
/** How high the flame of such a candle is. */
export const FLAME = 0.296;

export function ashtray(k: Kit, at: At) {
  const a = inAt(k, at);
  a.add(
    lathe(
      [
        [0, 0.006],
        [0.038, 0.006],
        [0.046, 0.026],
        [0.053, 0.026],
        [0.05, 0],
        [0, 0],
      ],
      34,
    ),
    WARE.bottle,
  );
  cigar(
    k,
    at.clone().multiply(new THREE.Matrix4().makeRotationZ(0.25).setPosition(0.045, 0.034, 0)),
  );
}
/** A cigar along x, its ember at +x. */
export function cigar(k: Kit, at: At) {
  const a = inAt(k, at);
  a.add(tube(0.0085, 0.007, 0.1, 12).rotateZ(-Math.PI / 2), WARE.tobacco);
  a.add(tube(0.0087, 0.0087, 0.014, 12).rotateZ(-Math.PI / 2), STUFF.gold, -0.02);
  a.add(ball(0.0083, 10), WARE.ember, 0.05);
}

/** The book of the house, open: its right page (for who reads it, looking along +z) is half written. */
export function ledger(k: Kit, at: At) {
  const a = inAt(k, at);
  a.add(box(0.4, 0.008, 0.27), WARE.hide, 0, 0.004);
  for (const s of [1, -1]) {
    a.put(box(0.19, 0.013, 0.25), WARE.card, place(s * 0.097, 0.0145, 0));
    a.add(box(0.0012, 0.0008, 0.236), WARE.sauce, s * 0.045, 0.0212);
    for (let i = 0; i < 13; i++) {
      if (s < 0 && i > 5) break;
      const z = 0.1 - i * 0.0165;
      const long = 0.085 + 0.02 * Math.sin(i * 2.7 + s);
      a.add(box(long, 0.0008, 0.0022), WARE.dark, s * 0.097 + 0.035 - long / 4, 0.0212, z);
      a.add(box(0.024, 0.0008, 0.0022), WARE.dark, s * 0.097 - 0.068, 0.0212, z);
    }
  }
}
/** A pencil along y, held a third up: its point is `POINT` below. */
export const POINT = 0.115;
export function pencil(k: Kit, at: At) {
  const a = inAt(k, at);
  a.add(tube(0.0062, 0.0062, 0.19, 6), WARE.sauce, 0, 0);
  a.add(tube(0.0062, 0.001, 0.02, 6), WARE.straw, 0, -POINT + 0.01);
  a.add(tube(0.0066, 0.0066, 0.014, 10), STUFF.gold, 0, 0.1);
}

/** Cards in a fan, held up; they look along +z. */
export function cards(k: Kit, at: At, n = 5) {
  const a = inAt(k, at);
  for (let i = 0; i < n; i++) {
    const w = (i - (n - 1) / 2) * 0.17;
    a.put(
      box(0.05, 0.078, 0.0009),
      WARE.card,
      new THREE.Matrix4()
        .makeRotationZ(-w)
        .setPosition(Math.sin(w) * 0.085, Math.cos(w) * 0.085 - 0.04, i * 0.0013),
    );
  }
}
/** Money in a loose pile, and a few chips. */
export function stakes(k: Kit, at: At) {
  const a = inAt(k, at);
  for (let i = 0; i < 9; i++)
    a.put(
      box(0.066, 0.001, 0.14),
      STUFF.note,
      place(Math.sin(i * 2.4) * 0.035, 0.002 + i * 0.0016, Math.cos(i * 1.7) * 0.03, i * 0.9),
    );
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3 + ((i * 2) % 4); j++)
      a.add(
        tube(0.018, 0.018, 0.0036, 20),
        [WARE.sauce, WARE.china, LOOKS.lacquer][(i + j) % 3],
        0.09 + (i % 2) * 0.042,
        0.003 + j * 0.0042,
        -0.05 + i * 0.03,
      );
}
