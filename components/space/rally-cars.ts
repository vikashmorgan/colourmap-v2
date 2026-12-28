/**
 * The three cars of the Mars Rally (docs/specs/drive-space.md, "Round 25: the Mars Rally"), from
 * his pictures of 2026-12-24: Rust, a teal muscle car gone to rust with slats on its back window,
 * an engine through its bonnet and four fat pipes; The Ox, a heavy armoured truck on six wheels;
 * and Needle, a low black wedge. Built in code, front toward +z, standing on y 0.
 */

import * as THREE from 'three';
import type { RacerId } from '@/lib/art/space-rally';
import { bakeStill } from './bake';
import { inAir } from './mars-air';

export interface CarView {
  group: THREE.Group;
  /** Where its flame comes out, in the car's own frame, and how wide the fire is there. */
  pipes: THREE.Vector3[];
  flame: number;
  /** Where its tyres meet the sand at the back, and how wide one is. */
  tracks: { x: number; w: number };
  update(speed: number, dt: number, lean: number): void;
}

/**
 * Old paint in the Mars air: it wears through to rust in blotches and runs, dust climbs up from
 * the sills, and thin bright scratches catch the light. `wear` is how much of it has gone.
 */
export function oldPaint(colour: string, key: string, wear: number, metal = 0.35) {
  const mat = inAir(
    new THREE.MeshStandardMaterial({
      color: colour,
      metalness: metal,
      roughness: 0.55,
      flatShading: true,
    }),
    {
      key: `old-paint-${key}`,
      pars: 'varying vec3 vOwnP;',
      colour: `
        vec3 op = vOwnP;
        vec2 oa = vec2(op.z * 1.3 + op.x * 0.35, op.y * 1.7 - op.x * 0.6);
        float blot = airNoise(oa * 1.5 + 3.0) * 0.55 + airNoise(oa * 4.6) * 0.3 + airNoise(oa * 13.0) * 0.15;
        float drip = airNoise(vec2(op.z * 6.0 + op.x * 5.0, op.y * 0.8 + 9.0));
        float gone = smoothstep(${(0.72 - 0.32 * wear).toFixed(3)}, ${(0.8 - 0.32 * wear).toFixed(3)}, blot + 0.14 * (drip - 0.5));
        vec3 rust = mix(vec3(0.27, 0.085, 0.03), vec3(0.50, 0.20, 0.07), airNoise(oa * 9.0 + 5.0));
        diffuseColor.rgb *= 0.82 + 0.36 * airNoise(oa * 2.3 + 20.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, rust, gone);
        float dust = smoothstep(1.5, 0.35, op.y) * (0.45 + 0.4 * airNoise(oa * 3.0 + 8.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.36, 0.20), dust * 0.7);`,
    },
  );
  const inner = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    inner.call(mat, s, r);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOwnP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwnP = position;');
  };
  return mat;
}

const plainMetal = (colour: string, metalness: number, roughness: number) =>
  inAir(
    new THREE.MeshStandardMaterial({ color: colour, metalness, roughness, flatShading: true }),
    {
      key: 'car-metal',
    },
  );

const glow = (colour: string, k: number) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(colour).multiplyScalar(k),
    toneMapped: false,
    fog: false,
  });

/** A slice across a car's body: where along it, half its width, its top and bottom, and how much
 * of the width is left at the shoulder. */
interface Slice {
  z: number;
  w: number;
  top: number;
  bottom: number;
  shoulder: number;
}

/** A body lofted through its slices: straight sides, a tucked sill and a rounded shoulder. */
function loft(slices: Slice[], mat: THREE.Material): THREE.Mesh {
  const half: [number, number][] = [
    [0.84, 0],
    [0.99, 0.24],
    [1, 0.58],
    [-1, 0.86],
    [-0.88, 1],
  ];
  const ring = (s: Slice) => {
    const h = s.top - s.bottom;
    // Negative widths are shares of the shoulder's width, not the body's.
    const right = half.map(([x, y]) => [
      x > 0 ? x * s.w : -x * s.w * s.shoulder,
      s.bottom + y * h,
      s.z,
    ]);
    return [...right, ...right.map(([x, y, z]) => [-x, y, z]).reverse()];
  };
  const rings = slices.map(ring);
  const n = rings[0].length;
  const pos: number[] = [];
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      const [a, b, c, d] = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]];
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  const [back, front] = [rings[0], rings[rings.length - 1]];
  for (let j = 1; j < n - 1; j++) {
    pos.push(...back[0], ...back[j + 1], ...back[j]);
    pos.push(...front[0], ...front[j], ...front[j + 1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

/** Small tools for putting a car together from simple pieces. */
class Yard {
  readonly body = new THREE.Group();
  readonly iron = plainMetal('#2a221c', 0.7, 0.55);
  readonly steel = plainMetal('#8d7a66', 0.85, 0.35);
  readonly black = plainMetal('#0d0b0a', 0.2, 0.75);

  box(
    size: [number, number, number],
    at: [number, number, number],
    mat: THREE.Material,
    tilt: [number, number, number] = [0, 0, 0],
  ) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
    m.position.set(...at);
    m.rotation.set(...tilt);
    this.body.add(m);
  }

  /** The same piece left and right. */
  pair(
    size: [number, number, number],
    [x, y, z]: [number, number, number],
    mat: THREE.Material,
    tilt: [number, number, number] = [0, 0, 0],
  ) {
    this.box(size, [x, y, z], mat, tilt);
    this.box(size, [-x, y, z], mat, [tilt[0], -tilt[1], -tilt[2]]);
  }

  rod(a: [number, number, number], b: [number, number, number], r: number, mat: THREE.Material) {
    const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, p.distanceTo(q), 8), mat);
    m.position.copy(p).lerp(q, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize());
    this.body.add(m);
  }

  /** A tail lamp: a red disc in a steel ring, facing back. */
  lamp(x: number, y: number, z: number, r: number) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.22, 6, 18), this.steel);
    ring.position.set(x, y, z);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 18), glow('#ff2a12', 1.5));
    disc.position.set(x, y, z - 0.01);
    disc.rotation.y = Math.PI;
    this.body.add(ring, disc);
  }

  /** An exhaust pipe pointing back, open at its end. */
  pipe(x: number, y: number, z: number, r: number, l: number) {
    this.rod([x, y, z], [x, y, z + l], r, this.steel);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(r * 0.78, 14), glow('#1a0a05', 1));
    hole.position.set(x, y, z - 0.012);
    hole.rotation.y = Math.PI;
    this.body.add(hole);
  }

  loft(slices: Slice[], mat: THREE.Material) {
    this.body.add(loft(slices, mat));
  }
}

/** A knobbly desert tyre with a steel rim, lying along x. */
function wheelShape(r: number, w: number): THREE.Group {
  const g = new THREE.Group();
  const rubber = plainMetal('#15110f', 0, 0.95);
  const rim = plainMetal('#6d5a48', 0.8, 0.45);
  const tyre = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [r * 0.55, -w / 2],
        [r * 0.9, -w / 2],
        [r * 0.98, -w * 0.32],
        [r * 0.98, w * 0.32],
        [r * 0.9, w / 2],
        [r * 0.55, w / 2],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      22,
    ).rotateZ(Math.PI / 2),
    rubber,
  );
  g.add(tyre);
  const lug = new THREE.BoxGeometry(w * 0.44, r * 0.12, r * 0.17);
  for (let i = 0; i < 18; i++) {
    for (const s of [-1, 1]) {
      const a = ((i + (s > 0 ? 0.5 : 0)) / 18) * Math.PI * 2;
      const m = new THREE.Mesh(lug, rubber);
      m.position.set(s * w * 0.27, Math.cos(a) * r * 0.99, Math.sin(a) * r * 0.99);
      m.rotation.x = a;
      g.add(m);
    }
  }
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.56, r * 0.56, w * 0.8, 14).rotateZ(Math.PI / 2),
    rim,
  );
  g.add(disc);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, r * 0.5, r * 0.13), rim);
    spoke.position.set(0, Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.28);
    spoke.rotation.x = a;
    g.add(spoke);
  }
  return g;
}

interface Axle {
  z: number;
  x: number;
  r: number;
  w: number;
}

function finish(
  yard: Yard,
  axles: Axle[],
  rest: Pick<CarView, 'pipes' | 'flame'>,
  id: Exclude<RacerId, 'you'>,
): CarView {
  const group = new THREE.Group();
  group.userData.car = id;
  // What stands still on the car is drawn as a few pieces; each axle turns as one.
  const body = bakeStill(yard.body);
  group.add(body);
  const turning = axles.map((a) => {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      const w = wheelShape(a.r, a.w);
      w.position.x = s * a.x;
      g.add(w);
    }
    // One rubber and one steel for the axle, so it bakes down to two drawings.
    const kinds: THREE.Material[] = [];
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const c = (o.material as THREE.MeshStandardMaterial).color.getHex();
      const same = kinds.find((k) => (k as THREE.MeshStandardMaterial).color.getHex() === c);
      if (same) o.material = same;
      else kinds.push(o.material as THREE.Material);
    });
    bakeStill(g);
    g.position.set(0, a.r, a.z);
    group.add(g);
    return { g, r: a.r };
  });
  const back = axles[0];
  let shake = 0;
  return {
    group,
    ...rest,
    tracks: { x: back.x, w: back.w },
    update(speed, dt, lean) {
      for (const w of turning) w.g.rotation.x += (speed / w.r) * dt;
      shake += dt * (20 + speed * 0.25);
      const k = Math.min(1, speed / 60);
      body.position.y = 0.03 * Math.sin(shake) * k;
      body.rotation.z = lean + 0.007 * Math.sin(shake * 0.7) * k;
      body.rotation.x = 0.008 * Math.sin(shake * 0.53 + 1) * k;
    },
  };
}

/** The muscle car: teal gone to rust, slatted back window, blower, four pipes, big back wheels. */
function rust(): CarView {
  const y = new Yard();
  const paint = oldPaint('#2f8f86', 'teal', 0.5);
  const bare = oldPaint('#a08d78', 'bare', 0.35, 0.7);
  y.loft(
    [
      { z: -2.7, w: 1.12, top: 1.36, bottom: 0.62, shoulder: 0.9 },
      { z: -2.45, w: 1.28, top: 1.44, bottom: 0.52, shoulder: 0.92 },
      { z: -1.2, w: 1.36, top: 1.46, bottom: 0.46, shoulder: 0.88 },
      { z: 0.4, w: 1.22, top: 1.3, bottom: 0.44, shoulder: 0.86 },
      { z: 1.7, w: 1.28, top: 1.24, bottom: 0.46, shoulder: 0.88 },
      { z: 2.7, w: 1.18, top: 1.08, bottom: 0.52, shoulder: 0.9 },
      { z: 2.95, w: 1.04, top: 0.98, bottom: 0.6, shoulder: 0.9 },
    ],
    paint,
  );
  // The cabin: a fastback, with the slats where its back window was.
  y.loft(
    [
      { z: -2.0, w: 0.98, top: 1.5, bottom: 1.3, shoulder: 0.9 },
      { z: -0.55, w: 0.88, top: 2.06, bottom: 1.3, shoulder: 0.82 },
      { z: 0.25, w: 0.86, top: 2.06, bottom: 1.25, shoulder: 0.82 },
      { z: 1.1, w: 0.96, top: 1.32, bottom: 1.15, shoulder: 0.9 },
    ],
    paint,
  );
  const slope = Math.atan2(0.56, 1.45);
  y.box([1.42, 0.05, 1.3], [0, 1.81, -1.3], y.black, [-slope, 0, 0]);
  for (let i = 0; i < 7; i++) {
    const u = (i + 0.5) / 7;
    y.box([1.46, 0.035, 0.2], [0, 1.6 + 0.49 * u, -1.84 + 1.2 * u], y.iron, [0.12, 0, 0]);
  }
  y.pair([0.07, 0.09, 1.5], [0.76, 1.84, -1.28], bare, [-slope, 0, 0]);
  // Glass, the roof bar, and the cage bent over it.
  y.box([1.4, 0.03, 0.92], [0, 1.72, 0.72], y.black, [Math.atan2(0.74, 0.85), 0, 0]);
  y.pair([0.03, 0.4, 1.1], [0.92, 1.7, -0.1], y.black, [0, 0, 0.13]);
  for (const s of [-1, 1]) {
    y.rod([s * 1.04, 1.4, -2.1], [s * 0.98, 2.16, -0.6], 0.045, y.iron);
    y.rod([s * 0.98, 2.16, -0.6], [s * 0.96, 2.16, 0.3], 0.045, y.iron);
    y.rod([s * 0.96, 2.16, 0.3], [s * 1.06, 1.32, 1.2], 0.045, y.iron);
  }
  y.rod([-0.98, 2.16, -0.6], [0.98, 2.16, -0.6], 0.05, y.iron);
  // The engine through the bonnet, with its two mushroom intakes over the roof line.
  y.box([0.72, 0.5, 0.95], [0, 1.45, 1.75], y.iron);
  y.box([0.5, 0.5, 0.7], [0, 1.9, 1.75], y.steel);
  for (const x of [-0.24, 0.24]) {
    y.rod([x, 2.1, 1.75], [x, 2.36, 1.75], 0.12, y.steel);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.2, 14), y.steel);
    cap.position.set(x, 2.44, 1.75);
    y.body.add(cap);
  }
  // The tail: a dark panel between round lamps, a beaten bumper, the plate, four fat pipes.
  y.box([1.36, 0.42, 0.06], [0, 1.02, -2.72], paint);
  y.pair([0.62, 0.46, 0.08], [0.88, 1.02, -2.68], y.iron);
  y.lamp(-0.88, 1.03, -2.74, 0.17);
  y.lamp(0.88, 1.03, -2.74, 0.17);
  y.box([2.5, 0.26, 0.24], [0, 0.68, -2.86], bare, [0.1, 0, 0]);
  y.pair([0.34, 0.24, 0.3], [1.3, 0.72, -2.72], bare, [0.1, 0.5, 0]);
  for (const x of [-0.54, -0.18, 0.18, 0.54]) y.pipe(x, 0.42, -2.95, 0.13, 0.8);
  // Arches over the wheels, sills, a push bar and a grille at the front.
  y.pair([0.5, 0.1, 1.5], [1.42, 1.44, -1.65], paint, [0, 0, -0.12]);
  y.pair([0.42, 0.1, 1.2], [1.4, 1.2, 1.9], paint, [0, 0, -0.12]);
  y.pair([0.16, 0.2, 2.1], [1.3, 0.5, 0.15], bare);
  y.box([1.7, 0.3, 0.06], [0, 0.82, 2.96], y.black);
  y.pair([0.22, 0.22, 0.06], [0.72, 0.84, 3.0], glow('#ffd9a0', 1.4));
  y.rod([-0.9, 0.55, 3.2], [0.9, 0.55, 3.2], 0.06, y.iron);
  y.rod([-0.8, 1.05, 3.12], [0.8, 1.05, 3.12], 0.05, y.iron);
  for (const x of [-0.6, 0.6]) y.rod([x, 0.45, 3.1], [x, 1.1, 3.14], 0.05, y.iron);
  y.rod([-1.5, 0.78, -1.65], [1.5, 0.78, -1.65], 0.09, y.iron);
  y.rod([-1.5, 0.66, 1.9], [1.5, 0.66, 1.9], 0.08, y.iron);
  return finish(
    y,
    [
      { z: -1.65, x: 1.62, r: 0.78, w: 0.66 },
      { z: 1.9, x: 1.56, r: 0.66, w: 0.5 },
    ],
    { pipes: [new THREE.Vector3(-0.36, 0.42, -3), new THREE.Vector3(0.36, 0.42, -3)], flame: 0.36 },
    'rust',
  );
}

/** The armoured truck: a riveted box on six wheels, plates and cages hung all over it. */
function ox(): CarView {
  const y = new Yard();
  const plate = oldPaint('#9a8468', 'ox', 0.38, 0.5);
  const dark = oldPaint('#4b3c30', 'ox-dark', 0.45, 0.6);
  y.box([2.5, 0.5, 8.2], [0, 1.2, 0], y.iron);
  // The cab, sloped at its brow, with slits for windows.
  y.loft(
    [
      { z: 1.5, w: 1.5, top: 3.5, bottom: 1.4, shoulder: 0.96 },
      { z: 2.9, w: 1.5, top: 3.45, bottom: 1.35, shoulder: 0.96 },
      { z: 3.6, w: 1.45, top: 2.5, bottom: 1.2, shoulder: 0.96 },
      { z: 4.4, w: 1.3, top: 2.2, bottom: 1.0, shoulder: 0.94 },
    ],
    plate,
  );
  y.box([2.3, 0.36, 0.08], [0, 3.02, 3.26], y.black, [-0.63, 0, 0]);
  y.pair([0.05, 0.34, 0.8], [1.5, 2.9, 2.2], y.black);
  // The box behind: thick ribbed sides leaning in a little.
  y.loft(
    [
      { z: -4.1, w: 1.72, top: 3.9, bottom: 1.35, shoulder: 0.97 },
      { z: 1.3, w: 1.72, top: 3.9, bottom: 1.35, shoulder: 0.97 },
    ],
    plate,
  );
  for (let i = 0; i < 6; i++) y.pair([0.14, 2.4, 0.16], [1.74, 2.6, -3.8 + i * 0.95], dark);
  y.pair([0.1, 0.5, 5.3], [1.8, 1.75, -1.4], dark);
  // The back door: a wheel-lock in a cross of bars, ladders, jerrycans and lamps.
  y.box([2.3, 2.1, 0.12], [0, 2.6, -4.16], dark);
  for (const x of [-0.62, 0.62]) y.box([0.16, 2.2, 0.14], [x, 2.6, -4.26], plate);
  for (const h of [1.85, 3.35]) y.box([2.4, 0.16, 0.14], [0, h, -4.27], plate);
  const lock = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 22), y.steel);
  lock.position.set(0, 2.6, -4.36);
  y.body.add(lock);
  for (let i = 0; i < 3; i++)
    y.box([0.8, 0.07, 0.06], [0, 2.6, -4.36], y.steel, [0, 0, (i * Math.PI) / 3]);
  y.pair([0.36, 0.6, 0.3], [1.35, 2.2, -4.3], dark);
  y.lamp(-1.3, 1.62, -4.3, 0.16);
  y.lamp(1.3, 1.62, -4.3, 0.16);
  y.box([3.5, 0.34, 0.3], [0, 1.2, -4.35], y.iron);
  for (const x of [-1.5, 1.5]) y.box([0.2, 0.2, 0.06], [x, 3.98, -4.1], glow('#ff8a3a', 2));
  // The roof: a rack of crates and rolls, two tall stacks and whips.
  y.rod([-1.5, 4.25, -3.9], [-1.5, 4.25, 1], 0.05, y.iron);
  y.rod([1.5, 4.25, -3.9], [1.5, 4.25, 1], 0.05, y.iron);
  for (let i = 0; i < 5; i++) {
    const z = -3.8 + i * 1.18;
    y.rod([-1.5, 3.9, z], [-1.5, 4.25, z], 0.04, y.iron);
    y.rod([1.5, 3.9, z], [1.5, 4.25, z], 0.04, y.iron);
  }
  y.box([1.1, 0.5, 1.3], [-0.6, 4.12, -2.8], dark, [0, 0.1, 0]);
  y.box([0.9, 0.7, 0.9], [0.7, 4.2, -2.2], plate, [0, -0.2, 0]);
  y.rod([-1.1, 4.12, -0.9], [1.1, 4.12, -0.9], 0.24, y.black);
  y.box([1.6, 0.34, 0.9], [0, 4.05, 0.2], dark);
  for (const s of [-1, 1]) {
    y.rod([s * 1.62, 1.8, 1.45], [s * 1.62, 4.7, 1.45], 0.13, y.steel);
    y.rod([s * 1.1, 3.9, -3.9], [s * 1.25, 6.3, -4.3], 0.022, y.iron);
  }
  // The ram.
  y.box([3.1, 0.9, 0.24], [0, 1.2, 4.62], dark, [-0.28, 0, 0]);
  for (let i = -3; i <= 3; i++)
    y.box([0.16, 1.1, 0.2], [i * 0.44, 1.2, 4.74], y.iron, [-0.28, 0, 0]);
  y.pair([0.3, 0.26, 0.1], [0.95, 2.0, 4.42], glow('#ffd9a0', 1.4));
  // Guards over the wheels.
  for (const z of [-3.0, -1.15, 2.75])
    y.pair([0.85, 0.12, 1.75], [1.72, 1.98, z], dark, [0, 0, -0.06]);
  return finish(
    y,
    [
      { z: -3.0, x: 1.72, r: 0.88, w: 0.72 },
      { z: -1.15, x: 1.72, r: 0.88, w: 0.72 },
      { z: 2.75, x: 1.72, r: 0.88, w: 0.72 },
    ],
    {
      pipes: [new THREE.Vector3(-1.62, 4.7, 1.45), new THREE.Vector3(1.62, 4.7, 1.45)],
      flame: 0.3,
    },
    'ox',
  );
}

/** The low one: a black wedge with a long tail deck, one red line of light and one big burner. */
function needle(): CarView {
  const y = new Yard();
  const shell = oldPaint('#1d1a1b', 'needle', 0.16, 0.75);
  const edge = oldPaint('#7a2a18', 'needle-red', 0.4, 0.5);
  y.loft(
    [
      { z: -2.6, w: 1.18, top: 1.06, bottom: 0.44, shoulder: 0.94 },
      { z: -1.5, w: 1.32, top: 1.12, bottom: 0.32, shoulder: 0.88 },
      { z: 0.2, w: 1.16, top: 0.98, bottom: 0.3, shoulder: 0.84 },
      { z: 1.7, w: 1.2, top: 0.8, bottom: 0.32, shoulder: 0.86 },
      { z: 3.05, w: 0.98, top: 0.48, bottom: 0.34, shoulder: 0.9 },
    ],
    shell,
  );
  y.loft(
    [
      { z: -2.1, w: 0.62, top: 1.14, bottom: 0.96, shoulder: 0.8 },
      { z: -0.7, w: 0.72, top: 1.5, bottom: 0.95, shoulder: 0.74 },
      { z: 0.2, w: 0.72, top: 1.48, bottom: 0.9, shoulder: 0.74 },
      { z: 1.45, w: 0.7, top: 0.88, bottom: 0.78, shoulder: 0.86 },
    ],
    y.black,
  );
  y.box([0.16, 0.05, 2.2], [0, 1.47, -0.7], edge, [-0.18, 0, 0]);
  // Slats down the tail deck, a wing between two fins.
  for (let i = 0; i < 5; i++)
    y.box([1.3, 0.05, 0.16], [0, 1.14, -1.25 - i * 0.27], y.iron, [0.35, 0, 0]);
  y.pair([0.06, 0.66, 0.95], [1.14, 1.36, -2.3], shell, [0.12, 0, -0.1]);
  y.box([2.34, 0.06, 0.5], [0, 1.66, -2.45], shell, [0.12, 0, 0]);
  y.box([2.04, 0.07, 0.05], [0, 0.88, -2.66], glow('#ff2a12', 2));
  y.pair([0.5, 0.05, 0.05], [0.62, 0.55, 3.0], glow('#ffc890', 1.8));
  y.pipe(0, 0.62, -2.86, 0.27, 0.6);
  y.box([2.3, 0.1, 0.6], [0, 0.34, -2.5], y.iron, [0.2, 0, 0]);
  y.pair([0.12, 0.16, 2.6], [1.2, 0.38, 0.2], edge);
  y.pair([0.5, 0.08, 1.35], [1.32, 1.12, -1.7], shell, [0.05, 0, -0.14]);
  y.pair([0.44, 0.08, 1.1], [1.28, 0.95, 1.85], shell, [-0.1, 0, -0.14]);
  return finish(
    y,
    [
      { z: -1.7, x: 1.4, r: 0.62, w: 0.62 },
      { z: 1.85, x: 1.36, r: 0.52, w: 0.44 },
    ],
    { pipes: [new THREE.Vector3(0, 0.62, -2.9)], flame: 0.42 },
    'needle',
  );
}

export type CarId = Extract<RacerId, 'rust' | 'ox' | 'needle'>;
const BUILD: Record<CarId, () => CarView> = { rust, ox, needle };

/** The rally's rivals, in the order they stand on the grid. */
export const CARS: CarId[] = ['rust', 'ox', 'needle'];

export const buildCar = (id: CarId): CarView => BUILD[id]();
