/**
 * Inside a factory of the communists (docs/specs/drive-communist-insides.md). Asked 2026-12-29: "one
 * for the on the inside, you know, cool factory spot for the Russian workers", and the factories "not
 * so dark": daylight falls through one long strip of glass in a round roof on old bleached paint. What
 * they make are space racers and the ships that carry them: reactors and rocket noses come down the belt,
 * exhausts and fins ride over it on hooks. The long side with the two doors of fire is at -x, the furnace at -z.
 */

import * as THREE from 'three';
import { ball, box, inAt, LOOKS, lathe } from '@/components/jazz/furniture';
import {
  bend,
  hoop,
  type Kit,
  place,
  STUFF,
  type Stuff,
  TAU,
  tube,
  V,
} from '@/components/lake/kit';
import { WORKS, WORKS_DOOR } from '@/lib/art/communist-insides';
import { Frieze, happyWorkers } from './frieze';
import { shipNose } from './racer-parts';
import {
  type Many,
  Mirror,
  mosaic,
  odd,
  PAINT,
  Room,
  radiator,
  starPlate,
  wheel,
  worked,
  worksLamp,
} from './room';

/** The belt the parts come down, the rail the long ones ride on. */
export const BELT = { x: 0.6, half: 0.62, high: 0.92, from: 13.5, to: -7.4 } as const;
export const RIDE = { x: [-2.75, 3.95], y: 4.5, from: 11.5, to: -7 } as const;
export const POUR = { x: -4.7, z: -12.2, y: 3.6 } as const;
/** The reactor of a ship, on its way under the crane. */
export const LOAD = { x: 6.6, y: 7.0, z: -3.6 } as const;
export const PRESSES = [8.4, 3, -2.4] as const;
export const LATHES = [9.6, 5.2, 0.8, -3.6] as const;

const { oxblood, green, ochre, blue, cream, iron, steel, brass, red, plank, black } = PAINT;
const DIAL: Stuff = { colour: '#ffb45a', metal: 0, rough: 1, glow: 1.6 };
const FIRE: Stuff = { colour: '#ff7a1c', metal: 0, rough: 1, glow: 3 };

const wallSkin = () =>
  worked(
    'works-wall',
    `float a = cFbm(w * 0.6); float b = cFbm(w * 5.0); float line = smoothstep(0.0, 0.012, w.y - 2.4); float strip = smoothstep(0.012, 0.0, abs(w.y - 2.45) - 0.05);
     vec2 q = vec2(w.x + w.z, w.y) / vec2(0.5, 0.17); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = fract(q); float joint = smoothstep(0.05, 0.02, min(min(f.x, 1.0 - f.x) * 3.0, min(f.y, 1.0 - f.y)));
     c = mix(vec3(0.17, 0.27, 0.2), vec3(0.66, 0.57, 0.42), line); c = mix(c, vec3(0.4, 0.09, 0.055), strip); c *= 0.6 + 0.4 * a + 0.35 * b;
     float drip = smoothstep(0.55, 0.8, cFbm(vec3((w.x + w.z) * 2.2, w.y * 0.2, 1.0))); c = mix(c, c * vec3(0.62, 0.45, 0.32), drip * 0.75);
     float flake = smoothstep(0.62, 0.635, cFbm(w * 1.3 + 5.0) + 0.05 * b); vec3 bare = mix(vec3(0.36, 0.19, 0.13), vec3(0.48, 0.3, 0.22), cHash(vec3(floor(q), 2.0))); c = mix(c, bare * (0.6 + 0.6 * b), flake);
     r = mix(0.7, 0.95, flake); h = -joint * (0.004 + 0.008 * flake) - flake * 0.008 + b * 0.003;`,
  );

const floorLook = `float a = cFbm(vec3(w.xz * 0.45, 1.0)); float b = cFbm(vec3(w.xz * 5.0, 3.0)); float d = cFbm(vec3(w.xz * 30.0, 3.0));
  c = mix(vec3(0.3, 0.23, 0.17), vec3(0.46, 0.37, 0.27), a) * (0.65 + 0.4 * b + 0.2 * d);
  float lane = smoothstep(0.06, 0.05, abs(abs(w.x + 4.35) - 0.95)); float wear = smoothstep(0.4, 0.55, cFbm(vec3(w.xz * 2.4, 8.0)) + 0.1); c = mix(c, vec3(0.68, 0.46, 0.12), lane * wear);
  vec2 q = fract(w.xz / 2.75); float seam = smoothstep(0.006, 0.002, min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y))); c *= 1.0 - 0.6 * seam;
  float oil = smoothstep(0.6, 0.66, cFbm(vec3(w.xz * 0.8 + 20.0, 2.0))); c *= 1.0 - 0.72 * oil; r = mix(0.75, 0.1, oil); h = d * 0.002 * (1.0 - oil) - seam * 0.004; shine = 0.1 + 0.9 * oil;`;

/** Window glass with the sky in it, plain and calm. */
const glassSkin = (k: number) => {
  const m = new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 gU; varying vec3 gW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ngU = uv; gW = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 gU; varying vec3 gW; float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
      )
      .replace(
        '#include <color_fragment>',
        `vec2 id = floor(gU); vec2 f = fract(gU); float t = gh(id + floor(gW.z) * 3.0);
         vec3 c = mix(vec3(1.0, 0.8, 0.56), vec3(0.98, 0.68, 0.42), t); c *= (0.92 + 0.08 * t) * (0.86 + 0.14 * f.y); diffuseColor.rgb = c * ${k.toFixed(2)};`,
      );
  };
  m.customProgramCacheKey = () => `works-glass-${k}`;
  return m;
};

/** A plane of panes: uv counts them. */
function panes(wide: number, high: number, nx: number, ny: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(wide, high);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * nx, uv.getY(i) * ny);
  return g;
}

/** A steel girder made of angles and laced bars, from a to b, `d` deep. */
function lattice(k: Kit, a: THREE.Vector3, b: THREE.Vector3, d: number, paint: Stuff, n: number) {
  const run = b.clone().sub(a);
  const long = run.length();
  const at = new THREE.Matrix4()
    .makeBasis(
      run.clone().normalize(),
      V(0, 1, 0),
      V().crossVectors(run.clone().normalize(), V(0, 1, 0)),
    )
    .setPosition(a);
  const put = (g: THREE.BufferGeometry, m: THREE.Matrix4) =>
    k.add(g, paint, at.clone().multiply(m));
  for (const y of [0, d])
    for (const z of [-0.09, 0.09]) put(box(long, 0.09, 0.07), place(long / 2, y, z));
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [(i / n) * long, ((i + 1) / n) * long];
    const w = x1 - x0;
    const s = i % 2 ? 1 : -1;
    put(
      box(Math.hypot(w, d), 0.055, 0.05),
      new THREE.Matrix4().makeRotationZ(s * Math.atan2(d, w)).setPosition((x0 + x1) / 2, d / 2, 0),
    );
    put(box(0.06, d, 0.05), place(x0 + 0.03, d / 2, 0));
  }
}

/** The roof's own line across the hall. */
export const roofAt = (x: number) =>
  WORKS.high + WORKS.rise * Math.sqrt(Math.max(0, 1 - (x / WORKS.half) ** 2));
/** The shape of an end wall, `less` smaller all round, from `foot` up. */
function arch(foot: number, less: number): THREE.Shape {
  const w = WORKS.half - less;
  return new THREE.Shape([
    new THREE.Vector2(-w, foot),
    new THREE.Vector2(w, foot),
    ...Array.from({ length: 65 }, (_, i) => {
      const t = (i / 64) * Math.PI;
      return new THREE.Vector2(Math.cos(t) * w, WORKS.high + Math.sin(t) * (WORKS.rise - less));
    }),
  ]);
}

function shell(o: Room) {
  const { half, long, high, slot, bay } = WORKS;
  const k = o.kit;
  const wall = o.worn(wallSkin());
  const sky = glassSkin(1);
  // Long walls, with tall windows between the posts; two doors of fire at -x.
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape(
      [
        [-long, 0],
        [long, 0],
        [long, high],
        [-long, high],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    );
    for (let i = 0; i < 6; i++) {
      const z = -long + (i + 0.5) * bay;
      const fire = s < 0 && (i === 1 || i === 4);
      const [w, y0, y1] = fire ? [3.1, 0, 6.2] : [3.4, 3.2, 8.6];
      shape.holes.push(
        new THREE.Path(
          [
            [z - w / 2, y0 + 0.001],
            [z - w / 2, y1],
            [z + w / 2, y1],
            [z + w / 2, y0 + 0.001],
          ].map(([x, y]) => new THREE.Vector2(x, y)),
        ),
      );
      if (fire) {
        k.add(box(0.5, 0.35, 3.9), iron, place(s * (half - 0.1), 6.35, z));
        for (const e of [-1, 1])
          k.add(box(0.5, 6.4, 0.32), iron, place(s * (half - 0.1), 3.2, z + e * 1.7));
      } else {
        o.mesh(
          panes(w, y1 - y0, 2, 3)
            .rotateY(-s * (Math.PI / 2))
            .translate(s * (half + 0.3), (y0 + y1) / 2, z),
          sky,
          false,
        );
        for (let q = 0; q <= 2; q++)
          k.add(
            box(0.09, y1 - y0, 0.09),
            iron,
            place(s * (half + 0.26), (y0 + y1) / 2, z - w / 2 + (q / 2) * w),
          );
        for (let q = 0; q <= 3; q++)
          k.add(box(0.09, 0.09, w), iron, place(s * (half + 0.26), y0 + (q / 3) * (y1 - y0), z));
        k.add(box(0.5, 0.12, w + 0.3), cream, place(s * (half + 0.02), y0 - 0.06, z));
        radiator(k, place(s * (half - 0.2), 0, z, -s * (Math.PI / 2)), 2.6);
      }
    }
    const g = new THREE.ShapeGeometry(shape).rotateY(-Math.PI / 2).translate(s * half, 0, 0);
    o.mesh(g, wall);
  }
  for (const s of [-1, 1])
    o.mesh(
      new THREE.ShapeGeometry(arch(0, 0), 1).rotateY(s > 0 ? Math.PI : 0).translate(0, 0, s * long),
      wall,
    );
  // A round roof, calm and closed, with one long strip of plain glass along its top. Asked 2026-12-29:
  // "that glass micro windows above are a bit too much information. We need to simplify that."
  const calm = o.worn(
    worked(
      'works-vault',
      `float a = cFbm(w * 0.5); float b = cFbm(w * 3.0); c = vec3(0.6, 0.5, 0.36) * (0.7 + 0.35 * a + 0.15 * b); float damp = smoothstep(0.56, 0.75, cFbm(vec3(w.x * 0.7, w.z * 0.35, 3.0))); c = mix(c, vec3(0.42, 0.24, 0.13), damp * 0.55); r = 0.9; h = b * 0.004;`,
    ),
  );
  calm.side = THREE.DoubleSide;
  const strip = (from: number, to: number, n: number) => {
    const g = new THREE.PlaneGeometry(1, 1, n, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = from + (p.getX(i) + 0.5) * (to - from);
      p.setXYZ(i, x, roofAt(x), p.getY(i) * 2 * long);
    }
    g.computeVertexNormals();
    return g;
  };
  o.mesh(strip(-half, -slot, 48), calm);
  o.mesh(strip(slot, half, 48), calm);
  const glass = strip(-slot, slot, 12);
  const uv = glass.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, uv.getY(i) * 6);
  o.mesh(glass, sky, false);
  for (const s of [-1, 1])
    k.add(box(0.16, 0.3, long * 2), oxblood, place(s * slot, roofAt(slot) - 0.05, 0));
  for (let i = 0; i < 6; i++) {
    const z = -long + i * bay;
    if (!i) continue;
    // One plain rib over each pair of posts.
    k.add(
      bend(
        Array.from({ length: 33 }, (_, n) => {
          const x = -Math.cos((n / 32) * Math.PI) * (half - 0.08);
          return V(x, roofAt(x) - 0.12, z);
        }),
        0.13,
        0.02,
        10,
      ),
      blue,
    );
    for (const x of [-half + 0.3, half - 0.3]) {
      k.add(box(0.12, high, 0.46), blue, place(x, high / 2, z));
      for (const e of [-1, 1]) k.add(box(0.42, high, 0.06), blue, place(x, high / 2, z + e * 0.22));
      k.add(box(0.7, 0.14, 0.7), iron, place(x, 0.07, z));
      // The crane's rail stands on brackets.
      k.add(box(0.8, 0.3, 0.3), blue, place(x - Math.sign(x) * 0.45, 8.95, z));
    }
  }
  for (const s of [-1, 1]) {
    k.add(box(0.28, 0.45, long * 2), ochre, place(s * (half - 1.0), 9.3, 0));
    k.add(box(0.09, 0.12, long * 2), steel, place(s * (half - 1.0), 9.58, 0));
  }
  return wall;
}

/** The crane that runs the length of the hall: two girders, a cab, a trolley, a hook. */
function crane(
  k: Kit,
  z: number,
  hookX: number,
  hookY: number,
  load?: (k: Kit, at: THREE.Matrix4) => void,
) {
  const w = WORKS.half - 1;
  for (const e of [-0.55, 0.55]) lattice(k, V(-w, 9.65, z + e), V(w, 9.65, z + e), 0.7, ochre, 16);
  for (const s of [-1, 1]) {
    k.add(box(0.5, 0.5, 1.9), ochre, place(s * w, 9.85, z));
    for (const e of [-0.7, 0.7])
      k.add(tube(0.2, 0.2, 0.12, 24).rotateZ(Math.PI / 2), steel, place(s * w, 9.75, z + e));
  }
  k.add(box(1.1, 0.5, 1.5), oxblood, place(hookX, 10.6, z));
  k.add(tube(0.26, 0.26, 1.0, 24).rotateX(Math.PI / 2), steel, place(hookX, 10.95, z));
  for (const x of [-0.12, 0.12])
    k.add(tube(0.018, 0.018, 10.35 - hookY, 6), iron, place(hookX + x, (10.35 + hookY) / 2, z));
  k.add(box(0.42, 0.5, 0.2), ochre, place(hookX, hookY, z));
  k.add(
    bend([V(0, -0.2, 0), V(0, -0.45, 0), V(0.16, -0.62, 0), V(0.26, -0.45, 0)], 0.045, 0.05, 10),
    steel,
    place(hookX, hookY, z),
  );
  load?.(k, place(hookX, hookY - 0.6, z));
}

/** A crank press as tall as two men: its frame, its great wheel, its hammer, a red knob. */
function press(k: Kit, at: THREE.Matrix4, paint: Stuff) {
  const a = inAt(k, at);
  a.add(box(1.7, 0.3, 1.9), iron, 0, 0.15);
  a.add(box(1.5, 0.75, 1.3), paint, 0, 0.62);
  for (const s of [-1, 1]) {
    a.add(box(0.34, 3.1, 1.2), paint, s * 0.6, 2.4);
    a.add(box(0.4, 0.12, 1.26), iron, s * 0.6, 1.05);
  }
  a.add(box(1.7, 0.8, 1.35), paint, 0, 3.7);
  a.add(box(0.8, 0.9, 0.7), steel, 0, 2.25, 0.05);
  a.add(box(0.95, 0.14, 0.85), iron, 0, 1.76, 0.05);
  a.add(tube(0.14, 0.14, 0.9, 20), steel, 0, 3.0, 0.05);
  a.add(box(0.95, 0.14, 0.95), steel, 0, 1.07, 0.1);
  a.put(starPlate(0.2, 0.03), red, place(0, 3.7, 0.68));
  const side = new THREE.Matrix4().makeRotationY(Math.PI / 2);
  wheel(
    k,
    at
      .clone()
      .multiply(place(1.02, 3.55, 0))
      .multiply(side),
    0.95,
    0.1,
    oxblood,
    6,
  );
  wheel(
    k,
    at
      .clone()
      .multiply(place(-1.0, 3.55, 0))
      .multiply(side),
    0.5,
    0.07,
    iron,
    5,
  );
  a.add(tube(0.08, 0.08, 2.4, 16).rotateZ(Math.PI / 2), steel, 0, 3.55);
  for (const s of [-1, 1]) {
    a.add(tube(0.025, 0.025, 0.5, 10).rotateX(0.5), steel, s * 0.62, 1.3, 0.78);
    a.add(ball(0.055, 14), { ...red, rough: 0.2 }, s * 0.62, 1.53, 0.9);
  }
  a.add(tube(0.13, 0.13, 0.06, 24).rotateX(Math.PI / 2), brass, 0.6, 2.7, 0.62);
  a.add(tube(0.11, 0.11, 0.01, 24).rotateX(Math.PI / 2), LOOKS.ivory, 0.6, 2.7, 0.655);
  // A crate of what it has struck.
  a.add(box(0.7, 0.5, 0.6), plank, 1.35, 0.25, 0.9);
  for (let i = 0; i < 14; i++)
    a.add(
      lathe(
        [
          [0, 0.12],
          [0.1, 0.1],
          [0.14, 0],
        ],
        14,
      ),
      steel,
      1.35 + (odd(i) - 0.5) * 0.45,
      0.48 + odd(i, 2) * 0.08,
      0.9 + (odd(i, 3) - 0.5) * 0.4,
    );
}

/** A lathe under its own lamp, driven by a belt from the shaft under the roof. */
function latheBench(k: Kit, at: THREE.Matrix4, paint: Stuff, shaftY: number, shaftX: number) {
  const a = inAt(k, at);
  for (const x of [-0.8, 0.8]) a.add(box(0.36, 0.75, 0.5), paint, x, 0.38);
  a.add(box(2.2, 0.18, 0.5), paint, 0, 0.84);
  a.add(box(2.1, 0.05, 0.32), steel, 0, 0.95);
  a.add(box(0.56, 0.5, 0.52), paint, -0.8, 1.2);
  a.add(tube(0.17, 0.17, 0.16, 24).rotateZ(Math.PI / 2), steel, -0.44, 1.22);
  a.add(tube(0.055, 0.055, 1.1, 18).rotateZ(Math.PI / 2), brass, 0.12, 1.22);
  a.add(box(0.28, 0.3, 0.3), paint, 0.82, 1.14);
  a.add(box(0.26, 0.16, 0.46), steel, 0.1, 1.05);
  wheel(k, at.clone().multiply(place(0.1, 1.0, 0.33)), 0.13, 0.016, steel, 4);
  a.add(tube(0.24, 0.24, 0.14, 28).rotateX(Math.PI / 2), oxblood, -0.8, 1.22, -0.36);
  // The belt, two runs of leather.
  const [p, q] = [V(-0.8, 1.22, -0.36), V(-0.8 + shaftX, shaftY, -0.36)];
  const run = q.clone().sub(p);
  const across = V(run.y, -run.x, 0).normalize();
  for (const s of [-1, 1]) {
    const [b0, b1] = [
      p.clone().addScaledVector(across, s * 0.24),
      q.clone().addScaledVector(across, s * 0.3),
    ];
    const d = b1.clone().sub(b0);
    a.put(
      box(0.012, d.length(), 0.09),
      { colour: '#4a2a18', metal: 0, rough: 0.7, wood: -1 },
      new THREE.Matrix4()
        .makeRotationZ(-Math.atan2(d.x, d.y))
        .setPosition(b0.clone().add(b1).multiplyScalar(0.5)),
    );
  }
  a.add(tube(0.3, 0.3, 0.16, 28).rotateX(Math.PI / 2), oxblood, q.x, q.y, -0.36);
  a.add(
    bend(
      [V(-0.5, 1.45, -0.2), V(-0.5, 1.95, -0.25), V(-0.15, 2.1, 0), V(0.0, 1.95, 0.05)],
      0.014,
      0.08,
      8,
    ),
    black,
  );
  a.add(
    lathe(
      [
        [0.12, 0],
        [0.09, 0.08],
        [0.03, 0.13],
        [0, 0.13],
      ],
      20,
    ),
    green,
    0,
    1.86,
    0.05,
  );
  a.add(ball(0.035, 10), { ...STUFF.bulb, glow: 4 }, 0, 1.87, 0.05);
}

/** The belt with its rollers and legs. */
function line(k: Kit) {
  const { x, half, high, from, to } = BELT;
  const [mid, long] = [(from + to) / 2, from - to];
  k.add(
    box(half * 2 - 0.12, 0.03, long),
    { colour: '#3b2c22', metal: 0, rough: 0.6, wood: -1 },
    place(x, high, mid),
  );
  for (const s of [-1, 1]) {
    k.add(box(0.1, 0.22, long + 0.2), green, place(x + s * half, high - 0.06, mid));
    k.add(box(0.26, 0.045, long), plank, place(x + s * (half + 0.18), high + 0.02, mid));
  }
  for (let z = to; z <= from; z += 0.34)
    k.add(tube(0.05, 0.05, half * 2, 14).rotateZ(Math.PI / 2), steel, place(x, high - 0.075, z));
  for (let z = to + 0.2; z <= from; z += 2.3) {
    for (const s of [-1, 1])
      k.add(box(0.1, high - 0.1, 0.12), green, place(x + s * half, (high - 0.1) / 2, z));
    k.add(box(half * 2, 0.08, 0.08), green, place(x, 0.3, z));
  }
  for (const z of [from, to])
    k.add(
      tube(0.13, 0.13, half * 2 + 0.1, 24).rotateZ(Math.PI / 2),
      oxblood,
      place(x, high - 0.12, z),
    );
  // Lamps over the hands.
  // The rail over it, on both sides, joined at its ends.
  const {
    x: [x0, x1],
    y,
    from: a,
    to: b,
  } = RIDE;
  for (const s of [x0, x1]) k.add(box(0.07, 0.14, a - b), ochre, place(s, y, (a + b) / 2));
  for (const z of [11, 5.5, 0, -5.5])
    for (const s of [x0, x1])
      k.add(
        tube(0.022, 0.022, roofAt(s) - 0.15 - y, 6),
        iron,
        place(s, (roofAt(s) - 0.15 + y) / 2, z),
      );
}

/** The far end: the furnace, the ladle on the crane, the stream, the moulds it fills. */
function furnace(o: Room) {
  const k = o.kit;
  const z = -WORKS.long;
  const a = inAt(k, place(-7.6, 0, z + 2.0));
  a.add(
    lathe(
      [
        [2.0, 0],
        [2.0, 0.4],
        [1.75, 0.5],
        [1.7, 3.2],
        [1.95, 3.4],
        [1.95, 3.7],
        [1.5, 4.6],
        [0.8, 5.6],
        [0.75, 13],
      ],
      48,
    ),
    oxblood,
  );
  for (const [y, r] of [
    [0.5, 1.8],
    [1.5, 1.78],
    [2.5, 1.76],
    [3.55, 2.0],
    [5.6, 0.86],
    [7.4, 0.82],
  ])
    a.add(hoop(r, 0.07, 48), iron, 0, y);
  a.add(box(1.5, 1.5, 0.3), iron, 0, 1.35, 1.72);
  o.glow(new THREE.CircleGeometry(0.52, 32), '#ffb040', place(-7.6, 1.35, z + 3.9));
  a.add(new THREE.TorusGeometry(0.56, 0.1, 12, 36), iron, 0, 1.35, 1.88);
  a.add(
    bend(
      [V(-0.9, 3.0, 1.2), V(-1.3, 3.3, 2.0), V(-1.5, 4.6, 2.3), V(-2.6, 5.2, 2.3)],
      0.24,
      0.3,
      14,
    ),
    blue,
  );
  // The ladle: a pot of fire tipped over the moulds.
  const pot = new THREE.Matrix4().makeRotationZ(0.62).setPosition(POUR.x, POUR.y, POUR.z);
  const b = inAt(k, pot);
  b.add(
    lathe(
      [
        [0, -0.75],
        [0.6, -0.72],
        [0.72, -0.5],
        [0.85, 0.62],
        [0.78, 0.62],
        [0.66, -0.4],
        [0, -0.5],
      ],
      44,
    ),
    { ...iron, rough: 0.7 },
  );
  for (const y of [-0.3, 0.3]) b.add(hoop(0.8 + y * 0.12, 0.045, 44), steel, 0, y);
  o.glow(
    new THREE.CircleGeometry(0.76, 40).rotateX(-Math.PI / 2),
    '#ffc860',
    pot.clone().multiply(place(-0.02, 0.44, 0)),
  );
  k.add(
    bend(
      [
        V(POUR.x - 0.75, POUR.y + 0.1, POUR.z),
        V(POUR.x - 0.7, POUR.y + 1.3, POUR.z),
        V(POUR.x, POUR.y + 1.75, POUR.z),
        V(POUR.x + 0.7, POUR.y + 1.3, POUR.z),
        V(POUR.x + 0.75, POUR.y + 0.1, POUR.z),
      ],
      0.05,
      0.1,
      10,
    ),
    steel,
  );
  // It hangs from an arm of the furnace itself, so that nothing stands before the picture.
  const arm = V(POUR.x, POUR.y + 2.5, POUR.z);
  const root = V(-7.6, POUR.y + 2.5, z + 2.0);
  const run = arm.clone().sub(root);
  k.add(
    box(run.length() + 0.5, 0.32, 0.26),
    ochre,
    new THREE.Matrix4()
      .makeRotationY(-Math.atan2(run.z, run.x))
      .setPosition(root.clone().add(arm).multiplyScalar(0.5)),
  );
  k.add(tube(0.03, 0.03, 0.8, 10), steel, place(arm.x, arm.y - 0.45, arm.z));
  const lip = V(POUR.x - 1.0, POUR.y + 0.02, POUR.z);
  o.glow(
    bend(
      [
        lip.clone().add(V(0.35, 0.08, 0)),
        lip,
        lip.clone().add(V(-0.16, -0.5, 0)),
        lip.clone().add(V(-0.22, -1.6, 0)),
        lip.clone().add(V(-0.22, -3.1, 0)),
      ],
      0.05,
      0.1,
      10,
    ),
    '#ffd070',
    place(0, 0, 0),
  );
  // Sparks where it falls.
  for (let i = 0; i < 90; i++) {
    const a = odd(i) * TAU;
    const far = 0.15 + 1.3 * odd(i, 2) ** 2;
    const y = 0.85 + 1.5 * odd(i, 3) * (1 - far / 1.8);
    const from = V(lip.x - 0.22 + Math.cos(a) * far, y, lip.z + Math.sin(a) * far);
    o.glow(
      bend(
        [from, from.clone().add(V(Math.cos(a) * 0.05, 0.05 - 0.05 * far, Math.sin(a) * 0.05))],
        0.004 + 0.004 * odd(i, 4),
        0.1,
        4,
      ),
      '#ffc060',
      place(0, 0, 0),
    );
  }
  for (let i = 0; i < 6; i++) {
    const x = POUR.x - 1.22 + (i - 1) * 1.05;
    k.add(
      box(0.8, 0.62, 1.1),
      i % 2 ? iron : { ...PAINT.concrete, colour: '#5a4638' },
      place(x, 0.5, POUR.z),
    );
    k.add(box(0.96, 0.1, 1.26), iron, place(x, 0.2, POUR.z));
    if (i < 2)
      o.glow(
        new THREE.CircleGeometry(0.26, 28).rotateX(-Math.PI / 2),
        i ? '#ffd070' : '#ff7a20',
        place(x, 0.82, POUR.z),
      );
    else
      k.add(
        tube(0.26, 0.26, 0.02, 28),
        { ...FIRE, colour: '#5a1c0c', glow: 0.3 },
        place(x, 0.815, POUR.z),
      );
  }
}

/** The iron door in the wall behind you, on wheels, a star on it: on to the launch station. */
function wayOut(k: Kit) {
  const { x, half, high } = WORKS_DOOR;
  const z = WORKS.long - 0.1;
  k.add(box(half * 2, high, 0.14), oxblood, place(x, high / 2, z));
  for (const s of [-1, 0, 1]) k.add(box(0.12, high, 0.2), iron, place(x + s * half, high / 2, z));
  for (const y of [0.1, 1.2, 2.4, high])
    k.add(box(half * 2 + 0.1, 0.12, 0.2), iron, place(x, y, z));
  k.add(box(half * 2 + 2.4, 0.16, 0.12), steel, place(x + 0.9, high + 0.3, z - 0.12));
  for (const s of [-0.9, 0.9])
    k.add(
      tube(0.16, 0.16, 0.08, 24).rotateX(Math.PI / 2),
      brass,
      place(x + s, high + 0.2, z - 0.2),
    );
  k.add(starPlate(0.5, 0.06), brass, place(x, 1.8, z - 0.12, Math.PI));
  k.add(tube(0.03, 0.03, 0.7, 12), brass, place(x - 0.25, 1.25, z - 0.2));
}

export function works(fine = true, many: Many = 'all') {
  const o = new Room(fine, many);
  const mirror = new Mirror();
  const k = o.kit;
  const { half, long } = WORKS;
  mirror.floor = o.mesh(
    new THREE.PlaneGeometry(half * 2 + 8, long * 2).rotateX(-Math.PI / 2),
    o.worn(mirror.skin('works-floor', floorLook, 0.009)),
    false,
  );
  shell(o);
  line(k);
  furnace(o);
  wayOut(k);
  crane(k, LOAD.z, LOAD.x, LOAD.y, (kk, at) => {
    const a = inAt(kk, at);
    for (const s of [-1, 1]) a.add(bend([V(0, 0.1, 0), V(0, -0.8, s * 0.6)], 0.025, 0.3, 6), steel);
  });
  PRESSES.forEach((z, i) => press(k, place(-7.4, 0, z, Math.PI / 2), [green, ochre, green][i]));
  const shaft = { x: 7.9, y: 6.2 };
  k.add(tube(0.06, 0.06, 20, 14).rotateX(Math.PI / 2), steel, place(shaft.x, shaft.y, 3));
  LATHES.forEach((z, i) =>
    latheBench(k, place(7.4, 0, z, -Math.PI / 2), [blue, green, blue, ochre][i], shaft.y, 0),
  );
  for (let z = 10.8; z > -6; z -= 4.2) worksLamp(o, BELT.x, 2.75, z, roofAt(BELT.x), 0.36, green);
  // The whole far end is one picture in small stones. Asked 2026-12-29: "at the factory, a much bigger
  // … mosaic painting".
  // … and "push the robo-communism mosaic of workers, happy workers": so it fills the arch to the roof.
  const [foot, less] = [0.6, 0.3];
  const [w, h] = [(half - less) * 2, WORKS.high + WORKS.rise - less - foot];
  const wall = new THREE.ShapeGeometry(arch(foot, less));
  const [spot, uv] = [wall.attributes.position, wall.attributes.uv];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, spot.getX(i) + w / 2, spot.getY(i) - foot);
  o.mesh(
    wall.translate(0, 0, -long + 0.06),
    o.worn(
      mosaic(w, h, (c) => happyWorkers(new Frieze(c, w, h)), {
        stone: 0.07,
        lost: 0.03,
        px: 100,
        vary: 0.34,
      }),
    ),
    false,
  );
  k.add(box(w + 0.3, 0.16, 0.18), oxblood, place(0, foot, -long + 0.08));
  k.add(
    bend(
      Array.from({ length: 49 }, (_, i) => {
        const x = -Math.cos((i / 48) * Math.PI) * (half - less);
        return V(x, WORKS.high + Math.sin((i / 48) * Math.PI) * (WORKS.rise - less), -long + 0.1);
      }),
      0.09,
      0.02,
      10,
    ),
    oxblood,
  );
  shipNose(k, place(7.2, 0, -9.6));
  // Tea: a samovar on a crate, mugs, a stool.
  const tea = inAt(k, place(-3.0, 0, 10.6, 0.3));
  tea.add(box(1.0, 0.72, 0.7), plank, 0, 0.36);
  for (const y of [0.14, 0.38, 0.62]) tea.add(box(1.06, 0.06, 0.76), PAINT.wood, 0, y);
  tea.add(
    lathe(
      [
        [0, 0],
        [0.12, 0],
        [0.1, 0.06],
        [0.17, 0.16],
        [0.19, 0.34],
        [0.14, 0.46],
        [0.09, 0.5],
        [0.09, 0.58],
        [0.05, 0.62],
        [0, 0.64],
      ],
      32,
    ),
    brass,
    0,
    0.75,
  );
  for (const s of [-1, 1])
    tea.add(
      bend([V(s * 0.18, 0.3, 0), V(s * 0.28, 0.36, 0), V(s * 0.18, 0.42, 0)], 0.014, 0.03, 8),
      brass,
      0,
      0.75,
    );
  tea.add(tube(0.012, 0.012, 0.12, 8).rotateX(Math.PI / 2), brass, 0, 0.87, 0.2);
  for (const [x, z] of [
    [0.32, 0.12],
    [0.38, -0.1],
    [-0.35, 0.16],
  ])
    tea.add(
      lathe(
        [
          [0, 0.01],
          [0.04, 0.01],
          [0.042, 0],
          [0.044, 0.1],
          [0.04, 0.1],
        ],
        18,
      ),
      cream,
      x,
      0.75,
      z,
    );
  // The old radio beside the samovar, which plays the hymn: a wooden case, its cloth, a lit dial, two knobs.
  const radio = inAt(k, place(-3.0, 0, 10.6, 0.3).multiply(place(-0.35, 0.75, -0.2, -0.1)));
  radio.add(box(0.36, 0.26, 0.17), PAINT.wood, 0, 0.13);
  radio.add(box(0.2, 0.16, 0.01), plank, -0.055, 0.15, 0.086);
  for (let i = 0; i < 5; i++)
    radio.add(box(0.2, 0.006, 0.012), brass, -0.055, 0.09 + i * 0.03, 0.088);
  radio.add(box(0.085, 0.07, 0.01), DIAL, 0.115, 0.185, 0.086);
  for (const s of [-1, 1])
    radio.add(
      tube(0.016, 0.018, 0.02, 14).rotateX(Math.PI / 2),
      brass,
      0.115 + s * 0.024,
      0.09,
      0.09,
    );
  for (let i = 0; i < 7; i++) {
    const at = place(-9.0 + odd(i) * 0.5, 0, 12.2 + i * 0.55, odd(i, 3));
    k.add(
      tube(0.3, 0.3, 0.88, 28),
      [oxblood, blue, ochre][i % 3],
      at.clone().multiply(place(0, 0.44, 0)),
    );
    for (const y of [0.02, 0.3, 0.6, 0.87])
      k.add(hoop(0.305, 0.014, 28), iron, at.clone().multiply(place(0, y, 0)));
  }

  // The sun comes in through the strip of glass, down toward you.
  const sun = new THREE.DirectionalLight('#ffd09a', 3.4);
  sun.position.set(-5, 34, -13);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = many !== 'few';
  sun.shadow.mapSize.set(4096, 4096);
  const c = sun.shadow.camera;
  [c.left, c.right, c.bottom, c.top, c.near, c.far] = [-22, 22, -20, 20, 1, 90];
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  o.group.add(sun, sun.target);
  o.sky('#ffdcb0', '#8a6242', 2.3, 0.85);
  const fill = new THREE.DirectionalLight('#ffd9a8', 1.7);
  fill.position.set(6, 9, 20);
  o.group.add(fill);
  o.point('#ff8a30', 60, POUR.x - 1.2, 2.4, POUR.z + 1.2, 15);
  o.point('#ff7a20', 26, -7.6, 1.5, -long + 5, 9, 'most');
  for (const z of [-long + 1.5 * 5.5, -long + 4.5 * 5.5])
    o.point('#ff6a1c', 34, -half + 0.4, 2.2, z, 11, 'most');
  // Behind the two doors, the fire.
  const hot = o.worn(
    worked(
      'works-fire',
      `float n = cFbm(vec3(w.z * 1.4, w.y * 1.1, 2.0)); float up = clamp(w.y / 6.2, 0.0, 1.0); c = vec3(0.1, 0.03, 0.01); r = 1.0; e = mix(vec3(1.9, 0.8, 0.2), vec3(0.75, 0.13, 0.02), smoothstep(0.1, 0.9, up + (n - 0.5) * 0.9));`,
    ),
  );
  for (const z of [-long + 1.5 * 5.5, -long + 4.5 * 5.5]) {
    o.mesh(
      new THREE.PlaneGeometry(4.5, 7).rotateY(Math.PI / 2).translate(-half - 1.6, 3.5, z),
      hot,
      false,
    );
    for (let i = 0; i < 6; i++)
      k.add(box(0.12, 6.2, 0.1), iron, place(-half - 0.3, 3.1, z - 1.4 + i * 0.56));
  }
  o.air(
    [
      { at: [-3, 3, -11], wide: 8, high: 5, k: 0.13 },
      { at: [0, 5, -4], wide: 16, high: 6, k: 0.05 },
    ],
    '#ffb27a',
  );
  o.close();
  return Object.assign(o, { mirror, eye: [0, 3, 6] as [number, number, number] });
}
