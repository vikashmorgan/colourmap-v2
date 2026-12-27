/**
 * Any robot of the game as a fencer (docs/specs/drive-blade.md, "Who fights"). They all hang on the
 * Rebels' bones (`Dressed`): `body.ts` says where hips, chest, head, wrists and ankles are, and this
 * puts the bones there. The hands on the hilt are the fight's own, in the robot's paint.
 */

import * as THREE from 'three';
import type { Dressed } from '@/components/mothership/cowboy';
import { HIP_JOINT, LEG, reach } from '@/components/mothership/lantern-suit';
import { apart } from '@/components/mothership/yellow-puppet';
import type { HandMats } from './hands';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** From the neck a head turns on to its middle. */
const SKULL = v(0, 0.22, 0.018);
/** The tails of a coat hang back when he goes ahead, by this much, and no farther than that. */
const DRAG = { go: 0.055, most: 0.75 };

/** What hangs loose this frame: how far each thigh is ahead (radians), and the drag (right, ahead). */
export interface Loose {
  thighs: [number, number];
  drag: THREE.Vector2;
  /** The way down, in the chest's own space. */
  down: THREE.Vector3;
  /** How high the hips are over the floor (m); plenty in the air. */
  room: number;
}

export interface Fencer {
  body: Omit<Dressed, 'sway'> & Partial<Pick<Dressed, 'sway'>>;
  /** Its hands and its hilt. */
  paint: { plate: string; dark: string; glow: string };
  /** Hangs what is its own: skirts, a flap. */
  hang?(l: Loose): void;
  /** Put on once it stands, and moved after everything else. */
  cape?(): ((dt: number, floor?: () => number) => void) | null;
}

export class Rig {
  readonly mats: HandMats;
  /** Thigh and shin, and how much longer they are than Lantern's. */
  readonly bone: [number, number];
  readonly rise: number;
  /** Next to the others its eyes are as high, so blades still meet. */
  readonly size: number;
  readonly hipWide: number;
  private body: Fencer['body'];
  private thighs: [number, number] = [0, 0];
  private drag = new THREE.Vector2();
  private pull = new THREE.Vector2();
  private cape: ReturnType<NonNullable<Fencer['cape']>> = null;
  private worn = false;
  private metal: { m: THREE.MeshStandardMaterial; own: THREE.Color; k: number }[] = [];

  constructor(
    private who: Fencer,
    env: THREE.Texture | null,
  ) {
    const { body, paint } = who;
    this.body = body;
    this.bone = body.long ?? LEG;
    this.rise = this.bone[0] + this.bone[1] - LEG[0] - LEG[1];
    this.size = (body.root.scale.x * 1.8) / (1.8 + this.rise);
    body.root.scale.setScalar(1);
    apart(body as Dressed);
    this.hipWide = Math.abs(body.legs[0].group.position.x) || HIP_JOINT[0];
    for (const a of body.arms) a.tip.visible = false;
    const metal = (color: string, metalness: number, roughness: number) =>
      new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: env });
    this.mats = {
      plate: metal(paint.plate, 0.6, 0.45),
      dark: metal(paint.dark, 0.6, 0.5),
      glow: new THREE.MeshBasicMaterial({
        color: new THREE.Color(paint.glow).multiplyScalar(1.8),
        toneMapped: false,
      }),
    };
    const seen = new Set<THREE.Material>();
    body.root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      if (!o.userData.clear) o.castShadow = true;
      const m = o.material;
      if (!(m instanceof THREE.MeshStandardMaterial) || m.transparent || seen.has(m)) return;
      seen.add(m);
      this.metal.push({ m, own: m.emissive.clone(), k: m.emissiveIntensity });
    });
  }

  get root() {
    return this.body.root;
  }
  /** What a blow can leave its line on; everything hangs from the hips. */
  get marked(): [THREE.Object3D, THREE.Object3D] {
    return [this.body.chest, this.body.hips];
  }

  shoulder(i: number) {
    return this.body.arms[i].group.position.clone();
  }

  /**
   * Hips, chest and head as they stand in the body's own metres. `go`: how fast it moves there (right,
   * ahead), for what hangs loose; `down`: which way that hangs.
   */
  trunk(
    hips: THREE.Object3D,
    chest: THREE.Object3D,
    head: THREE.Object3D,
    t: number,
    dt: number,
    go: THREE.Vector2,
    down: THREE.Vector3,
    room: number,
  ) {
    const b = this.body;
    b.hips.position.copy(hips.position);
    b.hips.quaternion.copy(hips.quaternion);
    const to = hips.matrix.clone().invert().multiply(chest.matrix);
    to.decompose(b.chest.position, b.chest.quaternion, v());
    b.head.quaternion.copy(head.quaternion);
    b.head.position.copy(SKULL).applyQuaternion(head.quaternion).add(head.position);
    // A weight on a spring: cloth starts late, and swings past.
    const n = Math.max(1, Math.ceil(dt / 0.012));
    const want = go.clone().multiplyScalar(-DRAG.go).clampLength(0, DRAG.most);
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      this.pull.addScaledVector(want.clone().sub(this.drag), 80 * h);
      this.pull.multiplyScalar(Math.exp(-8 * h));
      this.drag.addScaledVector(this.pull, h);
    }
    this.drag.clampLength(0, DRAG.most);
    // The coat's tails lie over the thighs; they read them off the legs, which are set right after.
    b.legs.forEach((leg, i) => {
      const x = -this.thighs[i] - this.drag.y * -1.6;
      leg.group.rotation.set(THREE.MathUtils.clamp(x, -1.7, 1.7), 0, 0);
    });
    b.sway?.(t, 0);
    this.who.hang?.({ thighs: this.thighs, drag: this.drag, down, room });
  }

  /** An arm from its shoulder to `wrist`, its elbow out toward `pole` (the body's own metres). */
  arm(i: number, wrist: THREE.Vector3, pole: THREE.Vector3, chest: THREE.Object3D) {
    const into = chest.matrix.clone().invert();
    const way = pole.clone().transformDirection(into);
    const { arms } = this.body;
    const bone: [number, number] = [-arms[i].low.position.y, -arms[i].tip.position.y];
    reach(arms[i], bone, wrist.clone().applyMatrix4(into), way, way.clone().negate());
  }

  /** A leg from its hip to `ankle`, and the foot turned just so. */
  leg(
    i: number,
    ankle: THREE.Vector3,
    pole: THREE.Vector3,
    foot: THREE.Quaternion,
    hips: THREE.Object3D,
  ) {
    const into = hips.matrix.clone().invert();
    const way = pole.clone().transformDirection(into);
    const l = this.body.legs[i];
    reach(l, this.bone, ankle.clone().applyMatrix4(into), way, way);
    l.tip.quaternion
      .copy(hips.quaternion)
      .multiply(l.group.quaternion)
      .multiply(l.low.quaternion)
      .invert()
      .multiply(foot);
    const knee = v(0, -1, 0).applyQuaternion(l.group.quaternion);
    this.thighs[i] = Math.atan2(knee.z, Math.max(0.15, -knee.y));
  }

  /** Last of all, once everything stands where it does in the world. */
  after(dt: number, floor: () => number) {
    if (!this.worn) {
      this.worn = true;
      this.cape = this.who.cape?.() ?? null;
    }
    this.cape?.(dt, floor);
  }

  /** Glows from a blow by `k` (0..1), and goes back to its own light. */
  flash(k: number) {
    for (const { m, own, k: was } of this.metal) {
      m.emissive.copy(own);
      m.emissiveIntensity = was;
      if (k < 0.01) continue;
      m.emissive.multiplyScalar(was).lerp(HOT, k * 0.18);
      m.emissiveIntensity = 1;
    }
  }
}
const HOT = new THREE.Color('#ff7a30');
