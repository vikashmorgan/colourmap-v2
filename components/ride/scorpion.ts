/**
 * The scorpions of the Mars dunes (docs/specs/drive-lizard.md, "Scorpions"), in the lizard's own worn
 * copper: overlapping plates with light in the seams, a tail of jointed rings, and a glass bulb of
 * hot venom behind the sting. Claws and sting are pale copper, never black. The rules are
 * lib/art/scorpion.ts.
 *
 * In its own space +z is the way it faces, +x its left, and y is up from the sand it stands on.
 */

import * as THREE from 'three';
import { COPPER } from '@/components/space/copper';
import type { V3 } from '@/lib/art/lizard';
import type { Foe } from '@/lib/art/lizard-ride';
import { SNIP, STING, stuck, stuckFor } from '@/lib/art/scorpion';
import { POP_TIME } from '@/lib/art/space-crabs';
import { DARK, forge, horn, lathe, loft, moved, type Piece, RIM, V } from './forge';
import { lizardSkin, warmLight } from './skin';
import type { FoeView } from './termite';

/** Each has other metal and other venom. */
export const LOOKS = [
  { back: COPPER.copper, edge: COPPER.sand, limb: COPPER.burnt, venom: '#ff9a2c' },
  { back: '#8e3f26', edge: COPPER.copper, limb: '#6d3322', venom: '#ffd24a' },
  { back: COPPER.sand, edge: COPPER.burnt, limb: COPPER.copper, venom: '#ff5a2a' },
];
const CLAW = COPPER.sand;

/** The tail's rings, root to tip: how long and how thick (m). */
const TAIL: [number, number][] = [
  [1.1, 0.46],
  [1.15, 0.42],
  [1.2, 0.39],
  [1.2, 0.36],
  [1.25, 0.33],
];
const ROOT: V3 = [0, 1.45, -2.3];
/** How each ring leans, from straight back (0) over upright (90) to straight ahead (180), then the
 * sting itself. */
export const TAIL_POSE = {
  rest: [38, 72, 104, 136, 166, 222],
  wind: [22, 52, 80, 112, 148, 196],
  stab: [108, 148, 174, 194, 214, 238],
  limp: [8, 4, 0, -4, -8, 10],
};
type TailPose = number[];

/** Where the legs leave the body and where their feet rest. */
const LEGS = [1, -1].flatMap((side) =>
  [0, 1, 2, 3].map((i) => ({
    side,
    /** Two sets of four take turns. */
    set: (i + (side > 0 ? 0 : 1)) % 2,
    hip: [side * 0.78, 1.12, 1.25 - i * 0.55] as V3,
    foot: [side * [2.5, 3.05, 3.05, 2.6][i], 0, [2.7, 1.1, -0.9, -2.9][i]] as V3,
  })),
);
const THIGH = 1.75;
const SHIN = 2.35;
const STEP = { far: 1.05, time: 0.15, high: 0.55 };

const mixPose = (a: TailPose, b: TailPose, k: number) => a.map((v, i) => v + (b[i] - v) * k);
const smooth = (a: number, b: number, v: number) => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** How its tail stands, `since` seconds into a sting: back, held, over in a flash, and up again. */
export function tailAt(since: number, stays: number = STING.stuck): TailPose {
  const { wind, stab } = STING;
  if (since < wind) return mixPose(TAIL_POSE.rest, TAIL_POSE.wind, smooth(0, wind * 0.7, since));
  if (since < wind + stab)
    return mixPose(TAIL_POSE.wind, TAIL_POSE.stab, ((since - wind) / stab) ** 2);
  const up = smooth(wind + stab + stays - 0.5, wind + stab + stays, since);
  return mixPose(TAIL_POSE.stab, TAIL_POSE.rest, up);
}

/** A knee between a hip and a foot, bent up and out; the foot is drawn in if it is out of reach. */
export function jointOf(from: THREE.Vector3, to: THREE.Vector3, a: number, b: number, up: number) {
  const way = to.clone().sub(from);
  const d = Math.max(Math.abs(a - b) + 0.01, Math.min(a + b - 0.01, way.length()));
  way.normalize();
  const along = (a * a - b * b + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, a * a - along * along));
  const rise = V(0, up, 0).addScaledVector(way, -up * way.y);
  if (rise.lengthSq() < 1e-6) rise.set(0, 0, 1);
  rise.normalize();
  return {
    knee: from.clone().addScaledVector(way, along).addScaledVector(rise, off),
    end: from.clone().addScaledVector(way, d),
  };
}

/* ── Its pieces ────────────────────────────────────────────── */

/** The uv of a turned piece, as `n` plates round and `m` along. */
function plated(geo: THREE.BufferGeometry, n: number, m = 1) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n, uv.getY(i) * m);
  return geo;
}

/** The plates over its back, front to back: middle, half length, half width, half height. */
const PLATES: [number, number, number, number][] = [
  [0.1, 0.36, 1.12, 0.62],
  [-0.38, 0.37, 1.2, 0.67],
  [-0.88, 0.38, 1.17, 0.67],
  [-1.37, 0.36, 1.04, 0.62],
  [-1.82, 0.33, 0.85, 0.55],
  [-2.2, 0.28, 0.62, 0.48],
];
const HIGH = 1.2;

function bodyPieces(look: (typeof LOOKS)[number]): Piece[] {
  const pieces: Piece[] = [
    // The head shield: broad and low, a little notched in front.
    {
      geo: moved(
        loft(
          [
            [0.05, 1.06, 0.6, -0.5],
            [0.6, 1.08, 0.62, -0.5],
            [1.2, 0.98, 0.52, -0.42],
            [1.75, 0.78, 0.34, -0.3],
            [2.0, 0.52, 0.16, -0.18],
            [2.1, 0.02, 0, -0.04],
          ],
          2.7,
        ),
        [0, HIGH, 0],
      ),
      colour: look.back,
      plates: true,
    },
    // The dark core the light shines from between the plates.
    {
      geo: moved(
        new THREE.SphereGeometry(1, 20, 14),
        [0, HIGH - 0.04, -0.9],
        [0, 0, 0],
        [0.93, 0.5, 1.6],
      ),
      colour: DARK,
    },
  ];
  const ring = lathe(
    [
      [0.84, -1],
      [0.97, -0.82],
      [1.02, -0.2],
      [1.02, 0.5],
      [0.98, 1],
      [0.88, 1.04],
    ],
    28,
  );
  PLATES.forEach(([z, l, w, h], i) => {
    // Its far edge flares over the next one.
    const geo = plated(ring.clone(), 7);
    pieces.push({
      geo: moved(geo, [0, HIGH, z], [-Math.PI / 2, 0, 0], [w, l, h]),
      colour: i % 2 ? look.back : look.edge,
      plates: true,
    });
    // A keel along the middle of its back.
    pieces.push({
      geo: horn(
        [
          [0, HIGH + h * 0.96, z + l * 0.8],
          [0, HIGH + h * 1.12, z],
          [0, HIGH + h * 1.32, z - l * 1.15],
        ],
        0.11,
        0.02,
        0.7,
      ),
      colour: CLAW,
    });
  });
  // The round end its tail grows from.
  pieces.push({
    geo: moved(
      new THREE.SphereGeometry(1, 20, 14),
      [0, HIGH + 0.06, -2.3],
      [0, 0, 0],
      [0.54, 0.44, 0.42],
    ),
    colour: look.limb,
  });
  // The mount of its two great eyes, and its jaws.
  pieces.push({
    geo: moved(
      new THREE.SphereGeometry(1, 18, 12),
      [0, HIGH + 0.52, 1.0],
      [0, 0, 0],
      [0.36, 0.24, 0.42],
    ),
    colour: look.edge,
  });
  for (const x of [1, -1]) {
    pieces.push(
      { geo: moved(new THREE.TorusGeometry(0.17, 0.045, 10, 26), ...eyeAt(x)), colour: RIM },
      {
        geo: horn(
          [
            [x * 0.2, HIGH - 0.02, 1.9],
            [x * 0.26, HIGH - 0.06, 2.25],
            [x * 0.12, HIGH - 0.24, 2.5],
          ],
          0.17,
          0.03,
        ),
        colour: CLAW,
      },
    );
  }
  return pieces;
}
/** The two great eyes look up and out over its shoulders. */
const eyeAt = (x: number): [V3, V3] => [
  [x * 0.27, HIGH + 0.62, 1.2],
  [-0.5, x * 0.6, 0],
];
/** And three small ones at each front corner. */
const SMALL: V3[] = [1, -1].flatMap((x) =>
  [0, 1, 2].map((i): V3 => [x * (0.6 + i * 0.12), HIGH + 0.2 - i * 0.035, 1.84 - i * 0.17]),
);

function eyeLights(): THREE.BufferGeometry {
  const pieces: Piece[] = SMALL.map((at) => ({
    geo: moved(new THREE.SphereGeometry(0.06, 10, 8), at),
    colour: '#ffffff',
  }));
  for (const x of [1, -1])
    pieces.push({
      geo: moved(new THREE.SphereGeometry(0.15, 16, 10), ...eyeAt(x), [1, 1, 0.6]),
      colour: '#ffffff',
    });
  return forge(pieces);
}

function seamLights(): THREE.BufferGeometry {
  return forge(
    PLATES.slice(0, -1).map(([z, l, w, h]) => ({
      geo: moved(
        new THREE.TorusGeometry(1, 0.035, 6, 36),
        [0, HIGH, z - l * 1.02],
        [0, 0, 0],
        [w * 0.9, h * 0.9, 1],
      ),
      colour: '#ffffff',
    })),
  );
}

/** A limb one metre long up +y, thick in the middle, with a gold ring at its joint. */
const limb = (r: number, colour: string, seed: number) =>
  forge(
    [
      {
        geo: lathe(
          [
            [r * 0.55, 0],
            [r * 0.95, 0.06],
            [r, 0.3],
            [r * 0.72, 0.8],
            [r * 0.5, 1],
          ],
          14,
        ),
        colour,
      },
      {
        geo: moved(
          new THREE.TorusGeometry(r * 0.95, r * 0.13, 8, 18),
          [0, 0.1, 0],
          [Math.PI / 2, 0, 0],
        ),
        colour: RIM,
      },
      {
        geo: moved(new THREE.SphereGeometry(r * 0.62, 12, 8), [0, 1, 0], [0, 0, 0], [1, r, 1]),
        colour: DARK,
      },
    ],
    seed,
  );

/** The shin runs out into a pale point that stands on the sand. */
const shin = (colour: string) =>
  forge([
    {
      geo: lathe(
        [
          [0.1, 0],
          [0.15, 0.05],
          [0.13, 0.3],
          [0.075, 0.72],
        ],
        12,
      ),
      colour,
    },
    {
      geo: moved(new THREE.TorusGeometry(0.085, 0.022, 6, 14), [0, 0.7, 0], [Math.PI / 2, 0, 0]),
      colour: RIM,
    },
    {
      geo: lathe(
        [
          [0.075, 0.72],
          [0.06, 0.85],
          [0.008, 1],
        ],
        10,
      ),
      colour: CLAW,
    },
  ]);

/** A ring of the tail, one metre long up +y and one thick, with two keels along it. */
const tailRing = () => {
  const pieces: Piece[] = [
    {
      geo: plated(
        lathe(
          [
            [0.6, -0.02],
            [0.9, 0.05],
            [1.04, 0.3],
            [1.06, 0.72],
            [0.95, 0.92],
            [0.66, 0.99],
          ],
          20,
        ),
        5,
      ),
      colour: '#ffffff',
      plates: true,
    },
    {
      geo: moved(new THREE.SphereGeometry(0.62, 12, 8), [0, 1, 0], [0, 0, 0], [1, 0.4, 1]),
      colour: DARK,
    },
  ];
  for (const x of [0.62, -0.62])
    pieces.push({
      geo: horn(
        [
          [x, 0.35, -0.72],
          [x * 1.05, 0.68, -0.95],
          [x * 1.1, 0.95, -1.3],
        ],
        0.26,
        0.03,
      ),
      colour: CLAW,
    });
  return forge(pieces);
};

/** The sting's metal: a cage of three ribs round the bulb, and the long curved point. */
const stingMetal = () => {
  const pieces: Piece[] = [
    {
      geo: lathe(
        [
          [0.2, -0.05],
          [0.3, 0.05],
          [0.26, 0.18],
        ],
        16,
      ),
      colour: RIM,
    },
    {
      geo: horn(
        [
          [0, 0.86, 0],
          [0, 1.15, -0.1],
          [0, 1.5, 0.04],
          [0, 1.82, 0.36],
        ],
        0.21,
        0.012,
      ),
      colour: CLAW,
    },
    {
      geo: moved(new THREE.TorusGeometry(0.22, 0.05, 8, 20), [0, 0.88, 0], [Math.PI / 2, 0, 0]),
      colour: RIM,
    },
  ];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const [x, z] = [Math.cos(a), Math.sin(a)];
    pieces.push({
      geo: horn(
        [
          [x * 0.26, 0.1, z * 0.26],
          [x * 0.47, 0.45, z * 0.47],
          [x * 0.22, 0.88, z * 0.22],
        ],
        0.05,
        0.04,
      ),
      colour: RIM,
    });
  }
  return forge(pieces, 5);
};

/** A hand and its fixed finger: +z ahead, the other finger closes on it from +x. */
const hand = (colour: string) =>
  forge(
    [
      {
        geo: moved(new THREE.SphereGeometry(1, 22, 16), [0, 0, 0.5], [0, 0, 0], [0.5, 0.4, 0.74]),
        colour,
      },
      { geo: moved(new THREE.TorusGeometry(0.24, 0.06, 8, 20), [0, 0, -0.1]), colour: RIM },
      {
        geo: horn(
          [
            [-0.22, 0, 0.8],
            [-0.42, 0, 1.4],
            [-0.3, 0, 2.0],
            [0.06, 0, 2.4],
          ],
          0.25,
          0.02,
        ),
        colour: CLAW,
      },
      { geo: moved(new THREE.SphereGeometry(0.17, 14, 10), [0.28, 0, 0.98]), colour: DARK },
    ],
    3,
  );
const finger = () =>
  forge(
    [
      {
        geo: horn(
          [
            [0, 0, -0.1],
            [0.24, 0, 0.45],
            [0.14, 0, 1.0],
            [-0.2, 0, 1.42],
          ],
          0.2,
          0.02,
        ),
        colour: CLAW,
      },
    ],
    4,
  );

/* ── The whole animal ──────────────────────────────────────── */

export function buildScorpion(env: THREE.Texture | null, n: number): FoeView {
  const look = LOOKS[Math.abs(n) % LOOKS.length];
  const group = new THREE.Group();
  group.name = 'scorpion';
  const skin = lizardSkin(env);
  skin.emissive = new THREE.Color('#ffb070');
  skin.emissiveIntensity = 0;
  const light = warmLight(look.venom, 1.25);
  const seam = warmLight('#ff8a3a', 1);
  const venom = warmLight(look.venom, 1.2);
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#ffe2bc',
    roughness: 0.05,
    clearcoat: 1,
    transparent: true,
    opacity: 0.24,
    envMap: env,
    envMapIntensity: 2.2,
    depthWrite: false,
  });

  const one = (geo: THREE.BufferGeometry, mat: THREE.Material, name: string, shade = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = shade;
    group.add(m);
    return m;
  };
  const many = (geo: THREE.BufferGeometry, mat: THREE.Material, count: number, name: string) => {
    geo.setAttribute(
      'aSeed',
      new THREE.InstancedBufferAttribute(
        new Float32Array(count).map((_, i) => i * 1.37 + 0.4),
        1,
      ),
    );
    const m = new THREE.InstancedMesh(geo, mat, count);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.name = name;
    m.castShadow = true;
    group.add(m);
    return m;
  };
  one(forge(bodyPieces(look), n), skin, 'body');
  one(eyeLights(), light, 'eyes', false);
  one(seamLights(), seam, 'seams', false);
  const rings = many(tailRing(), skin, TAIL.length, 'tail');
  TAIL.forEach((_, i) => {
    rings.setColorAt(i, new THREE.Color(i % 2 ? look.back : look.edge));
  });
  const thighs = many(limb(0.2, look.limb, 0), skin, LEGS.length, 'thighs');
  const shins = many(shin(look.limb), skin, LEGS.length, 'shins');
  const arms = many(limb(0.27, look.limb, 0), skin, 4, 'arms');
  const hands = many(hand(look.back), skin, 2, 'hands');
  const fingers = many(finger(), skin, 2, 'fingers');
  const sting = new THREE.Group();
  sting.name = 'sting';
  const point = new THREE.Mesh(stingMetal(), skin);
  point.castShadow = true;
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), venom);
  drop.position.y = 0.48;
  drop.name = 'venom';
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 22, 16), glass);
  bulb.position.y = 0.48;
  bulb.renderOrder = 3;
  sting.add(point, drop, bulb);
  group.add(sting);

  const m = new THREE.Matrix4();
  const basis = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const size = V(1, 1, 1);
  const [ahead, up, side] = [V(0, 0, 1), V(0, 1, 0), V(1, 0, 0)];
  const Y = V(0, 1, 0);
  /** Turns `q` so +y runs from one point to another, its front toward `face`. */
  const between = (from: THREE.Vector3, to: THREE.Vector3, face: THREE.Vector3) => {
    up.subVectors(to, from).normalize();
    side.crossVectors(up, face).normalize();
    ahead.crossVectors(side, up);
    q.setFromRotationMatrix(basis.makeBasis(side, up, ahead));
  };
  const Z = V(0, 0, 1);

  /** Each foot: where it stands in the world, and the step it is in. */
  const feet = LEGS.map(() => ({ at: V(0, 0, 0), from: V(0, 0, 0), k: 1 }));
  let planted = false;
  let id = Number.NaN;
  const lean = new THREE.Quaternion();
  const tail = [...TAIL_POSE.rest];

  function drawTail(pose: TailPose, t: number, calm: number) {
    const at = V(...ROOT);
    pose.forEach((v, i) => {
      // It sways a little as it hangs over its back.
      tail[i] = v + calm * 4 * Math.sin(t * 1.9 - i * 0.7);
      const a = (tail[i] * Math.PI) / 180;
      const sway = calm * 0.07 * (i + 1) * 0.4 * Math.sin(t * 1.3 - i * 0.5);
      const way = V(Math.sin(sway), Math.sin(a), -Math.cos(a)).normalize();
      // The back of each ring is the outside of the curl.
      const out = V(0, Math.cos(a), Math.sin(a));
      if (i < TAIL.length) {
        const [long, r] = TAIL[i];
        const to = at.clone().addScaledVector(way, long);
        between(at, to, out);
        rings.setMatrixAt(i, m.compose(at, q, size.set(r, long, r)));
        at.copy(to);
      } else {
        between(at, at.clone().add(way), out);
        sting.position.copy(at);
        sting.quaternion.copy(q);
      }
    });
    size.set(1, 1, 1);
    rings.instanceMatrix.needsUpdate = true;
  }

  function drawArms(reach: number, spread: number, shut: number, t: number) {
    [1, -1].forEach((x, i) => {
      const breath = 0.06 * Math.sin(t * 1.7 + i * 2);
      const from = V(x * 0.62, HIGH, 1.7);
      const wrist = V(
        x * (1.55 + 0.95 * spread - 0.75 * reach),
        HIGH + 0.25 + breath + 1.25 * spread - 0.1 * reach,
        3.0 + 1.0 * reach - 0.5 * spread,
      );
      const elbow = jointOf(from, wrist, 1.15, 1.35, 1).knee;
      elbow.x += x * 0.3;
      between(from, elbow, Z);
      arms.setMatrixAt(i * 2, m.compose(from, q, size.set(1, from.distanceTo(elbow), 1)));
      between(elbow, wrist, Z);
      arms.setMatrixAt(
        i * 2 + 1,
        m.compose(elbow, q, size.set(1.15, elbow.distanceTo(wrist), 1.15)),
      );
      // The hands turn in to each other; the moving finger is the inner one.
      q.setFromEuler(new THREE.Euler(-0.15 - 0.5 * spread, -x * (0.22 + 0.2 * reach), 0, 'YXZ'));
      if (x > 0) q.multiply(new THREE.Quaternion().setFromAxisAngle(Z, Math.PI));
      m.compose(wrist, q, size.set(1, 1, 1));
      hands.setMatrixAt(i, m);
      const hinge = new THREE.Matrix4().compose(
        V(0.28, 0, 0.98),
        new THREE.Quaternion().setFromAxisAngle(Y, 0.62 * (1 - shut) - 0.12),
        size,
      );
      fingers.setMatrixAt(i, m.multiply(hinge));
    });
    for (const x of [arms, hands, fingers]) x.instanceMatrix.needsUpdate = true;
  }

  const w = V(0, 0, 0);
  /** Its feet stand still on the sand, and step in two sets of four when they are left behind. */
  function drawLegs(floor: (x: number, z: number) => number, dt: number, free: number, t: number) {
    const stand = free <= 0;
    group.updateMatrixWorld(true);
    const rest = LEGS.map(({ foot }) => {
      group.localToWorld(w.set(...foot));
      return V(w.x, floor(w.x, w.z), w.z);
    });
    if (stand && !planted)
      feet.forEach((f, i) => {
        f.at.copy(rest[i]);
        f.k = 1;
      });
    planted = stand;
    const busy = [0, 1].map((s) => feet.some((f, i) => LEGS[i].set === s && f.k < 1));
    LEGS.forEach((leg, i) => {
      const f = feet[i];
      const hip = V(...leg.hip);
      let to: THREE.Vector3;
      if (stand) {
        const far = f.at.distanceTo(rest[i]);
        if (f.k >= 1 && far > STEP.far && (!busy[1 - leg.set] || far > STEP.far * 2)) {
          f.from.copy(f.at);
          f.k = 0;
        }
        if (f.k < 1) {
          f.k = Math.min(1, f.k + dt / STEP.time);
          f.at.lerpVectors(f.from, rest[i], f.k);
          f.at.y += STEP.high * Math.sin(Math.PI * f.k);
        }
        to = group.worldToLocal(w.copy(f.at)).clone();
      } else {
        // Out of the sand they claw at the air.
        to = V(...leg.foot);
        to.x *= 1 - 0.12 * free;
        to.y += free * (0.5 + 0.45 * Math.sin(t * 17 + i * 1.9));
      }
      const { knee, end } = jointOf(hip, to, THIGH, SHIN, 1);
      between(hip, knee, Z);
      thighs.setMatrixAt(i, m.compose(hip, q, size.set(1, THIGH, 1)));
      between(knee, end, Z);
      shins.setMatrixAt(i, m.compose(knee, q, size.set(1, SHIN, 1)));
    });
    size.set(1, 1, 1);
    thighs.instanceMatrix.needsUpdate = true;
    shins.instanceMatrix.needsUpdate = true;
  }

  return {
    group,
    kind: 'scorpion',
    update(t, c: Foe, floor, dt) {
      const act = c.scorpion?.act ?? 'hunt';
      const stays = c.scorpion ? stuckFor(c.scorpion) : STING.stuck;
      const held = !!c.scorpion && stuck(c, c.scorpion);
      const [x, z] = c.pos;
      if (c.id !== id) planted = false;
      const fresh = c.id !== id;
      id = c.id;
      const pop = c.state === 'pop' ? c.since / POP_TIME : 0;
      // It lies along the slope, and comes up nose first.
      up.set(floor(x - 2, z) - floor(x + 2, z), 4, floor(x, z - 2) - floor(x, z + 2)).normalize();
      const want = new THREE.Quaternion()
        .setFromUnitVectors(Y, up)
        .multiply(new THREE.Quaternion().setFromAxisAngle(Y, c.yaw));
      const over = c.y - floor(x, z);
      const rear =
        act === 'burst'
          ? -0.75 * Math.sin(Math.PI * smooth(0, 0.7, c.since))
          : act === 'dive'
            ? 0.5 * smooth(0, 0.4, c.since)
            : act === 'sting'
              ? -0.12 * smooth(0, STING.wind, c.since) +
                0.24 * smooth(STING.wind, STING.wind + STING.stab, c.since) -
                0.12 * smooth(STING.wind + STING.stab, STING.wind + STING.stab + stays, c.since)
              : 0;
      want.multiply(new THREE.Quaternion().setFromAxisAngle(side.set(1, 0, 0), rear));
      lean.slerp(want, fresh ? 1 : 1 - Math.exp(-14 * dt));
      group.quaternion.copy(lean);
      group.position.set(x, c.y, z);
      group.scale.setScalar(1 + 0.25 * pop);

      const out = act === 'burst' ? 1 - smooth(0.45, 0.7, c.since) : act === 'dive' ? 0.3 : 0;
      const free = Math.abs(over) > 0.05 && act !== 'hunt' ? Math.max(0.05, out) : 0;
      const wind = act === 'sting' ? smooth(0, STING.wind * 0.6, c.since) : 0;
      const hit = act === 'sting' ? smooth(STING.wind, STING.wind + STING.stab, c.since) : 0;
      drawTail(
        pop > 0
          ? mixPose(TAIL_POSE.rest, TAIL_POSE.limp, pop)
          : act === 'sting'
            ? tailAt(c.since, stays)
            : TAIL_POSE.rest,
        t,
        act === 'sting' || pop > 0 ? 0 : 1,
      );
      const snip = act === 'snip' ? c.since / SNIP.time : 0;
      const thrust = Math.sin(Math.PI * Math.min(1, snip)) ** 0.7;
      drawArms(
        thrust || 0,
        Math.max(out, 0.8 * (wind - hit)),
        snip > 0 ? smooth(SNIP.at - 0.15, SNIP.at, snip) : 0.25 + 0.2 * Math.sin(t * 2.3 + c.id),
        t,
      );
      drawLegs(floor, dt, free, t);
      // The venom boils up before it stabs. While its sting is stuck it throbs: shoot it now.
      const throb = held ? 1.5 + 0.7 * Math.sin(t * 16) : 0;
      const boil = 1 + 1.6 * (wind - hit) + 0.12 * Math.sin(t * 5) + throb;
      venom.color.set(look.venom).multiplyScalar(1.2 * boil);
      drop.scale.setScalar(0.92 + 0.3 * (wind - hit) + 0.12 * throb + 0.03 * Math.sin(t * 7));
      skin.emissiveIntensity = Math.max(c.hurt * 0.25, pop);
    },
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
      for (const x of [skin, light, seam, venom, glass]) x.dispose();
    },
  };
}
