/**
 * The desert lizards' bones (docs/specs/drive-desert-lizards.md). They stand and strike like the
 * lizard men of the light blade fights, but each is only a few pieces to draw: all their metal is one
 * skin and all their cloth another, both moved by the same bones on the graphics chip.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildHand, turnHand, wristOf } from '@/components/blade/hands';
import {
  dressLizard,
  type LizardKind,
  lizardLimb,
  lizardMats,
  lizardPad,
} from '@/components/blade/lizard-man';
import { smooth, V } from '@/components/dali/solids';
import { ARM, bend, HIP_JOINT, LEG, SOLE } from '@/components/mothership/lantern-suit';
import { forge } from '@/components/ride/forge';

const UP = V(0, 1, 0);
const HIP = 0.95;
/** How far a step goes (m), before the lizard's size. */
const STEP = 0.52;
/** Steps in radians a second at a full run. */
const BEAT = 8.4;
/** How fast the ground should go by at a full run (m/s), for a lizard of size 1. */
export const PACE = (STEP * 2 * BEAT) / Math.PI;

export interface Stance {
  kind: LizardKind;
  size: number;
  /** How low it stands in its knees (m), and how far it leans (radians). */
  low: number;
  lean: number;
  /** A staff stands by him, held upright; a blade is carried low. */
  staff?: boolean;
}

export type BoneName =
  | 'hips'
  | 'chest'
  | 'neck'
  | `${'thigh' | 'knee' | 'shin' | 'foot' | 'arm' | 'elbow' | 'fore' | 'wrist' | 'hand'}${'L' | 'R'}`;

const ease = (x: number) => x * x * (3 - 2 * x);
const lay = (part: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => {
  part.position.copy(a).add(b).multiplyScalar(0.5);
  part.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
};

/** Where the blade is through a strike: [fist x, y, z, blade x, y, z], from the shoulder's height. */
const CUT: [number, number[]][] = [
  [0, [-0.4, 0.98, 0.3, -0.28, 0.12, 1]],
  [0.34, [-0.42, 1.72, -0.06, 0.1, 0.75, -0.7]],
  [0.42, [-0.36, 1.76, 0.02, 0.1, 0.85, -0.5]],
  [0.56, [0.02, 1.22, 0.6, 0.35, 0.1, 1]],
  [0.66, [0.22, 0.86, 0.44, 0.85, -0.42, 0.5]],
  [1, [-0.4, 0.98, 0.3, -0.28, 0.12, 1]],
];
const STAFF: [number, number[]][] = [
  [0, [-0.5, 1.2, 0.24, 0, 1, 0.03]],
  [0.36, [-0.46, 1.62, 0.02, -0.15, 0.9, -0.55]],
  [0.44, [-0.42, 1.64, 0.06, -0.1, 0.9, -0.45]],
  [0.58, [-0.1, 1.26, 0.58, 0.16, 0.2, 1]],
  [0.7, [0.06, 1.1, 0.52, 0.5, -0.05, 1]],
  [1, [-0.5, 1.2, 0.24, 0, 1, 0.03]],
];
/** Reads a line of poses at `t`, eased between them. */
export function through(line: [number, number[]][], t: number): number[] {
  const i = Math.max(
    1,
    line.findIndex(([at]) => at >= t),
  );
  const [[t0, a], [t1, b]] = [line[i - 1], line[i]];
  const k = ease(Math.min(1, Math.max(0, (t - t0) / (t1 - t0))));
  return a.map((v, n) => v + (b[n] - v) * k);
}

export class LizardBones {
  /** Everything hangs in here, at size 1; the lizard's own group scales it. */
  readonly root = new THREE.Group();
  readonly at = {} as Record<BoneName, THREE.Group>;
  readonly all: THREE.Group[] = [];
  readonly mats: ReturnType<typeof lizardMats>;
  private tail: ReturnType<typeof dressLizard>['tail'];
  private skull: ReturnType<typeof dressLizard>['skull'];
  private t = 0;
  private beat = 0;
  /** How far his free arm is up to point, 0 to 1, and which way. */
  private aim = 0;
  private aimed = 0;

  constructor(
    readonly s: Stance,
    env: THREE.Texture | null,
  ) {
    this.mats = lizardMats(env);
    const bone = (name: BoneName, g = new THREE.Group(), on: THREE.Object3D = this.root) => {
      this.at[name] = g;
      this.all.push(g);
      on.add(g);
      return g;
    };
    const hips = bone('hips');
    const chest = bone('chest');
    const { head, skull, tail } = dressLizard(this.mats, s.kind, chest, hips, env, false);
    this.tail = tail;
    this.skull = skull;
    skull.pose(0, 0.2, 1);
    this.all.push(...tail.links);
    const neck = bone('neck', new THREE.Group(), chest);
    neck.position.set(0, 0.58, 0);
    neck.add(head);
    for (const [n, side] of [
      ['L', 1],
      ['R', -1],
    ] as const) {
      const leg = lizardLimb(this.mats, s.kind, true).parts;
      (['thigh', 'knee', 'shin', 'foot'] as const).forEach((k, i) => {
        bone(`${k}${n}`, leg[i]);
      });
      const arm = lizardLimb(this.mats, s.kind, false).parts;
      (['arm', 'elbow', 'fore', 'wrist'] as const).forEach((k, i) => {
        bone(`${k}${n}`, arm[i]);
      });
      bone(`hand${n}`, buildHand(this.mats, side, 0.96).group);
      const pad = lizardPad(this.mats, s.kind);
      pad.position.set(side * 0.27, 0.49, 0);
      pad.rotation.z = -side * 0.35;
      chest.add(pad);
    }
    this.pose(0, 0, null);
  }

  /** `walk` 0 to 1; `strike` 0 to 1 through one blow, or null; `down` 0 to 1 as it falls. */
  pose(dt: number, walk: number, strike: number | null, down = 0, point: number | null = null) {
    const { at, s } = this;
    this.t += dt;
    this.beat += dt * BEAT * (0.35 + 0.65 * walk) * (walk > 0.01 ? 1 : 0);
    this.aim += ((point === null ? 0 : 1) - this.aim) * (1 - Math.exp(-5 * dt));
    this.aimed = point ?? this.aimed;
    const up = ease(this.aim);
    const hit = strike ?? 0;
    // Wound up, then thrown forward.
    const [wind, fall] = [
      smooth(0, 0.36, hit) * smooth(0.6, 0.45, hit),
      smooth(0.42, 0.58, hit) * smooth(1, 0.72, hit),
    ];
    const breath = Math.sin(this.t * 1.9);
    const sink = ease(Math.min(1, down * 1.25));
    const hip =
      HIP -
      s.low -
      0.07 * walk +
      Math.abs(Math.sin(this.beat)) * 0.045 * walk -
      0.1 * fall -
      0.5 * sink;
    at.hips.position.set(0, hip, 0.1 * fall);
    at.hips.rotation.set(0.05 * walk, 0.16 * Math.sin(this.beat) * walk, 0);
    at.chest.position.copy(at.hips.position);
    at.chest.rotation.set(
      s.lean + 0.2 * walk + 0.012 * breath - 0.2 * wind + 0.34 * fall + 0.75 * sink,
      -0.2 * Math.sin(this.beat) * walk - 0.55 * wind + 0.5 * fall,
      0.18 * sink,
      'YXZ',
    );
    // The head stays on you whatever the chest does.
    at.neck.rotation.set(
      -(at.chest.rotation.x - s.lean) * 0.75 + 0.45 * sink,
      -at.chest.rotation.y * 0.8,
      0,
    );
    this.root.updateMatrixWorld(true);
    const inv = this.root.matrixWorld.clone().invert();
    const from = (g: THREE.Object3D, x: number, y: number) =>
      V(x, y, 0).applyMatrix4(g.matrixWorld).applyMatrix4(inv);

    for (const [n, side] of [
      ['L', 1],
      ['R', -1],
    ] as const) {
      const ph = this.beat + (side > 0 ? 0 : Math.PI);
      const still = { x: side * 0.2, z: side > 0 ? 0.16 : -0.2, yaw: side * 0.42 };
      const z =
        still.z * (1 - walk) + Math.cos(ph) * STEP * walk + (side > 0 ? 0.3 * fall : -0.12 * fall);
      const lift = Math.max(0, -Math.sin(ph)) * 0.2 * walk;
      const ankle = V(still.x * (1 - 0.3 * walk), SOLE + lift, z);
      const yaw = still.yaw * (1 - 0.75 * walk);
      const hipAt = from(at.hips, side * HIP_JOINT[0], HIP_JOINT[1]);
      const knee = bend(
        hipAt,
        ankle,
        LEG[0],
        LEG[1],
        V(Math.sin(yaw) + side * 0.12, 0, Math.cos(yaw)),
      );
      lay(at[`thigh${n}`], hipAt, knee);
      at[`knee${n}`].position.copy(knee);
      at[`knee${n}`].rotation.y = yaw;
      lay(at[`shin${n}`], ankle, knee);
      at[`foot${n}`].position.copy(ankle);
      at[`foot${n}`].rotation.set(lift * 1.6, yaw, 0, 'YXZ');

      const shoulder = from(at.chest, side * 0.255, 0.48);
      const swing = Math.cos(ph) * walk;
      let palm: THREE.Vector3;
      let way: THREE.Vector3;
      if (side < 0) {
        const [x, y, z, a, b, c] = through(s.staff ? STAFF : CUT, hit);
        // A staff that stands on the ground stays there, whatever he does.
        const loose = s.staff ? Math.max(walk, Math.min(1, hit * 8), sink) : 1;
        palm = V(x, y + ((hip - HIP) * 0.8 + 0.01 * breath) * loose, z - swing * 0.05 + 0.1 * fall);
        way = V(a, b, c).normalize();
      } else {
        // The free hand is open for balance: low in front, out to the side in a blow.
        palm = V(
          0.42 + 0.14 * wind,
          0.98 + 0.03 * swing + 0.36 * wind + (hip - HIP) * 0.8 + 0.012 * breath,
          0.22 - swing * 0.26 + 0.2 * wind - 0.34 * fall,
        );
        way = V(0.25, 0.35, 1).normalize();
        if (up > 0.001) {
          // The whole arm goes out, a little over the shoulder, and the fist lies along it.
          const to = V(Math.sin(this.aimed), 0.12, Math.cos(this.aimed)).normalize();
          palm.lerp(shoulder.clone().addScaledVector(to, 0.72), up);
          way.lerp(V(0, 1, 0).addScaledVector(to, -to.y), up).normalize();
        }
      }
      palm.y = Math.max(0.12, palm.y - 0.45 * sink);
      const wrist = wristOf(palm, way, shoulder);
      const reach = ARM[0] + ARM[1];
      const far = wrist.distanceTo(shoulder) - reach * 0.99;
      if (far > 0) {
        const back = shoulder.clone().sub(wrist).setLength(far);
        wrist.add(back);
        palm.add(back);
      }
      const elbow = bend(shoulder, wrist, ARM[0], ARM[1], V(side * 0.8, -0.35, -0.6));
      lay(at[`arm${n}`], shoulder, elbow);
      at[`elbow${n}`].position.copy(elbow);
      lay(at[`fore${n}`], wrist, elbow);
      at[`elbow${n}`].quaternion.copy(at[`fore${n}`].quaternion);
      at[`wrist${n}`].position.copy(wrist);
      at[`wrist${n}`].quaternion.copy(at[`fore${n}`].quaternion);
      turnHand(at[`hand${n}`], palm, way, wrist);
    }
    this.tail.step(dt, 0, walk, this.beat, 0.35 * walk);
  }

  dispose() {
    this.skull.dispose();
    for (const m of Object.values(this.mats)) m.dispose();
  }
}

/** Which bones move a point, and how much each. */
export type Pull = (p: THREE.Vector3) => [BoneName, number][];

/** Gives every corner its bones; the geometry must stand where it does at rest. */
export function boned(
  g: THREE.BufferGeometry,
  index: Map<THREE.Object3D, number>,
  on: THREE.Object3D | null,
  bones: LizardBones,
  pull?: Pull,
) {
  const at = g.attributes.position;
  const [i4, w4] = [new Uint16Array(at.count * 4), new Float32Array(at.count * 4)];
  const p = V(0, 0, 0);
  for (let i = 0; i < at.count; i++) {
    if (pull) {
      const all = pull(p.fromBufferAttribute(at, i)).slice(0, 4);
      const sum = all.reduce((n, [, w]) => n + w, 0);
      all.forEach(([name, w], k) => {
        i4[i * 4 + k] = index.get(bones.at[name]) ?? 0;
        w4[i * 4 + k] = w / sum;
      });
    } else {
      i4[i * 4] = index.get(on as THREE.Object3D) ?? 0;
      w4[i * 4] = 1;
    }
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(i4, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(w4, 4));
  return g;
}

const only = (g: THREE.BufferGeometry, names: string[]) => {
  for (const n of Object.keys(g.attributes)) if (!names.includes(n)) g.deleteAttribute(n);
  return g;
};

/**
 * Turns the bones' hundred pieces into one skin of metal, one of light, and the lenses of the eyes
 * (which stay on the head). Every piece must have a bone over it.
 */
export function skinned(
  bones: LizardBones,
  cloth: { geo: THREE.BufferGeometry; pull: Pull }[],
  weaveMat: THREE.Material | null,
) {
  const { root, all, mats } = bones;
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const index = new Map<THREE.Object3D, number>(all.map((b, i) => [b, i]));
  const lots: Record<'metal' | 'light', THREE.BufferGeometry[]> = { metal: [], light: [] };
  const lens: THREE.BufferGeometry[] = [];
  let glass: THREE.Material | null = null;
  const neckInv = bones.at.neck.matrixWorld.clone().invert();
  const pieces: THREE.Mesh[] = [];
  root.traverseVisible((o) => {
    if (o instanceof THREE.Mesh) pieces.push(o);
  });
  for (const m of pieces) {
    const mat = m.material as THREE.MeshStandardMaterial;
    let on: THREE.Object3D | null = m;
    while (on && !index.has(on)) on = on.parent;
    const world = inv.clone().multiply(m.matrixWorld);
    if (mat instanceof THREE.MeshBasicMaterial) {
      const g = only(m.geometry.clone(), ['position', 'normal']).applyMatrix4(world);
      lots.light.push(boned(g.index ? g.toNonIndexed() : g, index, on, bones));
    } else if (mat === mats.suit) {
      const g = m.geometry.clone().applyMatrix4(world);
      lots.metal.push(boned(g, index, on, bones));
    } else if (m.parent?.name === 'eye') {
      glass = mat;
      const g = m.geometry.clone().applyMatrix4(neckInv.clone().multiply(m.matrixWorld));
      lens.push(g);
    } else {
      // Hands and hilts wear plain metal: they get the lizard's own.
      const g = forge([{ geo: m.geometry.clone(), colour: `#${mat.color.getHexString()}` }], 12);
      lots.metal.push(boned(g.applyMatrix4(world), index, on, bones));
    }
  }
  const skeleton = new THREE.Skeleton(
    all as unknown as THREE.Bone[],
    all.map((b) => inv.clone().multiply(b.matrixWorld).invert()),
  );
  for (const m of pieces) m.removeFromParent();
  // The open hands are never shown.
  root.traverse((o) => {
    if (o.visible) return;
    o.clear();
  });
  const out: THREE.SkinnedMesh[] = [];
  const add = (g: THREE.BufferGeometry, mat: THREE.Material) => {
    const m = new THREE.SkinnedMesh(g, mat);
    m.bind(skeleton, new THREE.Matrix4());
    // It leaps and falls: a ball that holds every pose.
    m.boundingSphere = new THREE.Sphere(V(0, 1.1, 0), 2.6);
    m.castShadow = true;
    out.push(m);
    return m;
  };
  add(mergeGeometries(lots.metal), mats.suit);
  add(mergeGeometries(lots.light), mats.glow).castShadow = false;
  if (cloth.length && weaveMat)
    add(
      mergeGeometries(cloth.map(({ geo, pull }) => boned(geo, index, null, bones, pull))),
      weaveMat,
    );
  for (const g of [...lots.metal, ...lots.light]) g.dispose();
  if (lens.length && glass) bones.at.neck.add(new THREE.Mesh(mergeGeometries(lens), glass));
  return { meshes: out, skeleton };
}
