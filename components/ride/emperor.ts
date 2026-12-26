/**
 * Emperor Tantrum himself, moving (docs/specs/drive-tantrum.md): scowling in the saddle, stomping
 * over the sand, swinging his gold blade, flat on his bottom with his hair off. His body is in
 * metres of a man 1.8 tall, its feet at 0; +z is the way he faces. How he looks is tantrum-look.ts.
 */

import * as THREE from 'three';
import { disposeAll } from '@/components/drive/delta-rig';
import { DOWN, EMPEROR, LOBSTER, THROWN } from '@/lib/art/tantrum-boss';
import { fuse } from './lobster';
import { sleeve, tantrumHead, tantrumMats, tantrumSuit, trouserLeg } from './tantrum-look';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
type P3 = [number, number, number];
const ARM = [0.33, 0.32] as const;
const LEG = [0.46, 0.46] as const;
const HIPS = 0.92;
const BLADE = 1.15;

export type Mood =
  | 'ride'
  | 'up'
  | 'spent'
  | 'fly'
  | 'dazed'
  | 'chase'
  | 'swing'
  | 'rage'
  | 'dance'
  | 'beaten';

export interface EmperorPose {
  mood: Mood;
  /** Seconds in this mood. */
  since: number;
  /** Strides taken, and how fast he goes, 0 to 1. */
  step: number;
  pace: number;
}

/** Where everything of him goes, round his hips: `l` is his left. */
interface Stand {
  /** Hips' height, and how he sits back. */
  hips: number;
  lean: number;
  twist: number;
  roll: number;
  /** Head: down, turned, tipped. */
  head: P3;
  /** Hands from his shoulders, feet from his hips. */
  hands: [P3, P3];
  feet: [P3, P3];
  /** Which way the blade points. */
  blade: P3;
  tie: [number, number];
  /** How far his hips are off to his left. */
  sway?: number;
}

const mix = (a: P3, b: P3, k: number): P3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];
const ease = (k: number) => {
  const u = Math.max(0, Math.min(1, k));
  return u * u * (3 - 2 * u);
};

/** The dance's beat: each fist once in this long (s). */
export const BEAT = 1.03;
/** Fists, then his hands apart and together, then one finger up, and again (s). */
const TURNS = [6.2, 8.7, 11];

/** The dance: he hardly moves his feet. Fists pump by turns, hips go from side to side, chin up; and
 * in between he makes a speech with his hands. */
function dance(since: number, t: number): Stand {
  const q = (t / BEAT) * Math.PI * 2;
  const s = Math.sin(q);
  // One of the three, fading into the next.
  const at = since % TURNS[2];
  const on = (from: number, to: number) =>
    ease((at - from) / 0.35 + (from ? 0 : 1)) * (1 - ease((at - to) / 0.35));
  const [wide, point] = [on(TURNS[0], TURNS[1]), on(TURNS[1], TURNS[2] - 0.35)];
  const fist = (o: number, x: number): P3 => {
    const k = Math.sin(q + o);
    return [x * 0.02, -0.2 + 0.15 * k, 0.34 + 0.09 * k];
  };
  const apart = 0.13 + 0.13 * Math.sin(q);
  const hands = (x: number, o: number): P3 => {
    const speech: P3 = [x * (apart - 0.12), -0.14, 0.42];
    // His left on his belt, his right up beside his face, jabbing.
    const jab: P3 = x > 0 ? [0.06, -0.42, 0.24] : [-0.1, 0.2 + 0.09 * Math.sin(q * 2), 0.34];
    return mix(mix(fist(o, x), speech, wide), jab, point);
  };
  const sway = 0.075 * s;
  return {
    hips: HIPS - 0.05 + 0.028 * Math.cos(q * 2),
    lean: -0.1,
    twist: 0.14 * s,
    roll: -0.1 * s,
    sway,
    head: [-0.14 + 0.06 * Math.cos(q * 2), -0.1 * s + 0.2 * Math.sin(t * 0.7), 0.08 * s],
    hands: [hands(1, 0), hands(-1, Math.PI)],
    feet: [
      [0.2 - sway, -HIPS + 0.05 + 0.04 * Math.max(0, -s), 0],
      [-0.2 - sway, -HIPS + 0.05 + 0.04 * Math.max(0, s), 0],
    ],
    blade: [-0.45, 0.15, -0.9],
    tie: [0.14 * s, 0.05],
  };
}

/** How he holds himself. Pure, so that it can be tested. */
export function standOf({ mood, since, step, pace }: EmperorPose, t: number): Stand {
  const s = Math.sin(step);
  if (mood === 'dance') return dance(since, t);
  if (mood === 'ride' || mood === 'up' || mood === 'spent') {
    // Never pleased: hunched over the reins, shaking his head, blade up when it is time.
    const up = mood === 'up' ? ease(since / 0.3) : 0;
    const hop = 0.03 * Math.abs(s) * pace;
    const bang = mood === 'spent' ? 0.12 * Math.sin(t * 16) : 0;
    // One hand off the reins now and then, to tell the desert how it is.
    const tell = mood === 'ride' ? ease(Math.sin(t * 1.25) * 3 - 0.6) : 0;
    const say: P3 = [0.02, 0.02 + 0.1 * Math.sin(t * 8), 0.42];
    return {
      hips: hop,
      lean: 0.2 - 0.35 * up,
      twist: 0.08 * Math.sin(t * 1.3) - 0.3 * up,
      roll: 0.05 * s * pace,
      head: [0.2 - 0.25 * up, 0.22 * Math.sin(t * 2.7) * (1 - up), 0.06 * Math.sin(t * 1.9)],
      hands: [
        mix(mix([-0.05, -0.32 + bang, 0.42], say, tell), [0.18, 0.2, 0.35], up),
        mix([-0.12, -0.38, 0.3], [-0.12, 0.52, 0.1], up),
      ],
      feet: [
        [0.36, -0.56, 0.2],
        [-0.36, -0.56, 0.2],
      ],
      blade: mix([-0.55, 0.75, 0.25], [-0.15, 1, -0.1], up),
      tie: [0.35 * s * pace, 0.25 + 0.5 * pace],
    };
  }
  if (mood === 'fly') {
    const w = (o: number) => 0.2 * Math.sin(t * 22 + o);
    return {
      hips: HIPS,
      lean: -0.5,
      twist: 0,
      roll: 0,
      head: [-0.3, 0, 0],
      hands: [
        [0.42, 0.3 + w(0), 0.1],
        [-0.42, 0.3 + w(2), 0.1],
      ],
      feet: [
        [0.4, -0.62, 0.35 + w(1)],
        [-0.4, -0.62, 0.35 + w(3)],
      ],
      blade: [-0.6, 0.8, 0],
      tie: [w(1) * 3, 0.9],
    };
  }
  if (mood === 'dazed' || mood === 'beaten') {
    const u = ease((since - (THROWN.dazed - 0.45)) / 0.45) * (mood === 'dazed' ? 1 : 0);
    const reel = 0.16 * Math.sin(t * 3.2);
    const sit: Stand = {
      hips: 0.2,
      lean: -0.12 + 0.08 * Math.cos(t * 3.2),
      twist: 0,
      roll: reel * 0.6,
      head: [0.1 + 0.12 * Math.cos(t * 3.2), 0, reel * 1.6],
      hands: [
        [0.24, -0.5, -0.2],
        [-0.24, -0.5, -0.2],
      ],
      feet: [
        [0.34, -0.1, 0.82],
        [-0.34, -0.1, 0.82],
      ],
      blade: [-1, 0.02, 0.35],
      tie: [reel, 0.2],
    };
    return u > 0
      ? {
          ...sit,
          hips: 0.2 + (HIPS - 0.2) * u,
          feet: [
            mix(sit.feet[0], [0.16, -HIPS + 0.05, 0], u),
            mix(sit.feet[1], [-0.16, -HIPS + 0.05, 0], u),
          ],
        }
      : sit;
  }
  if (mood === 'rage') {
    // Both feet by turns, both arms up and down, shouting at the sky.
    const q = t * 15;
    const foot = (o: number, x: number): P3 => [
      x,
      -HIPS + 0.05 + 0.3 * Math.max(0, Math.sin(q + o)),
      0.05,
    ];
    return {
      hips: HIPS - 0.06 + 0.04 * Math.abs(Math.cos(q)),
      lean: -0.15 + 0.12 * Math.sin(q * 0.5),
      twist: 0.25 * Math.sin(q * 0.5),
      roll: 0.12 * Math.sin(q),
      head: [-0.35, 0.3 * Math.sin(q * 0.7), 0.1 * Math.sin(q)],
      hands: [
        [0.28, 0.25 + 0.28 * Math.sin(q), 0.22],
        [-0.28, 0.25 - 0.28 * Math.sin(q), 0.22],
      ],
      feet: [foot(0, 0.17), foot(Math.PI, -0.17)],
      blade: [-0.5, 0.8, 0.3 * Math.sin(q)],
      tie: [0.7 * Math.sin(q * 0.5), 0.3],
    };
  }
  // The angry walk: belly first, toes out, knees high, one fist pumping.
  const foot = (o: number, x: number): P3 => {
    const a = step + o;
    return [
      x * (1 + 0.5 * pace),
      -HIPS + 0.05 + 0.3 * pace * Math.max(0, Math.sin(a)),
      0.4 * pace * Math.cos(a),
    ];
  };
  const walk: Stand = {
    hips: HIPS - 0.05 * pace + 0.05 * pace * Math.abs(s),
    lean: 0.16 * pace,
    twist: 0.32 * pace * s,
    roll: 0.22 * pace * s,
    head: [0.12 + 0.1 * pace * Math.abs(s), -0.2 * pace * s, -0.12 * pace * s],
    hands: [
      [0.2, -0.3 + 0.18 * pace * s, 0.22 - 0.35 * pace * s],
      [-0.2, -0.36, 0.05 + 0.1 * pace * s],
    ],
    feet: [foot(Math.PI, 0.13), foot(0, -0.13)],
    blade: [-0.45, 0.15, -0.9],
    tie: [0.6 * pace * s, 0.2 * pace],
  };
  if (mood === 'chase') return walk;
  // Up over his head, and down across you.
  const k = since / EMPEROR.lands;
  const back = ease(k * 1.6);
  const cut = ease((k - 0.7) / 0.4);
  const hand = mix(mix([-0.2, -0.36, 0.05], [-0.15, 0.5, -0.05], back), [0.1, -0.3, 0.5], cut);
  return {
    ...walk,
    lean: -0.15 * back + 0.5 * cut,
    twist: -0.5 * back + 1 * cut,
    hands: [mix([0.2, -0.3, 0.2], [0.35, -0.1, -0.2], cut), hand],
    blade: mix(mix([-0.45, 0.15, -0.9], [-0.2, 0.6, -0.8], back), [0.5, -0.25, 1], cut),
  };
}

/** The middle joint of a limb from `a` to `b`, bent toward `pole`; `b` comes nearer if too far. */
export function bendAt(
  a: THREE.Vector3,
  b: THREE.Vector3,
  l0: number,
  l1: number,
  pole: THREE.Vector3,
) {
  const way = b.clone().sub(a);
  const d = Math.min(way.length(), (l0 + l1) * 0.999);
  way.normalize();
  b.copy(a).addScaledVector(way, d);
  const x = (l0 * l0 - l1 * l1 + d * d) / (2 * d);
  const out = pole.clone().addScaledVector(way, -pole.dot(way)).normalize();
  return a
    .clone()
    .addScaledVector(way, x)
    .addScaledVector(out, Math.sqrt(Math.max(0, l0 * l0 - x * x)));
}

const UP = v(0, 1, 0);
/** Lays a part, built along y round its middle, from one point to another. */
function span(g: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  g.position.copy(a).add(b).multiplyScalar(0.5);
  g.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
}

/** Gold stars go round a head that was hit. */
function halo(gold: THREE.Material) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    const r = i % 2 ? 0.045 : 0.1;
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false });
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Mesh(geo, gold);
    const a = (i / 7) * Math.PI * 2;
    s.position.set(Math.cos(a) * 0.5, 0.05 * Math.sin(a * 2), Math.sin(a) * 0.5);
    s.rotation.y = -a + Math.PI / 2;
    g.add(s);
  }
  fuse(g);
  return g;
}

export function buildEmperor(env: THREE.Texture | null) {
  const m = tantrumMats(env);
  const group = new THREE.Group();
  const hips = new THREE.Group();
  const chest = new THREE.Group();
  const neck = new THREE.Group();
  group.add(hips);
  hips.add(chest);
  const seat = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 12), m.suit);
  seat.scale.set(1.08, 0.72, 1.02);
  seat.position.y = -0.03;
  hips.add(seat);
  const suit = tantrumSuit(m);
  chest.add(suit.group, neck);
  neck.position.y = 0.58;
  const face = tantrumHead(m, env);
  // A head too big for him.
  face.head.scale.setScalar(0.3);
  face.head.position.set(0, 0.34, 0.02);
  neck.add(face.head);
  const stars = halo(m.gold);
  stars.position.y = 0.85;
  stars.visible = false;
  neck.add(stars);
  const arms = [0, 1].map(() => sleeve(m, ...ARM).parts);
  const legs = [0, 1].map(() => trouserLeg(m, ...LEG).parts);
  for (const l of [...arms, ...legs]) hips.add(...l);

  const blade = new THREE.Group();
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.26, 12), m.gold);
  blade.add(hilt);
  for (const [r, c, a] of [
    [0.022, '#fff3d0', 1],
    [0.042, '#ffb52a', 0.5],
    [0.085, '#ff8a10', 0.2],
  ] as const) {
    const glow = new THREE.Mesh(
      new THREE.CapsuleGeometry(r, BLADE, 4, 10),
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: a < 1,
        opacity: a,
        blending: a < 1 ? THREE.AdditiveBlending : THREE.NormalBlending,
        depthWrite: a === 1,
        toneMapped: false,
      }),
    );
    glow.position.y = 0.13 + BLADE / 2;
    blade.add(glow);
  }
  hips.add(blade);
  group.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = !o.material.transparent;
  });
  const wig = face.hair;
  const worn = { parent: face.head, at: wig.position.clone() };

  return {
    group,
    /** His head, for the camera. */
    head: face.head,
    /** His hair, on his head or in the sand. */
    wig,
    /** `sits`: his hips are where the group is, in a saddle. */
    update(t: number, pose: EmperorPose) {
      const p = standOf(pose, t);
      hips.position.set(p.sway ?? 0, p.hips, 0);
      // Nothing in his fists but the beat.
      blade.visible = pose.mood !== 'dance';
      hips.rotation.set(0, 0, 0);
      group.rotation.x = pose.mood === 'fly' ? -pose.since * 7 : 0;
      chest.rotation.set(p.lean, p.twist, p.roll);
      chest.updateMatrix();
      neck.rotation.set(p.head[0], p.head[1], p.head[2]);
      suit.lay(p.tie[0], p.tie[1]);
      arms.forEach((a, i) => {
        const s = i === 0 ? 1 : -1;
        const from = v(s * 0.275, 0.485, -0.01).applyMatrix4(chest.matrix);
        const hand = v(...p.hands[i]).add(from);
        const elbow = bendAt(from, hand, ARM[0], ARM[1], v(s * 0.8, -0.5, -0.6));
        span(a[0], from, elbow);
        a[1].position.copy(elbow);
        span(a[2], hand, elbow);
        a[3].position.copy(hand);
        a[3].quaternion.copy(a[2].quaternion);
        if (i === 0) return;
        blade.position.copy(hand);
        blade.quaternion.setFromUnitVectors(UP, v(...p.blade).normalize());
        blade.translateY(0.02);
      });
      const sits = p.hips < 0.5;
      legs.forEach((l, i) => {
        const s = i === 0 ? 1 : -1;
        const from = v(s * 0.1, -0.04, 0);
        // The feet are placed on the ground, however the hips rise and fall.
        const low = sits ? 0 : HIPS - p.hips;
        const foot = v(...p.feet[i]).add(v(0, low, 0));
        const knee = bendAt(from, foot, LEG[0], LEG[1], v(s * (sits ? 1 : 0.35), 0.5, 1));
        span(l[0], from, knee);
        l[1].position.copy(knee);
        span(l[2], foot, knee);
        l[3].position.copy(foot);
        l[3].rotation.set(sits ? -0.5 : 0, s * 0.42, 0);
      });
      const out = pose.mood === 'beaten';
      const silly = out || (pose.mood === 'dazed' && pose.since < THROWN.dazed - 0.4);
      face.silly(silly);
      stars.visible = silly;
      stars.rotation.y = t * 3;
      // Beaten, his hair takes off by itself and comes down in the sand beside him.
      if (out && wig.parent !== group) {
        group.add(wig);
        wig.scale.setScalar(0.3 * 1.25);
      }
      if (!out && wig.parent !== worn.parent) {
        worn.parent.add(wig);
        wig.position.copy(worn.at);
        wig.scale.setScalar(1);
        wig.rotation.set(0, 0, 0);
      }
      wig.visible = true;
      if (out) {
        const u = Math.min(1, pose.since / 1.5);
        wig.position.set(0.9 * u, 1.1 * (1 - u) + 5.2 * u * (1 - u) + 0.06, 1.1 * u);
        wig.rotation.set(9 * (1 - u) + 0.1, 14 * (1 - u) + 0.6, 0);
      } else if (pose.mood === 'chase' || pose.mood === 'rage' || pose.mood === 'ride') {
        // It lifts off his forehead with every stamp.
        const k = pose.mood === 'rage' ? 1 : pose.pace;
        wig.rotation.x = -0.16 * k * Math.abs(Math.sin(pose.mood === 'rage' ? t * 15 : pose.step));
      } else wig.rotation.x = 0;
      // He sinks into the sand at the very end.
      hips.position.y -= out ? 1.6 * ease((pose.since - (DOWN - 1)) / 1) : 0;
    },
    dispose: () => disposeAll(group),
  };
}
export type EmperorView = ReturnType<typeof buildEmperor>;

/** What the lobster does, as his mood in the saddle. */
export const moodOn = (act: string, t: number): Mood =>
  act === 'dance'
    ? 'dance'
    : act === 'wind' || act === 'raise' || act === 'charge'
      ? 'up'
      : act === 'spent' && t > LOBSTER.tired * 0.2
        ? 'spent'
        : 'ride';
