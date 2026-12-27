/**
 * Who lies in the robot lounge (docs/specs/drive-towns.md, "The lounge"): five of the Rebels' painted
 * robots (components/town/folk.ts), stretched out on mattresses and couches. Nobody in here is in a
 * hurry: a head turns now and then, and one draws on the water pipe.
 *
 * Each is posed once on the shared bones (cowboy.ts) and then made into a few pieces, all that lies
 * still in one, so five of them cost no more to draw than one who walks.
 */

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Dressed } from '@/components/mothership/cowboy';
import { ARM, LEG, reach } from '@/components/mothership/lantern-suit';
import type { HeadKind } from '@/components/mothership/rebel-heads';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { FOLK } from '@/components/town/folk';
import type { P3, Solid } from '@/lib/art/lounge';
import { inLounge, LOUNGING } from './lounge-light';
import { PORT, rod } from './lounge-things';
import { inAir } from './mars-air';
import { later } from './slices';
import { V } from './town-kit';

/** Everybody in town is this much bigger than their bones (rebels.ts, components/town/scene.ts). */
export const SIZE = 1.92;

/** How somebody lies. Places are in the bed's own space (m): its head toward −z, y 0 on the floor. */
interface Pose {
  hips: P3;
  /** How far they lean back (π/2 flat on the back), and roll onto their right side. */
  back: number;
  roll?: number;
  /** The back's bend and the head's turn, on top of that (x, y, z). */
  chest: P3;
  head: P3;
  /** Left and right. */
  feet: readonly [P3, P3];
  knees: readonly [P3, P3];
  /** Hands, in the chest's own space and bones' size, and which way the elbows go. */
  hands: readonly [P3, P3];
  elbows: readonly [P3, P3];
}

export interface Spot {
  who: string;
  /** Where the middle of the bed is; y is how high its top is. */
  at: P3;
  turn: number;
  /** Its own mattress, across and along; none on a couch. */
  bed?: readonly [number, number];
  cloth: string;
  /** Cushions: x, y, z, how wide, how thick, and how far each leans. */
  pillows: readonly (readonly [number, number, number, number, number, number])[];
  pose: Pose;
  smokes?: boolean;
  /** What stands in the light of the lamp and the sun, roughly. */
  stands: readonly Solid[];
}

/** A place in a bed's space, in the room's. */
const inBed = (at: P3, turn: number, [x, y, z]: P3): P3 => [
  at[0] + x * Math.cos(turn) + z * Math.sin(turn),
  y,
  at[2] - x * Math.sin(turn) + z * Math.cos(turn),
];
/** Someone lying down is a rounded bar from the head to the hips, and one on to the feet. */
const lying = (at: P3, turn: number, head: P3, hips: P3, feet: P3): Solid[] => [
  { kind: 'bar', a: inBed(at, turn, head), b: inBed(at, turn, hips), r: 0.42 },
  { kind: 'bar', a: inBed(at, turn, hips), b: inBed(at, turn, feet), r: 0.26 },
];

const couchAt = (k: number, along: number): Pick<Spot, 'at' | 'turn'> => {
  const a = (k * Math.PI) / 4;
  const [r, s] = [9.95, along];
  // Along the wall.
  return {
    at: [Math.cos(a) * r - Math.sin(a) * s, 0.76, Math.sin(a) * r + Math.cos(a) * s],
    turn: -a,
  };
};

export const SPOTS: readonly Spot[] = [
  {
    // On his back in the middle of it all, hands behind his head, looking up at the lamp.
    who: 'white anvil',
    at: [-1.6, 0.42, -3.6],
    turn: -0.22,
    bed: [1.75, 4.1],
    cloth: '#94774f',
    pillows: [
      [0, 0.4, -1.55, 1.3, 0.42, 0],
      [0.1, 0.62, -1.75, 1.05, 0.36, 0.1],
    ],
    pose: {
      hips: [0, 0.68, 0.1],
      back: 1.46,
      chest: [0.24, 0, 0],
      head: [0.32, 0.15, 0],
      feet: [
        [0.3, 0.56, 1.84],
        [-0.22, 0.56, 1.02],
      ],
      knees: [
        [0.4, 1, 0],
        [-0.12, 1, 0.1],
      ],
      hands: [
        [0.09, 0.8, -0.15],
        [-0.09, 0.8, -0.16],
      ],
      elbows: [
        [1, 0.5, 0.1],
        [-1, 0.5, 0.1],
      ],
    },
    stands: lying([-1.6, 0, -3.6], -0.22, [0, 0.9, -1.7], [0, 0.75, 0.1], [0, 0.8, 1.5]),
  },
  {
    // On his side, propped on an elbow, one knee up.
    who: 'yellow anvil',
    at: [2.3, 0.42, 4.7],
    turn: -1.9,
    bed: [1.75, 4.1],
    cloth: '#6b4a30',
    pillows: [
      [-0.42, 0.38, -1.2, 1.3, 0.36, 0],
      [0.62, 0.4, -1.35, 0.95, 0.4, 0.5],
    ],
    pose: {
      hips: [0.22, 0.8, 0.25],
      back: 1.36,
      roll: -0.95,
      chest: [0.2, 0.1, 0.42],
      head: [0.1, 0.35, 0.25],
      feet: [
        [0, 0.55, 1.15],
        [0.27, 0.52, 1.95],
      ],
      knees: [
        [-0.55, 1, 0.1],
        [-1, 0.2, 0],
      ],
      hands: [
        [0.24, 0.02, 0.34],
        [-0.42, 0.36, 0.26],
      ],
      elbows: [
        [1, -0.2, -0.3],
        [-0.8, -1, 0],
      ],
    },
    stands: lying([2.3, 0, 4.7], -1.9, [0, 1.25, -1.4], [-0.1, 0.8, 0.2], [-0.1, 0.6, 1.8]),
  },
  {
    // Sunk into the cushions by the water pipe, its hose in his hand.
    who: 'two lines',
    at: [-3.9, 0.42, 3.7],
    turn: 2.05,
    bed: [2, 3.2],
    cloth: '#94774f',
    pillows: [
      [0, 0.42, -1.15, 1.6, 0.62, 0],
      [0.1, 0.85, -1.35, 1.35, 0.5, 0.1],
      [-0.75, 0.42, -0.4, 0.9, 0.42, 0.2],
    ],
    pose: {
      hips: [0, 0.74, -0.25],
      back: 0.82,
      chest: [0.2, 0, 0],
      head: [0.22, 0, 0],
      feet: [
        [0.32, 0.55, 0.85],
        [-0.12, 0.28, 1.72],
      ],
      knees: [
        [0.4, 1, 0.2],
        [-0.3, 1, 0],
      ],
      hands: [
        [0.2, 0.12, 0.42],
        [-0.15, 0.3, 0.42],
      ],
      elbows: [
        [1, -0.6, 0],
        [-1, -0.8, 0],
      ],
    },
    smokes: true,
    stands: lying([-3.9, 0, 3.7], 2.05, [0, 1.8, -1.2], [0, 0.8, -0.2], [0, 0.6, 1.5]),
  },
  {
    // Asleep along the couch behind the arches, a foot on the floor.
    who: 'green crate',
    ...couchAt(5, 0.2),
    cloth: '',
    pillows: [],
    pose: {
      hips: [0, 1.04, 0.1],
      back: 1.46,
      chest: [0.2, 0, 0.04],
      head: [0.2, 0.5, 0.1],
      feet: [
        [-0.05, 0.92, 1.85],
        [-1.05, 0.16, 0.95],
      ],
      knees: [
        [0.1, 1, 0],
        [-0.7, 1, 0.2],
      ],
      hands: [
        [0.06, 0.12, 0.23],
        [-0.05, 0.05, 0.24],
      ],
      elbows: [
        [1, -0.3, -0.2],
        [-1, -0.3, -0.2],
      ],
    },
    stands: [],
  },
  {
    // At the back, under the hanging carpet, seen first from the door: leaning back, arms wide.
    who: 'hammer',
    at: [-9.75, 0.76, 0],
    turn: Math.PI / 2,
    cloth: '',
    pillows: [],
    pose: {
      hips: [0, 0.98, 0.4],
      back: 1,
      chest: [0.26, 0.08, 0.05],
      head: [0.36, -0.15, 0.08],
      feet: [
        [0.7, 0.16, 1.9],
        [-0.35, 0.16, 2.2],
      ],
      knees: [
        [0.5, 1, 0.3],
        [-0.4, 1, 0.3],
      ],
      hands: [
        [0.66, 0.2, -0.14],
        [-0.36, -0.12, 0.3],
      ],
      elbows: [
        [0.4, -1, -0.4],
        [-0.4, -1, -0.4],
      ],
    },
    stands: [],
  },
];

const v3 = (p: P3) => V(p[0], p[1], p[2]);

/** Lays somebody down: `b.root` is in the bed's space and `SIZE` big. */
export function layDown(b: Dressed, pose: Pose) {
  b.root.scale.setScalar(SIZE);
  b.root.position.set(0, 0, 0);
  b.hips.position.copy(v3(pose.hips)).divideScalar(SIZE);
  b.hips.quaternion
    .setFromAxisAngle(V(1, 0, 0), -pose.back)
    .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), pose.roll ?? 0));
  b.chest.rotation.set(...pose.chest);
  b.head.rotation.set(...pose.head);
  const turn = b.hips.quaternion.clone().invert();
  b.legs.forEach((leg, i) => {
    const to = v3(pose.feet[i]).divideScalar(SIZE).sub(b.hips.position).applyQuaternion(turn);
    const knee = v3(pose.knees[i]).normalize().applyQuaternion(turn);
    reach(leg, LEG, to, knee, knee);
    // Toes up from the shin, let go of.
    leg.tip.rotation.set(0.25, i ? -0.3 : 0.3, 0);
  });
  b.arms.forEach((_, i) => {
    hand(b, i as 0 | 1, v3(pose.hands[i]), v3(pose.elbows[i]));
  });
}

function hand(b: Dressed, i: 0 | 1, to: THREE.Vector3, elbow: THREE.Vector3) {
  reach(b.arms[i], ARM, to, elbow, V(0, 0.4, 1));
}

/** One mesh for every material on `root`, but for what hangs on a `mover`, which stays free to turn. */
export function inFewPieces(root: THREE.Object3D, movers: readonly THREE.Object3D[]) {
  root.updateMatrixWorld(true);
  const lots = new Map<
    string,
    { on: THREE.Object3D; mat: THREE.Material; all: THREE.BufferGeometry[] }
  >();
  const old: THREE.Mesh[] = [];
  const [p, q, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    old.push(o);
    let on: THREE.Object3D = o;
    while (on !== root && !movers.includes(on)) on = on.parent as THREE.Object3D;
    const mat = o.material as THREE.Material;
    const g = (
      o.geometry.index ? o.geometry : mergeVertices(o.geometry)
    ).clone() as THREE.BufferGeometry;
    if (o instanceof THREE.SkinnedMesh) {
      const [at, face] = [g.attributes.position, g.attributes.normal];
      for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i);
        q.copy(p).addScaledVector(n.fromBufferAttribute(face, i), 0.002);
        o.applyBoneTransform(i, p);
        o.applyBoneTransform(i, q);
        at.setXYZ(i, p.x, p.y, p.z);
        q.sub(p).normalize();
        face.setXYZ(i, q.x, q.y, q.z);
      }
      g.deleteAttribute('skinIndex');
      g.deleteAttribute('skinWeight');
    }
    g.applyMatrix4(on.matrixWorld.clone().invert().multiply(o.matrixWorld));
    const key = `${on.uuid} ${mat.uuid} ${Object.keys(g.attributes).sort().join()}`;
    const lot = lots.get(key) ?? { on, mat, all: [] };
    lot.all.push(g);
    lots.set(key, lot);
  });
  for (const m of old) {
    m.removeFromParent();
    m.geometry.dispose();
    if (m instanceof THREE.SkinnedMesh) m.skeleton.dispose();
  }
  for (const { on, mat, all } of lots.values()) {
    const m = new THREE.Mesh(mergeGeometries(all) as THREE.BufferGeometry, mat);
    for (const g of all) g.dispose();
    on.add(m);
  }
}

/** How somebody draws on the pipe, in seconds: the hand goes up, stays, comes down, and rests. */
export const DRAW = { every: 13, up: 1.6, hold: 4, down: 5.6 } as const;
/** How far up the hand is at `t`, 0 to 1. */
export function drawn(t: number): number {
  const s = ((t % DRAW.every) + DRAW.every) % DRAW.every;
  const { smoothstep } = THREE.MathUtils;
  return smoothstep(s, 0, DRAW.up) * (1 - smoothstep(s, DRAW.hold, DRAW.down));
}

/** The hose, from the pipe's stem along the floor to a hand: moved by hand, it follows. */
class Hose {
  readonly mesh: THREE.Mesh;
  private at: THREE.BufferAttribute;
  constructor(private from: THREE.Vector3) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 7, 30, true);
    this.at = g.attributes.position as THREE.BufferAttribute;
    for (const a of [this.at, g.attributes.normal, g.index] as THREE.BufferAttribute[])
      a.setUsage(THREE.DynamicDrawUsage);
    const mat = new THREE.MeshStandardMaterial({ color: '#5c2418', roughness: 0.7 });
    this.mesh = new THREE.Mesh(
      g,
      inLounge(inAir(mat, { key: 'lounge-hose', ownSand: true, flat: true })),
    );
    this.mesh.frustumCulled = false;
    this.mesh.name = 'hose';
  }
  hold(to: THREE.Vector3) {
    const flat = to.clone().sub(this.from).setY(0);
    const c = new THREE.CatmullRomCurve3([
      this.from,
      this.from
        .clone()
        .addScaledVector(flat, 0.18)
        .add(V(0, -0.1, 0)),
      this.from.clone().addScaledVector(flat, 0.5).setY(0.55),
      to
        .clone()
        .add(V(0, -0.4, 0))
        .addScaledVector(flat, -0.08),
      to,
    ]);
    const side = V(-flat.z, 0, flat.x).normalize();
    const [p, up] = [V(0, 0, 0), V(0, 0, 0)];
    for (let i = 0; i <= 30; i++) {
      c.getPoint(1 - i / 30, p);
      up.copy(c.getTangent(1 - i / 30))
        .cross(side)
        .normalize();
      const r = 0.03 * (i < 3 ? 1.4 : 0.9 + 0.2 * (i % 2));
      for (let j = 0; j <= 7; j++) {
        const a = (j / 7) * Math.PI * 2;
        this.at.setXYZ(
          i * 8 + j,
          p.x + side.x * Math.cos(a) * r + up.x * Math.sin(a) * r,
          p.y + side.y * Math.cos(a) * r + up.y * Math.sin(a) * r,
          p.z + side.z * Math.cos(a) * r + up.z * Math.sin(a) * r,
        );
      }
    }
    this.at.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

/** Where the water pipe stands. */
export const PIPE: P3 = [-2.35, 0, 1.75];

/** Brings them all in, one after the other. */
export function loungers(room: THREE.Object3D) {
  SPOTS.slice(0, LOUNGING.most).forEach((s, k) => {
    later(() => {
      const folk = FOLK.find((f) => f.name === s.who);
      if (!folk) throw new Error(`Nobody called ${s.who}`);
      // Lying down, a poncho would stand up off them.
      const choice = {
        ...folk.choice,
        poncho: undefined,
        bare: true,
        body: folk.choice.body ?? 'grille',
      } as const;
      const b = rebelRobot(
        folk.kind.slice(6) as HeadKind,
        null,
        folk.choice.crate ? { ...choice, body: undefined } : choice,
        false,
      );
      const bed = new THREE.Group();
      bed.name = `lounger ${s.who}`;
      bed.position.set(s.at[0], 0.04, s.at[2]);
      bed.rotation.y = s.turn;
      bed.add(b.root);
      room.add(bed);
      layDown(b, s.pose);
      const arm = b.arms[1];
      inFewPieces(bed, s.smokes ? [b.head, arm.group, arm.low, arm.tip] : [b.head]);
      bed.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const m = o.material as THREE.Material;
        if (m instanceof THREE.MeshStandardMaterial && !m.userData.air)
          inAir(m, { ownSand: true, flat: true });
        inLounge(m);
      });
      const still = b.head.rotation.clone();
      const hose = s.smokes ? new Hose(V(PIPE[0], PORT, PIPE[2])) : null;
      if (hose) room.add(hose.mesh);
      const [rest, mouth, fist] = [v3(s.pose.hands[1]), V(-0.05, 0.58, 0.17), V(0, 0, 0)];
      const mouthpiece = new THREE.Mesh(
        rod(V(0, 0, 0), V(0, 0.16, 0), 0.012),
        inLounge(
          inAir(
            new THREE.MeshStandardMaterial({ color: '#b08040', metalness: 0.9, roughness: 0.3 }),
            { ownSand: true, flat: true, key: 'lounge-hose' },
          ),
        ),
      );
      if (hose) {
        mouthpiece.position.set(0, -0.1, 0.02);
        mouthpiece.rotation.x = 1.2;
        arm.tip.add(mouthpiece);
      }
      const move = (t: number) => {
        const late = t + k * 7.3;
        b.head.rotation.set(
          still.x + 0.05 * Math.sin(late * 0.31),
          still.y + 0.22 * Math.sin(late * 0.17) * Math.sin(late * 0.067 + 1),
          still.z + 0.04 * Math.sin(late * 0.23),
        );
        if (hose) {
          const up = drawn(t);
          hand(
            b,
            1,
            rest
              .clone()
              .lerp(mouth, up)
              .add(V(-0.08 * Math.sin(up * Math.PI), 0, 0.05)),
            v3(s.pose.elbows[1]),
          );
          b.head.rotation.x += 0.08 * up;
        }
        bed.updateMatrixWorld(true);
        if (hose) hose.hold(room.worldToLocal(arm.tip.localToWorld(fist.set(0, -0.1, 0.02))));
      };
      move(0);
      room.userData.moves = [...((room.userData.moves as unknown[]) ?? []), move];
    });
  });
}
