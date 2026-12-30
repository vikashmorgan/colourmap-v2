/**
 * What comes off the Robot Mafia when it is shot (docs/specs/drive-tower-cover.md): whole arms, legs
 * and heads that fly, tumble and lie in the sand, and the small plates that burst from a hit.
 *
 * Asked 2026-12-26: "it needs a better impact on their bodies … the arms or the body or the heads
 * can get shot out".
 */

import * as THREE from 'three';
import type { Vec2 } from '@/lib/art/blade-duel';

const PULL = 9.8;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** One thing in the air: where it is, how it flies and turns. It bounces, rolls and comes to rest. */
export interface Loose {
  at: THREE.Vector3;
  turn: THREE.Quaternion;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
  /** How far its middle stays off the ground. */
  r: number;
  still: boolean;
}

/** One step of it over the ground. True when it has just struck. */
export function tumble(o: Loose, dt: number, floor: (p: Vec2) => number): boolean {
  if (o.still || dt <= 0) return false;
  o.vel.y -= PULL * dt;
  o.at.addScaledVector(o.vel, dt);
  const w = o.spin.length();
  if (w > 1e-4)
    o.turn.premultiply(
      new THREE.Quaternion().setFromAxisAngle(o.spin.clone().divideScalar(w), w * dt),
    );
  const low = floor([o.at.x, o.at.z]) + o.r;
  if (o.at.y > low) return false;
  o.at.y = low;
  const hard = -o.vel.y;
  o.vel.set(o.vel.x * 0.55, Math.max(0, hard) * 0.36, o.vel.z * 0.55);
  // The ground takes hold of it: from here on it rolls the way it goes.
  o.spin.set(o.vel.z * 3.4, o.spin.y * 0.4, -o.vel.x * 3.4);
  if (hard < 0.9) {
    o.vel.set(0, 0, 0);
    o.still = true;
  }
  return hard > 1.2;
}

/** Small crooked threads of electricity, jumping from torn wires: warm, thin, gone in a blink. */
export class Arcs {
  readonly mesh: THREE.InstancedMesh;
  private left = 0;

  constructor(
    readonly most = 8,
    private rand: () => number = Math.random,
  ) {
    this.mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({
        color: '#ffd080',
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      most * ARC.bends,
    );
    this.mesh.frustumCulled = false;
    this.draw([]);
  }

  /** `at`: where wires hang out now. They jump anew many times a second, and rest in between. */
  update(dt: number, at: THREE.Vector3[]) {
    this.left -= dt;
    if (this.left > 0) return;
    this.left = ARC.lasts;
    this.draw(at.filter(() => this.rand() < ARC.often));
  }

  private draw(at: THREE.Vector3[]) {
    const { mesh, rand } = this;
    const [m, q, way, size] = [new THREE.Matrix4(), new THREE.Quaternion(), V(), V()];
    const ahead = V(0, 0, 1);
    const any = () => V(rand() - 0.5, rand() - 0.5, rand() - 0.5);
    let n = 0;
    for (const from of at.slice(0, this.most)) {
      const p = from.clone();
      const goes = any().normalize();
      for (let i = 0; i < ARC.bends; i++) {
        way.copy(goes).add(any().multiplyScalar(2.2)).normalize();
        const long = ARC.long * (0.6 + rand() * 0.8);
        const thin = ARC.thin * (1 - (0.6 * i) / ARC.bends);
        q.setFromUnitVectors(ahead, way);
        p.addScaledVector(way, long / 2);
        mesh.setMatrixAt(n++, m.compose(p, q, size.set(thin, thin, long)));
        p.addScaledVector(way, long / 2);
      }
    }
    size.set(0, 0, 0);
    for (; n < mesh.count; n++) mesh.setMatrixAt(n, m.compose(V(), q, size));
    mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}
/** How many bends one has, how long and thin each is (m), how long it is seen (s), and how often. */
const ARC = { bends: 5, long: 0.085, thin: 0.009, lasts: 0.05, often: 0.5 } as const;

const COATS = ['#e6d6b4', '#5a4336', '#a89a88', '#c98a3a', '#8a3a24'];

/** Bent plates, bolts and rings, all in one draw. */
export class Shards {
  readonly mesh: THREE.InstancedMesh;
  private all: (Loose & { s: THREE.Vector3; left: number })[] = [];
  private next = 0;

  constructor(
    env: THREE.Texture | null,
    readonly most = 90,
    private rand: () => number = Math.random,
  ) {
    // A plate bent once over its middle, so that it catches the light as it turns.
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [-1, 0, -0.7, 0, 0.35, -0.8, 1, 0, -0.5, 0.8, 0, 0.8, 0.1, 0.35, 0.6, -0.9, 0, 0.7],
        3,
      ),
    );
    g.setIndex([0, 5, 1, 1, 5, 4, 1, 4, 2, 2, 4, 3]);
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    g.dispose();
    this.mesh = new THREE.InstancedMesh(
      flat,
      new THREE.MeshStandardMaterial({
        metalness: 0.75,
        roughness: 0.42,
        envMap: env,
        side: THREE.DoubleSide,
      }),
      most,
    );
    const c = new THREE.Color();
    for (let i = 0; i < most; i++) this.mesh.setColorAt(i, c.set(COATS[i % COATS.length]));
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.draw(0, () => 0);
  }

  /** `n` of them from a point, thrown the way `way` at `speed` m/s, `big` times the usual size. */
  burst(at: THREE.Vector3, n: number, speed: number, way: THREE.Vector3, big = 1) {
    const rand = () => this.rand();
    for (let i = 0; i < n; i++) {
      const vel = V(rand() - 0.5, rand() * 0.9 - 0.1, rand() - 0.5)
        .multiplyScalar(1.5)
        .add(way)
        .multiplyScalar(speed * (0.35 + rand() * 0.8));
      const s = (0.018 + 0.05 * rand() ** 2.2) * big;
      this.all[this.next] = {
        at: at.clone().addScaledVector(vel, 0.012),
        turn: new THREE.Quaternion().setFromEuler(
          new THREE.Euler(rand() * 6, rand() * 6, rand() * 6),
        ),
        vel,
        spin: V(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(36),
        s: V(s * (0.7 + rand()), s, s * (0.5 + rand() * 0.8)),
        r: 0.015,
        still: false,
        left: 9 + rand() * 4,
      };
      this.next = (this.next + 1) % this.most;
    }
  }

  draw(dt: number, floor: (p: Vec2) => number) {
    const m = new THREE.Matrix4();
    const size = V();
    for (let i = 0; i < this.most; i++) {
      const o = this.all[i];
      if (o) {
        tumble(o, dt, floor);
        o.left -= dt;
        size.copy(o.s).multiplyScalar(Math.max(0, Math.min(1, o.left)));
        m.compose(o.at, o.turn, size);
      } else m.makeScale(0, 0, 0);
      this.mesh.setMatrixAt(i, m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  clear() {
    this.all = [];
  }
}

/** Bones that have left their robot together, the first of them leading. */
export class Limb {
  readonly loose: Loose;
  /** Seconds since it came off. */
  age = 0;
  private rest: THREE.Matrix4[];
  private k = V(1, 1, 1);

  /** `group` stands in the same space the limb flies in; the bones are the group's mesh's own. */
  constructor(
    readonly bones: THREE.Bone[],
    private group: THREE.Object3D,
    middle: THREE.Vector3,
    vel: THREE.Vector3,
    spin: THREE.Vector3,
    r: number,
  ) {
    group.updateMatrix();
    const full = bones.map((b) => {
      b.updateMatrix();
      return group.matrix.clone().multiply(b.matrix);
    });
    const [at, turn] = [V(), new THREE.Quaternion()];
    full[0].decompose(at, turn, this.k);
    // It turns about its own middle, not about the joint it broke at.
    at.copy(middle).applyMatrix4(full[0]);
    const back = new THREE.Matrix4().compose(at, turn, this.k).invert();
    this.rest = full.map((m) => back.clone().multiply(m));
    this.loose = { at, turn, vel, spin, r, still: false };
  }

  /** Flies on, and puts the bones where it is. True when it has just struck the ground. */
  update(dt: number, floor: (p: Vec2) => number): boolean {
    this.age += dt;
    const struck = tumble(this.loose, dt, floor);
    this.group.updateMatrix();
    const m = this.group.matrix
      .clone()
      .invert()
      .multiply(new THREE.Matrix4().compose(this.loose.at, this.loose.turn, this.k));
    this.bones.forEach((b, i) => {
      m.clone().multiply(this.rest[i]).decompose(b.position, b.quaternion, b.scale);
    });
    return struck;
  }
}
