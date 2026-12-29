/**
 * A tenor saxophone (docs/specs/drive-band.md): old brass that nobody polishes. Its own space: the body
 * runs down -y from 0, 0, 0; the player is at -z, the bell looks up and away from him at +z.
 */

import * as THREE from 'three';
import { V } from '@/components/dali/solids';
import { mesh } from '@/components/pirates/paint';
import { bar, bead, hang, pipe, ring, type Shop, turned } from '@/components/robots/kit';

/** The end of the mouthpiece. */
export const TIP = V(0, 0.048, -0.232);
/** Where each finger's key is: left index to ring, then right index to ring. */
export const PEARLS = [
  V(-0.004, -0.085, 0.037),
  V(-0.004, -0.116, 0.038),
  V(-0.004, -0.147, 0.039),
  V(0.004, -0.325, 0.046),
  V(0.004, -0.356, 0.047),
  V(0.004, -0.387, 0.048),
];
/** Where the glow in the bell is. */
export const BELL = V(0, -0.2, 0.15);

/** A tube along a line in the plane x = 0, `r` thick at u (0 to 1) along it. */
function sweep(line: THREE.Vector3[], r: (u: number) => number, n: number, round: number) {
  const c = new THREE.CatmullRomCurve3(line, false, 'centripetal');
  const pos: number[] = [];
  const index: number[] = [];
  const side = V(1, 0, 0);
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const at = c.getPointAt(u);
    const up = c.getTangentAt(u).cross(side);
    for (let j = 0; j <= round; j++) {
      const a = (j / round) * Math.PI * 2;
      const q = at
        .clone()
        .addScaledVector(side, Math.cos(a) * r(u))
        .addScaledVector(up, Math.sin(a) * r(u));
      pos.push(q.x, q.y, q.z);
      if (i === n || j === round) continue;
      const k = i * (round + 1) + j;
      index.push(k, k + round + 1, k + 1, k + 1, k + round + 1, k + round + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export interface Horn {
  group: THREE.Group;
  /** The light in its bell. */
  glow: { value: number };
  /** Lowers the keys his fingers are on: 0 up, 1 down. */
  press(keys: number[]): void;
}

export function saxophone(p: Shop): Horn {
  const g = new THREE.Group();
  const s = { p };
  const brass = p.worn('#a8712b', false, 0.3);
  const bright = p.worn('#d39a45', false, 0.2);
  const dark = p.worn('#4b3018', false, 0.4);
  const ebony = p.metal('#0b0908', 0.1, 0.22);
  const pearl = p.metal('#d9cbb0', 0.1, 0.25);
  const n = (k: number) => p.n(k);

  // The neck, the long cone, the bow and the bell, one after the other.
  mesh(
    sweep(
      [
        V(0, 0, 0),
        V(0, 0.045, -0.004),
        V(0, 0.083, -0.03),
        V(0, 0.094, -0.075),
        V(0, 0.082, -0.14),
      ],
      (u) => 0.0155 - 0.0055 * u,
      n(50),
      n(28),
    ),
    brass,
    g,
  );
  mesh(
    sweep([V(0, 0.006, 0), V(0, -0.28, 0), V(0, -0.56, 0)], (u) => 0.0165 + 0.0165 * u, 20, n(36)),
    brass,
    g,
  );
  mesh(
    sweep(
      [V(0, -0.55, 0), V(0, -0.6, 0.007), V(0, -0.637, 0.052), V(0, -0.6, 0.1), V(0, -0.55, 0.108)],
      (u) => 0.033 + 0.011 * u,
      n(48),
      n(36),
    ),
    brass,
    g,
  );
  const bellLine = [
    V(0, -0.555, 0.108),
    V(0, -0.42, 0.108),
    V(0, -0.27, 0.112),
    V(0, -0.19, 0.128),
    V(0, -0.145, 0.152),
  ];
  const flare = (u: number) => 0.044 + 0.012 * u + 0.054 * u ** 7;
  mesh(sweep(bellLine, flare, n(60), n(56)), brass, g);
  const mouth = hang(g, V(0, -0.145, 0.152), V(0, 0.045, 0.024));
  ring(s, mouth, 0.1105, 0.0036, 0, bright);
  // The light down in the bell: only there while he plays.
  const glow = { value: 0 };
  const lit = new THREE.ShaderMaterial({
    uniforms: { k: glow },
    vertexShader:
      'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader:
      'varying vec2 q; uniform float k; void main() { float r = length(q) / .062; float a = pow(max(0., 1. - r), 1.4); gl_FragColor = vec4(mix(vec3(1., .3, .05), vec3(1., .75, .4), a) * a * k * 1.7, 1.); }',
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const disc = mesh(new THREE.CircleGeometry(0.062, 40), lit, mouth);
  disc.position.z = -0.055;

  // Bands where the pieces join, and the braces between bell and body.
  for (const [y, r] of [
    [0.004, 0.0185],
    [-0.018, 0.0185],
    [-0.553, 0.036],
  ])
    bar(s, hang(g, V(0, y, 0), V(0, 1, 0)), r, -0.006, 0.006, bright, 36);
  bar(s, hang(g, V(0, -0.553, 0.108), V(0, 1, 0)), 0.0475, -0.006, 0.006, bright, 36);
  ring(s, hang(g, V(0, -0.3, 0.054), V(1, 0, 0)), 0.02, 0.0035, 0, bright);
  pipe(s, g, [V(0, -0.3, 0.02), V(0, -0.3, 0.035)], 0.004, bright);
  // Mouthpiece, cork, and the brass that holds the reed.
  const to = TIP.clone()
    .sub(V(0, 0.082, -0.14))
    .normalize();
  const m = hang(g, V(0, 0.084, -0.132), to);
  bar(s, m, 0.0125, 0, 0.026, p.pad('#8a5a34'), 24);
  turned(
    s,
    m,
    [
      [0.0165, 0.016],
      [0.0165, 0.06],
      [0.0145, 0.075],
      [0.0085, 0.104],
      [0, 0.105],
    ],
    ebony,
    30,
  );
  for (const z of [0.03, 0.044]) ring(s, m, 0.017, 0.0024, z, bright);

  // Rods down the side, on posts.
  for (const [x, z, a, b] of [
    [0.03, 0.02, -0.04, -0.54],
    [0.036, 0.008, -0.05, -0.5],
    [-0.032, 0.016, -0.2, -0.55],
    [-0.036, 0.002, -0.06, -0.4],
  ]) {
    bar(s, hang(g, V(x, b, z), V(0, 1, 0)), 0.0028, 0, a - b, bright, 10);
    for (let i = 0; i <= 5; i++) {
      const y = a + ((b - a) * i) / 5;
      pipe(s, g, [V(x * 0.4, y, z * 0.4), V(x, y, z)], 0.0022, dark);
      bead(s, g, 0.0046, V(x, y, z), bright);
    }
  }
  // Cups over the holes: they come down with the fingers.
  const cups: { o: THREE.Object3D; key: number; rest: THREE.Vector3; way: THREE.Vector3 }[] = [];
  const cup = (at: THREE.Vector3, way: THREE.Vector3, r: number, key: number) => {
    const o = hang(g, at, way);
    bar(s, hang(o, V(0, 0, -0.011)), r * 0.86, 0, 0.005, dark, 28);
    const lid = new THREE.Group();
    o.add(lid);
    turned(
      s,
      lid,
      [
        [r, -0.002],
        [r, 0.0035],
        [r * 0.9, 0.0055],
        [r * 0.45, 0.004],
        [r * 0.3, 0.0062],
        [0, 0.0066],
      ],
      bright,
      32,
    );
    cups.push({ o: lid, key, rest: V(0, 0, 0.004), way: V(0, 0, -0.006) });
  };
  const radius = (y: number) => 0.0165 + (0.0165 * -y) / 0.56;
  for (let i = 0; i < 15; i++) {
    const y = -0.055 - i * 0.033;
    if (i === 6 || i === 7) continue;
    const a = i % 2 ? 0.34 : -0.3;
    cup(
      V(Math.sin(a), 0, Math.cos(a))
        .multiplyScalar(radius(y) + 0.007)
        .setY(y),
      V(Math.sin(a), 0, Math.cos(a)),
      0.0118 + i * 0.0007,
      Math.min(5, Math.floor(i / 2.4)),
    );
  }
  // The big low ones on the bell and the bow.
  for (const [x, y, z, r] of [
    [0.05, -0.47, 0.112, 0.029],
    [0.052, -0.38, 0.112, 0.03],
    [-0.05, -0.5, 0.112, 0.027],
  ]) {
    cup(V(x, y, z), V(Math.sign(x), 0, 0.15), r, 5);
    pipe(
      s,
      g,
      [V(x * 1.35, y, z + 0.02), V(x * 1.35, y + 0.045, z - 0.01), V(x * 0.8, y + 0.08, z - 0.05)],
      0.003,
      bright,
    );
  }
  // Pearls under his fingers.
  const pearls = PEARLS.map((at) => {
    const o = hang(g, at, V(0, 0, 1));
    bar(s, o, 0.0085, -0.002, 0.003, bright, 24);
    bead(s, o, 0.0068, V(0, 0, 0.0025), pearl).scale.z = 0.4;
    return o;
  });
  // The octave key on the neck, a thumb hook, the ring for his cord.
  pipe(
    s,
    g,
    [V(0.012, 0.02, 0.012), V(0.012, 0.085, -0.012), V(0, 0.112, -0.05), V(0, 0.112, -0.08)],
    0.0028,
    bright,
  );
  pipe(s, g, [V(0, -0.33, -0.02), V(0, -0.33, -0.05), V(0, -0.35, -0.055)], 0.0045, bright);
  ring(s, hang(g, V(0, -0.2, -0.034), V(1, 0, 0)), 0.01, 0.0024, 0, bright);

  g.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material !== lit) o.castShadow = o.receiveShadow = true;
  });
  return {
    group: g,
    glow,
    press(keys) {
      for (const c of cups) c.o.position.copy(c.rest).lerp(c.way, keys[c.key]);
      pearls.forEach((o, i) => {
        o.position.copy(PEARLS[i]).setZ(PEARLS[i].z - 0.005 * keys[i]);
      });
    },
  };
}
