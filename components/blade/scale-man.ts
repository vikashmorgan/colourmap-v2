/**
 * The living lizard men (docs/specs/drive-blade.md): no robots, but muscle, scales and a long tail.
 * Asked 2026-12-27: "I also need some real lizard men. And they have lances. And they kind of fight and
 * move like the robot lizard men." The hunter is broad and horned and rolls along like a cowboy; the
 * stalker is thin, banded, with a sail on its head, and prowls.
 *
 * One skin over the whole body, on bones that `DuelBody` moves with the same joints it finds for
 * everybody else. At rest its hips are at 0,0,0 (m, before scaling).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ARM, LEG, NECK, WAIST } from '@/components/mothership/lantern-suit';
import { horn } from '@/components/ride/forge';
import type { V3 } from '@/lib/art/blade-moves';
import { flesh, type Lump } from '@/lib/art/flesh';
import { LINKS, linkLong, Tail } from './lizard-man';
import { dressed, Loin } from './scale-cloth';
import { geometryOf, HORN, livingHead } from './scale-head';
import { type LancerKind, type ScaleKind, scaleSkin } from './scale-skin';

export type { LancerKind, ScaleKind } from './scale-skin';

/** Whether it wears what the desert's warriors wear. */
const fights = (k: ScaleKind): k is LancerKind => k !== 'racer';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const arr = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];

/** Bones by number. A limb has four: above the joint, the joint, below it, and its end. */
export const BONE = { hips: 0, waist: 1, chest: 2, neck: 3, arm: 4, leg: 12, tail: 20 } as const;
const BONES = BONE.tail + LINKS;
/** `side` 0 is its left, 1 its right, like the limbs in `body.ts`. */
export const limbBone = (leg: boolean, side: number, part: number) =>
  (leg ? BONE.leg : BONE.arm) + side * 4 + part;

/** How far from the middle its legs hang. */
export const HIPS_WIDE = 0.115;

/** One limb's joints, and the way its elbow or knee points. */
interface Bent {
  top: THREE.Vector3;
  mid: THREE.Vector3;
  end: THREE.Vector3;
  pole: THREE.Vector3;
}
const REST = {
  arm(i: number): Bent {
    const s = i === 0 ? 1 : -1;
    const top = v(s * 0.255, 0.48, 0);
    const mid = v(s * 0.72, -0.66, 0.12)
      .setLength(ARM[0])
      .add(top);
    const end = v(s * 0.6, -0.72, 0.32)
      .setLength(ARM[1])
      .add(mid);
    return { top, mid, end, pole: v(s * 0.7, -1, -0.35) };
  },
  leg(i: number): Bent {
    const s = i === 0 ? 1 : -1;
    const top = v(s * HIPS_WIDE, -0.04, 0);
    const mid = v(s * 0.05, -1, 0.07)
      .setLength(LEG[0])
      .add(top);
    const end = v(s * 0.03, -1, -0.07)
      .setLength(LEG[1])
      .add(mid);
    return { top, mid, end, pole: v(s * 0.12, 0.12, 1) };
  },
};

const basis = new THREE.Matrix4();
/** A bone at `at` that runs along `y`, its joint opening toward `z`. */
function frame(at: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3): THREE.Matrix4 {
  const up = y.clone().normalize();
  const out = z.clone().addScaledVector(up, -z.dot(up)).normalize();
  basis.makeBasis(v().crossVectors(up, out), up, out);
  return basis.clone().setPosition(at);
}
/** The first three bones of a limb. */
function framed({ top, mid, end, pole }: Bent): THREE.Matrix4[] {
  const whole = end.clone().sub(top).normalize();
  const side = pole.clone().addScaledVector(whole, -pole.dot(whole));
  const upper = frame(top, mid.clone().sub(top), side);
  const lower = frame(mid, end.clone().sub(mid), side);
  const [a, b] = [upper, lower].map((m) => new THREE.Quaternion().setFromRotationMatrix(m));
  const joint = new THREE.Matrix4().compose(mid, a.slerp(b, 0.5), v(1, 1, 1));
  return [upper, joint, lower];
}

/** How thick each is, and how broad in the shoulders and belly. */
const BUILD: Record<ScaleKind, { k: number; broad: number; belly: number }> = {
  hunter: { k: 1.1, broad: 1.08, belly: 1.1 },
  stalker: { k: 0.88, broad: 0.88, belly: 0.82 },
  racer: { k: 0.96, broad: 0.98, belly: 0.86 },
};

/** The racer's tail is a crocodile's: short, thick at its root, then a tall flat oar. */
const TAIL_LONG: Record<ScaleKind, number> = { hunter: 1, stalker: 1, racer: 0.8 };
const linkOf = (kind: ScaleKind, i: number) => linkLong(i) * TAIL_LONG[kind];
const tailR = (i: number, k: number, kind: ScaleKind) =>
  kind === 'racer'
    ? (0.112 * (1 - i / LINKS) ** 1.25 + 0.013) * k
    : (0.1 * (1 - i / LINKS) ** 0.85 + 0.01) * k;
/** How far the oar goes over and under its middle, past what is round (m). */
const oar = (i: number) => 0.05 * Math.sin(Math.PI * Math.min(1, (i / LINKS) ** 0.8)) ** 0.8;

/** Its muscles, bone by bone, at rest. */
export function musclesOf(kind: ScaleKind): { trunk: Lump[]; all: Lump[] } {
  const { k, broad, belly } = BUILD[kind];
  const egg = (bone: number, a: V3, r3: V3, soft?: number): Lump => ({ bone, a, r0: 0, r3, soft });
  const rod = (
    bone: number,
    a: THREE.Vector3,
    b: THREE.Vector3,
    r0: number,
    r1: number,
    soft?: number,
  ): Lump => ({ bone, a: arr(a), b: arr(b), r0, r1, soft });
  const { hips, waist, chest, neck } = BONE;
  const trunk: Lump[] = [
    egg(hips, [0, -0.01, 0], [0.145 * broad, 0.105, 0.108]),
    egg(waist, [0, 0.13, 0.012], [0.128 * belly, 0.15, 0.106 * belly], 0.05),
    egg(chest, [0, 0.33, -0.012], [0.19 * broad, 0.2, 0.128 * k], 0.06),
    rod(neck, v(0, 0.5, -0.03), v(0, 0.7, -0.012), 0.112 * k, 0.092 * k, 0.08),
  ];
  for (const s of [1, -1]) {
    trunk.push(
      rod(chest, v(0, 0.52, -0.05), v(s * 0.2 * broad, 0.475, -0.02), 0.07 * k, 0.062 * k, 0.05),
      egg(chest, [s * 0.082 * broad, 0.39, 0.078 * k], [0.1 * broad, 0.07, 0.056 * k], 0.014),
      egg(chest, [s * 0.135 * broad, 0.29, -0.05], [0.068, 0.15, 0.076], 0.03),
      egg(hips, [s * 0.075, -0.07, -0.06], [0.085 * k, 0.095, 0.08], 0.04),
    );
    // The belly shows its muscle a little, on the thin one more.
    [0.235, 0.165, 0.095].forEach((y, i) => {
      trunk.push(
        egg(
          i === 0 ? chest : waist,
          [s * 0.04, y, 0.092 * belly - i * 0.001],
          [0.038, 0.033, 0.03 * k],
          0.012,
        ),
      );
    });
  }
  const limbs: Lump[] = [];
  for (const i of [0, 1]) {
    const a = REST.arm(i);
    const back = v().setFromMatrixColumn(framed(a)[0], 2);
    const on = (p: THREE.Vector3, q: THREE.Vector3, t: number, off = 0) =>
      p.clone().lerp(q, t).addScaledVector(back, off);
    const arm = (part: number) => limbBone(false, i, part);
    limbs.push(
      rod(arm(0), on(a.top, a.mid, 0.02), on(a.top, a.mid, 0.3), 0.082 * k, 0.06 * k, 0.045),
      rod(arm(0), a.top, a.mid, 0.058 * k, 0.045 * k),
      rod(
        arm(0),
        on(a.top, a.mid, 0.35, -0.024),
        on(a.top, a.mid, 0.74, -0.018),
        0.045 * k,
        0.036 * k,
        0.018,
      ),
      rod(
        arm(0),
        on(a.top, a.mid, 0.3, 0.024),
        on(a.top, a.mid, 0.72, 0.018),
        0.042 * k,
        0.034 * k,
        0.018,
      ),
      { bone: arm(1), a: arr(a.mid), r0: 0.045 * k },
      rod(arm(2), on(a.mid, a.end, 0.12), on(a.mid, a.end, 0.5), 0.054 * k, 0.046 * k, 0.025),
      rod(arm(2), a.mid, a.end, 0.045 * k, 0.034 * k),
      { bone: arm(3), a: arr(a.end), r0: 0.036 * k },
    );
    const l = REST.leg(i);
    const ahead = v().setFromMatrixColumn(framed(l)[0], 2);
    const at = (p: THREE.Vector3, q: THREE.Vector3, t: number, off = 0) =>
      p.clone().lerp(q, t).addScaledVector(ahead, off);
    const leg = (part: number) => limbBone(true, i, part);
    limbs.push(
      rod(leg(0), l.top, l.mid, 0.1 * k, 0.058 * k, 0.05),
      rod(
        leg(0),
        at(l.top, l.mid, 0.25, 0.03),
        at(l.top, l.mid, 0.72, 0.02),
        0.074 * k,
        0.054 * k,
        0.02,
      ),
      rod(
        leg(0),
        at(l.top, l.mid, 0.3, -0.035),
        at(l.top, l.mid, 0.75, -0.022),
        0.064 * k,
        0.046 * k,
        0.02,
      ),
      { bone: leg(1), a: arr(at(l.mid, l.mid, 0, 0.012)), r0: 0.056 * k },
      rod(leg(2), l.mid, l.end, 0.052 * k, 0.036 * k),
      rod(
        leg(2),
        at(l.mid, l.end, 0.14, -0.026),
        at(l.mid, l.end, 0.42, -0.02),
        0.05 * k,
        0.038 * k,
        0.025,
      ),
      { bone: leg(3), a: arr(l.end), r0: 0.043 * k },
    );
    for (const [yaw, long] of TOES) {
      const toe = (t: number, y: number) =>
        v(Math.sin(yaw) * long * t, y, Math.cos(yaw) * long * t).add(l.end);
      limbs.push(
        rod(leg(3), toe(0.1, -0.012), toe(0.62, -0.03), 0.034 * k, 0.026, 0.03),
        rod(leg(3), toe(0.62, -0.03), toe(1, -0.045), 0.026, 0.019, 0.012),
      );
    }
  }
  const tail: Lump[] = [];
  const at = v(0, -0.02, -0.08);
  for (let i = 0; i < LINKS; i++) {
    const next = at.clone().add(v(0, 0, -linkOf(kind, i)));
    const link = (up: number, thin: number) =>
      rod(
        BONE.tail + i,
        at.clone().add(v(0, up * oar(i), 0)),
        next.clone().add(v(0, up * oar(i + 1), 0)),
        tailR(i, k, kind) * thin,
        tailR(i + 1, k, kind) * thin,
        0.05,
      );
    tail.push(link(0, 1));
    if (kind === 'racer') tail.push(link(1, 0.62), link(-0.7, 0.7));
    at.copy(next);
  }
  return { trunk, all: [...trunk, ...tail, ...limbs] };
}
/** Three toes ahead and one behind: the way each points, and how long (m). */
const TOES: [number, number][] = [
  [0, 0.205],
  [0.52, 0.185],
  [-0.52, 0.185],
  [Math.PI, 0.09],
];

/** Where every bone is at rest. */
function resting(kind: ScaleKind): THREE.Matrix4[] {
  const move = (y: number, z = 0) => new THREE.Matrix4().makeTranslation(0, y, z);
  const out = Array.from({ length: BONES }, () => new THREE.Matrix4());
  out[BONE.neck] = move(NECK);
  for (const leg of [false, true])
    for (const i of [0, 1]) {
      const bent = leg ? REST.leg(i) : REST.arm(i);
      framed(bent).forEach((m, part) => {
        out[limbBone(leg, i, part)] = m;
      });
      const { x, y, z } = bent.end;
      out[limbBone(leg, i, 3)] = leg
        ? new THREE.Matrix4().makeTranslation(x, y, z)
        : framed(bent)[2].clone().setPosition(x, y, z);
    }
  let z = -0.08;
  for (let i = 0; i < LINKS; i++) {
    out[BONE.tail + i] = move(-0.02, z);
    z -= linkOf(kind, i);
  }
  return out;
}

/** What grows out of the skin: claws, thorns along the back and the tail, spurs. */
function thorns(kind: ScaleKind): { geo: THREE.BufferGeometry; bone: number }[] {
  const { k } = BUILD[kind];
  const out: { geo: THREE.BufferGeometry; bone: number }[] = [];
  const add = (bone: number, pts: THREE.Vector3[], r0: number, r1 = 0.0015, flat = 1) =>
    out.push({ bone, geo: horn(pts.map(arr), r0, r1, flat) });
  for (const i of [0, 1]) {
    const l = REST.leg(i);
    for (const [yaw, long] of TOES) {
      const at = (t: number, y: number) =>
        v(Math.sin(yaw) * (long + t), y, Math.cos(yaw) * (long + t)).add(l.end);
      add(limbBone(true, i, 3), [at(-0.012, -0.04), at(0.03, -0.034), at(0.062, -0.064)], 0.0175);
    }
    // The racer is smooth: no spurs, and nothing up the neck.
    if (kind === 'racer') continue;
    const a = REST.arm(i);
    const back = v().setFromMatrixColumn(framed(a)[1], 2);
    const up = a.top.clone().sub(a.mid).normalize();
    const spur = (o: number, h: number) =>
      a.mid.clone().addScaledVector(back, o).addScaledVector(up, h);
    add(limbBone(false, i, 1), [spur(0.03, 0), spur(0.07, 0.012), spur(0.1, 0.045)], 0.02);
  }
  const high = { hunter: 0.9, stalker: 1.35, racer: 0.6 }[kind];
  const fin = (bone: number, y: number, z: number, h: number, lean: number) =>
    add(
      bone,
      [v(0, y, z), v(0, y + h * 0.5, z - h * lean * 0.5), v(0, y + h, z - h * lean)],
      h * 0.36,
      0.002,
      0.42,
    );
  // Down the back they stand out behind, from the neck to the hips.
  const spine: [number, number, number, number][] = [
    [BONE.neck, 0.66, -0.088, 0.055],
    [BONE.neck, 0.59, -0.105, 0.065],
    [BONE.chest, 0.51, -0.112, 0.075],
    [BONE.chest, 0.42, -0.122, 0.08],
    [BONE.chest, 0.33, -0.128, 0.075],
    [BONE.chest, 0.24, -0.118, 0.065],
    [BONE.waist, 0.15, -0.096, 0.055],
    [BONE.waist, 0.07, -0.09, 0.05],
  ];
  for (const [bone, y, z, h] of spine) {
    // Under its leather nothing stands up.
    if (kind === 'racer') continue;
    const l = h * high;
    add(
      bone,
      [v(0, y, z * k * 0.9), v(0, y + l * 0.2, z * k - l * 0.55), v(0, y + l * 0.75, z * k - l)],
      l * 0.34,
      0.002,
      0.42,
    );
  }
  let z = -0.08;
  // The racer's are plates of its own hide (`scutes`).
  for (let i = 0; i < LINKS - 1 && kind !== 'racer'; i++) {
    const l = linkOf(kind, i);
    if (i > 0)
      for (const t of [0.25, 0.75])
        fin(
          BONE.tail + i,
          -0.02 + tailR(i + t, k, kind) * 0.85,
          z - l * t,
          (0.028 + tailR(i, k, kind) * 0.5) * high,
          0.75,
        );
    z -= l;
  }
  return out;
}

/** The crocodile's saw: broad plates in two rows from the hips, which meet in one tall row to the end. */
function scutes(): { geo: THREE.BufferGeometry; bone: number }[] {
  const { k } = BUILD.racer;
  const out: { geo: THREE.BufferGeometry; bone: number }[] = [];
  let z = -0.08;
  for (let i = 0; i < LINKS; i++) {
    const l = linkOf('racer', i);
    for (const t of [0.2, 0.7]) {
      const at = i + t;
      const one = at > 4.5;
      const h = one ? 0.066 * (1 - (Math.max(0, at - 5) / (LINKS - 3)) ** 1.6) : 0.034 + 0.008 * at;
      const apart = one ? 0 : 0.052 * (1 - at / 5.2);
      const top = -0.02 + oar(at) + tailR(at, k, 'racer') * (one ? 0.6 : 0.82);
      for (const s of one ? [0] : [1, -1]) {
        const x = s * apart;
        const zed = z - l * t;
        const plate = horn(
          [
            [x, top - 0.02, zed + 0.012],
            [x * 1.08, top + h * 0.5, zed - h * 0.2],
            [x * 1.12, top + h, zed - h * 0.75],
          ],
          h * 0.62,
          0.004,
          0.26,
        );
        out.push({ geo: plate, bone: BONE.tail + i });
      }
    }
    z -= l;
  }
  return out;
}
/** Those plates on the skin itself, in its own colours. */
function withScutes(skin: THREE.BufferGeometry): THREE.BufferGeometry {
  const plates = scutes().map(({ geo, bone }) => {
    const n = geo.attributes.position.count;
    const own = new Float32Array(n * 3);
    const index = new Uint16Array(n * 4);
    const weight = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      own[i * 3 + 1] = 0.75;
      index[i * 4] = bone;
      weight[i * 4] = 1;
    }
    geo.deleteAttribute('uv');
    geo.setAttribute('aSkin', new THREE.BufferAttribute(own, 3));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
    return geo;
  });
  return mergeGeometries([skin, ...plates]);
}

/** The skin's own numbers at a point: belly, back plates, mouth. */
function toneAt(p: V3, n: V3, bone: number): V3 {
  const step = THREE.MathUtils.smoothstep;
  const { arm, leg, tail } = BONE;
  if (bone >= tail) return [step(-n[1], 0.2, 0.75), step(n[1], 0.2, 0.8), 0];
  if (bone >= leg) {
    // Inside of the thigh, back of the knee.
    const inward = -n[0] * Math.sign(p[0]);
    const high = step(p[1], -0.6, -0.2);
    return [step(inward, 0.35, 0.9) * high * 0.8, step(n[2], 0.4, 0.95) * 0.8, 0];
  }
  if (bone >= arm) {
    const inward = -n[0] * Math.sign(p[0]) - n[1] * 0.6;
    return [step(inward, 0.55, 1) * 0.85, step(-inward, 0.4, 1) * 0.8, 0];
  }
  const front = step(n[2] - 0.3 * Math.abs(p[0]) * 6, 0.1, 0.5);
  return [front * step(p[1], -0.12, -0.02), step(-n[2], 0.2, 0.8), 0];
}

/** Every one of a kind is cut from the same shapes: they are made once. */
const made = new Map<string, { skin: THREE.BufferGeometry; horn: THREE.BufferGeometry }>();
function shapes(kind: ScaleKind, fine: boolean) {
  const key = `${kind} ${fine}`;
  const had = made.get(key);
  if (had) return { skin: had.skin.clone(), horn: had.horn.clone() };
  const { all } = musclesOf(kind);
  const f = flesh(all, fine ? 0.014 : 0.019);
  const skin = geometryOf(f, toneAt);
  skin.setAttribute('skinIndex', new THREE.BufferAttribute(f.bones, 4));
  skin.setAttribute('skinWeight', new THREE.BufferAttribute(f.weights, 4));
  const horns = mergeGeometries(
    thorns(kind).map(({ geo, bone }) => {
      const n = geo.attributes.position.count;
      const index = new Uint16Array(n * 4);
      const weight = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        index[i * 4] = bone;
        weight[i * 4] = 1;
      }
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
      geo.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
      return geo;
    }),
  );
  const whole = kind === 'racer' ? withScutes(skin) : skin;
  made.set(key, { skin: whole, horn: horns });
  return { skin: whole.clone(), horn: horns.clone() };
}

class LivingTail extends Tail {
  constructor(bones: THREE.Bone[], hips: THREE.Object3D, long: number) {
    super();
    bones.forEach((b, i) => {
      this.hang(b, hips);
      if (i) b.position.z *= long;
    });
  }
}

export function livingMats(kind: ScaleKind, env: THREE.Texture | null) {
  const skin = scaleSkin(kind, env);
  return {
    suit: skin,
    plate: skin,
    dark: skin,
    glass: new THREE.MeshStandardMaterial({ color: HORN, roughness: 0.5, envMap: env }),
    glow: new THREE.MeshBasicMaterial({ color: '#ff9c34' }),
  };
}

const one = new THREE.Vector3(1, 1, 1);
/** From its hips to the end of its tail, stretched out (m). */
const REACH = 2.4;

/** The body, for `DuelBody` to move: it finds the joints, this puts flesh on them. */
export class ScaleMan {
  /** Goes in with the chest and the hips. */
  readonly root = new THREE.Group();
  readonly head = new THREE.Group();
  readonly jaw: ReturnType<typeof livingHead>;
  readonly tail: Tail;
  private bones = Array.from({ length: BONES }, () => new THREE.Bone());
  private loin: Loin | null = null;
  private skeleton: THREE.Skeleton;
  /** Its skin, for whoever covers part of it. */
  readonly skin: THREE.SkinnedMesh;
  private knees = [v(), v()];

  constructor(
    kind: ScaleKind,
    mats: ReturnType<typeof livingMats>,
    private chest: THREE.Group,
    private hips: THREE.Group,
    env: THREE.Texture | null,
    fine = true,
  ) {
    const rest = resting(kind);
    hips.add(this.bones[BONE.hips]);
    chest.add(this.bones[BONE.chest]);
    this.tail = new LivingTail(this.bones.slice(BONE.tail), hips, TAIL_LONG[kind]);
    for (const b of this.bones.slice(1, BONE.tail)) {
      if (b.parent) continue;
      b.matrixAutoUpdate = false;
      this.root.add(b);
    }
    this.skeleton = new THREE.Skeleton(
      this.bones,
      rest.map((m) => m.clone().invert()),
    );
    const { skin, horn: horns } = shapes(kind, fine);
    this.skin = this.wear(skin, mats.suit);
    this.wear(horns, mats.glass);
    if (fights(kind)) {
      const { trunk, all } = musclesOf(kind);
      for (const { geo, mat } of dressed(kind, trunk, all, env)) this.wear(geo, mat);
      this.loin = new Loin(kind, env);
      hips.add(this.loin.group);
    }
    this.jaw = livingHead(kind, mats.suit, mats.glass, env, fine);
    this.jaw.group.scale.setScalar(1.17);
    this.jaw.group.position.y = -0.035;
    this.head.add(this.jaw.group);
  }

  /** Lays something on its bones: a shape at rest, held by `skinIndex` and `skinWeight`. */
  wear(geo: THREE.BufferGeometry, mat: THREE.Material): THREE.SkinnedMesh {
    const m = new THREE.SkinnedMesh(geo, mat);
    m.bind(this.skeleton, new THREE.Matrix4());
    m.castShadow = true;
    m.frustumCulled = false;
    // As far as it can reach, however it is bent. Not measured: by the time three.js asks, the page may
    // have given back its copy of the shape (components/space/spare.ts).
    m.boundingSphere = new THREE.Sphere(v(), REACH);
    m.boundingBox = new THREE.Box3(v(-REACH, -REACH, -REACH), v(REACH, REACH, REACH));
    this.root.add(m);
    return m;
  }

  private set(i: number, m: THREE.Matrix4) {
    this.bones[i].matrix.copy(m);
    this.bones[i].matrixWorldNeedsUpdate = true;
  }

  /** The bones between the hips, the chest and the head, once those are where they belong. */
  trunk() {
    const { chest, hips, head } = this;
    chest.updateMatrix();
    hips.updateMatrix();
    head.updateMatrix();
    // The waist gives half of every turn; its own middle stays where hips and chest meet.
    const at = v(0, WAIST, 0);
    const mid = at.clone().applyMatrix4(hips.matrix);
    const q = hips.quaternion.clone().slerp(chest.quaternion, 0.5);
    const half = new THREE.Matrix4().compose(mid, q, one);
    this.set(BONE.waist, half.multiply(new THREE.Matrix4().makeTranslation(0, -WAIST, 0)));
    const neck = chest.matrix.clone().multiply(head.matrix);
    const turn = new THREE.Quaternion().setFromRotationMatrix(neck);
    const p = v().setFromMatrixPosition(neck);
    this.set(BONE.neck, new THREE.Matrix4().compose(p, turn.slerp(chest.quaternion, 0.45), one));
  }

  /** One limb from its joints; `foot` turns what is on the end of a leg. */
  limb(leg: boolean, i: number, bent: Bent, foot?: THREE.Euler) {
    const f = framed(bent);
    f.forEach((m, part) => {
      this.set(limbBone(leg, i, part), m);
    });
    const end = foot
      ? new THREE.Matrix4().compose(bent.end, new THREE.Quaternion().setFromEuler(foot), one)
      : f[2].clone().setPosition(bent.end);
    this.set(limbBone(leg, i, 3), end);
    if (leg) this.knees[i].copy(bent.mid);
  }

  /** What it wears round its hips swings, and makes room for the knees. */
  after(dt: number) {
    const back = this.hips.matrix.clone().invert();
    this.loin?.step(
      dt,
      this.knees.map((k) => k.clone().applyMatrix4(back)),
    );
  }
}
