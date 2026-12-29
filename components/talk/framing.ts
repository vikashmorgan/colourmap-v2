/**
 * The camera of a talk (docs/specs/drive-talk.md): strong views of whoever speaks, and the look past
 * your shoulder while you choose. Every view is told from the two heads, so it works for any two who
 * face each other, also when one of them kneels.
 */

import * as THREE from 'three';
import { type Mouth, upright } from '@/lib/art/talk';

/** Somebody in the talk: the middle of the head (m, in the world), and its size against a head whose
 * robot stands 2.3 m tall. */
export interface Head {
  at: THREE.Vector3;
  size?: number;
}
/** A view: from where, at what, the lens, and where the speaker's face sits, 0..1 from the top left. */
export interface Shot {
  at: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
  face?: Pair;
}
type Pair = [number, number];
type Triple = [number, number, number];
/** Told in metres from his head: x to the picture's right, y up, z toward you. `u`: 0 as it begins, 1 long after. */
interface Told {
  at: Triple;
  look: Triple;
  fov: number;
  face?: [wide: Pair, tall: Pair];
}

const FACE: [Pair, Pair] = [
  [0.33, 0.42],
  [0.5, 0.45],
];
/** A hand is up beside his face. */
const HAND: [Pair, Pair] = [
  [0.33, 0.32],
  [0.5, 0.42],
];
const ease = (v: number) => {
  const u = Math.max(0, Math.min(1, v));
  return u * u * (3 - 2 * u);
};

const SHOTS = {
  /** Up from his boots to his face. */
  rise: (u, s) => {
    const k = ease((s - 0.5) / 1.9);
    return {
      at: [0.5 - 0.1 * k, -1.84 + 0.9 * k, 2 - 0.1 * u],
      look: [0, -1.87 + 1.75 * k, -0.1],
      fov: 34 + 4 * k,
      face: k < 1 ? undefined : FACE,
    };
  },
  close: (u) => ({
    at: [-0.6 + 0.15 * u, -0.27, 1.95 - 0.3 * u],
    look: [0, 0, 0],
    fov: 46,
    face: HAND,
  }),
  collar: (u) => ({
    at: [0.75, -0.17, 1.65 - 0.25 * u],
    look: [0, -0.17, -0.1],
    fov: 42,
    face: FACE,
  }),
  /** From under his chin. */
  under: (u) => ({ at: [0.4, -0.67, 1.85], look: [0, -0.02, -0.1], fov: 48 - 4 * u, face: FACE }),
  wide: (u) => ({
    at: [1.35 - 0.5 * u, -0.72, 1.85 - 0.15 * u],
    look: [0, -0.42, -0.1],
    fov: 50,
    face: FACE,
  }),
  /** His open hand comes at you. */
  palm: (u) => ({
    at: [0.8, -0.37, 2.05 - 0.25 * u],
    look: [0.05, -0.32, 0.1],
    fov: 48,
    face: HAND,
  }),
  point: (u) => ({ at: [-0.85, -0.52, 1.95 - 0.15 * u], look: [0, 0, 0], fov: 50, face: HAND }),
  low: (u) => ({
    at: [0.35, -1.7, 2.05 - 0.2 * u],
    look: [0, -0.22, -0.1],
    fov: 44 - 4 * u,
    face: FACE,
  }),
  /** Both of you, from the side. */
  two: (u) => ({
    at: [2.9 - 0.3 * u, -0.27, 1.1],
    look: [0, -0.17, 1],
    fov: 36,
    face: [
      [0.62, 0.46],
      [0.6, 0.48],
    ],
  }),
  /** Past him, at what lies behind him. */
  beyond: (u) => ({
    at: [0.75, -0.37, 1.9 + 0.2 * u],
    look: [0, 0.08, -4.1],
    fov: 40,
    face: [
      [0.26, 0.5],
      [0.34, 0.46],
    ],
  }),
} satisfies Record<string, (u: number, s: number) => Told>;
export type ShotName = keyof typeof SHOTS;

const UP = new THREE.Vector3(0, 1, 0);
const v = (t: Triple) => new THREE.Vector3(...t);

/** The way from him to you, on the level, and what is to its right. */
function between(him: Head, you: Head) {
  const z = you.at.clone().sub(him.at).setY(0);
  if (z.lengthSq() < 1e-6) z.set(0, 0, 1);
  z.normalize();
  return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(UP, z), UP, z);
}

/** One of the views by name, `s` seconds after it began. */
export function shotOf(name: ShotName, him: Head, you: Head, s: number, tall: boolean): Shot {
  const t: Told = SHOTS[name](1 - Math.exp(-s / 7), s);
  const turn = between(him, you);
  const k = him.size ?? 1;
  const place = (p: Triple) => v(p).multiplyScalar(k).applyMatrix4(turn).add(him.at);
  return {
    at: place(t.at),
    look: place(t.look),
    fov: tall ? t.fov * 1.42 : t.fov,
    face: t.face?.[tall ? 1 : 0],
  };
}

/** Past your shoulder at him: what you choose by. Kneeling, you look up at him. */
export function shoulderShot(him: Head, you: Head, tall: boolean): Shot {
  const turn = between(him, you);
  const k = you.size ?? 1;
  const at = (tall ? v([0.62, 0.32, 1.15]) : v([0.86, 0.24, 1.35]))
    .multiplyScalar(k)
    .applyMatrix4(turn)
    .add(you.at);
  const look = (tall ? v([0.05, -0.37, -0.1]) : v([0.3, -0.32, -0.1]))
    .multiplyScalar(him.size ?? 1)
    .applyMatrix4(turn)
    .add(him.at);
  return { at, look, fov: tall ? 50 : 38, face: tall ? [0.6, 0.39] : [0.44, 0.4] };
}

/** Where a face is on the screen, for `<Talk mouth={…} />`; null behind the camera. */
export function mouthOf(
  camera: THREE.PerspectiveCamera,
  head: Head,
  w: number,
  h: number,
): Mouth | null {
  const p = head.at.clone().applyMatrix4(camera.matrixWorldInverse);
  if (p.z > -0.05) return null;
  const far = -p.z;
  const dots = h / (2 * Math.tan((camera.fov * Math.PI) / 360));
  p.applyMatrix4(camera.projectionMatrix);
  return {
    x: ((p.x + 1) / 2) * w,
    y: ((1 - p.y) / 2) * h,
    r: (0.19 * (head.size ?? 1) * dots) / far,
  };
}

/** Carries the camera through a talk. */
export class Framing {
  private slide: Pair | null = null;
  private k = 0;
  constructor(private camera: THREE.PerspectiveCamera) {}

  /** A new beat: the view is cut to, not flown to. */
  cut() {
    this.slide = null;
    this.k = 0;
  }

  /** `shot` is the view of now; with `choosing` it goes round to your shoulder in about a second. */
  update(dt: number, shot: Shot, him: Head, you: Head, choosing: boolean, w: number, h: number) {
    const { camera } = this;
    this.k = choosing ? Math.min(1, this.k + dt / 1.1) : 0;
    const k = ease(this.k);
    let s = shot;
    if (k > 0) {
      const o = shoulderShot(him, you, upright({ w, h }));
      const at = shot.at.clone().lerp(o.at, k);
      // Round your shoulder, not through you.
      const side = new THREE.Vector3().setFromMatrixColumn(between(him, you), 0);
      at.addScaledVector(side, Math.sin(k * Math.PI) * 0.75);
      const [a, b] = [shot.face ?? o.face, o.face] as [Pair, Pair];
      s = {
        at,
        look: shot.look.clone().lerp(o.look, k),
        fov: shot.fov + (o.fov - shot.fov) * k,
        face: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k],
      };
    }
    camera.aspect = w / h;
    camera.fov = s.fov;
    camera.position.copy(s.at);
    camera.lookAt(s.look);
    camera.clearViewOffset();
    camera.updateMatrixWorld();
    // The picture slides so that his face leaves room for his words.
    const face = mouthOf(camera, him, w, h);
    const want: Pair = s.face && face ? [face.x - s.face[0] * w, face.y - s.face[1] * h] : [0, 0];
    const m = !this.slide || k > 0 ? 1 : 1 - Math.exp(-5 * dt);
    const from = this.slide ?? want;
    this.slide = [from[0] + (want[0] - from[0]) * m, from[1] + (want[1] - from[1]) * m];
    camera.setViewOffset(w, h, this.slide[0], this.slide[1], w, h);
  }

  /** The talk is over: the camera is as it was, for whoever has it next. */
  leave() {
    this.cut();
    this.camera.clearViewOffset();
  }
}
