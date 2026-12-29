/** What they play at in the Dust Riders' bar (docs/specs/drive-biker-bar.md): a pool table on two
 * engine blocks, and a round of cards for bike parts. */

import * as THREE from 'three';
import { ball, box, inAt, LOOKS, lathe, tumbler } from '@/components/jazz/furniture';
import { hoop, type Kit, place, STUFF, type Stuff, TAU, tube, V } from '@/components/lake/kit';
import { POKER, POOL } from '@/lib/art/biker-bar';

export const CHROME: Stuff = { colour: '#cdbb9f', metal: 1, rough: 0.14, wood: -1 };
export const IRON: Stuff = { colour: '#2c1e17', metal: 0.8, rough: 0.5 };
const CLOTH: Stuff = { colour: '#1d5546', metal: 0, rough: 0.95, wood: -1 };
/** The pool table's own, worn pale where the balls run. */
const FELT: Stuff = { colour: '#5c1410', metal: 0, rough: 0.95 };
const BALLS = [
  '#d8a62a',
  '#1f3f7a',
  '#e0843a',
  '#4a2458',
  '#c85a1a',
  '#1d5a34',
  '#6a1a14',
  '#0c0a09',
  '#d8a62a',
  '#c4ae86',
];

/** A cylinder of an old engine, standing: fins round it, a cap with bolts. */
export function pot(k: Kit, at: THREE.Matrix4, r: number, high: number, fins: number) {
  const a = inAt(k, at);
  a.add(tube(r * 0.72, r * 0.72, high, 28), IRON, 0, high / 2);
  for (let i = 0; i < fins; i++)
    a.add(
      tube(r, r, (high / fins) * 0.36, 32),
      { colour: '#6b5848', metal: 0.9, rough: 0.4 },
      0,
      ((i + 0.5) / fins) * high,
    );
}

/** The table, its long side along z. */
export function poolTable(k: Kit, at: THREE.Matrix4) {
  const a = inAt(k, at);
  const { long, half, high } = POOL;
  a.add(box(half * 2, 0.03, long * 2), FELT, 0, high - 0.015);
  a.add(box(half * 2 + 0.2, 0.2, long * 2 + 0.2), LOOKS.mahogany, 0, high - 0.14);
  const rail = 0.13;
  for (const s of [-1, 1]) {
    a.add(box(half * 2 - 0.12, 0.045, 0.05), FELT, 0, high + 0.02, s * (long - 0.02));
    a.add(box(half * 2 - 0.1, 0.06, rail), LOOKS.mahogany, 0, high + 0.025, s * (long + 0.065));
    for (const t of [-1, 1]) {
      a.add(box(0.05, 0.045, long - 0.14), FELT, s * (half - 0.02), high + 0.02, (t * long) / 2);
      a.add(
        box(rail, 0.06, long - 0.1),
        LOOKS.mahogany,
        s * (half + 0.065),
        high + 0.025,
        (t * long) / 2,
      );
      a.add(
        lathe(
          [
            [0.062, 0.062],
            [0.085, 0.062],
            [0.1, 0.045],
            [0.1, -0.12],
          ],
          24,
        ),
        CHROME,
        s * (half + 0.03),
        high,
        t * (long + 0.03),
      );
      a.add(
        tube(0.066, 0.066, 0.01, 24),
        LOOKS.lacquer,
        s * (half + 0.02),
        high + 0.004,
        t * (long + 0.02),
      );
      for (const d of [0.25, 0.5, 0.75])
        a.add(
          tube(0.009, 0.009, 0.004, 10),
          LOOKS.ivory,
          s * (half + 0.075),
          high + 0.057,
          t * long * d,
        );
    }
    a.add(tube(0.066, 0.066, 0.01, 24), LOOKS.lacquer, s * (half + 0.03), high + 0.004);
    // Three legs of its own; where the fourth was stands a pot of the ship's engine.
    for (const t of [-1, 1]) {
      const [x, z] = [s * (half - 0.12), t * (long - 0.16)];
      if (s > 0 && t < 0) {
        pot(k, at.clone().multiply(place(x - 0.06, 0, z + 0.06)), 0.27, high - 0.24, 9);
        continue;
      }
      a.add(
        lathe(
          [
            [0.1, high - 0.23],
            [0.11, high - 0.3],
            [0.07, high - 0.36],
            [0.085, 0.3],
            [0.05, 0.12],
            [0.075, 0.09],
            [0.075, 0],
            [0, 0],
          ],
          22,
        ),
        LOOKS.mahogany,
        x,
        0,
        z,
      );
      a.add(hoop(0.078, 0.009, 22), CHROME, x, 0.105, z);
    }
  }
  a.add(box(half * 2 + 0.215, 0.018, long * 2 + 0.215), CHROME, 0, high - 0.09);
  a.add(box(half * 2 + 0.215, 0.018, long * 2 + 0.215), CHROME, 0, high - 0.2);
  // The balls as the last shot left them.
  const spots: [number, number][] = [
    [0.12, -0.55],
    [0.3, -0.72],
    [-0.28, -0.4],
    [0.02, -0.9],
    [-0.44, -0.86],
    [0.46, -0.24],
    [-0.1, -0.68],
    [0.16, -0.8],
    [-0.5, 0.18],
    [0.38, 0.35],
  ];
  spots.forEach(([x, z], i) => {
    a.add(
      ball(0.034, 18),
      { colour: BALLS[i], metal: 0, rough: 0.07, wood: -1 },
      x,
      high + 0.034,
      z,
    );
    if (i > 7) a.add(hoop(0.0335, 0.004, 24), LOOKS.ivory, x, high + 0.034, z);
  });
  a.add(
    ball(0.034, 18),
    { colour: '#efe6d2', metal: 0, rough: 0.07, wood: -1 },
    0.06,
    high + 0.034,
    0.42,
  );
}

/** A cue from its butt to its tip. */
export function cue(k: Kit, from: THREE.Vector3, to: THREE.Vector3) {
  const way = to.clone().sub(from);
  const long = way.length();
  const at = new THREE.Matrix4().compose(
    from,
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.normalize()),
    V(1, 1, 1),
  );
  const a = inAt(k, at);
  a.add(tube(0.011, 0.015, long * 0.4, 12), LOOKS.lacquer, 0, long * 0.2);
  a.add(
    tube(0.006, 0.011, long * 0.6, 12),
    { colour: '#c89a5a', metal: 0, rough: 0.3, wood: 1 },
    0,
    long * 0.7,
  );
  a.add(tube(0.0115, 0.0115, 0.02, 12), STUFF.brass, 0, long * 0.4);
}

/** A card lying at `m`, its face up or its back. The faces are small worked signs: a planet, a spark. */
export function card(k: Kit, m: THREE.Matrix4, up: boolean, red: boolean) {
  const a = inAt(k, m);
  a.add(box(0.063, 0.0016, 0.09), { colour: '#e9dcc0', metal: 0, rough: 0.5, wood: -1 });
  const ink: Stuff = { colour: red || !up ? '#8a1a10' : '#15100d', metal: 0, rough: 0.6, wood: -1 };
  if (!up) a.add(box(0.053, 0.0018, 0.08), ink, 0, 0.0003);
  else {
    a.add(tube(0.013, 0.013, 0.001, 16), ink, 0, 0.0013);
    a.add(
      new THREE.TorusGeometry(0.02, 0.0016, 4, 24).scale(1, 1, 0.5).rotateX(Math.PI / 2),
      ink,
      0,
      0.0013,
    );
    for (const s of [-1, 1]) a.add(box(0.008, 0.001, 0.012), ink, s * 0.024, 0.0013, s * 0.036);
  }
}

/** The card table: green worn to the thread, a padded rim, one pillar; and what they play for. */
export function pokerTable(k: Kit, soft: Kit, at: THREE.Matrix4) {
  const a = inAt(k, at);
  const { r, high } = POKER;
  a.add(tube(r, r, 0.03, 56), CLOTH, 0, high - 0.015);
  inAt(soft, at).add(
    new THREE.TorusGeometry(r, 0.055, 12, 64).rotateX(Math.PI / 2),
    LOOKS.oxblood,
    0,
    high,
  );
  a.add(hoop(r + 0.058, 0.008, 64), CHROME, 0, high - 0.02);
  a.add(tube(0.07, 0.07, high - 0.03, 20), CHROME, 0, (high - 0.03) / 2);
  a.add(
    lathe(
      [
        [0.07, 0.12],
        [0.12, 0.09],
        [0.36, 0.035],
        [0.38, 0],
        [0, 0],
      ],
      36,
    ),
    IRON,
  );
  const top = high + 0.002;
  const lay = (x: number, z: number, turn: number, up: boolean, red = false, y = top) =>
    card(k, at.clone().multiply(place(x, y, z, turn)), up, red);
  for (let i = 0; i < 4; i++) lay(-0.17 + i * 0.075, 0.02, 0.05 * (i - 1), true, i % 2 === 0);
  for (let i = 0; i < 12; i++)
    lay(0.24, 0.05, 0.03 * Math.sin(i * 9), false, true, top + i * 0.0017);
  // The pot: washers for chips, a piston, two plugs, somebody's fuel cap.
  const heap = (x: number, z: number, n: number, c: string) => {
    for (let i = 0; i < n; i++)
      a.add(
        new THREE.TorusGeometry(0.0175, 0.0065, 6, 18).scale(1, 1, 0.55).rotateX(Math.PI / 2),
        { colour: c, metal: 1, rough: 0.3 },
        x + 0.002 * Math.sin(i * 5),
        top + 0.004 + i * 0.0072,
        z + 0.002 * Math.cos(i * 7),
      );
  };
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * TAU + 0.5;
    const [x, z] = [Math.cos(t) * 0.55, Math.sin(t) * 0.55];
    heap(x, z, 5 + ((i * 7) % 9), '#b98a4a');
    heap(x + 0.05, z + 0.03, 3 + ((i * 5) % 7), '#a3978a');
    tumbler(k, at, Math.cos(t + 0.35) * 0.6, high, Math.sin(t + 0.35) * 0.6);
  }
  heap(0.02, -0.16, 4, '#b98a4a');
  heap(-0.05, -0.19, 6, '#a3978a');
  heap(0.09, -0.2, 3, '#b5541f');
  a.add(
    lathe(
      [
        [0, 0.1],
        [0.045, 0.1],
        [0.05, 0.095],
        [0.05, 0.02],
        [0.046, 0],
        [0, 0],
      ],
      26,
    ),
    CHROME,
    -0.16,
    top,
    -0.22,
  );
  for (const y of [0.07, 0.082]) a.add(hoop(0.0505, 0.0025, 26), IRON, -0.16, top + y, -0.22);
  a.put(
    lathe(
      [
        [0, 0.11],
        [0.008, 0.11],
        [0.012, 0.075],
        [0.02, 0.07],
        [0.02, 0.05],
        [0.011, 0.046],
        [0.011, 0],
        [0, 0],
      ],
      12,
    ),
    LOOKS.ivory,
    new THREE.Matrix4().makeRotationZ(Math.PI / 2 - 0.1).setPosition(0.16, top + 0.02, -0.24),
  );
}
