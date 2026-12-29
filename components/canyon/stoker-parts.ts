/**
 * What Stoker, the steam robot of the old mine, is built from (docs/specs/drive-canyon-crew.md): his
 * boiler with its one lamp and the fire in its belly, his bird's legs, his arms, and a wrench as long
 * as he is wide. In metres, facing +z; every limb runs along its own +z from joint to joint.
 */

import * as THREE from 'three';
import { mix } from '@/components/mothership/tailor';
import { join, mesh } from '@/components/pirates/paint';
import {
  bar,
  bead,
  bolts,
  cog,
  hang,
  pipe,
  ring,
  type Site,
  slab,
  type Tone,
  turned,
} from '@/components/robots/kit';
import { beaten } from './mine-heads';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TURN = Math.PI * 2;
const UP = V(0, 1, 0);

export const STOKER: Tone = {
  plate: '#93703f',
  second: '#66786a',
  dark: '#231c18',
  trim: '#a87842',
  pad: '#2a2320',
  light: '#ffc25e',
  painted: true,
};

/** How long his bones are (m). */
export const BONES = { thigh: 0.31, shank: 0.35, heel: 0.24, upper: 0.27, fore: 0.27 };
/** Where they start: hips under the root, shoulders on the boiler; and where the smoke comes out. */
export const HIP = V(0.155, 0.76, -0.02);
export const SHOULDER = V(0.325, 0.4, -0.01);
export const FLUE = V(-0.075, 1.17, -0.1);
/** How high the boiler's floor stands. */
export const BELLY = 0.86;

/** What of the boiler moves by itself. */
export interface Boiler {
  needle: THREE.Object3D;
  wheel: THREE.Object3D;
  /** The cap of the chimney, which lifts with every puff. */
  cap: THREE.Object3D;
  fire: THREE.Mesh;
  beam: THREE.Mesh;
}

const alive = <T extends THREE.Object3D>(o: T): T => {
  o.userData.moving = true;
  return o;
};
/** Rivets round an upright drum. */
function rivets(s: Site, n: number, r: number, y: number, size: number) {
  bolts(s, hang(s.g, V(0, y, 0), UP), n, r, 0, size, s.p.worn(s.t.trim));
}

/** How far his light is seen in the dust (m). */
const BEAM = 2.4;
/** Light in dust: thickest through its middle, so it has no edge, and gone at its end. */
const haze = () =>
  new THREE.ShaderMaterial({
    vertexShader: `varying vec3 vN; varying vec3 vP; varying float vK;
      void main() {
        vec4 q = modelViewMatrix * vec4(position, 1.);
        vN = normalMatrix * normal; vP = q.xyz;
        vK = clamp(1. - (position.z - .13) / ${BEAM.toFixed(2)}, 0., 1.);
        gl_Position = projectionMatrix * q;
      }`,
    fragmentShader: `varying vec3 vN; varying vec3 vP; varying float vK;
      void main() {
        float d = abs(dot(normalize(vN), normalize(-vP)));
        gl_FragColor = vec4(vec3(1., .62, .26) * .3 * pow(d, 2.5) * vK * vK, 1.);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

/** The one eye: a lamp in a deep brass port, behind the two bars of its guard. */
function eye(s: Site): THREE.Mesh {
  const { p, t } = s;
  const R = 0.105;
  const g = hang(s.g, V(0.02, 0.4, 0.235), V(0.04, 0.02, 1));
  const [trim, dark] = [p.worn(t.trim, false, 0.3), p.worn(t.dark)];
  turned(
    s,
    g,
    [
      [R * 1.5, -0.03],
      [R * 1.52, 0.035],
      [R * 1.42, 0.044],
      [R * 1.22, 0.048],
      [R * 1.18, 0.1],
      [R * 1.32, 0.104],
      [R * 1.34, 0.134],
      [R * 1.22, 0.146],
      [R * 1.04, 0.146],
      [R, 0.13],
      [R * 0.96, 0.06],
    ],
    trim,
    72,
  );
  bolts(s, g, 10, R * 1.38, 0.046, 0.0085, dark);
  ring(s, g, R * 1.2, 0.007, 0.075, dark);
  // Milky glass, whitest in its middle.
  const n = p.n(56);
  const geo = new THREE.SphereGeometry(R * 1.5, n, p.n(24), 0, TURN, 0, 0.74);
  geo.rotateX(Math.PI / 2).translate(0, 0, -R * 1.02 + 0.094);
  const at = geo.attributes.position;
  const [hot, warm, rim] = ['#fff3cf', '#ffc45c', '#a8500f'].map((c) => new THREE.Color(c));
  const [c, all] = [new THREE.Color(), new Float32Array(at.count * 3)];
  for (let i = 0; i < at.count; i++) {
    const d = Math.hypot(at.getX(i), at.getY(i)) / R;
    c.copy(hot)
      .multiplyScalar(1.12)
      .lerp(warm, Math.min(1, d * 1.05) ** 1.8);
    c.lerp(rim, Math.max(0, (d - 0.72) / 0.3) ** 1.5 * 0.8).toArray(all, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(all, 3));
  mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), g);
  // Its guard, bent from two rods.
  for (const x of [-0.42, 0.42]) {
    const h = Math.sqrt(1 - x * x) * R * 1.18;
    pipe(
      s,
      g,
      [
        V(x * R, -h, 0.142),
        V(x * R, -h * 0.6, 0.172),
        V(x * R, h * 0.6, 0.172),
        V(x * R, h, 0.142),
      ],
      0.0052,
      dark,
    );
  }
  const glow = mesh(
    new THREE.SphereGeometry(R * 1.55, p.n(28), p.n(18)),
    p.aura('#ffa63c', 0.42),
    g,
  );
  glow.position.z = 0.1;
  glow.renderOrder = 4;
  // The light it throws into the dust.
  const cone = new THREE.CylinderGeometry(R * 0.8, 0.5, BEAM, p.n(40), 1, true);
  cone.rotateX(-Math.PI / 2).translate(0, 0, BEAM / 2 + 0.13);
  const beam = alive(mesh(cone, haze(), g));
  beam.renderOrder = 5;
  return beam;
}

/** The door of his fire: an iron plate on hinges, embers behind its slots. */
function firebox(s: Site): THREE.Mesh {
  const { p, t } = s;
  const g = hang(s.g, V(0.015, 0.125, 0.281), V(0.02, -0.06, 1));
  const f = new THREE.Shape();
  const [w, h] = [0.098, 0.068];
  f.moveTo(-w, -h);
  f.lineTo(w, -h);
  f.lineTo(w, h * 0.35);
  f.absarc(0, h * 0.35, w, 0, Math.PI, false);
  // The arch is flat: twice as wide as it is high.
  const frame = new THREE.Shape(
    f
      .getPoints(p.n(24))
      .map((v) => new THREE.Vector2(v.x, v.y > h * 0.35 ? mix(h * 0.35, v.y, 0.5) : v.y)),
  );
  for (let i = 0; i < 4; i++) {
    const [y, x] = [-0.045 + i * 0.026, 0.07 - (i === 3 ? 0.012 : 0)];
    const slot = new THREE.Path();
    slot.moveTo(-x, y);
    slot.lineTo(x, y);
    slot.lineTo(x, y + 0.012);
    slot.lineTo(-x, y + 0.012);
    frame.holes.push(slot);
  }
  slab(s, g, frame, 0.016, p.worn('#3a2f29'), 0.003);
  const ember = new THREE.PlaneGeometry(0.152, 0.094);
  const fire = alive(
    mesh(ember, new THREE.MeshBasicMaterial({ color: '#ff6a1c', toneMapped: false }), g),
  );
  fire.position.set(0, -0.006, 0.003);
  for (const y of [-0.036, 0.036])
    pipe(s, g, [V(-0.118, y, 0.004), V(-0.06, y, 0.022)], 0.0065, p.worn(t.trim));
  bar(s, hang(g, V(-0.113, -0.05, 0.008), UP), 0.0085, 0, 0.1, p.worn(t.dark), 12);
  pipe(
    s,
    g,
    [V(0.082, -0.02, 0.016), V(0.09, 0, 0.045), V(0.082, 0.024, 0.016)],
    0.005,
    p.worn(t.trim),
  );
  return fire;
}

/** A pressure gauge on a short pipe; its needle turns. */
function gauge(s: Site, at: THREE.Vector3, way: THREE.Vector3, r: number) {
  const { p, t } = s;
  const g = hang(s.g, at, way);
  bar(s, g, r * 0.35, -0.05, 0.02, p.worn(t.dark), 16);
  turned(
    s,
    g,
    [
      [0, 0.015],
      [r, 0.015],
      [r * 1.12, 0.022],
      [r * 1.12, 0.042],
      [r * 0.98, 0.047],
      [r * 0.94, 0.036],
    ],
    p.worn(t.trim, false, 0.25),
    40,
  );
  const face = mesh(new THREE.CircleGeometry(r * 0.96, p.n(32)), p.metal('#d8c49a', 0, 0.7), g);
  face.position.z = 0.034;
  for (let i = 0; i < 9; i++) {
    const a = mix(-2.2, 2.2, i / 8);
    const m = mesh(
      new THREE.BoxGeometry(r * 0.05, r * 0.2, 0.001),
      p.metal(i > 6 ? '#a32c12' : '#2a1d14', 0, 0.7),
      g,
    );
    m.position.set(Math.sin(a) * r * 0.76, Math.cos(a) * r * 0.76, 0.035);
    m.rotation.z = -a;
  }
  const needle = alive(hang(g, V(0, 0, 0.038)));
  mesh(
    new THREE.BoxGeometry(r * 0.07, r * 0.85, 0.002).translate(0, r * 0.28, 0),
    p.metal('#1b120d', 0, 0.6),
    needle,
  );
  return needle;
}

/** What he carries behind: a copper bottle, a scuttle of coal, and the pipes that join them. */
function back(s: Site): THREE.Object3D {
  const { p, t, g } = s;
  const [trim, dark] = [p.worn(t.trim), p.worn(t.dark)];
  const bottle = { ...s, g: hang(g, V(-0.135, 0.06, -0.335), V(0, 0, 1)) };
  beaten(bottle, bottle.g, {
    line: [
      [0, 0.52],
      [0.05, 0.512],
      [0.09, 0.47],
      [0.108, 0.4],
      [0.108, 0.1],
      [0.095, 0.03],
      [0.05, 0],
      [0, -0.004],
    ],
    color: '#8f5530',
    dents: [[2.6, 0.3, 0.05, 0.016]],
    seed: 12,
    streaks: 0.9,
  });
  for (const y of [0.13, 0.37]) ring(s, hang(bottle.g, V(0, y, 0), UP), 0.111, 0.0075, 0, dark);
  bar(s, hang(bottle.g, V(0, 0.51, 0), UP), 0.024, 0, 0.045, trim, 20);
  const wheel = alive(hang(bottle.g, V(0, 0.572, 0), UP));
  cog(s, wheel, 0.044, 11, 0.009, p.worn('#7d2f1c', true), 4);
  // The scuttle, heaped with coal.
  const tub = hang(g, V(0.125, 0.1, -0.34));
  tub.rotation.x = -0.1;
  beaten({ ...s, g: tub }, tub, {
    line: [
      [0.1, 0.27],
      [0.128, 0.276],
      [0.13, 0.264],
      [0.112, 0.14],
      [0.092, 0],
      [0.05, -0.006],
      [0, -0.006],
    ],
    color: '#4c4138',
    dents: [[3, 0.18, 0.05, 0.018]],
    seed: 21,
    streaks: 0.6,
  });
  const coal = p.worn('#15110f', false, 0.42);
  for (let i = 0; i < 26; i++) {
    const [a, d] = [i * 2.4, Math.sqrt(i / 26) * 0.096];
    const lump = mesh(
      new THREE.DodecahedronGeometry(0.027 + 0.012 * ((i * 0.618) % 1), 0),
      coal,
      tub,
    );
    lump.position.set(Math.cos(a) * d, 0.262 + 0.055 * (1 - d / 0.1), Math.sin(a) * d);
    lump.rotation.set(i, i * 1.7, 0);
  }
  for (const y of [0.14, 0.42])
    pipe(
      s,
      g,
      [
        V(-0.24, y, -0.1),
        V(-0.262, y, -0.33),
        V(-0.13, y, -0.456),
        V(0.0, y, -0.4),
        V(0.05, y, -0.24),
      ],
      0.009,
      p.pad(t.pad),
    );
  pipe(
    s,
    g,
    [
      V(-0.135, 0.6, -0.335),
      V(-0.1, 0.64, -0.36),
      V(-0.02, 0.62, -0.36),
      V(0.0, 0.5, -0.33),
      V(0, 0.44, -0.25),
    ],
    0.012,
    trim,
  );
  pipe(
    s,
    g,
    [V(0.02, 0.05, -0.25), V(0.0, 0.08, -0.36), V(-0.01, 0.3, -0.39), V(0.0, 0.5, -0.32)],
    0.0095,
    p.worn('#8f5530'),
  );
  for (const y of [0.16, 0.3]) ring(s, hang(g, V(-0.006, y, -0.388), UP), 0.013, 0.004, 0, dark);
  return wheel;
}

/** The boiler: a dented drum, a dome with a wide brim, a crooked chimney, and all that is on it. */
export function boiler(s: Site): Boiler {
  const { p, t, g } = s;
  const [trim, dark] = [p.worn(t.trim), p.worn(t.dark)];
  beaten(s, g, {
    line: [
      [0.2, 0.63],
      [0.258, 0.625],
      [0.268, 0.59],
      [0.274, 0.4],
      [0.276, 0.2],
      [0.268, 0.05],
      [0.24, 0.005],
      [0.12, -0.02],
      [0, -0.022],
    ],
    color: t.plate,
    dents: [
      [-1.15, 0.24, 0.07, 0.03],
      [1.25, 0.14, 0.05, 0.02],
      [2.3, 0.45, 0.07, 0.022],
      [-0.8, 0.52, 0.04, 0.012],
    ],
    seed: 3,
    streaks: 1,
  });
  for (const [y, r] of [
    [0.035, 0.27],
    [0.585, 0.273],
  ] as const) {
    turned(
      s,
      hang(g, V(0, y, 0), UP),
      [
        [r, -0.022],
        [r + 0.009, -0.02],
        [r + 0.009, 0.02],
        [r, 0.022],
      ],
      p.worn('#5a4632'),
      72,
    );
    rivets(s, 26, r + 0.007, y, 0.0062);
  }
  // Two plates overlap down his side.
  for (const a of [1.92, -1.75])
    for (let i = 0; i < 9; i++) {
      const y = 0.09 + i * 0.056;
      const o = hang(
        g,
        V(Math.sin(a) * 0.273, y, Math.cos(a) * 0.273),
        V(Math.sin(a), 0, Math.cos(a)),
      );
      bead(s, o, 0.0062, V(0, 0, 0), trim);
    }
  const lid = hang(g, V(0, 0.61, 0));
  lid.rotation.set(-0.05, 0, 0.035);
  beaten({ ...s, g: lid }, lid, {
    line: [
      [0, 0.215],
      [0.08, 0.205],
      [0.17, 0.158],
      [0.232, 0.085],
      [0.258, 0.035],
      [0.3, 0.012],
      [0.36, -0.018],
      [0.364, -0.03],
      [0.356, -0.028],
      [0.27, 0.0],
    ],
    color: t.second,
    dents: [
      [0.75, 0.13, 0.065, 0.032],
      [-2.2, 0.1, 0.06, 0.026],
      [-0.5, 0.0, 0.045, -0.012],
    ],
    // The brim is longest over the eye, like a miner's hat.
    front: (a, v) => (v > 0.55 ? (v - 0.55) * 0.1 * Math.max(0, Math.cos(a)) ** 3 : 0),
    seed: 7,
    streaks: 0.85,
  });
  // The chimney leaves the dome behind, kinks once, and has a loose cap.
  const [foot, knee] = [V(-0.075, 0.72, -0.1), V(-0.075, 0.95, -0.125)];
  const iron = p.worn('#4d3d31', true);
  turned(
    s,
    hang(g, foot, UP),
    [
      [0.09, 0.02],
      [0.078, 0.045],
      [0.058, 0.055],
      [0.05, 0.09],
    ],
    trim,
    40,
  );
  for (const [a, b] of [
    [foot, knee],
    [knee, FLUE],
  ] as const) {
    const o = hang(g, a, b.clone().sub(a));
    const L = a.distanceTo(b);
    turned(
      s,
      o,
      [
        [0.047, -0.012],
        [0.047, L + 0.01],
        [0.04, L + 0.01],
        [0.04, L - 0.05],
      ],
      iron,
      40,
    );
    ring(s, o, 0.048, 0.007, 0.012, trim);
    ring(s, o, 0.048, 0.005, L - 0.012, dark);
  }
  const cap = alive(hang(g, V(FLUE.x, FLUE.y + 0.012, FLUE.z - 0.045)));
  const plate = hang(cap, V(0, 0, 0.045), UP);
  turned(
    s,
    plate,
    [
      [0.068, 0.002],
      [0.066, 0.008],
      [0.02, 0.026],
      [0, 0.028],
    ],
    p.worn(t.second, true),
    32,
  );
  bar(s, hang(cap, V(-0.02, 0, 0), V(1, 0, 0)), 0.008, 0, 0.04, trim, 12);
  // Coming off the lid: a whistle.
  const pipeUp = hang(g, V(0.15, 0.74, -0.03), V(0.12, 1, 0));
  turned(
    s,
    pipeUp,
    [
      [0.012, 0],
      [0.012, 0.045],
      [0.021, 0.05],
      [0.021, 0.075],
      [0.013, 0.077],
      [0.013, 0.085],
      [0.021, 0.087],
      [0.021, 0.125],
      [0.008, 0.14],
      [0, 0.14],
    ],
    p.worn(t.trim, false, 0.22),
    28,
  );
  const needle = gauge(s, V(-0.178, 0.185, 0.215), V(-0.62, 0.1, 0.8), 0.044);
  // The glass that shows his water, on his left.
  const glass = hang(g, V(0.212, 0.15, 0.188), UP);
  bar(s, glass, 0.0095, 0, 0.2, p.clear(), 16).renderOrder = 2;
  bar(s, glass, 0.0065, 0.004, 0.115, p.glow('#c2551b', 0.55), 12);
  for (const z of [-0.012, 0.2]) {
    bar(s, glass, 0.0155, z, z + 0.02, trim, 6);
    pipe(s, glass, [V(0, 0, z + 0.01), V(-0.03, 0.03, z + 0.01)], 0.007, trim);
  }
  const wheel = back(s);
  const beam = eye(s);
  const fire = firebox(s);
  // Where his arms go in.
  for (const x of [-1, 1]) {
    const o = hang(g, V(x * 0.255, SHOULDER.y, SHOULDER.z), V(x, 0, 0));
    turned(
      s,
      o,
      [
        [0.075, -0.02],
        [0.075, 0.022],
        [0.062, 0.03],
        [0.05, 0.03],
        [0.045, 0.015],
      ],
      p.worn('#5a4632'),
      40,
    );
    bolts(s, o, 7, 0.064, 0.026, 0.005, trim);
    bar(s, o, 0.03, 0, 0.055, dark, 24);
  }
  join(g);
  return { needle, wheel, cap, fire, beam };
}

/** What carries the boiler: a turntable, and a wheel at each hip. */
export function hips(s: Site) {
  const { p, t, g } = s;
  const [trim, dark] = [p.worn(t.trim), p.worn(t.dark)];
  turned(
    s,
    hang(g, V(0, HIP.y, HIP.z), UP),
    [
      [0, -0.05],
      [0.06, -0.045],
      [0.085, -0.01],
      [0.085, 0.02],
      [0.15, 0.035],
      [0.16, 0.06],
      [0.1, 0.075],
    ],
    p.worn('#4a3c32'),
    48,
  );
  bar(s, hang(g, V(-HIP.x - 0.03, HIP.y, HIP.z), V(1, 0, 0)), 0.034, 0, HIP.x * 2 + 0.06, dark, 24);
  for (const x of [-1, 1]) {
    cog(s, hang(g, V(x * 0.088, HIP.y, HIP.z), V(x, 0, 0)), 0.076, 16, 0.02, trim, 5);
    for (const z of [0.05, -0.07])
      pipe(
        s,
        g,
        [
          V(x * 0.03, HIP.y - 0.02, HIP.z + z),
          V(x * 0.1, HIP.y - 0.07, HIP.z + z * 1.5),
          V(x * 0.15, HIP.y - 0.01, HIP.z + z * 1.5),
          V(x * 0.13, HIP.y + 0.1, HIP.z + z * 1.9),
        ],
        0.0085,
        p.pad(t.pad),
      );
  }
  join(g);
}

/** A joint: a barrel across the limb with a nut at both ends. */
function joint(s: Site, g: THREE.Object3D, z: number, r: number, wide: number) {
  const o = hang(g, V(-wide / 2, 0, z), V(1, 0, 0));
  bar(s, o, r, 0, wide, s.p.worn('#54443a'), 28);
  for (const k of [-0.006, wide - 0.004]) {
    bar(s, o, r * 0.72, k, k + 0.01, s.p.worn(s.t.trim), 24);
    bar(s, o, r * 0.36, k - 0.006, k + 0.016, s.p.worn(s.t.dark), 6);
  }
}

/** A limb of iron from 0 to `long`: a painted sleeve on a rod, a ram beside it, a hose along it. */
export function limb(s: Site, long: number, r: number, look: 'sleeve' | 'spring' | 'rods') {
  const { p, t, g } = s;
  const [trim, dark, bare] = [p.worn(t.trim), p.worn(t.dark), p.worn('#8d8172', false, 0.24)];
  joint(s, g, 0, r * 1.5, r * 3.1);
  bar(s, g, r * 0.62, 0, long, dark, 20);
  if (look === 'rods') {
    for (const x of [-1, 1]) {
      bar(s, hang(g, V(x * r * 0.95, 0, 0)), r * 0.42, 0, long, bare, 16);
      for (const z of [0.3, 0.72])
        bar(s, hang(g, V(x * r * 0.95, 0, long * z)), r * 0.62, 0, 0.018, trim, 16);
    }
  } else {
    const [a, b] = look === 'sleeve' ? [0.2, 0.72] : [0.12, 0.4];
    turned(
      s,
      g,
      [
        [r * 0.7, long * a],
        [r * 1.12, long * a + 0.008],
        [r * 1.2, long * (a + b) * 0.5],
        [r * 1.0, long * b - 0.008],
        [r * 0.7, long * b],
      ],
      p.worn(look === 'sleeve' ? t.plate : t.second, true),
      36,
    );
    for (const z of [a, b]) ring(s, g, r * 0.95, r * 0.16, long * z, trim);
  }
  if (look === 'spring') {
    const [z0, z1, n] = [long * 0.42, long * 0.86, 7];
    const coil = Array.from({ length: n * 12 + 1 }, (_, i) => {
      const w = (i / 12) * TURN;
      return V(Math.cos(w) * r * 1.02, Math.sin(w) * r * 1.02, mix(z0, z1, i / (n * 12)));
    });
    mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), p.n(n * 24), r * 0.19, p.n(10)),
      trim,
      g,
    );
    bar(s, g, r * 1.15, z1, z1 + 0.012, dark, 24);
  }
  // The ram, behind.
  const ram = hang(g, V(0, -r * 1.75, long * 0.1), V(0, r * 0.35, long * 0.78));
  bar(s, ram, r * 0.52, 0, long * 0.42, p.worn('#54443a'), 18);
  bar(s, ram, r * 0.27, long * 0.4, long * 0.8, bare, 14);
  ring(s, ram, r * 0.5, r * 0.13, long * 0.42, trim);
  pipe(
    s,
    g,
    [
      V(r * 0.6, r * 1.1, 0.01),
      V(r * 1.5, r * 1.5, long * 0.3),
      V(r * 1.4, r * 1.3, long * 0.7),
      V(r * 0.5, r * 0.9, long),
    ],
    r * 0.2,
    p.pad(t.pad),
  );
  join(g);
}

/** A toe of two plates and a cap, going out along +z, down to the ground at its end. */
function toe(s: Site, g: THREE.Object3D, k: number) {
  const { p, t } = s;
  const one = (z: number, y: number, long: number, wide: number, high: number, tip: number) => {
    const o = mesh(
      new THREE.SphereGeometry(1, p.n(24), p.n(16)),
      p.worn(z > 0.1 ? '#55432f' : '#43372d', true),
      g,
    );
    o.scale.set(wide * k, high * k, long * k);
    o.position.set(0, y * k, z * k);
    o.rotation.x = tip;
  };
  one(0.045, 0.052, 0.062, 0.034, 0.03, 0.3);
  one(0.125, 0.034, 0.052, 0.036, 0.028, 0.22);
  bar(
    s,
    hang(g, V(-0.034 * k, 0.044 * k, 0.088 * k), V(1, 0, 0)),
    0.014 * k,
    0,
    0.068 * k,
    p.worn(t.trim),
    16,
  );
  // Its end is a worn iron cap, not a claw.
  const cap = hang(g, V(0, 0.027 * k, 0.15 * k), V(0, -0.12, 1));
  turned(
    s,
    cap,
    [
      [0.026 * k, -0.02],
      [0.028 * k, 0.012 * k],
      [0.022 * k, 0.03 * k],
      [0, 0.036 * k],
    ],
    p.worn('#6f6457', false, 0.4),
    20,
  );
}

/** His foot, flat on the ground at y 0, its ankle straight over 0, 0, 0: three toes before, one behind. */
export function foot(s: Site) {
  const { p, g } = s;
  for (const a of [-0.52, 0, 0.52]) {
    const o = hang(g, V(Math.sin(a) * 0.03, 0, Math.cos(a) * 0.03));
    o.rotation.y = a;
    toe(s, o, a ? 0.92 : 1.05);
  }
  const heel = hang(g, V(0, 0, -0.03));
  heel.rotation.y = Math.PI;
  toe(s, heel, 0.7);
  turned(
    s,
    hang(g, V(0, 0.03, 0), UP),
    [
      [0.062, -0.012],
      [0.066, 0.008],
      [0.055, 0.032],
      [0.03, 0.045],
      [0, 0.047],
    ],
    p.worn('#4a3c32'),
    32,
  );
  join(g);
}
/** How high the ankle is over the ground. */
export const ANKLE = 0.075;

/**
 * A hand closed round a rod of radius `r` that runs along +z through 0, 0, 0. The wrist is at +y,
 * `WRIST` away; the fingers go round by `side`.
 */
export const WRIST = 0.085;
export function fist(s: Site, r: number, side: number) {
  const { p, t, g } = s;
  const [iron, trim] = [p.worn('#4f4136'), p.worn(t.trim)];
  const palm = hang(g, V(0, r + 0.02, -0.036));
  bar(s, palm, 0.024, 0, 0.078, iron, 20).scale.x = 1.5;
  bar(s, hang(g, V(0, r + 0.02, 0), UP), 0.02, 0, WRIST - r - 0.02, p.worn(t.dark), 18);
  ring(s, hang(g, V(0, WRIST - 0.018, 0), UP), 0.021, 0.005, 0, trim);
  const curl = (z: number, way: number, thick: number, from: number, to: number) => {
    const at = (a: number) => V(way * Math.sin(a) * (r + thick), Math.cos(a) * (r + thick), z);
    const n = 3;
    for (let i = 0; i < n; i++) {
      const [a, b] = [mix(from, to, i / n), mix(from, to, (i + 1) / n)];
      const [u, v] = [at(a), at(b)];
      bar(s, hang(g, u, v.clone().sub(u)), thick * (1 - i * 0.08), 0, u.distanceTo(v), iron, 14);
      bead(s, g, thick * 1.12, u, i ? trim : iron);
    }
    bead(s, g, thick * 0.92, at(to), iron);
  };
  for (const z of [-0.028, 0, 0.028]) curl(z, side, 0.0115, 0.7, 3.7);
  curl(0.03, -side, 0.0125, 0.6, 2.4);
  join(g);
}

/** How thick the rod is that his fists close round (radius). */
export const HANDLE = 0.017;
/** How long the wrench is. */
export const WRENCH = 0.94;
/** The wrench: from 0 up along +z, an open jaw at its end and a hammer's face on the back of it. */
export function wrench(s: Site) {
  const { p, g } = s;
  const [red, bare] = [p.worn('#6b3526', true), p.worn('#8d8172', false, 0.32)];
  const flat = new THREE.Shape();
  flat.moveTo(-0.021, 0.04);
  flat.absarc(0, 0.02, 0.029, 2.3, TURN + 0.84, false);
  flat.lineTo(0.0145, 0.2);
  flat.lineTo(0.0175, WRENCH - 0.13);
  flat.lineTo(-0.0175, WRENCH - 0.13);
  flat.lineTo(-0.0145, 0.2);
  flat.holes.push(new THREE.Path().absarc(0, 0.02, 0.012, 0, TURN, true));
  const lay = (o: THREE.Mesh, deep: number) => {
    // Drawn upright, laid along +z.
    o.geometry.translate(0, 0, -deep / 2);
    o.geometry.rotateX(Math.PI / 2);
  };
  lay(slab(s, g, flat, 0.02, red, 0.004), 0.02);
  const jaw = new THREE.Shape();
  const top = WRENCH;
  jaw.moveTo(-0.03, top - 0.17);
  jaw.lineTo(0.03, top - 0.17);
  jaw.lineTo(0.082, top - 0.1);
  jaw.lineTo(0.092, top - 0.01);
  jaw.lineTo(0.062, top + 0.05);
  jaw.lineTo(0.036, top + 0.034);
  jaw.lineTo(0.04, top - 0.045);
  jaw.lineTo(-0.036, top - 0.058);
  jaw.lineTo(-0.046, top + 0.022);
  jaw.lineTo(-0.076, top + 0.03);
  jaw.lineTo(-0.094, top - 0.03);
  jaw.lineTo(-0.075, top - 0.11);
  jaw.closePath();
  lay(slab(s, g, jaw, 0.044, red, 0.005), 0.044);
  // Bare where it bites, and the hammer's face on its cheek.
  const teeth = hang(g, V(0, 0, top - 0.05));
  for (let i = 0; i < 5; i++) {
    const o = mesh(new THREE.BoxGeometry(0.009, 0.046, 0.007), bare, teeth);
    o.position.set(-0.026 + i * 0.0135, 0, 0.002 + i * 0.0023);
    o.rotation.y = 0.78;
  }
  const face = hang(g, V(0.08, 0, top - 0.055), V(1, 0, 0));
  turned(
    s,
    face,
    [
      [0.024, -0.01],
      [0.022, 0.03],
      [0.034, 0.04],
      [0.036, 0.075],
      [0.031, 0.08],
      [0, 0.081],
    ],
    bare,
    32,
  );
  join(g);
}
