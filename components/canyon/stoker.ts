/**
 * Stoker, the steam robot of the old mine (docs/specs/drive-canyon-crew.md). Asked 2026-12-28 with a
 * picture: "This guy is a mine robot." Our own: a walking boiler with one lamp for an eye, a fire in
 * its belly, a dented miner's lid with a chimney through it, bird's legs, and a wrench. Now and then
 * he raps on his own lid to clear the pipe.
 *
 *   const s = buildStoker(env, fine);
 *   scene.add(s.group); // stands at y 0, faces +z, about 2 m tall
 *   s.update(t, walk, look); // walk 0..1; at 1 he goes PACE metres a second
 */

import * as THREE from 'three';
import { letGo } from '@/components/dali/solids';
import { ease, mix } from '@/components/mothership/tailor';
import { type Site, shop } from '@/components/robots/kit';
import { type Steam, steam } from './steam';
import {
  ANKLE,
  BELLY,
  BONES,
  boiler,
  FLUE,
  fist,
  foot,
  HANDLE,
  HIP,
  hips,
  limb,
  SHOULDER,
  STOKER,
  WRENCH,
  WRIST,
  wrench,
} from './stoker-parts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TURN = Math.PI * 2;

/** One step after another: how long a double step takes (s), how far a foot goes (m), and the share
 * of the time it stands. */
const [STEP, STRIDE, STANDS] = [1.25, 0.46, 0.6];
/** How fast he goes at a full walk (m/s): what his feet need so they do not slide. */
export const PACE = STRIDE / (STEP * STANDS);

/** Every this many seconds he raps on his lid, `RAPS` times in the first two. */
export const KNOCK = 11;
const RAPS = [0.75, 1.05, 1.35];
/** How far his left hand is on its way to the lid (0 to 1), how hard it lies on it, and how much
 * steam that shook loose. */
export function knockAt(t: number): { up: number; hit: number; loose: number } {
  const u = ((t % KNOCK) + KNOCK) % KNOCK;
  const up = ease(u, 0, 0.6) * ease(u, 2.2, 1.5);
  let hit = 0;
  for (const r of RAPS) hit = Math.max(hit, 1 - Math.min(1, Math.abs(u - r) / 0.13));
  const loose = u < RAPS[2] ? 0 : Math.exp(-(u - RAPS[2]) * 0.9);
  return { up, hit, loose };
}

/** Where a foot is in its step: how far before (+) or behind him, how high, how much it tips (radians). */
export function stepOf(beat: number): { z: number; y: number; tip: number } {
  const u = beat - Math.floor(beat);
  if (u < STANDS) return { z: STRIDE * (0.5 - u / STANDS), y: 0, tip: 0 };
  const k = (u - STANDS) / (1 - STANDS);
  const lift = Math.sin(Math.PI * k);
  return {
    z: STRIDE * (ease(k, 0, 1) - 0.5),
    y: 0.17 * lift,
    // The toes hang as it lifts, and reach out before it lands.
    tip: 0.75 * Math.sin(Math.PI * Math.min(1, k * 1.5)) * (1 - k),
  };
}

/** The middle joint between a and b with bones `p` and `q` long, bent toward `pole`. */
export function bend(
  a: THREE.Vector3,
  b: THREE.Vector3,
  p: number,
  q: number,
  pole: THREE.Vector3,
  out: THREE.Vector3,
): THREE.Vector3 {
  const way = out.subVectors(b, a);
  const d = Math.min(way.length(), (p + q) * 0.999);
  way.normalize();
  const x = (p * p - q * q + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, p * p - x * x));
  const side = pole.clone().addScaledVector(way, -pole.dot(way)).normalize();
  return way.multiplyScalar(x).addScaledVector(side, h).add(a);
}

const [X, Y, Z, M] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), new THREE.Matrix4()];
/** Puts a piece at `at`, its +z along `way`, its +y as near `up` as that lets it. */
function lay(o: THREE.Object3D, at: THREE.Vector3, way: THREE.Vector3, up: THREE.Vector3) {
  Z.copy(way).normalize();
  X.crossVectors(up, Z).normalize();
  Y.crossVectors(Z, X);
  o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  o.position.copy(at);
}

interface Leg {
  side: number;
  thigh: THREE.Group;
  shank: THREE.Group;
  heel: THREE.Group;
  foot: THREE.Group;
}
interface Arm {
  side: number;
  upper: THREE.Group;
  fore: THREE.Group;
  hand: THREE.Group;
}

export interface Stoker {
  group: THREE.Group;
  steam: Steam;
  /** `look` is how far round he turns, + to his left (radians). */
  update(t: number, walk: number, look?: number): void;
  dispose(): void;
}

export function buildStoker(env: THREE.Texture | null, fine: boolean): Stoker {
  const group = new THREE.Group();
  const p = shop(env, fine);
  const piece = (to: THREE.Object3D, build: (s: Site) => void): THREE.Group => {
    const g = new THREE.Group();
    build({ p, g, t: STOKER });
    to.add(g);
    return g;
  };
  const low = new THREE.Group();
  group.add(low);
  piece(low, hips);
  // The boiler sits on its turntable: it leans and turns from there.
  const top = new THREE.Group();
  top.position.set(0, BELLY, -0.01);
  low.add(top);
  let parts!: ReturnType<typeof boiler>;
  piece(top, (s) => {
    parts = boiler(s);
  });
  const smoke = steam();
  smoke.points.position.copy(FLUE);
  top.add(smoke.points);

  const legs: Leg[] = [1, -1].map((side) => ({
    side,
    thigh: piece(group, (s) => limb(s, BONES.thigh, 0.036, 'sleeve')),
    shank: piece(group, (s) => limb(s, BONES.shank, 0.03, 'spring')),
    heel: piece(group, (s) => limb(s, BONES.heel, 0.026, 'rods')),
    foot: piece(group, foot),
  }));
  const arms: Arm[] = [1, -1].map((side) => ({
    side,
    upper: piece(top, (s) => limb(s, BONES.upper, 0.028, 'sleeve')),
    fore: piece(top, (s) => limb(s, BONES.fore, 0.024, 'rods')),
    hand: piece(top, (s) => fist(s, HANDLE, side)),
  }));
  const tool = piece(top, wrench);

  const [a, b, c, d] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  const [pole, up] = [V(0, 0, 0), V(0, 0, 0)];
  const drift = V(0, 0, 0);
  const still = new THREE.Quaternion();

  function step(leg: Leg, t: number, walk: number) {
    const { side } = leg;
    const at = stepOf(t / STEP + (side > 0 ? 0 : 0.5));
    // At rest one foot stands a little before the other.
    const z = mix(side > 0 ? 0.07 : -0.05, at.z, walk);
    const tip = at.tip * walk;
    const ankle = a.set(side * mix(0.2, 0.15, walk), ANKLE + at.y * walk, z);
    leg.foot.position.set(
      ankle.x,
      ankle.y - ANKLE * Math.cos(tip),
      ankle.z - ANKLE * Math.sin(tip),
    );
    leg.foot.rotation.set(tip, side * 0.2, 0);
    // The heel bone stands up from the foot and back, like a bird's.
    const back = 0.62 + 0.5 * tip + 0.35 * walk * (-at.z / STRIDE);
    const hock = b.set(0, Math.cos(back), -Math.sin(back)).multiplyScalar(BONES.heel).add(ankle);
    const hip = c.set(side * HIP.x, HIP.y, HIP.z);
    low.updateMatrix();
    hip.applyMatrix4(low.matrix);
    const knee = bend(hip, hock, BONES.thigh, BONES.shank, pole.set(side * 0.25, 0.1, 1), d);
    lay(leg.thigh, hip, up.subVectors(knee, hip), pole.set(0, 0, 1));
    lay(leg.shank, knee, up.subVectors(hock, knee), pole.set(0, 0, 1));
    lay(leg.heel, hock, up.subVectors(ankle, hock), pole.set(0, 0, 1));
  }

  /** A hand on a rod that runs along `rod` through `at`; the arm follows. */
  function hold(arm: Arm, at: THREE.Vector3, rod: THREE.Vector3) {
    const shoulder = a.set(arm.side * SHOULDER.x, SHOULDER.y, SHOULDER.z);
    // The wrist is on the side of the rod nearest to the elbow.
    up.set(arm.side * 0.4, -0.35, 0.05)
      .add(shoulder)
      .sub(at);
    lay(arm.hand, at, rod, up);
    const wrist = b.set(0, WRIST, 0).applyQuaternion(arm.hand.quaternion).add(at);
    const elbow = bend(
      shoulder,
      wrist,
      BONES.upper,
      BONES.fore,
      pole.set(arm.side, -0.9, -0.55),
      c,
    );
    lay(arm.upper, shoulder, d.subVectors(elbow, shoulder), pole.set(arm.side, 0.3, 0));
    lay(arm.fore, elbow, d.subVectors(wrist, elbow), pole.set(arm.side, 0.3, 0));
  }

  const [foot0, rod, grip, rap] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  const s: Stoker = {
    group,
    steam: smoke,
    update(t, walk, look = 0) {
      const beat = (t / STEP) * TURN;
      const k = knockAt(t);
      const rapping = k.up * (1 - walk);
      const hit = k.hit * rapping;
      // He breathes like an engine; walking, he dips at every step and waddles.
      low.position.set(
        walk * 0.028 * Math.sin(beat - 0.35),
        0.006 * Math.sin(t * 2.1) - walk * (0.02 + 0.018 * Math.cos(beat * 2 - 0.5)),
        0,
      );
      low.rotation.set(0, walk * 0.07 * Math.sin(beat), walk * 0.045 * Math.sin(beat - 0.35));
      top.rotation.set(
        0.05 + 0.05 * walk + 0.012 * Math.sin(t * 2.1 + 1) + 0.03 * hit,
        look - walk * 0.1 * Math.sin(beat) + (1 - walk) * 0.05 * Math.sin(t * 0.6),
        -0.035 * hit + 0.05 * rapping,
      );
      for (const leg of legs) step(leg, t, walk);

      // The wrench lies across him, its jaw high at his right, clear of the eye.
      const low1 = 1 - rapping;
      rod.set(-0.78, 0.5 + 0.04 * Math.sin(t * 2.1), 0.24 + 0.1 * rapping).normalize();
      foot0.set(0.3 - 0.1 * rapping, -0.02 + 0.012 * walk * Math.sin(beat * 2), 0.4);
      lay(tool, foot0, rod, pole.set(0.2, 0.2, 1));
      hold(arms[1], grip.copy(foot0).addScaledVector(rod, WRENCH * 0.62), rod);
      // The left hand holds the end of it, or raps on the lid.
      grip.copy(foot0).addScaledVector(rod, WRENCH * 0.13);
      rap.set(0.4 - 0.035 * k.hit, 0.72 - 0.05 * k.hit, 0.1);
      grip.lerp(rap, rapping);
      grip.z += 0.16 * Math.sin(Math.PI * rapping);
      hold(
        arms[0],
        grip,
        d
          .copy(rod)
          .multiplyScalar(low1)
          .addScaledVector(pole.set(0, 0.25, 1), rapping)
          .normalize(),
      );

      parts.needle.rotation.z =
        -0.5 - 0.35 * Math.sin(t * 0.7) - 0.09 * Math.sin(t * 13) + 1.6 * k.loose;
      parts.wheel.rotation.z = t * 0.5;
      const chug = Math.max(0, Math.sin(t * mix(5.2, (2 * TURN) / STEP, walk)));
      parts.cap.rotation.x = -(0.55 + 0.35 * chug + 0.5 * k.loose);
      const glow = 0.8 + 0.22 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + 0.5 * walk + 0.5 * k.loose;
      (parts.fire.material as THREE.MeshBasicMaterial).color.set('#ff6a1c').multiplyScalar(glow);
      // The air goes one way however he turns: behind him when he walks.
      drift.set(-0.34, 0.05, -0.1);
      drift.z -= walk * PACE * 0.8;
      top.getWorldQuaternion(still).invert();
      drift
        .applyQuaternion(group.getWorldQuaternion(new THREE.Quaternion()))
        .applyQuaternion(still);
      smoke.update(t, drift, 1 + 1.2 * k.loose + 0.5 * walk);
    },
    dispose() {
      letGo(group);
      smoke.points.geometry.dispose();
      (smoke.points.material as THREE.Material).dispose();
    },
  };
  s.update(0, 0);
  return s;
}
