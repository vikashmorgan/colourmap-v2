/**
 * The robot detective, the one you play (docs/specs/drive-mothership.md, "The robot detective").
 * One mesh on a skeleton, in public/models/detective.bin: a cast bronze head with round black glass
 * eyes and the left of the skull open on turning clockwork, a felt hat pushed over to the right, a
 * long dark coat worn open over metal ribs, seven bronze vertebrae down its back. Metres before
 * scaling, feet at y 0, facing +z. The skeleton is there at once; the figure appears when its file
 * has come.
 */
import * as THREE from 'three';
import {
  ANKLE,
  footAt,
  LEGS,
  legAt,
  paceAt,
  TAILS,
  TOP_SPEED,
  tailAt,
} from '@/lib/art/detective-walk';
import type { HungLimb } from './lantern-suit';

export const MODEL = '/models/detective.bin';

/** Every joint: its parent, and where it is when he stands straight with his arms down. */
const JOINTS: [number, number, number, number][] = [
  [-1, 0, 0.97, -0.01], // 0 hips
  [0, 0, 1.04, -0.01], // 1 chest
  [1, 0, 1.56, -0.02], // 2 head
  [1, -0.193, 1.445, -0.01], // 3 right arm: shoulder, elbow, wrist
  [3, -0.26, 1.196, -0.026],
  [4, -0.286, 0.945, 0.012],
  [1, 0.193, 1.445, -0.01], // 6 left arm
  [6, 0.26, 1.196, -0.026],
  [7, 0.286, 0.945, 0.012],
  [0, -0.088, 0.94, -0.005], // 9 right leg: hip, knee, ankle
  [9, -0.098, 0.505, 0.006],
  [10, -0.104, 0.1, -0.016],
  [0, 0.088, 0.94, -0.005], // 12 left leg
  [12, 0.098, 0.505, 0.006],
  [13, 0.104, 0.1, -0.016],
  [0, -0.1434, 1.03, 0.0774], // 15 the coat's six tails, two halves each, from his right front
  [15, -0.1802, 0.66, 0.0946],
  [0, -0.169, 1.03, -0.0349],
  [17, -0.2125, 0.66, -0.0427],
  [0, -0.074, 1.03, -0.1224],
  [19, -0.093, 0.66, -0.1495],
  [0, 0.074, 1.03, -0.1224],
  [21, 0.093, 0.66, -0.1495],
  [0, 0.169, 1.03, -0.0349],
  [23, 0.2125, 0.66, -0.0427],
  [0, 0.1434, 1.03, 0.0774],
  [25, 0.1802, 0.66, 0.0946],
  [5, -0.2842, 0.8448, 0.0264], // 27 the right fingers: knuckles, middle
  [27, -0.2823, 0.8051, 0.0312],
  [8, 0.2842, 0.8448, 0.0264], // 29 the left fingers
  [29, 0.2823, 0.8051, 0.0312],
];
/** The two ways the wheels in the open skull face: out to the front of him, and out to the back. */
const FRONT = new THREE.Vector3(0.6603, 0.5602, 0.5002).normalize();
const BACK = new THREE.Vector3(0.6017, 0.5014, -0.6217).normalize();
/**
 * The works in the open skull, each a joint of its own under the head: where its axle is, which way
 * it faces, and how fast it turns (radians a second). Wheels that touch turn against each other, by
 * their number of teeth. The balance wheel has no speed: it swings to and fro.
 */
export const WHEELS: [number, number, number, THREE.Vector3, number][] = [
  [0.0343, 1.7512, 0.0296, FRONT, 1.2], // 18 teeth
  [0.0169, 1.7883, 0.011, FRONT, -1.8], // 12, on the first
  [0.0586, 1.7515, -0.0029, FRONT, -2.4], // 9, on the first
  [0.0166, 1.7623, 0.0165, FRONT, -0.432], // 30, the big one behind
  [0.0386, 1.7548, 0.0328, FRONT, 1.2], // 9, on the first one's axle
  [0.0239, 1.7692, -0.0436, BACK, 1.35], // 16
  [0.0529, 1.7415, -0.0378, BACK, -1.9636], // 11, on the one before
  [0.0251, 1.7493, -0.0392, BACK, -0.5184], // 25, behind them
  [0.0218, 1.7925, 0.0148, FRONT, 0], // the balance wheel
];
const [HIPS, CHEST, HEAD, ARM_R, ARM_L, LEG_R, LEG_L, TAIL, FINGERS_R, FINGERS_L] = [
  0, 1, 2, 3, 6, 9, 12, 15, 27, 29,
];
/** The two halves of a coat tail. */
const COAT = [0.372, 0.35] as const;
const DOWN = new THREE.Vector3(0, -1, 0);
/** Shoulder to elbow, elbow to wrist. */
const ARMS: [number, number] = [0.258, 0.256];
/** From the wrist to the middle of the closed hand. */
const FIST = 0.105;

export interface DetectiveRig {
  root: THREE.Group;
  hips: THREE.Object3D;
  chest: THREE.Object3D;
  head: THREE.Object3D;
  legL: THREE.Object3D;
  legR: THREE.Object3D;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
  joints: {
    legs: [HungLimb, HungLimb];
    arms: [HungLimb, HungLimb];
    fist: THREE.Object3D;
    size: { leg: [number, number]; arm: [number, number]; fist: number };
  };
  /**
   * Walks at `walk` (1 = TOP_SPEED), or stands at 0. `at` is how far through his two steps he is
   * (0..1, his right foot landing at 0), when somebody else keeps the time.
   */
  stride(t: number, walk: number, at?: number): void;
  /** Lays the coat over a saddle, once the legs are astride. */
  drape(): void;
  /**
   * Hangs the coat on legs somebody else has placed (left, then right: how far each thigh and shin
   * is forward, and the thigh out to its side), thrown as far as `swung` says (right, ahead), and
   * closes the hands (left, right: 0 flat, 1 a fist). `low`: how high his hips are, in his own
   * metres; the coat lies down on the floor round him when they come near it, behind
   * him too if there is `room` (0..1) there.
   */
  hang(
    t: number,
    legs: { thigh: number; shin: number; out: number }[],
    swung: { x: number; z: number }[],
    fists: [number, number],
    low?: number,
    room?: number,
  ): void;
  /** Closes his right hand round what he holds. */
  close(): void;
}

let file: Promise<ArrayBuffer> | null = null;
/** The model's bytes, fetched once. A failed fetch is asked again the next time he is built. */
function bytes(): Promise<ArrayBuffer> {
  file ??= fetch(MODEL)
    .then((r) => {
      if (!r.ok) throw new Error(`${MODEL}: ${r.status}`);
      return r.arrayBuffer();
    })
    .catch((e) => {
      file = null;
      throw e;
    });
  return file;
}

/** The mesh in the file: counts, bounds, then each point's place, normal, colour, surface, bones. */
export function readModel(buf: ArrayBuffer): THREE.BufferGeometry {
  const [n, faces] = new Uint32Array(buf, 0, 2);
  const box = new Float32Array(buf, 8, 6);
  let at = 32;
  const place = new Uint16Array(buf, at, n * 4);
  at += n * 8;
  const next = () => {
    const from = at;
    at += n * 4;
    return from;
  };
  const normal = new Int8Array(buf, next(), n * 4);
  const paint = new Uint8Array(buf, next(), n * 4);
  const surface = new Uint8Array(buf, next(), n * 4);
  const bone = new Uint8Array(buf, next(), n * 4);
  const weight = new Uint8Array(buf, next(), n * 4);
  const position = new Float32Array(n * 3);
  const color = new Float32Array(n * 3);
  const glow = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      position[i * 3 + k] = box[k] + (place[i * 4 + k] / 65535) * (box[k + 3] - box[k]);
      color[i * 3 + k] = (paint[i * 4 + k] / 255) ** 2.2;
    }
    glow[i] = (paint[i * 4 + 3] / 255) * 4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true));
  geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geo.setAttribute('glow', new THREE.BufferAttribute(glow, 1));
  geo.setAttribute('surface', new THREE.BufferAttribute(surface, 4, true));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4, true));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, at, faces * 3), 1));
  return geo;
}

/** One point, so the shader can be made ready before the figure has come. */
function nothingYet(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const sizes = { position: 3, normal: 3, color: 3, glow: 1, surface: 4, skinWeight: 4 };
  for (const [name, size] of Object.entries(sizes))
    geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(size * 3), size));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(12), 4));
  return geo;
}

/**
 * One material for all of him. `surface` is roughness, metal, leather grain (0 to .5; 1 glows
 * deeper), and whether it is the single sheet of the coat's tails, lined in rust on the far side.
 */
function skin(env: THREE.Texture | null, pulse: { value: number }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 1,
    roughness: 1,
    envMap: env,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.uPulse = pulse;
    s.vertexShader = `attribute vec4 surface; attribute float glow;
varying vec4 vSurface; varying float vGlow; varying vec3 vRest;
${s.vertexShader.replace(
  '#include <begin_vertex>',
  '#include <begin_vertex>\nvSurface = surface; vGlow = glow; vRest = position;',
)}`;
    s.fragmentShader = `varying vec4 vSurface; varying float vGlow; varying vec3 vRest; uniform float uPulse;
float dHash(vec3 p){ return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
float dNoise(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(dHash(i), dHash(i + vec3(1,0,0)), f.x), mix(dHash(i + vec3(0,1,0)), dHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(dHash(i + vec3(0,0,1)), dHash(i + vec3(1,0,1)), f.x), mix(dHash(i + vec3(0,1,1)), dHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
${s.fragmentShader
  .replace(
    '#include <color_fragment>',
    `#include <color_fragment>
  if (vSurface.w > .5 && !gl_FrontFacing) diffuseColor.rgb = vec3(.30, .105, .03) * (.55 + .45 * smoothstep(.3, 1., vRest.y));`,
  )
  .replace(
    '#include <roughnessmap_fragment>',
    `float leather = min(vSurface.z * 2., 1.) * step(vSurface.z, .75);
  float roughnessFactor = clamp(vSurface.x + (dNoise(vRest * 260.) - .5) * .12 * leather, .1, 1.);`,
  )
  .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurface.y;')
  .replace(
    // Cloth seen edge-on never faces away from the eye, or its whole side would catch the rim light.
    '#include <normal_fragment_maps>',
    `#include <normal_fragment_maps>
  vec3 eye = normalize(vViewPosition);
  normal = normalize(normal + eye * max(0., .12 - dot(normal, eye)));`,
  )
  .replace(
    '#include <emissivemap_fragment>',
    'totalEmissiveRadiance += mix(vec3(1., .33, .06), vec3(1., .19, .025), step(.75, vSurface.z)) * vGlow * 3.4 * uPulse;',
  )}`;
  };
  m.customProgramCacheKey = () => 'detective';
  return m;
}

/** Turns a joint: x forward and down, y to his left, z to the side. */
const turn = (b: THREE.Object3D, x: number, y = 0, z = 0) => b.rotation.set(x, y, z, 'YXZ');

export function detective(env: THREE.Texture | null, size: number): DetectiveRig {
  const root = new THREE.Group();
  root.scale.setScalar(size);
  const bones = JOINTS.map(([up, x, y, z]) => {
    const b = new THREE.Bone();
    const [, px, py, pz] = up < 0 ? [0, 0, 0, 0] : JOINTS[up];
    b.position.set(x - px, y - py, z - pz);
    return b;
  });
  JOINTS.forEach(([up], i) => {
    if (up >= 0) bones[up].add(bones[i]);
  });
  const wheels = WHEELS.map(([x, y, z]) => {
    const b = new THREE.Bone();
    b.position.set(x - JOINTS[HEAD][1], y - JOINTS[HEAD][2], z - JOINTS[HEAD][3]);
    bones[HEAD].add(b);
    return b;
  });
  const pulse = { value: 1 };
  const mesh = new THREE.SkinnedMesh(nothingYet(), skin(env, pulse));
  mesh.add(bones[HIPS]);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton([...bones, ...wheels]));
  mesh.castShadow = true;
  // He moves out of the box he was built in, and is nearly always in view.
  mesh.frustumCulled = false;
  root.add(mesh);
  bytes()
    .then((buf) => {
      mesh.geometry.dispose();
      mesh.geometry = readModel(buf);
    })
    .catch((e) => console.error('The detective did not load', e));

  // The light behind the works, on the collar and the inside of the skull.
  const lamp = new THREE.PointLight('#ff6a20', 0.05, 0.8, 2);
  lamp.position.set(0.045, 0.25, 0.02);
  bones[HEAD].add(lamp);

  const fist = new THREE.Group();
  fist.name = 'right fist';
  fist.position.set(0.022, -FIST, 0.012);
  // What he holds keeps its own size.
  fist.scale.setScalar(1 / size);
  bones[ARM_R + 2].add(fist);

  const limb = (i: number): HungLimb => ({ group: bones[i], low: bones[i + 1], tip: bones[i + 2] });
  let holding = false;
  let last: number | null = null;
  let phase = 0;

  /** The fingers close toward the palm: 0 flat, 1 a fist. */
  const curl = (at: number, side: number, k: number) => {
    const across = new THREE.Vector3(0.22, -0.1 * side, -0.96 * side).normalize();
    bones[at].quaternion.setFromAxisAngle(across, k * 1.35);
    bones[at + 1].quaternion.setFromAxisAngle(across, k * 1.5);
  };

  /** The wheels in his head at `t` seconds. */
  const works = (t: number) => {
    WHEELS.forEach(([, , , axle, speed], i) => {
      wheels[i].quaternion.setFromAxisAngle(axle, speed ? t * speed : 1.3 * Math.sin(t * 5));
    });
  };

  const glow = (t: number) => {
    pulse.value = 0.85 + 0.18 * Math.sin(t * 1.35) + 0.07 * Math.sin(t * 3.1);
    lamp.intensity = 0.05 * pulse.value;
  };

  return {
    root,
    hips: bones[HIPS],
    chest: bones[CHEST],
    head: bones[HEAD],
    legL: bones[LEG_L],
    legR: bones[LEG_R],
    armL: bones[ARM_L],
    armR: bones[ARM_R],
    joints: {
      legs: [limb(LEG_L), limb(LEG_R)],
      arms: [limb(ARM_L), limb(ARM_R)],
      fist,
      size: { leg: LEGS, arm: ARMS, fist: FIST },
    },
    close() {
      holding = true;
    },
    stride(t, walk, at) {
      const speed = (Math.max(0, walk) * TOP_SPEED) / size;
      const pace = paceAt(speed);
      const w = Math.min(1, speed / 0.5);
      const still = 1 - w;
      phase = (phase + (Math.min(0.1, Math.max(0, t - (last ?? t))) * speed) / pace.stride) % 1;
      if (at !== undefined) phase = at - Math.floor(at);
      last = t;
      const P = phase * Math.PI * 2;
      const hips = bones[HIPS];
      const low = 0.036 + 0.016 * Math.cos(P * 2 - 0.35) + pace.run * 0.03;
      hips.position.set(
        -0.018 * w * Math.sin(P) - 0.022 * still,
        JOINTS[HIPS][2] - w * low - still * 0.012,
        JOINTS[HIPS][3],
      );
      // Standing, his weight is on the right leg.
      const tilt = -0.03 * w * Math.sin(P) - 0.035 * still;
      const twist = 0.075 * w * Math.cos(P);
      turn(hips, 0.03 * w + 0.1 * pace.run, twist, tilt);
      const breath = 0.01 + 0.006 * Math.sin(t * 1.5);
      turn(bones[CHEST], 0.045 * w + 0.12 * pace.run + breath * still, -twist * 1.9, -tilt * 1.35);
      // He looks about when he stands, a little longer than he needs to.
      const look = 0.42 * still * Math.sin(Math.sin(t * 0.31) * 1.7);
      turn(bones[HEAD], 0.05 - 0.03 * w - 0.2 * pace.run, look + twist * 1.05, -0.05 * still);

      const bend = [0, 1].map((left) => {
        const side = left ? 1 : -1;
        const at = left ? LEG_L : LEG_R;
        const foot = footAt((phase + left * 0.5) % 1, pace);
        const rest = left
          ? { forward: 0.07, out: 0.149, turn: 0.34 }
          : { forward: -0.02, out: 0.104, turn: 0.12 };
        const forward = foot.forward * w + rest.forward * still;
        const up = foot.up * w + ANKLE * still;
        const tip = foot.tip * w;
        const hipX = hips.position.x + side * 0.088 * Math.cos(tilt);
        const hipY = hips.position.y - 0.03 + side * 0.088 * Math.sin(tilt);
        const roll = Math.atan2(side * (rest.out * still + 0.078 * w) - hipX, hipY - up);
        const { thigh, shin } = legAt(
          forward + side * 0.088 * Math.sin(twist),
          (hipY - up) / Math.cos(roll),
        );
        const out = side * (rest.turn * still + 0.1 * w);
        turn(bones[at], -thigh - hips.rotation.x, out * 0.6 - twist * 0.8, roll - tilt);
        turn(bones[at + 1], thigh - shin);
        turn(bones[at + 2], tip + shin, out * 0.4, -roll);
        return { thigh, shin };
      });

      for (const left of [0, 1]) {
        const side = left ? 1 : -1;
        const at = left ? ARM_L : ARM_R;
        // The arms go against the legs, heavy, the elbows never straight.
        const swing = side * Math.cos(P - 0.25);
        turn(
          bones[at],
          -(w * (0.05 + (0.34 + 0.35 * pace.run) * swing) + 0.03 * still),
          0,
          side * (0.045 + 0.02 * still + 0.05 * pace.run) + tilt * 0.8,
        );
        const fold = 0.24 + 0.2 * Math.max(0, swing + 0.2) + 0.95 * pace.run;
        turn(bones[at + 1], -(w * fold + 0.13 * still));
        // The left hand he cannot quite keep still.
        const shake = left ? Math.max(0, Math.sin(t * 0.42)) ** 3 * still * 0.03 : 0;
        turn(
          bones[at + 2],
          shake * Math.sin(t * 31),
          left ? -0.12 + shake * Math.sin(t * 37 + 1) : 0,
          shake * Math.sin(t * 28),
        );
        curl(left ? FINGERS_L : FINGERS_R, side, !left && holding ? 1 : 0.16 + 0.5 * pace.run);
      }

      TAILS.forEach((around, i) => {
        const left = i < 3 ? 0 : 1;
        const late = Math.cos(P + (left ? Math.PI : 0) - 0.7);
        const gust = 0.5 + 0.3 * Math.sin(t * 2.1 + i * 0.9) + 0.25 * Math.sin(t * 3.7 + i * 1.7);
        const blow = w * (0.07 + 0.05 * late + 0.3 * pace.run) + 0.035 * gust;
        const tail = tailAt(around, bend[left].thigh, bend[left].shin, blow);
        const flap = 0.05 * w * Math.sin(P * 2 + i) + 0.03 * gust;
        const out = Math.sign(around) * Math.abs(Math.sin(around)) * (0.03 * w + 0.01 * gust);
        turn(bones[TAIL + i * 2], -tail.high, 0, out);
        turn(bones[TAIL + i * 2 + 1], flap - tail.low, 0, out * 0.7);
      });
      works(t);
      glow(t);
    },
    hang(t, legs, swung, fists, low = 1, room = 1) {
      // Kneeling or sitting, its upper half opens as little as it must and the rest lies down.
      const left = low - 0.03;
      const lying = Math.min(1.5, Math.acos(Math.min(1, Math.max(0, (left - COAT[0]) / COAT[1]))));
      const open = Math.acos(
        Math.min(0.985, Math.max(0.05, (left - COAT[1] * Math.cos(lying)) / COAT[0])),
      );
      const k = Math.min(1, Math.max(0, (COAT[0] + COAT[1] - left) / 0.12));
      TAILS.forEach((around, i) => {
        const leg = legs[i < 3 ? 1 : 0];
        const { high, low: fold } = tailAt(around, leg.thigh, leg.shin, 0.03);
        const { x, z } = swung[i];
        const side = Math.sign(around);
        // The leg pushes the coat out; it never swings in through the leg.
        const out = side * leg.out * Math.abs(Math.sin(around)) * 1.05;
        const wide = side * Math.max(side * (out + x), leg.out * 0.6);
        const front = Math.cos(around) < 0;
        const ahead = front ? Math.max(high + z, high * 0.9) : Math.min(high + z, high * 0.9);
        turn(bones[TAIL + i * 2], -ahead, 0, wide);
        turn(bones[TAIL + i * 2 + 1], -fold - z * 0.45, 0, x * 0.45 - out * 0.3);
        if (k <= 0) return;
        // Out to the sides, and behind him if there is room.
        const flat = new THREE.Vector3(
          Math.sin(around) + side * (front ? 0.5 : 0.5 * (1 - room)),
          0,
          front ? -Math.cos(around) * 0.3 : -Math.cos(around) * room - 0.1,
        ).normalize();
        const fall = (a: number) =>
          new THREE.Quaternion().setFromUnitVectors(
            DOWN,
            flat.clone().multiplyScalar(Math.sin(a)).addScaledVector(DOWN, Math.cos(a)),
          );
        const [upper, lower] = [bones[TAIL + i * 2], bones[TAIL + i * 2 + 1]];
        const [first, then] = [fall(open), fall(lying)];
        const hips = bones[HIPS].quaternion.clone().invert();
        // Knees that push it further out keep it there.
        const pushed = upper.quaternion.angleTo(hips) > open ? 0.45 : 1;
        upper.quaternion.slerp(hips.multiply(first), k * pushed);
        lower.quaternion.slerp(first.invert().multiply(then), k);
      });
      curl(FINGERS_L, 1, fists[0]);
      curl(FINGERS_R, -1, fists[1]);
      works(t);
      glow(t);
    },
    drape() {
      works(performance.now() / 1000);
      TAILS.forEach((around, i) => {
        // The front falls to either side of the saddle, the back spreads behind it.
        const front = Math.max(0, -Math.cos(around));
        const back = Math.max(0, Math.cos(around));
        const out = Math.sign(around) * (0.35 + 0.75 * Math.abs(Math.sin(around)));
        turn(bones[TAIL + i * 2], back * 0.85 - front * 0.35, 0, out);
        turn(bones[TAIL + i * 2 + 1], back * 0.3, 0, -out * 0.45);
      });
      curl(FINGERS_L, 1, 1);
      curl(FINGERS_R, -1, holding ? 1 : 0.3);
      turn(bones[ARM_L + 2], 0);
      turn(bones[ARM_R + 2], 0);
    },
  };
}
