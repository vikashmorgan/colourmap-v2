/**
 * What a robot has where ears would be (docs/specs/drive-robot-heads.md). Asked 2026-12-26: "bigger
 * like headphones, on the sides … not the part above necessarily, but the two on the sides, the ears.
 * You can make cool elements with that."
 *
 * An ear is built looking out along +z with up along +y. The two sides are mirrored by `b`: x times b
 * is toward the back of the head.
 */

import * as THREE from 'three';
import { V } from '@/components/dali/solids';
import { mesh } from '@/components/pirates/paint';
import {
  aerial,
  bar,
  bead,
  bolts,
  cog,
  hang,
  lamp,
  lens,
  loft,
  pierced,
  pipe,
  ring,
  type Site,
  slab,
  turned,
  turning,
} from './kit';

type Ear = (s: Site, g: THREE.Group, b: number) => void;

/** Studio cups: a fat leather cushion, a cap, and a fork that holds it. */
const cups: Ear = (s, g) => {
  const { p, t } = s;
  const [plate, trim, dark] = [p.worn(t.plate, t.painted), p.worn(t.trim), p.worn(t.dark)];
  const pad: [number, number][] = Array.from({ length: 13 }, (_, i) => {
    const a = -Math.PI / 2 + (i / 12) * Math.PI;
    return [0.046 + Math.cos(a) * 0.017, 0.01 + Math.sin(a) * 0.016];
  });
  turned(s, g, pad, p.pad(t.pad));
  turned(
    s,
    g,
    [
      [0.056, 0.02],
      [0.06, 0.024],
      [0.06, 0.04],
      [0.054, 0.047],
      [0.046, 0.047],
      [0.043, 0.041],
      [0.02, 0.037],
      [0.018, 0.041],
      [0, 0.042],
    ],
    plate,
  );
  ring(s, g, 0.0605, 0.0022, 0.032, trim);
  ring(s, g, 0.031, 0.0018, 0.04, lamp(s, 1.6));
  bar(s, g, 0.011, 0.036, 0.05, trim);
  bolts(s, g, 3, 0.051, 0.048, 0.0028, dark);
  // The fork: over the top, a pivot at each end.
  const fork = ring(s, g, 0.069, 0.0045, 0.032, dark, Math.PI);
  fork.scale.z = 1.5;
  for (const x of [-1, 1]) {
    const o = hang(g, V(x * 0.058, 0, 0.032), V(x, 0, 0));
    bar(s, o, 0.008, 0, 0.017, trim, 20);
  }
  const post = hang(g, V(0, 0.066, 0.032), V(0, 1, -0.35));
  bar(s, post, 0.0065, 0, 0.034, trim, 16);
};

/** A jet engine's mouth, its blades turning. */
const turbine: Ear = (s, g) => {
  const { p, t } = s;
  turned(
    s,
    g,
    [
      [0.044, -0.01],
      [0.062, 0.004],
      [0.067, 0.03],
      [0.064, 0.046],
      [0.058, 0.05],
      [0.055, 0.044],
      [0.053, 0.006],
      [0, 0.004],
    ],
    p.worn(t.plate, t.painted),
  );
  ring(s, g, 0.0665, 0.002, 0.026, p.worn(t.trim));
  ring(s, g, 0.034, 0.003, 0.008, lamp(s, 1.8));
  const fan = turning(hang(g, V(0, 0, 0.022)), 5);
  const blade = p.worn(t.trim, false, 0.24);
  const n = 13;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const at = (r: number, k: number) => {
      const w = a + k * (0.25 - r * 1.2) + r * 2.2;
      return V(Math.cos(w) * r, Math.sin(w) * r, -k * (0.004 + r * 0.13));
    };
    loft(
      [-1, -0.3, 0.3, 1].map((k) =>
        Array.from({ length: 6 }, (_, j) => at(0.012 + (j / 5) * 0.039, k)),
      ),
      blade,
      fan,
    );
  }
  turned(
    s,
    fan,
    [
      [0.016, -0.01],
      [0.016, 0.004],
      [0.011, 0.016],
      [0.004, 0.024],
      [0, 0.025],
    ],
    p.worn(t.second, t.painted),
    28,
  );
};

/** A loudspeaker: rubber edge, paper cone, a dome in the middle. */
const speaker: Ear = (s, g) => {
  const { p, t } = s;
  turned(
    s,
    g,
    [
      [0.05, -0.012],
      [0.05, 0.012],
      [0.068, 0.02],
      [0.068, 0.034],
      [0.064, 0.038],
      [0.056, 0.038],
      [0.055, 0.03],
    ],
    p.worn(t.plate, t.painted),
  );
  ring(s, g, 0.0505, 0.0062, 0.032, p.pad(t.pad));
  turned(
    s,
    g,
    [
      [0.046, 0.032],
      [0.034, 0.02],
      [0.019, 0.008],
    ],
    p.pad(t.second),
  );
  for (const r of [0.027, 0.034, 0.041])
    ring(s, g, r, 0.0009, 0.0075 + (r - 0.019) * 0.9, p.worn(t.dark));
  const cap = mesh(
    new THREE.SphereGeometry(0.022, p.n(32), p.n(10), 0, Math.PI * 2, 0, 1.1),
    p.worn(t.trim, false, 0.22),
    g,
  );
  cap.rotation.x = Math.PI / 2;
  cap.position.z = -0.001;
  bolts(s, g, 8, 0.0605, 0.04, 0.0032, p.worn(t.trim));
};

/** A listening dish on a ball joint, wider than the head is deep. */
const dish: Ear = (s, g, b) => {
  const { p, t } = s;
  bar(s, g, 0.026, -0.02, 0.01, p.worn(t.dark));
  bead(s, g, 0.017, V(0, 0, 0.014), p.worn(t.trim));
  const o = hang(g, V(0, 0.004, 0.02), V(-b * 0.4, 0.22, 1));
  const R = 0.088;
  const bowl = (r: number, z: number): [number, number] => [r * R, z + r * r * 0.034];
  const rs = [0.12, 0.3, 0.5, 0.7, 0.85, 1];
  turned(
    s,
    o,
    [
      ...rs.map((r) => bowl(r, 0)),
      bowl(1.02, 0.003),
      ...rs
        .slice()
        .reverse()
        .map((r) => bowl(r, 0.0035)),
      [0, 0.004],
    ],
    p.worn(t.plate, t.painted),
    60,
  );
  ring(s, o, R * 1.01, 0.0028, 0.036, p.worn(t.trim));
  for (const r of [0.45, 0.72]) ring(s, o, R * r, 0.0009, 0.0042 + r * r * 0.034, p.worn(t.dark));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    pipe(
      s,
      o,
      [
        V(Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78, 0.022),
        V(Math.cos(a) * 0.004, Math.sin(a) * 0.004, 0.072),
      ],
      0.0017,
      p.worn(t.dark),
    );
  }
  turned(
    s,
    o,
    [
      [0.004, 0.058],
      [0.0085, 0.064],
      [0.0085, 0.076],
      [0.004, 0.08],
      [0, 0.08],
    ],
    p.worn(t.trim),
    20,
  );
  bead(s, o, 0.0042, V(0, 0, 0.081), lamp(s));
};

/** Bare clockwork: a big wheel and the small one that drives it. */
const gears: Ear = (s, g, b) => {
  const { p, t } = s;
  turned(
    s,
    g,
    [
      [0.05, -0.012],
      [0.05, 0.008],
      [0.045, 0.012],
      [0, 0.012],
    ],
    p.worn(t.dark),
  );
  const big = turning(hang(g, V(0, 0, 0.02)), 0.6);
  cog(s, big, 0.06, 26, 0.009, p.worn(t.trim, false, 0.24), 5);
  const back = turning(hang(g, V(0, 0, 0.012)), -0.9);
  cog(s, back, 0.036, 16, 0.005, p.worn(t.second, t.painted), 4);
  const at = V(b * 0.058, 0.055, 0.02);
  const small = turning(hang(g, at), -0.6 * (26 / 9));
  cog(s, small, 0.0205, 9, 0.012, p.worn(t.plate), 3);
  bar(s, g, 0.007, 0, 0.042, p.worn(t.plate), 20);
  const axle = hang(g, V(at.x, at.y, 0));
  bar(s, axle, 0.0048, -0.02, 0.04, p.worn(t.dark), 16);
  // The arm the small one hangs from.
  pipe(s, g, [V(0, 0, 0.004), V(at.x, at.y, 0.004)], 0.007, p.worn(t.dark));
  turned(
    s,
    g,
    [
      [0.0125, 0.034],
      [0.0125, 0.04],
      [0.009, 0.043],
      [0, 0.043],
    ],
    p.worn(t.dark),
    24,
  );
  bead(s, g, 0.0045, V(0, 0, 0.044), lamp(s));
};

/** Tape reels: everything it ever heard is on them. */
const reel: Ear = (s, g) => {
  const { p, t } = s;
  bar(s, g, 0.034, -0.014, 0.008, p.worn(t.dark));
  const o = turning(hang(g, V(0, 0, 0.012)), 0.9);
  const holes = [0, 1, 2].map((i): [number, number, number] => {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    return [Math.cos(a) * 0.038, Math.sin(a) * 0.038, 0.0185];
  });
  const side = p.worn(t.plate, t.painted);
  pierced(s, o, 0.069, holes, 0.0022, side);
  hang(o, V(0, 0, 0.02)).add(pierced(s, o, 0.069, holes, 0.0022, side));
  bar(s, o, 0.0455, 0.003, 0.0195, p.pad('#2a1510'));
  for (const r of [0.0705])
    for (const z of [0.0012, 0.0212]) ring(s, o, r, 0.0018, z, p.worn(t.trim));
  turned(
    s,
    o,
    [
      [0.014, 0.02],
      [0.014, 0.03],
      [0.011, 0.033],
      [0, 0.033],
    ],
    p.worn(t.trim),
    28,
  );
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5 + Math.PI / 3;
    const k = mesh(new THREE.BoxGeometry(0.012, 0.0036, 0.008), p.worn(t.dark), o);
    k.position.set(Math.cos(a) * 0.0145, Math.sin(a) * 0.0145, 0.028);
    k.rotation.z = a;
  }
};

/** A power line's insulator, bells of glazed clay on a copper coil. */
const insulator: Ear = (s, g) => {
  const { p, t } = s;
  bar(s, g, 0.045, -0.014, 0.004, p.worn(t.dark));
  for (let i = 0; i < 5; i++)
    ring(s, g, 0.036, 0.0036, 0.008 + i * 0.0062, p.worn('#a9632f', false, 0.25));
  bar(s, g, 0.034, 0, 0.036, p.worn(t.dark));
  const clay = p.metal(t.painted ? t.second : '#5a2b20', 0.05, 0.16);
  [0.057, 0.049, 0.04].forEach((r, i) => {
    const z = 0.04 + i * 0.019;
    turned(
      s,
      g,
      [
        [r * 0.45, z - 0.004],
        [r * 0.9, z - 0.003],
        [r, z + 0.002],
        [r * 0.97, z + 0.007],
        [r * 0.7, z + 0.012],
        [r * 0.42, z + 0.016],
      ],
      clay,
    );
  });
  turned(
    s,
    g,
    [
      [0.016, 0.092],
      [0.016, 0.1],
      [0.008, 0.104],
      [0.006, 0.112],
    ],
    p.worn(t.trim),
    24,
  );
  bead(s, g, 0.0095, V(0, 0, 0.116), p.worn(t.trim, false, 0.15));
  ring(s, g, 0.0165, 0.0016, 0.096, lamp(s));
};

/** The horn of an old gramophone, curling up and back. */
const horn: Ear = (s, g, b) => {
  const { p, t } = s;
  bar(s, g, 0.032, -0.014, 0.006, p.worn(t.dark));
  ring(s, g, 0.0325, 0.0024, 0.004, p.worn(t.trim));
  const way = new THREE.CatmullRomCurve3([
    V(0, 0, 0),
    V(0, -0.002, 0.026),
    V(b * 0.012, 0.008, 0.05),
    V(b * 0.034, 0.036, 0.062),
    V(b * 0.05, 0.076, 0.075),
  ]);
  const [N, M] = p.fine ? [30, 72] : [14, 40];
  const out: THREE.Vector3[][] = [];
  const edge: THREE.Vector3[] = [];
  const side = V(0, 0, 0);
  const up = V(0, 0, 0);
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const c = way.getPointAt(u);
    const d = way.getTangentAt(u);
    side.crossVectors(V(b, 0, 0.35).normalize(), d).normalize();
    up.crossVectors(d, side).normalize();
    const line = Array.from({ length: M + 1 }, (_, j) => {
      const a = (j / M) * Math.PI * 2;
      const flute = 1 + 0.075 * u ** 3 * Math.abs(Math.cos(a * 4.5));
      const r = (0.012 + 0.012 * u + 0.05 * u ** 4.5) * flute;
      return c
        .clone()
        .addScaledVector(side, Math.cos(a) * r)
        .addScaledVector(up, Math.sin(a) * r);
    });
    out.push(line);
    if (i === N) edge.push(...line.slice(0, -1));
  }
  loft(out, p.worn(t.plate, t.painted), g);
  pipe(
    s,
    g,
    edge.filter((_, j) => j % 2 === 0),
    0.0018,
    p.worn(t.trim),
    true,
  );
  const mouth = hang(g, way.getPointAt(0.86), way.getTangentAt(0.86));
  bar(s, mouth, 0.026, -0.004, 0, p.metal('#0d0907', 0.3, 0.7));
  bead(s, mouth, 0.007, V(0, 0, 0.002), lamp(s));
};

/** Cooling plates on one bar, hot between them. */
const sink: Ear = (s, g) => {
  const { p, t } = s;
  bar(s, g, 0.04, -0.014, 0.004, p.worn(t.dark));
  bar(s, g, 0.03, 0, 0.06, lamp(s, 0.9));
  bar(s, g, 0.0305, 0.056, 0.064, p.worn(t.dark));
  [0.06, 0.066, 0.066, 0.062, 0.056, 0.048].forEach((r, i) => {
    const o = hang(g, V(0, 0, 0.006 + i * 0.0105));
    turned(
      s,
      o,
      [
        [0.026, 0],
        [r - 0.001, 0],
        [r, 0.0012],
        [r, 0.0036],
        [r - 0.001, 0.0048],
        [0.026, 0.0048],
      ],
      p.worn(i % 2 ? t.trim : t.plate, i % 2 === 0 && t.painted),
    );
  });
  turned(
    s,
    g,
    [
      [0.024, 0.062],
      [0.024, 0.07],
      [0.02, 0.074],
      [0, 0.074],
    ],
    p.worn(t.trim),
    6,
  );
};

/** The drum of a revolver, six chambers. */
const drum: Ear = (s, g) => {
  const { p, t } = s;
  bar(s, g, 0.05, -0.014, 0.006, p.worn(t.dark));
  const o = turning(hang(g, V(0, 0, 0.008)), 0.35);
  const R = 0.057;
  const shape = new THREE.Shape();
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const r = R - 0.0075 * Math.max(0, Math.cos(a * 6)) ** 5;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const at = Array.from({ length: 6 }, (_, i): [number, number] => {
    const a = ((i + 0.5) / 6) * Math.PI * 2;
    return [Math.cos(a) * 0.036, Math.sin(a) * 0.036];
  });
  for (const [x, y] of at)
    shape.holes.push(new THREE.Path().absarc(x, y, 0.0128, 0, Math.PI * 2, true));
  slab(s, o, shape, 0.05, p.worn(t.plate, t.painted), 0.0022);
  bar(s, o, 0.05, 0.004, 0.02, p.metal('#0d0907', 0.4, 0.5));
  at.forEach(([x, y], i) => {
    const c = hang(o, V(x, y, 0));
    ring(s, c, 0.0128, 0.0016, 0.052, p.worn(t.trim));
    // One chamber is loaded with light.
    if (i % 3 === 0) bar(s, c, 0.0095, 0.02, 0.036, lamp(s, 1.6), 20);
  });
  turned(
    s,
    o,
    [
      [0.013, 0.05],
      [0.013, 0.06],
      [0.009, 0.066],
      [0, 0.066],
    ],
    p.worn(t.trim),
    24,
  );
};

/** Three long plates laid back from a round hinge, like feathers. */
const wings: Ear = (s, g, b) => {
  const { p, t } = s;
  turned(
    s,
    g,
    [
      [0.036, -0.012],
      [0.043, 0.004],
      [0.043, 0.026],
      [0.037, 0.032],
      [0.024, 0.032],
      [0.022, 0.028],
      [0, 0.028],
    ],
    p.worn(t.second, t.painted),
  );
  [
    [0.2, 0.165, 0.024, t.plate, t.painted],
    [0.62, 0.145, 0.018, t.trim, false],
    [1.04, 0.115, 0.012, t.plate, t.painted],
  ].forEach(([lean, long, z, c, paint], i) => {
    const [L, W] = [long as number, 0.021 - i * 0.002];
    const q = new THREE.Shape();
    q.moveTo(-0.004, -W);
    q.quadraticCurveTo(L * 0.6, -W * 1.05, L, W * 0.7);
    q.quadraticCurveTo(L * 0.5, W * 0.95, -0.004, W * 0.9);
    q.closePath();
    const o = hang(g, V(0, 0, z as number));
    o.rotation.set(
      0,
      b * -0.1,
      b > 0 ? 1.15 - (lean as number) : Math.PI - 1.15 + (lean as number),
    );
    const k = new THREE.Group();
    k.scale.y = b > 0 ? 1 : -1;
    k.position.x = 0.02;
    o.add(k);
    const f = slab(s, k, q, 0.0034, p.worn(c as string, paint as boolean), 0.0014);
    // Its shape is turned over on one side: turned over once more, it faces out again.
    if (b < 0) flip(f.geometry);
  });
  bar(s, g, 0.017, 0.026, 0.04, p.worn(t.trim), 6);
  ring(s, g, 0.03, 0.0017, 0.032, lamp(s));
};

/** A mesh whose group is mirrored would be inside out: its triangles are turned round. */
function flip(geo: THREE.BufferGeometry) {
  const at = geo.attributes;
  for (const k of Object.keys(at)) {
    const a = at[k] as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i += 3)
      for (let c = 0; c < a.itemSize; c++) {
        const v = a.getComponent(i + 1, c);
        a.setComponent(i + 1, c, a.getComponent(i + 2, c));
        a.setComponent(i + 2, c, v);
      }
  }
}

/** Seven rings inside each other, each on its own axis, like the great clocks of Mars. */
const orbit: Ear = (s, g) => {
  const { p, t } = s;
  bar(s, g, 0.03, -0.014, 0.004, p.worn(t.dark));
  bar(s, g, 0.008, 0, 0.034, p.worn(t.trim), 20);
  for (let i = 0; i < 7; i++) {
    const r = 0.02 + i * 0.0088;
    const o = hang(g, V(0, 0, 0.034));
    o.rotation.set(0.34 * Math.sin(i * 1.3), 0.34 * Math.cos(i * 1.7), 0);
    const w = turning(hang(o, V(0, 0, 0)), 0.9 / (1 + i * 0.6));
    ring(s, w, r, i % 3 === 0 ? 0.0028 : 0.0017, 0, p.worn(i % 2 ? t.trim : t.plate, false, 0.25));
    const a = i * 2.1;
    bead(
      s,
      w,
      0.0046,
      V(Math.cos(a) * r, Math.sin(a) * r, 0),
      i % 3 === 1 ? lamp(s) : p.worn(t.dark),
    );
  }
  bead(s, g, 0.0125, V(0, 0, 0.034), lamp(s, 1.7));
};

/** Three exhaust pipes out of one block, swept up and back. */
const exhaust: Ear = (s, g, b) => {
  const { p, t } = s;
  turned(
    s,
    g,
    [
      [0.05, -0.014],
      [0.05, 0.014],
      [0.044, 0.02],
      [0, 0.02],
    ],
    p.worn(t.plate, t.painted),
  );
  bolts(s, g, 6, 0.04, 0.022, 0.0036, p.worn(t.trim));
  for (let i = 0; i < 3; i++) {
    const y = 0.022 - i * 0.022;
    const L = 0.15 - i * 0.024;
    const line = [
      V(-b * 0.012, y, 0.01),
      V(-b * 0.012, y, 0.03),
      V(b * 0.004, y + 0.004, 0.043),
      V(b * 0.045, y + 0.028, 0.045),
      V(b * L, y + 0.028 + (L - 0.045) * 0.62, 0.045),
    ];
    pipe(s, g, line, 0.0088, p.worn(t.trim, false, 0.28));
    const o = hang(g, line[4], line[4].clone().sub(line[3]));
    turned(
      s,
      o,
      [
        [0.0088, -0.03],
        [0.0118, -0.026],
        [0.013, 0.004],
        [0.0105, 0.004],
        [0.0095, -0.02],
        [0, -0.02],
      ],
      p.worn(t.dark),
      24,
    );
    bar(s, o, 0.008, -0.022, -0.016, lamp(s, 1.3), 16);
  }
};

/** A camera's shutter half closed over black glass. */
const iris: Ear = (s, g) => {
  const { p, t } = s;
  turned(
    s,
    g,
    [
      [0.05, -0.012],
      [0.064, 0.002],
      [0.064, 0.03],
      [0.06, 0.036],
      [0.053, 0.036],
      [0.052, 0.022],
    ],
    p.worn(t.plate, t.painted),
  );
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const k = mesh(new THREE.BoxGeometry(0.004, 0.0045, 0.018), p.worn(t.dark), g);
    k.position.set(Math.cos(a) * 0.0645, Math.sin(a) * 0.0645, 0.014);
    k.rotation.z = a;
  }
  const n = 8;
  for (let i = 0; i < n; i++) {
    const o = hang(g, V(0, 0, 0.02));
    o.rotation.z = (i / n) * Math.PI * 2;
    const q = new THREE.Shape();
    q.moveTo(0.022, -0.011);
    q.absarc(0, 0, 0.052, -0.5, 0.85, false);
    q.quadraticCurveTo(0.026, 0.022, 0.022, -0.011);
    const f = slab(s, o, q, 0.0012, p.worn(i % 2 ? t.trim : t.second, false, 0.3), 0.0005);
    f.rotation.set(0.09, 0, 0);
  }
  bar(s, g, 0.05, 0.004, 0.0145, p.metal('#0d0907', 0.4, 0.5));
  lens(s, g, V(0, 0, 0.026), 0.0165, true, 0.5);
};

/* Asked 2026-12-27: "something more like with antennas and more like rounded on the outside." */

/** A straight antenna up from an ear's upper edge, laid back by `lean` (radians). */
function whip(s: Site, g: THREE.Object3D, b: number, long: number, lean: number, k = 1, x = 0) {
  const from = V(b * x, 0.046, 0.016);
  const to = from.clone().add(V(b * Math.sin(lean) * long, Math.cos(lean) * long, 0.012));
  aerial(s, g, from, to, k * 1.35, true);
}
/** The line of a cap that bulges out: from its edge `r` to its middle, `deep` out from `z`. */
const bulge = (r: number, deep: number, z: number): [number, number][] =>
  Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * (Math.PI / 2);
    return [r * Math.cos(a) ** 0.8, z + deep * Math.sin(a)];
  });
/** What a rounded ear sits on: a rubber ring, and a thin metal one. */
function seat(s: Site, g: THREE.Object3D, r: number) {
  bar(s, g, r * 0.86, -0.02, 0.004, s.p.pad(s.t.pad));
  ring(s, g, r * 0.97, 0.0042, 0.004, s.p.worn(s.t.trim));
}

/** One smooth painted cap, one antenna. */
const dome: Ear = (s, g, b) => {
  seat(s, g, 0.058);
  turned(s, g, bulge(0.058, 0.036, 0.004), s.p.worn(s.t.second, s.t.painted));
  whip(s, g, b, 0.17, 0.42);
};

/** A cap in steps like a beehive, a brass button in the middle, a long antenna and a short one. */
const shell: Ear = (s, g, b) => {
  const { p, t } = s;
  seat(s, g, 0.06);
  [0.06, 0.048, 0.034].forEach((r, i) => {
    const o = hang(g, V(0, 0, i * 0.0125));
    turned(
      s,
      o,
      [[r, 0], ...bulge(r, 0.017, 0.004)],
      p.worn(i % 2 ? t.plate : t.second, t.painted),
    );
  });
  turned(s, g, bulge(0.0135, 0.01, 0.041), p.worn(t.trim, false, 0.22), 28);
  whip(s, g, b, 0.19, 0.5);
  whip(s, g, b, 0.095, 0.5, 0.8, 0.02);
};

/** A tall pebble with a small black glass set in it. */
const pebble: Ear = (s, g, b) => {
  const { p, t } = s;
  const o = hang(g, V(0, 0, 0));
  o.scale.set(0.86, 1.2, 1);
  seat(s, o, 0.054);
  turned(s, o, bulge(0.054, 0.033, 0.004), p.worn(t.second, t.painted));
  lens(s, g, V(0, 0, 0.034), 0.0145, false, 0.8);
  const w = hang(g, V(0, 0.012, 0));
  whip(s, w, b, 0.16, 0.36);
};

/** A fat round cushion of metal with a dished middle: headphones, with two antennas side by side. */
const cushion: Ear = (s, g, b) => {
  const { p, t } = s;
  seat(s, g, 0.056);
  const line: [number, number][] = Array.from({ length: 15 }, (_, i) => {
    const a = -0.5 + (i / 14) * 3.3;
    return [0.041 + 0.02 * Math.cos(a), 0.019 + 0.019 * Math.sin(a)];
  });
  turned(s, g, [...line, [0, 0.013]], p.worn(t.second, t.painted));
  turned(s, g, bulge(0.0185, 0.012, 0.014), p.worn(t.trim, false, 0.22), 32);
  whip(s, g, b, 0.17, 0.3, 0.9, -0.012);
  whip(s, g, b, 0.17, 0.3, 0.9, 0.012);
};

export const EARS = {
  cups,
  turbine,
  speaker,
  dish,
  gears,
  reel,
  insulator,
  horn,
  sink,
  drum,
  wings,
  orbit,
  exhaust,
  iris,
  dome,
  shell,
  pebble,
  cushion,
};
export type EarKind = keyof typeof EARS;
export const EAR_KINDS = Object.keys(EARS) as EarKind[];
