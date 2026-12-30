/**
 * The electric guitarist's own hands (docs/specs/drive-band.md): four long blue fingers and a thumb, one
 * soft skin from the fingertips to the middle of the forearm. It is built once and then bends on its
 * bones, so that he can play.
 *
 * Laid out like the robots' `Hand`: the wrist at 0, 0, 0, the fingers along +y, the palm toward +z.
 */

import * as THREE from 'three';
import {
  ball,
  egg,
  melt,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
  V,
} from '@/components/dali/solids';
import type { HandShape } from './hands';

const LONG = [0.98, 1.08, 1.02, 0.86];
const PARTS = [0.052, 0.037, 0.027];
const THUMB = [0.052, 0.043, 0.031];
const GAP = 0.0225;
const R = 0.0104;
const KNUCKLES = 0.092;
/** From the wrist down to where the skin ends, inside his sleeve. */
const SLEEVED = 0.2;
/** As he is built: a little bent and spread, halfway to everything he does. */
const REST: HandShape = {
  fingers: [0, 1, 2, 3].map(() => [0.3, 0.7, 0.45]),
  thumb: [0.6, 0.3, 0.2],
};
const SPREAD = 5;
const C = (c: string) => new THREE.Color(c);
/** The colours of all his skin: the back, its shadow, the inside, and where it ends. */
export const SKIN = {
  blue: C('#4a62c8'),
  deep: C('#22307e'),
  pale: C('#a4b4f0'),
  tip: C('#a48ae0'),
};

export const flesh = (env: THREE.Texture | null) =>
  new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.5,
    clearcoat: 0.14,
    clearcoatRoughness: 0.35,
    envMap: env,
  });
/** How light the skin is at a point: darker where skin is close to skin, and never quite even. */
export function shade(f: Solid, p: THREE.Vector3, n: THREE.Vector3): number {
  let shut = 0;
  for (const [d, w] of [
    [0.004, 0.5],
    [0.012, 0.45],
    [0.026, 0.3],
  ])
    shut += (Math.max(0, d - f(p.x + n.x * d, p.y + n.y * d, p.z + n.z * d)) / d) * w;
  const wave = (k: number) =>
    Math.sin(p.x * k + 2.1 * Math.sin(p.y * k * 0.7)) * Math.sin(p.y * k * 1.1 + p.z * k * 0.9);
  return 0.88 * Math.max(0.25, 1 - 0.75 * shut) * (1 + 0.07 * wave(95) + 0.05 * wave(310));
}

const at = (v: THREE.Vector3) => v.toArray() as P3;
/** The nearest point to `p` on a line of points: how far away it is. */
function near(p: THREE.Vector3, line: THREE.Vector3[]): number {
  let best = 9;
  const hit = V(0, 0, 0);
  const part = new THREE.Line3();
  for (let i = 1; i < line.length; i++) {
    part.set(line[i - 1], line[i]).closestPointToPoint(p, true, hit);
    best = Math.min(best, hit.distanceTo(p));
  }
  return best;
}

/** The solid of the hand and half the forearm, round the joints as they are at rest. */
function solid(side: number, joints: THREE.Vector3[][]): Solid {
  const finger = (q: THREE.Vector3[], i: number): Solid => {
    const r = R * [1, 1, 1, 0.92, 1.12][i];
    const thick = [1.12, 0.98, 0.84, 0.6].map((k) => k * r);
    const parts = [0, 1, 2].map((k) => rod(at(q[k]), at(q[k + 1]), thick[k], thick[k + 1]));
    const knobs = [1, 2].map((k) => ball(at(q[k]), thick[k] * 1.13));
    return (x, y, z) => {
      let d = parts[0](x, y, z);
      for (const o of [parts[1], parts[2], ...knobs]) d = melt(d, o(x, y, z), 0.006);
      return d;
    };
  };
  const fingers = joints.map(finger);
  const half = 1.5 * GAP;
  const palm: [Solid, number][] = [
    [egg([0, 0.051, -0.001], [half + R, 0.053, 0.0195]), 0],
    [egg([-side * half * 0.8, 0.034, 0.008], [0.018, 0.033, 0.0165]), 0.016],
    [egg([side * half * 0.75, 0.04, 0.006], [0.0145, 0.034, 0.0135]), 0.014],
    ...joints
      .slice(0, 4)
      .map((q): [Solid, number] => [
        rod([q[0].x * 0.42, 0.008, -0.003], at(q[0]), 0.0125, R * 1.06),
        0.012,
      ]),
  ];
  const arm = rod([0, 0.004, 0], [0, -0.07, 0], 0.0205, 0.0195);
  const fuller = rod([0, -0.06, 0], [0, -SLEEVED - 0.03, 0], 0.0195, 0.029);
  return (x, y, z) => {
    let d = palm[0][0](x, y, z);
    for (const [f, k] of palm.slice(1)) d = melt(d, f(x, y, z), k);
    let q = fingers[0](x, y, z);
    for (const f of fingers.slice(1, 4)) q = melt(q, f(x, y, z), 0.0028);
    d = melt(melt(d, q, 0.011), fingers[4](x, y, z), 0.016);
    return melt(d, melt(arm(x, y, z), fuller(x, y, z), 0.02), 0.024);
  };
}

export class AlienHand {
  readonly group = new THREE.Group();
  /** Index to little finger, then the thumb: three joints each. */
  private joints: THREE.Bone[][] = [];
  private wrist = [new THREE.Bone(), new THREE.Bone()];
  readonly skin: THREE.SkinnedMesh;

  constructor(
    /** 1 the left hand, -1 the right. */
    readonly side: 1 | -1,
    env: THREE.Texture | null,
    fine = true,
    readonly size = 1.2,
  ) {
    const g = new THREE.Group();
    g.scale.setScalar(size);
    this.group.add(g);
    const root = new THREE.Bone();
    g.add(root);
    root.add(...this.wrist);
    const chain = (from: THREE.Object3D, long: number[]) => {
      let on = from;
      this.joints.push(
        long.map((_, j) => {
          const b = new THREE.Bone();
          if (j) b.position.y = long[j - 1];
          on.add(b);
          on = b;
          return b;
        }),
      );
    };
    const roots = LONG.map((k, i) => {
      const o = new THREE.Bone();
      const x = -side * (1.5 - i) * GAP;
      o.position.set(x, KNUCKLES - 0.004 * Math.abs(i - 1.25), -0.003);
      o.rotation.z = -x * (1.5 + SPREAD);
      root.add(o);
      chain(
        o,
        PARTS.map((l) => l * k),
      );
      return o;
    });
    const thumb = new THREE.Bone();
    thumb.position.set(-side * 0.029, 0.03, 0.007);
    thumb.rotation.z = side * 0.95;
    root.add(thumb);
    chain(thumb, THUMB);

    this.shape(REST);
    // Measured as if this hand stood alone in the world.
    this.group.scale.setScalar(1 / size);
    this.group.updateMatrixWorld(true);
    const line = this.joints.map((l, i) => {
      const ends = l.map((b) => V(0, 0, 0).setFromMatrixPosition(b.matrixWorld));
      const long = i < 4 ? PARTS[2] * LONG[i] : THUMB[2];
      return [...ends, l[2].localToWorld(V(0, long, 0))];
    });
    const f = solid(side, line);
    const geo = skinOf(
      (x, y, z) => Math.max(f(x, y, z), -SLEEVED - y),
      [-0.13, -SLEEVED - 0.02, -0.06],
      [0.13, 0.24, 0.14],
      fine ? 0.0036 : 0.0056,
    );
    this.dress(geo, f, line);
    this.skin = new THREE.SkinnedMesh(geo, flesh(env));
    // The arms and the drawn hand are never far apart, but the box of a bending skin is not kept.
    this.skin.frustumCulled = false;
    this.skin.castShadow = this.skin.receiveShadow = true;
    g.add(this.skin);
    this.skin.updateMatrixWorld(true);
    this.skin.bind(new THREE.Skeleton([root, ...this.wrist, ...this.joints.flat()]));
    // A small light in every knuckle.
    const light = new THREE.MeshBasicMaterial({ color: C('#ffdf8c').multiplyScalar(1.4) });
    const bead = new THREE.SphereGeometry(0.0026, 10, 8);
    for (const q of line.slice(0, 4)) {
      const p = q[0].clone().setZ(-0.05);
      while (f(p.x, p.y, p.z) > 0.0006 && p.z < 0) p.z += 0.0005;
      const o = new THREE.Mesh(bead, light);
      o.position.copy(p);
      root.add(o);
    }
    roots.forEach((o, i) => {
      o.rotation.z = side * (1.5 - i) * GAP * 1.5;
    });
    this.group.scale.setScalar(1);
  }

  /** Which bone moves each point of the skin, and its colour. */
  private dress(geo: THREE.BufferGeometry, f: Solid, line: THREE.Vector3[][]) {
    const [P, N] = [geo.attributes.position, geo.attributes.normal];
    const index = new Uint16Array(P.count * 4);
    const weight = new Float32Array(P.count * 4);
    const colour = new Float32Array(P.count * 3);
    const ways = line.map((q) =>
      [0, 1, 2].map((j) => {
        const on = q[j + 1].clone().sub(q[j]).normalize();
        return j
          ? on
              .add(
                q[j]
                  .clone()
                  .sub(q[j - 1])
                  .normalize(),
              )
              .normalize()
          : on;
      }),
    );
    const [p, n, c] = [V(0, 0, 0), V(0, 0, 0), new THREE.Color()];
    for (let k = 0; k < P.count; k++) {
      p.fromBufferAttribute(P, k);
      n.fromBufferAttribute(N, k);
      const far = line.map((q) => near(p, q));
      const i = far.indexOf(Math.min(...far));
      const s = ways[i].map((way, j) =>
        smooth(-0.011, 0.011, way.dot(p) - way.dot(line[i][j]) - (j ? 0 : 0.004)),
      );
      // The palm stays with the wrist, however near a finger's line it is.
      s[0] *= smooth(0.03, 0.017, far[i]);
      if (p.y < 0.012) {
        const [half, whole] = [smooth(0.012, -0.06, p.y), smooth(-0.03, -0.13, p.y)];
        index.set([0, 1, 2, 0], k * 4);
        weight.set([1 - half, half * (1 - whole), half * whole, 0], k * 4);
      } else {
        const b = 3 + i * 3;
        index.set([0, b, b + 1, b + 2], k * 4);
        weight.set(
          [1 - s[0], s[0] * (1 - s[1]), s[0] * s[1] * (1 - s[2]), s[0] * s[1] * s[2]],
          k * 4,
        );
      }
      const back = -n.z;
      c.copy(SKIN.blue)
        .lerp(SKIN.deep, 0.5 * smooth(0.25, 1, back) * smooth(0.02, -0.12, p.y))
        .lerp(SKIN.pale, 0.72 * smooth(0.15, -0.75, back));
      const tip = Math.min(...line.map((q) => q[3].distanceTo(p)));
      c.lerp(SKIN.tip, 0.8 * smooth(0.052, 0.008, tip));
      c.multiplyScalar(shade(f, p, n));
      colour.set([c.r, c.g, c.b], k * 3);
    }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
    geo.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  }

  shape({ fingers, thumb }: HandShape) {
    this.joints.forEach((l, i) => {
      if (i < 4)
        l.forEach((b, j) => {
          b.rotation.x = fingers[i][j];
        });
      else {
        l[0].rotation.set(thumb[0], this.side * 0.5, 0);
        l[1].rotation.x = thumb[1];
        l[2].rotation.x = thumb[2];
      }
    });
  }

  /** Where the tip of a finger is, in the space the hand hangs in. */
  tip(i: number): THREE.Vector3 {
    this.group.updateMatrixWorld(true);
    const p = this.joints[i][2].localToWorld(V(0, i < 4 ? PARTS[2] * LONG[i] : THUMB[2], 0));
    return this.group.parent ? this.group.parent.worldToLocal(p) : p;
  }

  /** Turns the forearm to his elbow, given in the space of the hand. The wrist bends in two steps. */
  follow(elbow: THREE.Vector3) {
    const [half, whole] = this.wrist;
    whole.quaternion.setFromUnitVectors(V(0, -1, 0), elbow.clone().normalize());
    half.quaternion.identity().slerp(whole.quaternion, 0.5);
  }
}
