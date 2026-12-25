/**
 * The flat domes (docs/specs/drive-space.md, "Round 22: the flat domes"). Asked 2026-12-24: domes "a
 * bit more flat, so not completely half circle", joined to "the lower parts of the buildings", with
 * "a neon light in the middle or round windows with warm orange lights", and round them antennas
 * "with the cup", "tubes, cables, all that kind of stuff". Every piece stands on y = 0.
 */

import * as THREE from 'three';
import { Forge } from './copper';

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
/** How tall a flat dome's shell is for its width (a half circle is 1). */
export const FLAT = 0.4;

const tilt = (z: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), z);

/** How finely a round thing is drawn: small ones need fewer sides. */
const sides = (r: number) => (r < 14 ? 20 : r < 24 ? 26 : 44);

/** A round window facing +x: a thick sand rim round warm glass, dust lying in its edge. */
export function porthole(f: Forge, r: number, great = false) {
  f.at(0, 0, 0, tilt(-HALF), () => {
    const n = great ? 40 : 14;
    f.hoop(r, r * 0.2, 0, 'sand', 0, TAU, n);
    f.pane(r, r * 0.06, n);
  });
}

/**
 * One more floor to stand a dome on, `r` wide and `h` high: a step, a wall of round windows between
 * slim gold posts, and a ledge with a line of light tucked under it.
 */
export function windowFloor(f: Forge, r: number, h: number, n: number) {
  const seg = r < 30 ? 28 : r < 80 ? 44 : 64;
  f.shaft([r * 1.05, r * 1.03, h * 0.12], [0, 0, 0], 'sand', { seg, plate: r * 0.12 });
  f.shaft([r * 0.99, r * 0.99, h * 0.82], [0, h * 0.1, 0], 'burnt', { seg, plate: r * 0.13 });
  f.round(n, () => {
    f.at(r * 0.992, h * 0.49, 0, 0, () => porthole(f, Math.min(h * 0.24, (r * 1.5) / n)));
    f.at(0, 0, 0, TAU / n / 2, () =>
      f.box([r * 0.04, h * 0.8, (r * 0.8) / n], [r * 0.985, h * 0.1, 0], 'copper'),
    );
  });
  f.hoop(r * 1.012, h * 0.03, h * 0.87, 'neon', 0, TAU, seg);
  f.turned(
    [
      [r * 0.97, h * 0.9],
      [r * 1.05, h * 0.92],
      [r * 1.05, h * 0.92],
      [r * 1.045, h],
      [r * 1.045, h],
      [r * 0.9, h * 1.02],
    ],
    [0, 0, 0],
    'sand',
    { seg, plate: r * 0.12 },
  );
  f.round(8, () => f.lamp(r * 1.2, h * 0.45, 0, r * 0.6, 0.7, 0), TAU / 16);
}

const ALONG = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), HALF);

/** A home in the rock: a round copper pod `w` long, `h` high, half sunk in a face looking +x. */
export function rockPod(f: Forge, w: number, h: number) {
  const r = h * 0.62;
  const half = w / 2;
  // Turned on a lathe lying along the face, its ends rounded off.
  f.at(0, 0, 0, ALONG, () => {
    const cap = Forge.curve(r, 0.7, 0, HALF, 5);
    f.turned(
      [
        ...cap.map(([x, y]): [number, number] => [x, -half - y]).reverse(),
        ...cap.map(([x, y]): [number, number] => [x, half + y]),
      ],
      [0, 0, 0],
      'copper',
      { seg: 20, plate: 7 },
    );
    for (const y of [-half, half]) f.hoop(r * 1.03, 1.1, y, 'sand', 0, TAU, 20);
  });
  // A visor over the windows, and a thin line of light under them.
  f.box([7, 1.6, w * 0.96], [r * 0.82, r * 0.6, 0], 'sand', { plate: 7 });
  f.box([0.9, 0.9, w * 0.9], [r * 0.9, -r * 0.52, 0], 'neon');
  const n = Math.max(2, Math.round(w / 15));
  for (let i = 0; i < n; i++)
    f.at(r * 0.97, 0.6, (i - (n - 1) / 2) * (w / n), 0, () => porthole(f, 4));
  f.lamp(r + 14, -4, 0, 62, 1.5, 0);
}

/** The shell over a flat dome: shallow plates, slim ribs, one collar, a cap. Its foot is at y. */
function shell(f: Forge, r: number, y: number, squash = FLAT, ribs = 14) {
  f.turned(Forge.curve(r, squash, 0, HALF, 9), [0, y, 0], 'copper', {
    seg: sides(r),
    plate: r * 0.2,
  });
  f.round(ribs, () => f.rib(r * 1.002, r * 0.011, squash, y, 0, 'sand', HALF * 0.82));
  f.hoop(Math.cos(1.0) * r, r * 0.013, y + Math.sin(1.0) * r * squash, 'burnt', 0, TAU, sides(r));
  f.shaft([r * 0.24, r * 0.2, r * 0.045], [0, y + r * squash * 0.96, 0], 'iron');
}

/** The skirt it sits on, spreading to the ground. Returns the height of its top. */
function skirt(f: Forge, r: number, h: number): number {
  f.shaft([r * 1.13, r * 1.09, h * 0.22], [0, 0, 0], 'iron', { seg: sides(r) });
  f.shaft([r * 1.02, r * 0.97, h], [0, 0, 0], 'burnt', { seg: sides(r), plate: r * 0.16 });
  return h;
}

/** A small lit lantern on a dome's crown. */
function crown(f: Forge, r: number, y: number) {
  f.shaft([r * 0.14, r * 0.14, r * 0.06], [0, y, 0], 'window', { seg: 20 });
  f.shaft([r * 0.19, r * 0.12, r * 0.04], [0, y + r * 0.06, 0], 'sand', { seg: 20 });
  f.lamp(0, y + r * 0.05, 0, r * 0.7, 0.8, r * 0.4);
}

/** Band: two shells like a closed oyster, one line of neon running round the middle. */
export function bandDome(f: Forge, r: number) {
  const h = skirt(f, r * 0.86, r * 0.1);
  // The under shell flares out to the belt.
  f.turned(
    [
      [r * 0.84, h],
      [r * 0.97, h + r * 0.07],
      [r * 1.02, h + r * 0.13],
      [r * 1.02, h + r * 0.13],
      [r * 0.95, h + r * 0.14],
    ],
    [0, 0, 0],
    'sand',
    { seg: sides(r), plate: r * 0.2 },
  );
  f.shaft([r * 0.96, r * 0.96, r * 0.07], [0, h + r * 0.135, 0], 'iron', { seg: sides(r) });
  f.hoop(r * 0.975, r * 0.013, h + r * 0.17, 'neon', 0, TAU, sides(r));
  f.hoop(r * 1.0, r * 0.022, h + r * 0.215, 'sand', 0, TAU, sides(r));
  shell(f, r, h + r * 0.215);
  crown(f, r, h + r * (0.255 + FLAT * 0.96));
  f.round(10, () => f.lamp(r * 1.12, h + r * 0.17, 0, r * 0.6, 0.55, 0));
}

/** Portholes: a low wall with round warm windows all the way round, the flat shell on top. */
export function portholeDome(f: Forge, r: number, n = 16) {
  const h = skirt(f, r, r * 0.3);
  f.round(n, () => {
    f.at(r * 0.995, h * 0.56, 0, 0, () => porthole(f, r * 0.078));
    f.at(0, 0, 0, TAU / n / 2, () => f.box([r * 0.05, h, r * 0.045], [r * 1.0, 0, 0], 'copper'));
  });
  f.hoop(r * 1.02, r * 0.028, h, 'sand', 0, TAU, sides(r));
  shell(f, r, h);
  crown(f, r, h + r * (0.04 + FLAT * 0.96));
  f.round(8, () => f.lamp(r * 1.25, h * 0.5, 0, r * 0.75, 0.75, 0));
}

/** The eye: one great round window let into the shell's front (+x), looking out and up. */
export function eyeDome(f: Forge, r: number) {
  const h = skirt(f, r, r * 0.17);
  f.hoop(r * 1.02, r * 0.026, h, 'sand', 0, TAU, sides(r));
  shell(f, r, h, FLAT * 1.12);
  f.at(r * 0.69, h + r * 0.27, 0, tilt(0.62), () => {
    // A short round throat, so the window stands proud of the shell.
    f.at(0, 0, 0, tilt(-HALF), () =>
      f.shaft([r * 0.34, r * 0.3, r * 0.34], [0, -r * 0.24, 0], 'burnt', { seg: 32 }),
    );
    f.at(r * 0.1, 0, 0, 0, () => porthole(f, r * 0.265, true));
    f.lamp(r * 0.34, 0, 0, r * 1.3, 1.6, r * 0.95);
  });
  // Small windows either side of it.
  for (const a of [-1.15, -0.8, 0.8, 1.15])
    f.at(0, 0, 0, a, () => f.at(r * 1.0, h * 0.62, 0, 0, () => porthole(f, r * 0.05)));
}

/** Stacked: a small flat dome riding a big one, light in the waist between them. */
export function stackDome(f: Forge, r: number) {
  const h = skirt(f, r, r * 0.14);
  f.hoop(r * 1.0, r * 0.014, h + r * 0.012, 'neon', 0, TAU, sides(r));
  f.hoop(r * 1.015, r * 0.022, h + r * 0.05, 'sand', 0, TAU, sides(r));
  shell(f, r, h + r * 0.05, FLAT * 0.82, 18);
  const y = h + r * 0.26;
  f.shaft([r * 0.52, r * 0.5, r * 0.16], [0, y, 0], 'iron', { seg: 40 });
  f.round(10, () => f.at(r * 0.515, y + r * 0.095, 0, 0, () => porthole(f, r * 0.042)));
  f.turned(
    [
      [r * 0.5, y + r * 0.14],
      [r * 0.6, y + r * 0.19],
    ],
    [0, 0, 0],
    'sand',
    { seg: 44, plate: r * 0.2 },
  );
  shell(f, r * 0.6, y + r * 0.19);
  crown(f, r * 0.6, y + r * (0.21 + 0.6 * FLAT));
  f.round(8, () => {
    f.lamp(r * 0.68, y + r * 0.08, 0, r * 0.5, 0.7, 0);
    f.lamp(r * 1.12, h, 0, r * 0.5, 0.5, 0);
  });
}

/** A cupped antenna: a deep bowl with a feed on three struts, looking up along +y. */
export function cup(f: Forge, r: number) {
  f.turned(
    [
      [r * 0.1, 0],
      [r * 0.45, r * 0.08],
      [r * 0.78, r * 0.27],
      [r, r * 0.55],
      [r, r * 0.55],
      [r * 0.96, r * 0.57],
      [r * 0.75, r * 0.31],
      [r * 0.43, r * 0.12],
      [0.01, r * 0.05],
    ],
    [0, 0, 0],
    'sand',
    { seg: 20, plate: r * 0.35 },
  );
  f.hoop(r * 0.99, r * 0.03, r * 0.56, 'copper', 0, TAU, 32);
  f.round(3, () =>
    f.bar(new THREE.Vector3(r * 0.9, r * 0.5, 0), new THREE.Vector3(0, r, 0), r * 0.03, 'iron'),
  );
  f.shaft([r * 0.09, r * 0.06, r * 0.16], [0, r * 0.92, 0], 'neon', { seg: 8 });
  f.lamp(0, r * 0.8, 0, r * 1.2, 0.7, r * 0.6);
}

/** A mast of antennas: cups at two heights, crossbars, whips and a slow red-orange blink. */
export function antennaMast(f: Forge, h: number, r: number) {
  f.shaft([r * 0.5, r * 0.36, h * 0.08], [0, 0, 0], 'iron', { seg: 16 });
  f.shaft([r * 0.1, r * 0.06, h], [0, 0, 0], 'burnt', { seg: 8 });
  for (const [y, k, a] of [
    [0.62, 1, 0],
    [0.86, 0.62, 2.4],
  ])
    f.at(0, h * y, 0, a, () => {
      f.bar(new THREE.Vector3(), new THREE.Vector3(r * 0.4 * k, r * 0.1, 0), r * 0.07, 'iron');
      f.at(r * 0.4 * k, r * 0.1, 0, tilt(-1.05), () => cup(f, r * k));
    });
  for (const y of [0.7, 0.78, 0.94])
    f.at(0, h * y, 0, y * 9, () => f.box([r * 0.95, r * 0.045, r * 0.045], [0, 0, 0], 'sand'));
  for (const a of [0.8, 2.9, 5])
    f.at(0, 0, 0, a, () => f.cable([0, h * 0.55, 0], [r * 1.5, 0, 0], h * 0.02, r * 0.018));
  f.shaft([r * 0.03, r * 0.012, h * 0.34], [0, h, 0], 'iron', { seg: 5 });
  f.lamp(0, h * 1.34, 0, 5, 0.3, r * 0.55, 2.6);
}

/** Thin whips standing together, like reeds. */
export function whips(f: Forge, h: number) {
  f.box([h * 0.16, h * 0.08, h * 0.12], [0, 0, 0], 'iron');
  for (const [x, z, k] of [
    [0, 0, 1],
    [0.05, 0.03, 0.7],
    [-0.05, 0.02, 0.82],
    [0.02, -0.04, 0.5],
  ])
    f.shaft([h * 0.008, h * 0.003, h * k], [x * h, h * 0.07, z * h], 'sand', { seg: 5 });
}

/** A ribbed tube over the ground through some places, wide enough to walk in. */
export function walkway(f: Forge, pts: [number, number][], r: number) {
  const line = pts.map(([x, z]): [number, number, number] => [x, r * 0.55, z]);
  f.pipe(line, r, 'copper', 14);
  const path = new THREE.CatmullRomCurve3(
    line.map((q) => new THREE.Vector3(...q)),
    false,
    'centripetal',
  );
  const n = Math.max(2, Math.round(path.getLength() / (r * 2.4)));
  for (let i = 0; i <= n; i++) {
    const p = path.getPointAt(i / n);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      path.getTangentAt(i / n),
    );
    f.at(p.x, p.y, p.z, q, () => f.hoop(r * 1.04, r * 0.09, 0, 'sand', 0, TAU, 12));
  }
}

/** Three pipes side by side through the same places, `gap` apart along z. */
export function pipeRun(f: Forge, pts: [number, number, number][], r: number, gap = r * 2.6) {
  for (const [k, paint] of [
    [-1, 'burnt'],
    [0, 'sand'],
    [1, 'copper'],
  ] as const)
    f.pipe(
      pts.map(([x, y, z]) => [x, y, z + k * gap]),
      r * (k ? 1 : 0.7),
      paint,
      8,
    );
}

/** A tower grown out of a flat dome: portholes up its shaft, a saucer part way, cups on top. */
export function domeTower(f: Forge, r: number, h: number) {
  portholeDome(f, r, 18);
  const t = r * 0.27;
  const foot = r * 0.55;
  // A flared root, so tower and dome are one body.
  f.turned(
    [
      [t * 2.1, foot],
      [t * 1.35, foot + r * 0.14],
      [t, foot + r * 0.36],
      [t * 0.86, h],
    ],
    [0, 0, 0],
    'copper',
    { seg: 32, plate: r * 0.16 },
  );
  for (let i = 0; i < 7; i++) {
    const y = foot + r * 0.5 + (i * (h - foot - r * 0.7)) / 7;
    const x = t * (1 - 0.14 * ((y - foot) / (h - foot)));
    for (const a of [0, Math.PI, HALF, -HALF])
      f.at(0, 0, 0, a, () => f.at(x, y, 0, 0, () => porthole(f, t * 0.17)));
  }
  const y = h * 0.66;
  f.at(0, y - r * 0.1, 0, 0, () => {
    f.turned(
      [
        [t * 0.9, -r * 0.16],
        [r * 0.5, 0],
        [r * 0.56, r * 0.05],
      ],
      [0, 0, 0],
      'burnt',
      { seg: 40, plate: r * 0.16 },
    );
    f.shaft([r * 0.53, r * 0.53, r * 0.05], [0, r * 0.05, 0], 'iron', { seg: 40 });
    f.hoop(r * 0.54, r * 0.011, r * 0.075, 'neon', 0, TAU, 56);
    f.hoop(r * 0.555, r * 0.018, r * 0.105, 'sand', 0, TAU, 48);
    f.turned(Forge.curve(r * 0.56, 0.34, 0, 1.1, 8), [0, r * 0.105, 0], 'copper', {
      seg: 44,
      plate: r * 0.14,
    });
    f.round(6, () => f.lamp(r * 0.66, r * 0.07, 0, r * 0.7, 0.6, 0));
  });
  f.shaft([t * 1.3, t * 1.15, r * 0.09], [0, h, 0], 'sand');
  f.shaft([t * 1.05, t * 1.05, r * 0.05], [0, h + r * 0.09, 0], 'window');
  f.turned(Forge.curve(t * 1.2, 0.5, 0, HALF, 8), [0, h + r * 0.14, 0], 'copper');
  f.at(0, h + r * 0.24, 0, 0.6, () => antennaMast(f, r * 0.75, r * 0.26));
  f.lamp(0, h + r * 0.12, 0, r * 0.9, 0.9, r * 0.8);
}

/** Flat domes grown into each other: one big, lobes round it, tubes and an antenna between. */
export function domeCluster(f: Forge, r: number) {
  bandDome(f, r);
  for (const [a, k, d] of [
    [0.5, 0.52, 1.24],
    [1.55, 0.36, 1.2],
    [2.7, 0.6, 1.34],
    [4.4, 0.44, 1.22],
  ]) {
    f.at(Math.cos(a) * r * d, 0, -Math.sin(a) * r * d, a, () =>
      k > 0.5 ? portholeDome(f, r * k, 12) : bandDome(f, r * k),
    );
  }
  f.at(Math.cos(3.6) * r * 1.4, 0, -Math.sin(3.6) * r * 1.4, 0.4, () =>
    antennaMast(f, r * 1.25, r * 0.3),
  );
  f.at(Math.cos(2.1) * r * 1.28, 0, -Math.sin(2.1) * r * 1.28, 0, () => whips(f, r * 0.9));
  f.cable([Math.cos(3.6) * r * 1.4, r * 0.9, -Math.sin(3.6) * r * 1.4], [0, r * 0.66, 0], r * 0.12);
}
