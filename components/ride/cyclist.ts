/**
 * The one who rides the petit vélo (docs/specs/drive-velo.md). Asked 2026-12-25: "a character with
 * like little sunglasses … like kid sunglasses … a funny character … with little flower shirts …
 * colored sunglasses … like a human with little shorts and a backpack".
 *
 * A round-bellied holiday-maker on thin bare legs. Metres; +z is the way he faces, +x his left.
 */

import * as THREE from 'three';
import { limb, type P, v3, Weld } from './parts';

const SKIN = '#e0a07c';
const HAIR = '#a8481c';
const THIGH = 0.5;
const SHIN = 0.5;
const ARM = 0.36;
/** From his hips up to the shoulders and to the middle of the head. */
const SHOULDER = 0.56;
const HEAD = 0.93;

/** The shirt's cloth: big flowers and leaves on blue-green, one tile of it (rgba). */
export function flowers(n = 256): Uint8Array {
  const data = new Uint8Array(n * n * 4);
  const [cloth, cream, coral, sun, leaf] = [
    '#127a80',
    '#fbe6c4',
    '#f0603c',
    '#f6b23c',
    '#0b4d4a',
  ].map((c) => {
    const h = Number.parseInt(c.slice(1), 16);
    return [h >> 16, (h >> 8) & 255, h & 255];
  });
  // Where each lies on the tile, how big, how it is turned, and its petals.
  const all = [
    { x: 0.24, y: 0.26, r: 0.21, a: 0.3, c: cream },
    { x: 0.74, y: 0.2, r: 0.17, a: 1.1, c: coral },
    { x: 0.5, y: 0.63, r: 0.2, a: 0.7, c: coral },
    { x: 0.96, y: 0.68, r: 0.19, a: 0.1, c: cream },
    { x: 0.2, y: 0.88, r: 0.13, a: 0.9, c: sun },
  ];
  const near = (d: number) => d - Math.round(d);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [u, w] = [(i + 0.5) / n, (j + 0.5) / n];
      let c = cloth;
      for (const f of all) {
        const [dx, dy] = [near(u - f.x), near(w - f.y)];
        const d = Math.hypot(dx, dy) / f.r;
        const a = Math.atan2(dy, dx) + f.a;
        // Three pointed leaves behind five round petals.
        if (d < 1.35 && d < 1.38 * Math.abs(Math.cos(a * 1.5 + 0.5)) ** 0.6 * 0.98 && c === cloth)
          c = leaf;
        const petal = 0.52 + 0.46 * Math.abs(Math.cos(a * 2.5)) ** 0.55;
        if (d < petal) c = f.c;
        if (d < petal && d > 0.25 && Math.abs(Math.sin(a * 2.5 + Math.PI / 2)) < 0.07)
          c = f.c === cream ? coral : cream;
        if (d < 0.2) c = f.c === sun ? coral : sun;
      }
      data.set([...c, 255], (j * n + i) * 4);
    }
  return data;
}

function shirtCloth(): THREE.MeshStandardMaterial {
  const n = 256;
  const map = new THREE.DataTexture(flowers(n), n, n, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide });
}

/** A tube standing on y 0, wide as `outline` says at each height, `shift` pushing it forward. */
function sleeve(
  outline: [number, number][],
  o: { deep?: number; shift?: (y: number) => number; tiles?: P } = {},
): THREE.BufferGeometry {
  const line = new THREE.SplineCurve(outline.map(([r, y]) => new THREE.Vector2(r, y)));
  const g = new THREE.LatheGeometry(line.getPoints(outline.length * 6), 44);
  const at = g.attributes.position;
  const uv = g.attributes.uv;
  const [across, up] = o.tiles ?? [1, 1];
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i);
    at.setZ(i, at.getZ(i) * (o.deep ?? 1) + (o.shift?.(y) ?? 0));
    uv.setXY(i, uv.getX(i) * across, y * up);
  }
  g.computeVertexNormals();
  // The two sides of the seam share a normal, so it does not show.
  const n = g.attributes.normal;
  const rows = at.count / 45;
  for (let k = 0; k < rows; k++) {
    const [a, b] = [k, 44 * rows + k];
    const m = v3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, m.x, m.y, m.z);
    n.setXYZ(b, m.x, m.y, m.z);
  }
  return g;
}

function headOf(env: THREE.Texture | null, skin: THREE.Material): THREE.Group {
  const w = new Weld();
  const plain = (color: string, roughness = 0.6) =>
    new THREE.MeshStandardMaterial({ color, roughness });
  const pink = plain('#e8805f');
  const hair = plain(HAIR, 0.75);
  const white = plain('#fbf3e4', 0.35);
  const dark = plain('#3a1712', 0.5);
  // A long egg of a head, wide at the cheeks.
  const skull = new THREE.SphereGeometry(1, 48, 36);
  const at = skull.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const cheek = 1 + 0.16 * Math.exp(-(((y + 0.35) / 0.35) ** 2));
    const chin = z > 0 ? 0.03 * Math.exp(-(((y + 0.85) / 0.2) ** 2)) : 0;
    at.setXYZ(i, x * 0.178 * cheek, y * 0.235, z * 0.19 * cheek + chin);
  }
  skull.computeVertexNormals();
  w.add(skin, skull);
  w.add(skin, new THREE.CylinderGeometry(0.07, 0.085, 0.24, 24), [0, -0.27, -0.015]);
  for (const s of [-1, 1]) {
    w.ball(skin, [s * 0.192, -0.02, -0.01], 0.055, [0.45, 1.1, 0.8]);
    w.ball(pink, [s * 0.196, -0.02, 0.0], 0.03, [0.5, 1.1, 0.8]);
    w.ball(pink, [s * 0.118, -0.075, 0.151], 0.043, [1, 0.85, 0.35]);
    // His brows, up high: he cannot believe his luck.
    w.tube(
      hair,
      [
        [s * 0.035, 0.125, 0.178],
        [s * 0.08, 0.152, 0.162],
        [s * 0.125, 0.13, 0.133],
      ],
      0.012,
    );
  }
  // A big round nose, for the little glasses to sit on.
  w.ball(skin, [0, -0.045, 0.212], 0.052, [0.95, 0.9, 1]);
  w.ball(skin, [0, 0.0, 0.185], 0.028, [0.9, 1.5, 0.9]);
  // A grin with a gap in the teeth.
  const grin = (u: number, y: number, out: number): P => {
    const a = (u - 0.5) * 1.35;
    return [Math.sin(a) * 0.17, y + 0.05 * (2 * u - 1) ** 2, Math.cos(a) * 0.198 + out - 0.007];
  };
  const mouth = new THREE.BufferGeometry();
  const teeth = new THREE.BufferGeometry();
  const strip = (g: THREE.BufferGeometry, low: number, out: number, from: number, to: number) => {
    const pos: number[] = [];
    const n = 24;
    for (let i = 0; i < n; i++) {
      const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
      const drop = (u: number) => low * Math.sin(Math.PI * u) ** 0.6;
      const [p, q] = [grin(a, -0.122, out), grin(b, -0.122, out)];
      const [r, s] = [
        grin(a, -0.122 - drop(a), out - drop(a) * 0.12),
        grin(b, -0.122 - drop(b), out - drop(b) * 0.12),
      ];
      pos.push(...p, ...r, ...q, ...q, ...r, ...s);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2),
    );
    g.computeVertexNormals();
    return g;
  };
  w.add(dark, strip(mouth, 0.072, 0.006, 0, 1));
  w.add(white, strip(teeth, 0.028, 0.0085, 0.05, 0.47));
  w.add(white, strip(new THREE.BufferGeometry(), 0.028, 0.0085, 0.53, 0.95));
  w.tube(
    skin,
    Array.from({ length: 12 }, (_, i) => {
      const u = i / 11;
      const [x, y, z] = grin(u, -0.122 - 0.078 * Math.sin(Math.PI * u) ** 0.6, 0);
      return [x, y, z] as P;
    }),
    0.009,
  );
  // Curls, thick on top and round the back, that no hat would go over.
  let seed = 4711;
  const some = (a: number, b: number) => {
    seed = (seed * 16807) % 2147483647;
    return a + ((b - a) * seed) / 2147483647;
  };
  for (let i = 0; i < 120; i++) {
    const y = 1 - (i / 119) * 1.35;
    const a = i * 2.39996;
    const flat = Math.sqrt(Math.max(0, 1 - y * y));
    const d = v3(Math.sin(a) * flat, y, Math.cos(a) * flat);
    // The hairline: high in front, over the ears, down to the nape.
    const line = d.z > 0.35 ? 0.68 : d.z > -0.1 ? 0.3 : -0.3;
    if (d.y < line) continue;
    const r = some(0.026, 0.044);
    const curl = new THREE.TorusGeometry(r, r * 0.62, 8, 14);
    w.add(
      hair,
      curl,
      [d.x * 0.186, d.y * 0.245 + 0.012, d.z * 0.198 - 0.008],
      [some(0, 6), some(0, 6), 0],
    );
  }
  // Kid's sunglasses: round, bright, and far too small for him.
  const frame = new THREE.MeshPhysicalMaterial({
    color: '#ff3f86',
    roughness: 0.22,
    clearcoat: 1,
    envMap: env,
  });
  const lens = new THREE.MeshPhysicalMaterial({
    color: '#ff9a1f',
    emissive: '#d24a10',
    emissiveIntensity: 0.35,
    metalness: 0.55,
    roughness: 0.08,
    clearcoat: 1,
    envMap: env,
    envMapIntensity: 1.8,
  });
  for (const s of [-1, 1]) {
    const turn: P = [-0.06, s * 0.2, 0];
    w.add(frame, new THREE.TorusGeometry(0.05, 0.0125, 14, 44), [s * 0.063, 0.045, 0.205], turn);
    const glass = new THREE.SphereGeometry(0.05, 30, 16);
    glass.scale(1, 1, 0.24);
    w.add(lens, glass, [s * 0.063, 0.045, 0.203], turn);
    w.tube(
      frame,
      [
        [s * 0.112, 0.055, 0.19],
        [s * 0.165, 0.05, 0.12],
        [s * 0.198, 0.035, 0.0],
      ],
      0.0085,
    );
  }
  w.tube(
    frame,
    [
      [-0.02, 0.052, 0.214],
      [0, 0.064, 0.222],
      [0.02, 0.052, 0.214],
    ],
    0.01,
  );
  return w.group();
}

function backpack(gear: THREE.Material): THREE.Group {
  const w = new Weld();
  const cloth = new THREE.MeshStandardMaterial({ color: '#d8452a', roughness: 0.8 });
  const trim = new THREE.MeshStandardMaterial({ color: '#f2b440', roughness: 0.7 });
  const mat = new THREE.MeshStandardMaterial({ color: '#8fb8a0', roughness: 0.9 });
  const soft = (x: number, y: number, z: number, square = 3.2) => {
    const g = new THREE.SphereGeometry(1, 36, 26);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const d = v3(p.getX(i), p.getY(i), p.getZ(i));
      const k =
        (Math.abs(d.x) ** square + Math.abs(d.y) ** square + Math.abs(d.z) ** square) **
        (-1 / square);
      p.setXYZ(i, d.x * k * x, d.y * k * y, d.z * k * z);
    }
    g.computeVertexNormals();
    return g;
  };
  w.add(cloth, soft(0.2, 0.25, 0.11), [0, 0.33, -0.33]);
  w.add(cloth, soft(0.145, 0.115, 0.055), [0, 0.22, -0.445]);
  w.add(trim, soft(0.206, 0.04, 0.117), [0, 0.44, -0.331]);
  w.tube(
    trim,
    [
      [-0.11, 0.275, -0.485],
      [0, 0.283, -0.503],
      [0.11, 0.275, -0.485],
    ],
    0.007,
  );
  w.ball(gear, [0.085, 0.27, -0.5], 0.013);
  // His sleeping mat rolled up on top, and a bottle in the side pocket.
  const roll = new THREE.CylinderGeometry(0.075, 0.075, 0.5, 28);
  w.add(mat, roll, [0, 0.645, -0.32], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) {
    w.add(
      trim,
      new THREE.TorusGeometry(0.077, 0.009, 10, 30),
      [s * 0.13, 0.645, -0.32],
      [0, Math.PI / 2, 0],
    );
    // The straps, over the shoulders and back under the arms.
    w.tube(
      trim,
      [
        [s * 0.13, 0.52, -0.24],
        [s * 0.145, 0.625, -0.1],
        [s * 0.15, 0.6, 0.08],
        [s * 0.165, 0.42, 0.185],
        [s * 0.21, 0.24, 0.16],
        [s * 0.235, 0.14, -0.02],
        [s * 0.17, 0.14, -0.24],
      ],
      0.019,
    );
  }
  w.add(gear, new THREE.CapsuleGeometry(0.04, 0.16, 8, 20), [0.235, 0.27, -0.33]);
  w.ball(cloth, [0.235, 0.2, -0.33], 0.055, [1, 1.2, 1]);
  return w.group();
}

export interface CyclistPose {
  /** Where he sits, hands and feet (left, right), in the bicycle's space. */
  seat: THREE.Vector3;
  hands: [THREE.Vector3, THREE.Vector3];
  feet: [THREE.Vector3, THREE.Vector3];
  /** Each foot's toes down (+) or up (radians). */
  toes: [number, number];
  lean: number;
  bank: number;
  /** Which way he looks: round to his left, and down. */
  look: [number, number];
  /** How far his knees stick out. */
  out: number;
}

export interface CyclistView {
  group: THREE.Group;
  head: THREE.Group;
  pose(p: CyclistPose): void;
}

export function buildCyclist(env: THREE.Texture | null): CyclistView {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.62 });
  const cloth = shirtCloth();
  const shorts = new THREE.MeshStandardMaterial({
    color: '#f0b04a',
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const cotton = new THREE.MeshStandardMaterial({ color: '#f5ecdc', roughness: 0.9 });
  const red = new THREE.MeshStandardMaterial({ color: '#d8452a', roughness: 0.6 });
  const gear = new THREE.MeshStandardMaterial({
    color: 0xb9b3ab,
    metalness: 0.9,
    roughness: 0.22,
    envMap: env,
  });

  const chest = new THREE.Group();
  group.add(chest);
  // The shirt hangs loose over a round belly, open at the neck.
  const belly = (y: number) => 0.055 * Math.exp(-(((y - 0.16) / 0.17) ** 2));
  const body = new Weld();
  const outline: [number, number][] = [
    [0.262, -0.07],
    [0.258, 0.02],
    [0.262, 0.14],
    [0.245, 0.28],
    [0.222, 0.42],
    [0.2, 0.52],
    [0.135, 0.6],
    [0.082, 0.635],
  ];
  body.add(cloth, sleeve(outline, { deep: 0.82, shift: belly, tiles: [3, 1.9, 0] }));
  body.add(
    skin,
    sleeve(
      [
        [0.2, 0.4],
        [0.17, 0.52],
        [0.115, 0.59],
        [0.078, 0.64],
        [0.074, 0.72],
      ],
      { deep: 0.8 },
    ),
  );
  // The collar's two points, and the buttons.
  for (const s of [-1, 1]) {
    const flap = new THREE.SphereGeometry(1, 20, 12);
    flap.scale(0.062, 0.012, 0.042);
    body.add(cloth, flap, [s * 0.075, 0.612, 0.088], [0.75, s * 0.5, s * -0.45]);
  }
  for (const y of [0.0, 0.12, 0.24, 0.36, 0.47]) {
    const r = 0.82 * (0.262 - 0.055 * Math.max(0, (y - 0.14) / 0.38) ** 1.3);
    body.ball(cotton, [0, y, r + belly(y) + 0.002], 0.013, [1, 1, 0.5]);
  }
  chest.add(body.group(), backpack(gear));
  const head = headOf(env, skin);
  head.position.set(0, HEAD, 0.03);
  chest.add(head);

  const seat = new Weld();
  seat.ball(shorts, [0, -0.02, 0], 0.215, [1.05, 0.72, 0.95]);
  const hips = seat.group();
  group.add(hips);

  const bone = (mat: THREE.Material, long: number, r0: number, r1: number, bulge = 0) =>
    [
      mat,
      sleeve([
        [r0 * 0.6, -r0 * 0.8],
        [r0, 0],
        [(r0 + r1) / 2 + bulge, long * 0.35],
        [r1, long],
        [r1 * 0.6, long + r1 * 0.8],
      ]),
    ] as const;
  const legs = [1, -1].map(() => {
    const l = limb(group, THIGH, SHIN);
    // Wide little shorts, and a thin bare leg in them.
    l.upper.add(
      new Weld()
        .add(...bone(skin, THIGH, 0.085, 0.058))
        .add(
          shorts,
          sleeve([
            [0.125, -0.06],
            [0.135, 0.06],
            [0.14, 0.17],
            [0.142, 0.27],
          ]),
        )
        .group(),
    );
    const shin = new Weld().add(...bone(skin, SHIN, 0.058, 0.04, 0.018));
    shin.add(
      cotton,
      sleeve([
        [0.058, 0.27],
        [0.054, 0.34],
        [0.048, 0.5],
      ]),
    );
    for (const y of [0.3, 0.335])
      shin.add(red, new THREE.TorusGeometry(0.0555, 0.008, 8, 28), [0, y, 0], [Math.PI / 2, 0, 0]);
    l.lower.add(shin.group());
    const shoe = new Weld();
    const upper = new THREE.CapsuleGeometry(0.062, 0.15, 8, 20);
    upper.rotateX(Math.PI / 2);
    shoe.add(red, upper, [0, -0.02, 0.055]);
    shoe.ball(red, [0, 0.01, -0.01], 0.063, [0.95, 1.05, 1]);
    const sole = new THREE.CapsuleGeometry(0.066, 0.155, 6, 20);
    sole.scale(1, 1, 0.3);
    sole.rotateX(Math.PI / 2);
    shoe.add(cotton, sole, [0, -0.068, 0.056]);
    shoe.ball(cotton, [0, -0.03, 0.155], 0.05, [1, 0.72, 0.85]);
    for (const z of [0.045, 0.075, 0.105])
      shoe.rod(cotton, [-0.035, 0.036 - z * 0.12, z], [0.035, 0.036 - z * 0.12, z], 0.006);
    l.end.add(shoe.group());
    return l;
  });
  const arms = [1, -1].map((s) => {
    const l = limb(group, ARM, ARM);
    l.upper.add(
      new Weld()
        .add(...bone(skin, ARM, 0.055, 0.043))
        .add(
          cloth,
          sleeve(
            [
              [0.05, -0.09],
              [0.092, -0.04],
              [0.1, 0.08],
              [0.112, 0.2],
            ],
            { tiles: [1.2, 1.9, 0] },
          ),
        )
        .group(),
    );
    l.lower.add(new Weld().add(...bone(skin, ARM, 0.043, 0.033, 0.006)).group());
    const hand = new Weld();
    hand.ball(skin, [0, 0, 0], 0.055, [1, 0.72, 0.95]);
    for (let i = 0; i < 4; i++)
      hand.tube(
        skin,
        [
          [(i - 1.5) * 0.024, 0.01, 0.03],
          [(i - 1.5) * 0.025, 0.012, 0.066],
          [(i - 1.5) * 0.024, -0.026, 0.074],
        ],
        0.0125,
        false,
        8,
      );
    hand.tube(
      skin,
      [
        [-s * 0.04, 0, 0],
        [-s * 0.062, -0.02, 0.03],
        [-s * 0.05, -0.04, 0.05],
      ],
      0.014,
      false,
      8,
    );
    l.end.add(hand.group());
    return l;
  });

  return {
    group,
    head,
    pose(p) {
      chest.position.copy(p.seat);
      chest.rotation.set(p.lean, 0, p.bank, 'YXZ');
      hips.position.copy(p.seat);
      head.rotation.set(-p.lean * 0.8 + p.look[1], p.look[0], -p.bank * 0.7, 'YXZ');
      chest.updateMatrix();
      [1, -1].forEach((s, i) => {
        const hip = p.seat.clone().add(v3(s * 0.1, -0.01, 0.02));
        // The foot is the ankle's place: the sole is under it.
        const ankle = p.feet[i].clone().add(v3(0, 0.09, 0));
        legs[i].reach(hip, ankle, v3(s * p.out, 0.45, 1));
        legs[i].end.rotation.set(p.toes[i], s * p.out * 0.35, 0, 'YXZ');
        const shoulder = v3(s * 0.2, SHOULDER - 0.03, 0).applyMatrix4(chest.matrix);
        arms[i].reach(shoulder, p.hands[i], v3(s * 1.1, -0.8, -0.35));
        arms[i].end.quaternion.identity();
      });
    },
  };
}
