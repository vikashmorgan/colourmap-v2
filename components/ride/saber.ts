/**
 * The lightsaber you ride with (docs/specs/drive-lizard.md): the light blade fights' own hilt, light
 * and glowing cuts, held in one hand. Each cut throws its arc of light out as far as it reaches, and
 * what it cuts down falls in two.
 */

import * as THREE from 'three';
import { buildHilt, MOUTH } from '@/components/blade/hands';
import { LIGHT, Sparks, Streaks, Sweep, Trail } from '@/components/blade/light';
import { Halves } from '@/components/blade/slice';
import { type Cut, SABER, saberPose, wayOf } from '@/lib/art/ride-saber';

/** The hilt, beside the hand it is made for. */
const HILT = 1.35;
/** Seconds the light takes to run out, and an arc to fly. */
const LIGHT_UP = 0.28;
const FLY = 0.26;

export interface SaberFrame {
  /** Where you are, and the way you face. */
  at: THREE.Vector3;
  yaw: number;
  /** In a saddle the blade is longer. */
  saddle: boolean;
}

export class RideSaber {
  /** Goes in the hand. */
  readonly hilt = new THREE.Group();
  /** Everything else, for the scene itself. */
  readonly group = new THREE.Group();
  /** The light moves along with you, so a fast ride does not smear it. */
  private frame = new THREE.Group();
  private blade = new Streaks(2, true);
  private sparkle = new Streaks(260);
  private sparks = new Sparks(240);
  private trail = new Trail(LIGHT.mine);
  private sweep = new Sweep();
  private arcs: { mesh: THREE.Mesh; t: number; far: number }[] = [];
  private halves: { pit: THREE.Group; cut: Halves }[] = [];
  private lit = 0;
  private side = 0;
  private t = 0;
  private base = new THREE.Vector3();
  private tip = new THREE.Vector3();

  constructor(env: THREE.Texture | null = null) {
    const metal = (color: number, roughness: number) =>
      new THREE.MeshStandardMaterial({ color, metalness: 0.9, roughness, envMap: env });
    const hilt = buildHilt(
      {
        plate: metal(0xb9a184, 0.28),
        dark: metal(0x3a2a20, 0.5),
        glow: new THREE.MeshBasicMaterial({ color: LIGHT.mine, toneMapped: false }),
      },
      false,
    );
    hilt.scale.setScalar(HILT);
    this.hilt.add(hilt);
    this.frame.add(this.trail.mesh);
    this.group.add(this.frame, this.blade.mesh, this.sparkle.mesh);
  }

  /** Halves still falling. */
  get falling(): number {
    return this.halves.length;
  }

  /** The hilt's turn in the hand, so that its light points along `way`. Call once the arm is posed. */
  point(way: THREE.Vector3) {
    const hand = this.hilt.parent;
    if (!hand) return;
    hand.updateWorldMatrix(true, false);
    const turn = hand.getWorldQuaternion(new THREE.Quaternion()).invert();
    this.hilt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), way).premultiply(turn);
    this.hilt.updateWorldMatrix(false, true);
  }

  /** Its light, `on` while it is the weapon in your hand. */
  update(dt: number, on: boolean, cut: Cut | null, f: SaberFrame) {
    this.t += dt;
    this.hilt.visible = on;
    this.lit = Math.max(0, Math.min(1, this.lit + (on ? dt : -dt * 3) / LIGHT_UP));
    this.frame.position.copy(f.at);
    this.frame.rotation.y = f.yaw;
    this.frame.updateMatrixWorld(true);
    this.blade.clear();
    this.blade.time.value = this.t;
    const long = SABER.blade[f.saddle ? 'saddle' : 'foot'] * this.lit;
    if (on) {
      this.hilt.localToWorld(this.base.set(0, MOUTH * HILT, 0));
      this.hilt.localToWorld(this.tip.set(0, MOUTH * HILT + long, 0));
      const hot = 0.95 + 0.05 * Math.sin(this.t * 47) + (cut ? 0.25 : 0);
      this.blade.add(this.base, this.tip, 0.36, LIGHT.mine, hot, 0.17);
      const base = this.frame.worldToLocal(this.base.clone());
      const tip = this.frame.worldToLocal(this.tip.clone());
      this.trail.push(base, tip, dt, cut !== null);
      if (!cut || cut.side !== this.side) this.throwArc(base, f.saddle);
      if (cut && cut.side !== this.side) this.sweep.start();
      if (cut) this.sweep.add(base, tip);
      this.side = cut?.side ?? 0;
    } else {
      this.trail.reset();
      this.sweep.start();
      this.side = 0;
    }
    this.arcs = this.arcs.filter((a) => {
      a.t += dt;
      const u = a.t / FLY;
      if (u >= 1) {
        this.drop(a.mesh);
        return false;
      }
      a.mesh.scale.setScalar(1 + (a.far - 1) * (1 - (1 - u) ** 2));
      (a.mesh.material as THREE.ShaderMaterial).uniforms.uK.value = 1.5 * (1 - u) ** 1.4;
      return true;
    });
    this.sparkle.clear();
    this.sparks.draw(dt, this.sparkle);
    this.halves = this.halves.filter(({ pit, cut: h }) => {
      if (h.update(dt)) return true;
      h.dispose();
      pit.removeFromParent();
      return false;
    });
    this.blade.flush();
    this.sparkle.flush();
  }

  /** The cut just done flies on outward, as far as it can cut. */
  private throwArc(hand: THREE.Vector3, saddle: boolean) {
    if (!this.side) return;
    const mesh = this.sweep.sheet(hand, LIGHT.mine);
    if (!mesh) return;
    const k = saddle ? 'saddle' : 'foot';
    this.frame.add(mesh);
    this.arcs.push({ mesh, t: 0, far: SABER.reach[k] / SABER.blade[k] });
  }

  private drop(mesh: THREE.Mesh) {
    mesh.removeFromParent();
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
  }

  /** The blade goes through something at a place, over the sand at `floor`: sparks bounce on it. */
  hit(at: THREE.Vector3, floor: number, side: 1 | -1, yaw: number, n: number) {
    const across = new THREE.Vector3(Math.cos(yaw) * side, 0.25, -Math.sin(yaw) * side);
    this.sparkle.mesh.position.y = floor;
    this.sparks.burst(at.clone().setY(at.y - floor), n, 11, across);
  }

  /** It falls in two where it stands: `what` as it is posed now, over the sand at `floor`. */
  slice(what: THREE.Object3D, at: THREE.Vector3, floor: number, side: 1 | -1, yaw: number) {
    const pit = new THREE.Group();
    pit.position.set(at.x, floor, at.z);
    this.group.add(pit);
    pit.updateMatrixWorld(true);
    const home = what.parent;
    pit.attach(what);
    // Across it on a slant, down toward the side the blade ran to.
    const normal = new THREE.Vector3(Math.cos(yaw) * side * 0.5, 1, -Math.sin(yaw) * side * 0.5);
    const cut = new Halves(
      what,
      new THREE.Vector3(0, at.y - floor, 0),
      normal.normalize(),
      new THREE.Vector3(Math.sin(yaw) * 3, 1, Math.cos(yaw) * 3),
    );
    if (home) home.attach(what);
    pit.add(cut.group);
    this.halves.push({ pit, cut });
  }

  dispose() {
    for (const { cut } of this.halves) cut.dispose();
    for (const a of this.arcs) this.drop(a.mesh);
  }
}

/** Where arm and blade point, for a ride: the arm's yaw and tilt, and the blade's way in the world. */
export function saberAim(cut: Cut | null, up: number, aim: number, tilt: number, yaw: number) {
  const { arm, blade } = saberPose(cut, up, tilt);
  const round = aim * up;
  const way = wayOf({ yaw: yaw + round + blade.yaw, tilt: blade.tilt });
  return { yaw: round + arm.yaw, tilt: arm.tilt, way: new THREE.Vector3(...way) };
}
