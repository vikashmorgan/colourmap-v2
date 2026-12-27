/**
 * The lances of the living lizard men (docs/specs/drive-blade.md, "Lances"): a long wooden shaft
 * bound in leather and copper, a head of three copper prongs and a point of light between them. Asked
 * 2026-12-25: "Add some with lances", "With lazer tip"; 2026-12-27: "make good fighting with lances
 * and how it works against us with the sword".
 *
 * Built along +y, its origin in the rear fist. A blade can cut it in two at `LANCE.cut`: the foot of it
 * falls, and what is left is held like a hilt.
 */

import * as THREE from 'three';
import { horn, lathe, moved } from '@/components/ride/forge';
import type { V3 } from '@/lib/art/lizard';

/** Along the shaft from the rear fist (m, before scaling). */
export const LANCE = {
  foot: -0.75,
  cut: 0.75,
  mouth: 1.5,
  light: 0.55,
  /** Between here the front hand slides. */
  near: 0.2,
  far: 0.8,
  /** How far the front half moves down into the fists once the lance is cut. */
  shift: 1.02,
} as const;

/** Where the light starts, whole or cut. */
export const mouthOf = (broken: boolean) => (broken ? LANCE.mouth - LANCE.shift : LANCE.mouth);

/** How far up the shaft the front hand is: as far as that arm likes to reach. */
export function handOn(at: THREE.Vector3, dir: THREE.Vector3, shoulder: THREE.Vector3): number {
  const s = shoulder.clone().sub(at).dot(dir) + 0.36;
  return THREE.MathUtils.clamp(s, LANCE.near, LANCE.far);
}

const R = 0.0205;

/** A stretch of the shaft: hand cut, so never quite round or straight. */
function wood(y0: number, y1: number): THREE.BufferGeometry {
  const n = 40;
  const line: [number, number][] = [[0.0001, y0]];
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    line.push([R * (1 + 0.07 * Math.sin(y * 23) + 0.05 * Math.sin(y * 57 + 1)), y]);
  }
  line.push([0.0001, y1]);
  const geo = lathe(line, 14);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.005 * Math.sin(p.getY(i) * 3.1));
  geo.computeVertexNormals();
  return geo;
}

/** Leather wound round it: a strip that climbs, one turn on the next. */
function wound(y0: number, y1: number, r = R * 1.22): THREE.BufferGeometry {
  const turns = Math.round((y1 - y0) / 0.021);
  const line: [number, number][] = [[R * 0.9, y0]];
  for (let i = 0; i <= turns * 4; i++)
    line.push([r * (i % 4 === 0 ? 0.93 : 1.03), y0 + ((y1 - y0) * i) / (turns * 4)]);
  line.push([R * 0.9, y1]);
  return lathe(line, 16);
}

const ring = (y: number, r: number, tube: number) =>
  moved(new THREE.TorusGeometry(r, tube, 8, 24), [0, y, 0], [Math.PI / 2, 0, 0]);

const paint = {
  wood: { color: 0x4a2f1d, roughness: 0.78, metalness: 0 },
  leather: { color: 0x8a5a34, roughness: 0.9, metalness: 0 },
  copper: { color: 0xc48a58, roughness: 0.38, metalness: 0.85 },
  cloth: { color: 0x8c3a1e, roughness: 0.95, metalness: 0, side: THREE.DoubleSide },
  feather: { color: 0xd9b98c, roughness: 0.9, metalness: 0, side: THREE.DoubleSide },
};
type Paint = Record<keyof typeof paint, THREE.MeshStandardMaterial>;

/** What hangs from under the head: strips of cloth and feathers, each from its own knot. */
function streamer(m: Paint, kind: 'cloth' | 'feather', long: number, wide: number) {
  const g = new THREE.PlaneGeometry(1, 1, 4, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 2;
    const u = 0.5 - p.getY(i);
    const w =
      kind === 'cloth' ? wide * (0.75 + 0.3 * u) : wide * Math.sin(Math.PI * u ** 0.75) ** 0.7;
    const curl = kind === 'cloth' ? 0.02 * Math.sin(u * 7) : 0.05 * u * u;
    p.setXYZ(i, (x * w) / 2, -u * long, curl + 0.012 * (1 - x * x));
  }
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, m[kind]);
  mesh.castShadow = true;
  return mesh;
}

const DOWN = new THREE.Vector3(0, -1, 0);

export class Lance {
  readonly group = new THREE.Group();
  /** The half with the light, and the half with the foot. */
  private front = new THREE.Group();
  private rear = new THREE.Group();
  private hung: { at: THREE.Group; lag: THREE.Vector3; loose: number }[] = [];
  private mats: Paint;
  private was = new THREE.Vector3();
  private broken = false;

  constructor(env: THREE.Texture | null) {
    const made = Object.entries(paint).map(([k, p]) => [
      k,
      new THREE.MeshStandardMaterial({ ...p, envMap: env }),
    ]);
    this.mats = Object.fromEntries(made) as Paint;
    this.group.name = 'lance';
    this.group.add(this.front, this.rear);
    const add = (to: THREE.Group, geo: THREE.BufferGeometry, mat: keyof Paint) => {
      const mesh = new THREE.Mesh(geo, this.mats[mat]);
      mesh.castShadow = true;
      to.add(mesh);
      return mesh;
    };
    const { foot, cut, mouth } = LANCE;
    add(this.rear, wood(foot + 0.05, cut), 'wood');
    add(this.rear, wound(-0.13, 0.13), 'leather');
    add(this.rear, wound(0.34, 0.7), 'leather');
    // Its foot: a copper shoe drawn to a blunt spike, heavy enough to balance the head.
    add(
      this.rear,
      lathe(
        [
          [0.0001, foot - 0.05],
          [0.013, foot - 0.02],
          [0.034, foot + 0.03],
          [0.036, foot + 0.06],
          [0.027, foot + 0.09],
          [0.027, foot + 0.15],
          [R, foot + 0.16],
        ],
        20,
      ),
      'copper',
    );
    add(this.front, wood(cut, mouth - 0.12), 'wood');
    add(this.front, wound(0.86, 1.1), 'leather');
    for (const y of [1.14, 1.3]) add(this.front, ring(y, R * 1.25, 0.006), 'copper');
    // The socket, and three prongs that lean out and close on the light.
    add(
      this.front,
      lathe(
        [
          [R, mouth - 0.2],
          [0.03, mouth - 0.19],
          [0.028, mouth - 0.1],
          [0.04, mouth - 0.06],
          [0.044, mouth - 0.02],
          [0.03, mouth],
          [0.0001, mouth - 0.01],
        ],
        24,
      ),
      'copper',
    );
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const at = (r: number, y: number): V3 => [Math.cos(a) * r, mouth + y, Math.sin(a) * r];
      const line = [at(0.036, -0.05), at(0.078, 0.02), at(0.084, 0.1), at(0.05, 0.21)];
      add(this.front, horn(line, 0.017, 0.003), 'copper');
    }
    const knot = mouth - 0.21;
    add(this.front, ring(knot, R * 1.5, 0.011), 'cloth');
    const hangs = [
      ['cloth', 0.34, 0.055],
      ['cloth', 0.25, 0.05],
      ['feather', 0.2, 0.05],
      ['feather', 0.24, 0.055],
    ] as const;
    hangs.forEach(([kind, long, wide], i) => {
      const at = new THREE.Group();
      const s = streamer(this.mats, kind, long, wide);
      const turn = (i / hangs.length) * Math.PI * 2;
      s.rotation.y = turn;
      s.position.set(Math.sin(turn) * 0.028, 0, Math.cos(turn) * 0.028);
      at.position.y = knot;
      at.add(s);
      this.front.add(at);
      this.hung.push({ at, lag: DOWN.clone(), loose: 9 - i * 1.4 });
    });
  }

  get whole() {
    return !this.broken;
  }

  /** Cut in two, or whole again. */
  snap(broken: boolean) {
    this.broken = broken;
    this.rear.visible = !broken;
    this.front.position.y = broken ? -LANCE.shift : 0;
  }

  /** What hangs from it falls, and trails behind where the lance goes. */
  sway(dt: number) {
    if (dt < 1e-4) return;
    this.front.updateWorldMatrix(true, false);
    const now = new THREE.Vector3(0, LANCE.mouth, 0).applyMatrix4(this.front.matrixWorld);
    const go = now.clone().sub(this.was).divideScalar(dt);
    if (go.length() > 60) go.set(0, 0, 0);
    this.was.copy(now);
    const turn = this.front.getWorldQuaternion(new THREE.Quaternion()).invert();
    for (const h of this.hung) {
      const want = go.clone().multiplyScalar(-0.22).add(DOWN).normalize();
      h.lag.lerp(want, 1 - Math.exp(-h.loose * dt)).normalize();
      h.at.quaternion.setFromUnitVectors(DOWN, h.lag.clone().applyQuaternion(turn));
    }
  }

  /** The foot of it as it is now, to fall by itself. `at` is where the group stands in the arena. */
  shard(home: THREE.Matrix4, push: THREE.Vector3): Shard {
    this.rear.updateWorldMatrix(true, true);
    return new Shard(this.rear, home, push);
  }
}

/** The half that falls: it turns over, rings on the floor and sinks away. */
export class Shard {
  readonly group = new THREE.Group();
  private spin = new THREE.Vector3(2.6, 0.7, 7);
  private t = 0;
  static readonly LIFE = 2.6;

  constructor(
    rear: THREE.Group,
    home: THREE.Matrix4,
    private v: THREE.Vector3,
  ) {
    const own = home.clone().multiply(rear.matrixWorld);
    own.decompose(this.group.position, this.group.quaternion, this.group.scale);
    // It turns about its own middle.
    const mid = (LANCE.foot + LANCE.cut) / 2;
    const off = new THREE.Vector3(0, mid * this.group.scale.y, 0);
    this.group.position.add(off.applyQuaternion(this.group.quaternion));
    for (const o of rear.children) {
      const part = o.clone();
      part.position.y -= mid;
      this.group.add(part);
    }
  }

  /** Whether it is still there. */
  update(dt: number): boolean {
    this.t += dt;
    const { position } = this.group;
    this.v.y -= 15 * dt;
    position.addScaledVector(this.v, dt);
    const w = this.spin.length();
    if (w > 1e-3) this.group.rotateOnWorldAxis(this.spin.clone().divideScalar(w), w * dt);
    if (position.y < 0.06 && this.v.y < 0 && this.t < Shard.LIFE - 0.6) {
      position.y = 0.06;
      this.v.set(this.v.x * 0.55, this.v.y < -2 ? -this.v.y * 0.3 : 0, this.v.z * 0.55);
      this.spin.multiplyScalar(0.4);
      // Down, it comes to lie flat.
      const along = new THREE.Vector3(0, 1, 0).applyQuaternion(this.group.quaternion);
      const flat = along.clone().setY(0).normalize();
      const lay = new THREE.Quaternion().setFromUnitVectors(along, flat);
      this.group.quaternion.premultiply(new THREE.Quaternion().slerp(lay, 0.6));
    }
    if (this.t > Shard.LIFE - 0.6) position.y -= dt * 0.25;
    return this.t < Shard.LIFE;
  }
}
