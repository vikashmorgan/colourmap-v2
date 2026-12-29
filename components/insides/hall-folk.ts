/** Who is in the generals' hall, each with his own gesture (docs/specs/drive-communist-insides.md). */

import * as THREE from 'three';
import { ball } from '@/components/jazz/furniture';
import { type Kit, place, tube, V } from '@/components/lake/kit';
import { Bodyguard, type Guard } from '@/components/mafia/bodyguards';
import { NOISE } from '@/components/space/hull-skin';
import { later } from '@/components/space/slices';
import { HALL } from '@/lib/art/communist-insides';
import { stuffedBear } from './bear';
import {
  ATTENTION,
  COLONELS,
  Crew,
  crowd,
  GENERAL,
  GUARDS,
  type Man,
  noting,
  OFFICERS,
  pointing,
  SALUTE,
  SCIENTISTS,
  SOLDIERS,
  WORKERS,
} from './crew';
import type { Many, P3 } from './room';

const { dais, door, bears } = HALL;

/** A cigar from `a` toward `b`, its end alight. */
export function cigar(k: Kit, a: P3, b: P3) {
  const [p, q] = [V(...a), V(...b)];
  const turn = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize());
  const long = p.distanceTo(q);
  const at = (u: number) => new THREE.Matrix4().compose(p.clone().lerp(q, u), turn, V(1, 1, 1));
  k.add(
    tube(0.0135, 0.0115, long, 14),
    { colour: '#4a2612', metal: 0, rough: 0.8, wood: 1 },
    at(0.5),
  );
  k.add(tube(0.0142, 0.0142, 0.014, 14), { colour: '#b8862f', metal: 1, rough: 0.3 }, at(0.28));
  k.add(ball(0.0135, 12), { colour: '#ff6a1c', metal: 0, rough: 1, glow: 3.4 }, at(1));
}

/** Where its smoke starts, in the general's own space. */
export const EMBER: P3 = [-0.5, 1.28, 0.6];

/** The noise alone: what bends a surface's light works in no vertex. */
const SOFT = NOISE.slice(0, NOISE.indexOf('vec3 bumped'));

/** One thread of smoke that rises, wavers and spreads. */
function thread(at: P3, clock: { value: number }): THREE.Mesh {
  const g = new THREE.PlaneGeometry(1, 1.5, 1, 40).translate(0, 0.75, 0);
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: clock },
    vertexShader: `varying vec2 vU; uniform float uT; ${SOFT}
      void main(){ vU = uv; float y = uv.y; float w = 0.03 + 0.34 * y * y; vec4 c = modelViewMatrix * vec4(0.0, position.y, 0.0, 1.0);
      c.x += (uv.x - 0.5) * w + (cNoise(vec3(y * 3.0 - uT * 0.5, 1.0, 2.0)) - 0.5) * 0.34 * y; gl_Position = projectionMatrix * c; }`,
    fragmentShader: `varying vec2 vU; uniform float uT; ${NOISE}
      void main(){ float x = vU.x * 2.0 - 1.0; float n = cFbm(vec3(vU.x * 3.0, vU.y * 5.0 - uT * 0.5, 3.0));
      float a = pow(max(0.0, 1.0 - x * x), 1.4) * smoothstep(0.28, 0.72, n + 0.25 * (1.0 - vU.y)) * pow(1.0 - vU.y, 1.1) * 0.62;
      gl_FragColor = vec4(vec3(0.92, 0.74, 0.58) * a, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const o = new THREE.Mesh(g, m);
  o.position.set(...at);
  return o;
}

/** A lump of the red rock, its veins still warm. */
function ore(k: Kit) {
  k.add(
    new THREE.DodecahedronGeometry(0.13, 1).scale(1.2, 0.85, 0.9),
    { colour: '#4a2418', metal: 0.1, rough: 0.9 },
    place(0.02, 1.27, 0.5),
  );
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    k.add(
      new THREE.OctahedronGeometry(0.035 + 0.02 * (i % 3), 0).scale(0.6, 1.5, 0.6),
      { colour: '#ff6a1c', metal: 0, rough: 0.2, glow: 0.5, wood: -1 },
      place(0.02 + Math.cos(a) * 0.09, 1.34 + 0.02 * (i % 3), 0.5 + Math.sin(a) * 0.07, a),
    );
  }
}

export function hallMen(): Man[] {
  const out: Man[] = [
    // Sunk in his chair, one arm along it, the cigar held away from him.
    {
      choice: GENERAL,
      who: 'few',
      at: [0, dais.y, dais.z],
      yaw: 0,
      big: 1.12,
      pose: {
        seat: 0.5,
        lean: -0.14,
        twist: 0.08,
        look: [0.06, 0.05, 0.05],
        hands: [
          [0.5, 0.8, 0.36],
          [-0.47, 1.14, 0.44],
        ],
        elbows: [
          [1, -0.5, -0.4],
          [-1, -0.7, -0.1],
        ],
        feet: [
          [0.27, 0.0, 0.52],
          [-0.24, 0.0, 0.66],
        ],
      },
      held: (k) => cigar(k, [-0.44, 1.2, 0.5], EMBER),
    },
    // Two behind him: hands behind the back; a hand on the chair, speaking into his ear.
    {
      choice: OFFICERS[2],
      who: 'few',
      at: [1.35, dais.y, dais.z - 0.75],
      yaw: -0.08,
      pose: {
        seat: null,
        hands: [
          [0.1, 0.92, -0.24],
          [-0.1, 0.94, -0.24],
        ],
        elbows: [
          [1, 0, -0.3],
          [-1, 0, -0.3],
        ],
        look: [0.04, 0, 0],
      },
    },
    {
      choice: OFFICERS[0],
      at: [-0.98, dais.y, dais.z - 0.78],
      yaw: 0.75,
      pose: {
        seat: null,
        lean: 0.3,
        hands: [
          [0.42, 1.42, 0.42],
          [-0.24, 0.9, 0.06],
        ],
        look: [0.12, 0.1, -0.1],
      },
    },
  ];
  // The lines along the carpet, face to face, a hand at every cap.
  // Asked 2026-12-29: "a few less dudes because there's too many in a row".
  const zs = [14.2, 9.2, 4.2];
  zs.forEach((z, i) => {
    for (const s of [-1, 1] as const)
      out.push({
        who: i ? 'most' : 'few',
        choice: SOLDIERS[(i * 2 + (s > 0 ? 1 : 0)) % SOLDIERS.length],
        at: [s * 2.15, 0, z],
        yaw: -s * (Math.PI / 2) + s * 0.12,
        pose: { ...SALUTE, look: [-0.04, -s * 0.3, 0] },
      });
  });
  // At the foot of the steps: two in white fur, not saluting, only watching you.
  for (const s of [-1, 1] as const)
    out.push({
      who: 'all',
      choice: GUARDS[s > 0 ? 0 : 1],
      at: [s * 2.5, 0, -7.6],
      yaw: -s * 0.2,
      big: 1.08,
      pose: { ...ATTENTION, look: [0, 0, 0] },
    });
  // Three colonels at the right of the steps, heavy with medals; across the carpet three miners who have come
  // up with what they found, and one who knows writes it down. Another shows the general his way.
  const colonel = (n: number, x: number, z: number, yaw: number, pose: Man['pose']) =>
    out.push({
      who: n === 1 ? 'few' : 'most',
      choice: COLONELS[n],
      at: [x, 0, z],
      yaw,
      pose,
      big: 1.04,
    });
  colonel(0, 2.35, -1.2, -1.15, { ...ATTENTION, look: [0, -0.25, 0] });
  colonel(1, 2.5, -2.7, -1.35, SALUTE);
  colonel(2, 2.35, -4.2, -1.0, {
    seat: null,
    hands: [
      [0.1, 0.92, -0.24],
      [-0.1, 0.94, -0.24],
    ],
    elbows: [
      [1, 0, -0.3],
      [-1, 0, -0.3],
    ],
    look: [-0.05, 0.2, 0],
  });
  out.push(
    {
      choice: WORKERS[0],
      who: 'few',
      at: [-2.3, 0, -1.3],
      yaw: 1.2,
      pose: {
        seat: null,
        lean: 0.06,
        hands: [
          [0.16, 1.16, 0.44],
          [-0.12, 1.16, 0.44],
        ],
        look: [0.1, 0, 0],
      },
      held: ore,
    },
    {
      choice: WORKERS[2],
      at: [-2.75, 0, -2.45],
      yaw: 1.45,
      pose: { ...ATTENTION, look: [0.05, 0.1, 0] },
    },
    { who: 'all', choice: WORKERS[5], at: [-2.9, 0, -0.35], yaw: 1.7, pose: { ...SALUTE } },
    { choice: SCIENTISTS[1], at: [-2.3, 0, -4.0], yaw: 0.35, ...noting() },
    {
      who: 'few',
      choice: SCIENTISTS[0],
      at: [-2.95, dais.y, dais.z + 0.75],
      yaw: 1.3,
      ...pointing(1.42),
    },
  );
  // The doors: each leaf held open by one man with both hands, his weight on it.
  for (const s of [-1, 1] as const)
    out.push({
      who: s > 0 ? 'most' : 'all',
      choice: OFFICERS[s > 0 ? 3 : 1],
      at: [s * 1.02, 0, door.z - 2.3],
      yaw: s * 1.15,
      pose: {
        seat: null,
        lean: 0.24,
        hands: [
          [0.16, 1.3, 0.46],
          [-0.16, 1.16, 0.46],
        ],
        look: [0, -s * 0.7, 0],
        feet: [
          [0.13, 0, 0.18],
          [-0.13, 0, -0.34],
        ],
      },
    });
  // Round the map: one points, one leans on both hands, one holds his chin.
  out.push(
    {
      who: 'all',
      choice: OFFICERS[3],
      at: [8.35, 0, 1.2],
      yaw: Math.PI / 2,
      pose: {
        seat: null,
        lean: 0.42,
        hands: [
          [0.22, 0.92, 0.5],
          [-0.02, 1.06, 0.62],
        ],
        look: [0.3, 0, 0],
      },
    },
    {
      who: 'all',
      choice: OFFICERS[1],
      at: [9.7, 0, -0.75],
      yaw: 0,
      pose: {
        seat: null,
        lean: 0.46,
        hands: [
          [0.3, 0.9, 0.5],
          [-0.3, 0.9, 0.5],
        ],
        look: [0.25, 0.1, 0],
      },
    },
    {
      who: 'all',
      choice: OFFICERS[0],
      at: [10.95, 0, 2.2],
      yaw: -Math.PI / 2,
      pose: {
        seat: null,
        lean: 0.1,
        hands: [
          [0.12, 1.14, 0.26],
          [-0.05, 1.46, 0.25],
        ],
        elbows: [
          [0.8, -0.8, 0.1],
          [-0.4, -1, 0.3],
        ],
        look: [0.3, 0, 0],
      },
    },
  );
  return out;
}

/** Two of the secret service: one beside the general, one where the carpet begins. */
export const SERVICE: { who: Guard; at: P3; yaw: number; from: number }[] = [
  { who: 'leather', at: [2.75, dais.y, dais.z + 0.35], yaw: -0.2, from: 7 },
  { who: 'ushanka', at: [-3.5, 0, 12.2], yaw: 0.55, from: 1 },
];

export function hallFolk(env: THREE.Texture | null, fine = true, many: Many = 'all') {
  const crew = new Crew(crowd(hallMen(), many), env, fine);
  const clock = { value: 0 };
  const s = 1.12;
  crew.group.add(thread([EMBER[0] * s, dais.y + EMBER[1] * s, dais.z + EMBER[2] * s], clock));
  const bear = (side: number) => {
    const b = stuffedBear(side < 0 ? 'tray' : 'paws', env, fine, many === 'few' ? 0.7 : 1);
    b.position.set(side * bears.x, 0.42, bears.z);
    b.rotation.y = -side * 0.3;
    b.scale.setScalar(1.12);
    crew.group.add(b);
  };
  for (const side of [-1, 1]) later(() => bear(side));
  const service: Bodyguard[] = [];
  for (const w of SERVICE.slice(0, many === 'few' ? 1 : undefined))
    later(() => {
      const g = new Bodyguard(w.who, env, { all: 1, most: 0.4, few: 0.3 }[many], w.from);
      g.group.scale.setScalar(1.06);
      g.group.position.set(...w.at);
      g.group.rotation.y = w.yaw;
      crew.group.add(g.group);
      crew.each.push(g.group);
      service.push(g);
    });
  return {
    group: crew.group,
    each: crew.each,
    update(t: number) {
      crew.update(t);
      for (const g of service) g.update(t);
      clock.value = t;
    },
  };
}
