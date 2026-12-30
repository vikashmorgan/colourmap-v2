/**
 * The electric guitarist's afro (docs/specs/drive-band.md): a great round cloud of soft arms in the blue
 * and purple of his skin, a small light at the end of some. His moustache is of the same. It is soft: when his
 * head stops, the hair goes on a little and swings back.
 */

import * as THREE from 'three';
import { type P3, type Solid, smooth, V } from '@/components/dali/solids';

/** The middle of the head: every arm grows straight away from here. */
const MID = V(0, 0.034, -0.014);
const LONG = 0.128;
const ROOT = new THREE.Color('#3a4cae');
const TIP = new THREE.Color('#a48ae0');
/** The ball at the end of an arm, ring by ring: how wide, how far on, and how far it looks ahead. */
const BALL = [
  [0.86, 0.35, -0.5],
  [1, 0.8, 0],
  [0.72, 1.45, 0.95],
  [0.02, 1.8, 40],
];
/** His moustache is darker, so that you see it on his face. */
const DARK: [THREE.Color, THREE.Color] = [new THREE.Color('#2c2f8c'), new THREE.Color('#7a50c8')];
const LIGHT = new THREE.Color('#ffb45a');

/** How stiff the hair is (1/s²), how fast it comes to rest (1/s), and how far it gives, of its length. */
const STIFF = 130;
const CALM = 6;
const GIVES = 0.42;

export interface Swing {
  /** How far the ends are from where they belong, of the hair's length, in the world. */
  at: THREE.Vector3;
  speed: THREE.Vector3;
}
/** Lets the hair swing for `dt` seconds while its root gets `push` metres a second faster. */
export function swing(s: Swing, push: THREE.Vector3, dt: number, stiff = STIFF, calm = CALM) {
  s.speed.addScaledVector(push, -2.2);
  const steps = Math.max(1, Math.ceil(dt / 0.01));
  for (let i = 0; i < steps; i++) {
    const h = dt / steps;
    s.speed.addScaledVector(s.at, -stiff * h).multiplyScalar(Math.exp(-calm * h));
    s.at.addScaledVector(s.speed, h).clampLength(0, GIVES);
  }
}

const threads = () => ({
  pos: [] as number[],
  nor: [] as number[],
  col: [] as number[],
  own: [] as number[],
  index: [] as number[],
});
type Threads = ReturnType<typeof threads>;

interface Arm {
  bends: number;
  round: number;
  /** Half its width at the root, and how much of that is gone at the end. */
  thick: number;
  thin: number;
  fine: boolean;
  lit: boolean;
  /** How far its end gives, in metres. */
  gives: number;
  /** Its colours at the root and at the end. */
  tones?: [THREE.Color, THREE.Color];
}
/** One soft arm along a line, dark at the root and bright at the end, with a ball on it. */
function grow(
  { pos, nor, col, own, index }: Threads,
  line: THREE.Curve<THREE.Vector3>,
  { bends, round, thick, thin, fine, lit, gives, tones = [ROOT, TIP] }: Arm,
) {
  const c = new THREE.Color();
  const frames = line.computeFrenetFrames(bends, false);
  const first = pos.length / 3;
  // The last rings are the ball at its end.
  const knob = thick * (fine ? 0.95 : 0.9) * ((1 - thin) / 0.64);
  const ends = fine ? BALL : BALL.slice(1);
  for (let j = 0; j <= bends + ends.length; j++) {
    const end = j - bends;
    const u = Math.min(1, j / bends);
    const mid = line.getPoint(u);
    const k = Math.min(j, bends);
    const [r, ahead, lean] = end > 0 ? ends[end - 1] : [0, 0, 0];
    const wide = end > 0 ? knob * r : thick * (1 - thin * u ** 0.85);
    if (end > 0) mid.addScaledVector(frames.tangents[k], knob * ahead);
    // Dark between the roots, bright at the ends.
    c.copy(tones[0])
      .lerp(tones[1], u)
      .multiplyScalar(0.26 + 0.64 * smooth(0, 0.75, u));
    if (lit && end > 0) c.copy(LIGHT);
    for (let q = 0; q < round; q++) {
      const w = (q / round) * Math.PI * 2;
      const n = frames.normals[k]
        .clone()
        .multiplyScalar(Math.cos(w))
        .addScaledVector(frames.binormals[k], Math.sin(w));
      const p = mid.clone().addScaledVector(n, wide);
      if (end > 0) n.addScaledVector(frames.tangents[k], lean).normalize();
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      col.push(c.r, c.g, c.b);
      own.push(gives * u * u, lit && end > 0 ? 1 : 0);
      if (!j) continue;
      const [x, y] = [first + j * round + q, first + j * round + ((q + 1) % round)];
      index.push(x - round, y - round, x, y - round, y, x);
    }
  }
}
function woven({ pos, nor, col, own, index }: Threads): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // How far a point gives, in metres, and whether it is a light.
  g.setAttribute('aOwn', new THREE.Float32BufferAttribute(own, 2));
  g.setIndex(index);
  return g;
}

/** Where a line from the middle of the head comes out of it: `a` round from the front, `e` up. */
function skinAt(head: Solid, a: number, e: number) {
  const way = V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  let r = 0.26;
  for (let i = 0; i < 160; i++) {
    const d = head(...(MID.clone().addScaledVector(way, r).toArray() as P3));
    if (d < 0.0004) break;
    r -= Math.max(0.0005, d * 0.55);
  }
  return MID.clone().addScaledVector(way, r - 0.004);
}

/** All the arms as one shape round a head, free of its face. */
export function afroShape(head: Solid, fine: boolean): THREE.BufferGeometry {
  // Fewer and thicker on a phone: just as full from where you stand.
  const [arms, bends, round, thick] = fine ? [520, 7, 7, 0.0083] : [250, 5, 5, 0.0118];
  let seed = 41;
  const any = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const made = threads();
  for (let i = 0; i < arms; i++) {
    // Even all over the ball, down to the nape.
    const e = Math.asin(1 - ((i + 0.5) / arms) * 1.5);
    const a = Math.atan2(Math.sin(i * 2.39996), Math.cos(i * 2.39996));
    const open = 0.86 - 1.28 * smooth(0.6, 1.75, Math.abs(a));
    if (e < open) continue;
    const from = skinAt(head, a, e);
    const d = from.clone().sub(MID).normalize();
    const long = LONG * (0.8 + 0.2 * smooth(0, 0.35, e - open)) * (0.88 + 0.2 * any());
    const bow = V(any() - 0.5, any() - 0.5, any() - 0.5).multiplyScalar(0.05);
    const sag = V(0, -0.022 * (1 - Math.max(0, d.y)), -0.012 * smooth(1.2, 0.2, Math.abs(a)));
    const on = (u: number, b: number, s: number) =>
      from
        .clone()
        .addScaledVector(d, long * u)
        .addScaledVector(bow, b)
        .addScaledVector(sag, s);
    const line = new THREE.CatmullRomCurve3(
      [from, on(0.36, 0.25, 0), on(0.72, 0.7, 0.45), on(1, 1, 1)],
      false,
      'centripetal',
    );
    grow(made, line, {
      bends,
      round,
      thick,
      thin: 0.36,
      fine,
      lit: i % 13 === 4,
      gives: long * (0.75 + 0.5 * any()),
    });
  }
  return woven(made);
}

/**
 * His moustache: the same soft arms, combed out from the middle, over the corners of his mouth and
 * straight down past his chin, like an old biker's. `front` is where his face begins, coming from ahead.
 */
export function moustacheShape(
  front: (x: number, y: number) => number,
  top: number,
  fine: boolean,
): THREE.BufferGeometry {
  const made = threads();
  const [n, bends, round, thick] = fine ? [19, 14, 7, 0.0058] : [11, 9, 5, 0.0076];
  for (const s of [1, -1])
    for (let i = 0; i < n; i++) {
      // Spread over a round bundle, which is wide over the lip and thin at the end.
      const q = Math.sqrt((i + 0.5) / n);
      const [u, w] = [Math.cos(i * 2.4) * q, Math.sin(i * 2.4) * q];
      const at = (x: number, y: number, r: number, across: THREE.Vector3, out = 0.004) =>
        V(x, y, Math.max(front(x, y), front(x * 0.75, y)) + out)
          .addScaledVector(across, u * r)
          .add(V(0, 0, (0.4 + w) * r * 0.62));
      const line = [
        at(0.003, top, 0.0055, V(0, 1, 0), 0),
        at(0.02, top + 0.0015, 0.0135, V(0, 1, 0)),
        at(0.041, top - 0.01, 0.015, V(0.55, 0.83, 0)),
        at(0.0535, top - 0.036, 0.0135, V(1, 0.15, 0)),
        at(0.0555, top - 0.06, 0.0115, V(1, 0, 0)),
      ];
      // Past his chin it hangs free, a little ahead of it.
      line[4].z = Math.max(line[4].z, line[3].z - 0.006);
      const low = line[4];
      line.push(
        V(
          low.x + 0.002 + 0.005 * u,
          top - 0.078 - 0.02 * (0.5 + 0.5 * w),
          low.z + 0.004 + 0.003 * w,
        ),
      );
      grow(
        made,
        new THREE.CatmullRomCurve3(
          line.map((p) => p.setX(p.x * s)),
          false,
          'centripetal',
        ),
        {
          bends,
          round,
          thick,
          thin: 0.5,
          fine,
          lit: false,
          gives: 0.035,
          tones: DARK,
        },
      );
    }
  return woven(made);
}

/** Soft arms as a thing of their own, which goes on a little when the head stops, and swings back. */
export function soft(
  shape: THREE.BufferGeometry,
  name: string,
  env: THREE.Texture | null,
): THREE.Mesh {
  const sway = { value: V(0, 0, 0) };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, envMap: env });
  m.onBeforeCompile = (s) => {
    s.uniforms.uSway = sway;
    s.vertexShader =
      `attribute vec2 aOwn;\nuniform vec3 uSway;\nvarying float vLit;\n${s.vertexShader}`
        // Turned back from the world into the space of the head, whatever size he is drawn at.
        .replace(
          '#include <begin_vertex>',
          `vLit = aOwn.y;
      mat3 turn = mat3(modelMatrix) / length(modelMatrix[0].xyz);
      vec3 transformed = position + (uSway * turn) * aOwn.x;`,
        );
    s.fragmentShader = `varying float vLit;\n${s.fragmentShader}`.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vLit * 1.5;',
    );
  };
  m.customProgramCacheKey = () => 'afro';
  const mesh = new THREE.Mesh(shape, m);
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  // For a still picture: how far it swings, given by hand.
  mesh.userData.sway = sway;
  const s: Swing = { at: sway.value, speed: V(0, 0, 0) };
  const [was, now, before, speed] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  let last = 0;
  mesh.onBeforeRender = () => {
    const t = performance.now() / 1000;
    const dt = t - last;
    // Drawn twice in one moment, by a mirror or a second picture: nothing has moved.
    if (last && dt < 0.004) return;
    now.set(0, 0.15, 0).applyMatrix4(mesh.matrixWorld);
    speed.copy(now).sub(was).divideScalar(dt);
    const still = !last || dt > 0.25 || speed.length() > 14;
    if (still) {
      speed.set(0, 0, 0);
      s.at.set(0, 0, 0);
      s.speed.set(0, 0, 0);
    } else swing(s, speed.clone().sub(before), dt);
    before.copy(speed);
    was.copy(now);
    last = t;
  };
  return mesh;
}
