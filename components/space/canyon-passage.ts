/**
 * The abandoned passage drawn (docs/specs/drive-canyon-race.md): a vault of cracked plaster with sand
 * against its walls, round windows with nothing in them, and the sun coming through them in slanting
 * shafts that lie on the floor as bright discs. Asked 2026-12-28: "Passage like tunnels w round windows
 * and diagonal light coming thru. Sandy abandonned". Measures: lib/art/space-canyon-passage.ts.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { canyonProfile, PASSAGE, type Spot3 } from '@/lib/art/space-canyon-land';
import {
  asSeen,
  LONG,
  landsAt,
  passageAt,
  sunSide,
  WINDOW,
  WINDOW_OUT,
  WINDOWS,
} from '@/lib/art/space-canyon-passage';
import { CANYON_SUN } from './canyon-land';
import { beside, settle, V } from './canyon-mine';
import { BONE } from './canyon-wreck';
import { Forge } from './copper';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import { chance } from './mars-land';
import { later } from './slices';

const SUN = CANYON_SUN.toArray() as Spot3;
const SIDE = sunSide(SUN);
const ALONG = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);
const f1 = (n: number) => n.toFixed(3);
/** How far a window's middle lies round from the tunnel's side (radians). */
const TILT = Math.asin(WINDOW.up / PASSAGE.radius);

/** Whether the sun reaches a place (`p` is left, up, along) through a window: 0 to 1, soft-edged. */
const SHONE = `
  float shone(vec3 p, vec3 sun, float soft){
    float t = (${f1(SIDE * WINDOW_OUT)} - p.x) / sun.x;
    if (t < 0.5) return 0.0;
    vec3 q = p + sun * t;
    float k = floor(q.z / ${f1(WINDOW.every)});
    if (k < 0.0 || k > ${f1(WINDOWS.length - 1)}) return 0.0;
    vec2 d = vec2(q.z - (k + 0.5) * ${f1(WINDOW.every)}, (q.y - ${f1(WINDOW.up)}) / ${f1(Math.cos(TILT))});
    return smoothstep(${f1(WINDOW.r)} + soft, ${f1(WINDOW.r)} - soft, length(d));
  }`;
const VARY = 'varying vec3 vIn; varying vec3 vSun;';
const PASS =
  '#include <common>\nattribute vec3 aIn; attribute vec3 aSun; varying vec3 vIn; varying vec3 vSun;';

/** A sheet in the tunnel's own measures: `place` gives left and up for each column. */
function sheet(rows: number[], cols: number, place: (way: number, u: number) => [number, number]) {
  const [pos, own, sun, index]: number[][] = [[], [], [], []];
  rows.forEach((way, j) => {
    const s = asSeen(way, SUN);
    for (let i = 0; i <= cols; i++) {
      const [left, up] = place(way, (i / cols) * 2 - 1);
      pos.push(...passageAt(way, left, up));
      own.push(left, up, way);
      sun.push(...s);
      if (!i || !j) continue;
      const b = j * (cols + 1) + i;
      const a = b - cols - 1;
      index.push(a - 1, a, b - 1, a, b, b - 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aIn', new THREE.Float32BufferAttribute(own, 3));
  g.setAttribute('aSun', new THREE.Float32BufferAttribute(sun, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => (LONG * i) / n);

/** The vault: old plaster, its windows cut out. */
function vault(): THREE.Mesh {
  const g = sheet(steps(74), 40, (_, u) => {
    const a = Math.PI / 2 - u * 1.86;
    return [Math.cos(a) * PASSAGE.radius, Math.sin(a) * PASSAGE.radius];
  });
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: true });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', PASS)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = aIn; vSun = aSun;');
  };
  mat.customProgramCacheKey = () => 'canyon-passage';
  const skin = inAir(mat, {
    key: 'canyon-passage',
    ownSand: true,
    pars: `${VARY} ${SHONE}
      float line1(float v, float w){ float f = abs(fract(v) - 0.5); return smoothstep(0.5 - w, 0.5, f); }`,
    colour: `
      float round1 = atan(vIn.y, abs(vIn.x)) * ${f1(PASSAGE.radius)};
      float k = floor(vIn.z / ${f1(WINDOW.every)});
      vec2 w = vec2(vIn.z - (k + 0.5) * ${f1(WINDOW.every)}, round1 - ${f1(TILT * PASSAGE.radius)});
      if (k >= 0.0 && k <= ${f1(WINDOWS.length - 1)} && length(w) < ${f1(WINDOW.r)}) discard;
      vec2 q = vec2(vIn.z, round1 * sign(vIn.x));
      // Near its end a piece of the roof has come down.
      float gone = length((q - vec2(${f1(LONG * 0.72)}, 48.0 * sign(vIn.x))) / vec2(13.0, 11.0)) + 0.9 * (airNoise(q * 0.22) - 0.5) + 0.3 * (airNoise(q * 0.9) - 0.5);
      if (vIn.x * ${f1(SIDE)} < 0.0 && gone < 0.8) discard;
      float big = airNoise(q * 0.05); float mid = airNoise(q * 0.21 + 7.0); float fine = airNoise(q * 1.3 + 3.0);
      vec3 c = mix(vec3(0.42, 0.285, 0.175), vec3(0.60, 0.44, 0.285), 0.55 * big + 0.45 * mid);
      // Plaster that has fallen off shows the darker stone under it.
      float bare = smoothstep(0.60, 0.66, 0.62 * mid + 0.38 * airNoise(q * 0.5 + 11.0));
      c = mix(c, vec3(0.245, 0.150, 0.092) * (0.75 + 0.5 * airNoise(q * vec2(0.5, 1.6))), bare);
      // Joints, cracks, and rain long ago running down from the windows.
      c *= 1.0 - 0.45 * max(line1(vIn.z / 10.0, 0.012), line1(round1 / 9.0, 0.012)) * (0.4 + 0.6 * mid);
      float crack = 1.0 - abs(2.0 * airNoise(vec2(q.x * 0.09 + 0.5 * airNoise(q * 0.5), q.y * 0.02 + 4.0)) - 1.0);
      c *= 1.0 - 0.6 * smoothstep(0.975, 0.998, crack) * smoothstep(0.35, 0.6, mid);
      float under = smoothstep(${f1(WINDOW.r * 0.9)}, 2.0, abs(w.x)) * smoothstep(-${f1(WINDOW.r)}, -${f1(WINDOW.r + 1.5)}, w.y) * smoothstep(-26.0, -8.0, w.y);
      c *= 1.0 - 0.4 * under * airNoise(vec2(vIn.z * 1.6, round1 * 0.05));
      c *= 0.82 + 0.36 * fine;
      // Sand blown up against its foot.
      float dune = smoothstep(2.0, -9.0, vIn.y + 7.0 * (airNoise(vec2(vIn.z * 0.06, sign(vIn.x) * 4.0)) - 0.5));
      c = mix(c, vec3(0.50, 0.325, 0.195), dune * 0.8);
      // The light: the sun's own discs, what they throw round them, and the day at both ends.
      float sun = shone(vIn, vSun, 0.35);
      float end = min(vIn.z, ${f1(LONG)} - vIn.z);
      float near = exp(-max(0.0, end) / 16.0);
      float glow = 0.18 + 0.22 * smoothstep(20.0, -8.0, vIn.y) + 0.30 * exp(-pow(length(w) - ${f1(WINDOW.r)}, 2.0) / 9.0);
      vec3 light = vec3(1.0, 0.74, 0.50) * (glow + 0.75 * near) + vec3(2.7, 2.0, 1.3) * sun;
      if (!gl_FrontFacing) light = vec3(1.0, 0.74, 0.52) * (0.55 + 1.2 * smoothstep(-0.1, 1.0, dot(normalize(vec3(vIn.xy, 0.0)), normalize(vSun))));
      diffuseColor.rgb = c * marsLit(light);`,
  });
  const m = new THREE.Mesh(g, skin);
  m.userData.windows = WINDOWS.length * 2;
  return m;
}

const additive = (vertex: string, fragment: string) =>
  new THREE.ShaderMaterial({
    uniforms: { ...AIR },
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });

/** The sun lying on the sandy floor. */
function discs(): THREE.Mesh {
  const lift = (way: number, left: number) => {
    const s = PASSAGE.from + way;
    return canyonProfile(s, left) + 0.22 - canyonProfile(s, 0) - PASSAGE.lift;
  };
  const g = sheet(steps(88), 30, (way, u) => [u * 38, lift(way, u * 38)]);
  const m = new THREE.Mesh(
    g,
    additive(
      `attribute vec3 aIn; attribute vec3 aSun; varying vec3 vIn; varying vec3 vSun; varying vec3 vP;
       void main(){ vIn = aIn; vSun = aSun; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      `${VARY} varying vec3 vP; ${AIR_GLSL} ${SHONE}
       void main(){
         float on = shone(vIn, vSun, 1.1);
         // A soft warm shine on the sand round each.
         float round1 = shone(vIn, vSun, 6.4) * 0.16;
         float grain = 0.72 + 0.4 * airNoise(vP.xz * 0.9) + 0.25 * airNoise(vP.xz * 3.1);
         vec3 c = marsLit(vec3(0.86, 0.60, 0.35)) * (on * 0.78 * grain + round1);
         gl_FragColor = vec4(c * (1.0 - marsHaze(vP)), 1.0);
       }`,
    ),
  );
  m.renderOrder = 4;
  m.material.polygonOffset = true;
  m.material.polygonOffsetFactor = -2;
  m.material.polygonOffsetUnits = -2;
  return m;
}

/** The slanting shafts in the dust, one from every window on the sun's side. */
function shafts(): THREE.Mesh {
  const [pos, nor, uv, mid, index]: number[][] = [[], [], [], [], []];
  const around = 30;
  const [c, n] = [Math.cos(TILT), Math.sin(TILT)];
  WINDOWS.forEach((way, k) => {
    const at = V(...passageAt(way, SIDE * WINDOW_OUT, WINDOW.up));
    const floor = landsAt(way, SUN, -PASSAGE.lift - 1.5);
    const from = pos.length / 3;
    // The window's own plane: along the way, and up the leaning wall.
    const ahead = V(...passageAt(way + 1, 0, 0))
      .sub(V(...passageAt(way, 0, 0)))
      .normalize();
    const left = V(...passageAt(way, 1, 0))
      .sub(V(...passageAt(way, 0, 0)))
      .normalize();
    const up = left
      .clone()
      .multiplyScalar(-SIDE * n)
      .add(V(0, c, 0));
    for (const v of [0, 1])
      for (let i = 0; i <= around; i++) {
        const a = (i / around) * Math.PI * 2;
        const out = ahead.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
        const p = at
          .clone()
          .addScaledVector(out, WINDOW.r * (1 + 0.06 * v))
          .addScaledVector(CANYON_SUN, -floor.far * v);
        const flat = out.addScaledVector(CANYON_SUN, -out.dot(CANYON_SUN)).normalize();
        pos.push(p.x, p.y, p.z);
        nor.push(flat.x, flat.y, flat.z);
        uv.push(k * 5.3, v);
        mid.push(at.x, at.y + MARS_GROUND, at.z);
        if (i === around || v) continue;
        const q = from + i;
        index.push(q, q + 1, q + around + 1, q + 1, q + around + 2, q + around + 1);
      }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aMid', new THREE.Float32BufferAttribute(mid, 3));
  g.setIndex(index);
  const m = new THREE.Mesh(
    g,
    additive(
      `attribute vec3 aMid; varying vec3 vMid; varying vec2 vU; varying vec3 vP; varying vec3 vN;
       void main(){ vU = uv; vN = normal; vMid = aMid; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      `varying vec3 vMid; varying vec2 vU; varying vec3 vP; varying vec3 vN; ${AIR_GLSL}
       void main(){
         vec3 v = vP - cameraPosition; float d = length(v); v /= d;
         vec3 axis = vec3(${CANYON_SUN.toArray().map(f1).join(', ')});
         vec3 across = normalize(v - axis * dot(v, axis) + 1e-5);
         float body = pow(abs(dot(normalize(vN), across)), 1.6);
         float side = dot(vP - vMid, normalize(cross(axis, v) + 1e-5));
         float strand = 0.55 + 0.9 * airNoise(vec2(side * 0.45, vU.x)) * mix(0.6, airNoise(vec2(side * 1.6, vU.x + 3.0)) + 0.4, smoothstep(90.0, 25.0, d));
         float smoke = 0.55 + 0.9 * airNoise(vec2(side * 0.12 + uAirT * 0.14, vP.y * 0.09 - uAirT * 0.22 + vU.x));
         float a = 0.30 * body * strand * smoke * smoothstep(3.0, 20.0, d) * (0.10 + 0.90 * exp(-max(0.0, d - 40.0) / 45.0)) * smoothstep(420.0, 200.0, d) * mix(1.0, 0.6, vU.y) * smoothstep(1.0, 0.62, vU.y);
         gl_FragColor = vec4(marsLit(vec3(1.0, 0.78, 0.50)) * a, 1.0);
       }`,
    ),
  );
  m.renderOrder = 6;
  m.userData.shafts = WINDOWS.length;
  return m;
}

/** Its ribs, the frames of its windows, both mouths, and what was left behind in it. */
function stonework(f: Forge) {
  const r = PASSAGE.radius;
  const at = (way: number, build: () => void) =>
    beside(f, PASSAGE.from + way, 0, PASSAGE.lift, 0, build);
  for (let i = 0; i <= WINDOWS.length; i++)
    at(Math.min(LONG, i * WINDOW.every), () =>
      f.at(0, 0, 0, ALONG, () => f.hoop(r - 0.2, 1.15, 0, 'sand', 0, Math.PI * 2, 60)),
    );
  for (const way of WINDOWS)
    at(way, () => {
      for (const k of [-1, 1]) {
        const out = new THREE.Quaternion().setFromUnitVectors(
          V(0, 1, 0),
          V(k * Math.cos(TILT), Math.sin(TILT), 0),
        );
        f.at(k * WINDOW_OUT, WINDOW.up, 0, out, () => {
          // The wall is thick there: a deep round reveal with a lip.
          f.turned(
            [
              [WINDOW.r + 0.1, 3.4],
              [WINDOW.r + 0.1, -0.5],
              [WINDOW.r + 0.1, -0.5],
              [WINDOW.r + 1.3, -0.5],
              [WINDOW.r + 1.3, -0.5],
              [WINDOW.r + 1.3, 0.3],
            ].map(([a, b]): [number, number] => [a, b]),
            [0, 0, 0],
            'sand',
            { seg: 36, plate: 4 },
          );
          f.hoop(WINDOW.r + 0.7, 0.45, -0.5, 'copper', 0, Math.PI * 2, 36);
        });
      }
    });
  for (const [way, turn] of [
    [0, 1],
    [LONG, -1],
  ])
    at(way, () =>
      f.at(0, 0, 0, ALONG, () => {
        const y = -turn;
        const rim: [number, number][] = [
          [r + 9, 6 * -y],
          [r + 9, 3 * y],
          [r + 9, 3 * y],
          [r + 5, 6 * y],
          [r + 5, 6 * y],
          [r - 0.5, 6 * y],
          [r - 0.5, 6 * y],
          [r - 0.5, 6 * -y],
        ];
        f.turned(y > 0 ? rim : rim.reverse(), [0, 0, 0], 'sand', { seg: 64, plate: 5 });
        f.hoop(r + 2.5, 0.8, 6.2 * y, 'copper', 0, Math.PI * 2, 64);
        f.hoop(r + 7.2, 0.5, 4.6 * y, 'burnt', 0, Math.PI * 2, 64);
      }),
    );
  const c = chance(515);
  // Broken plaster under the hole in its roof, barrels, a cart nobody came back for.
  for (let i = 0; i < 26; i++) {
    const way = LONG * 0.72 + (c() - 0.5) * 26;
    const left = -SIDE * (29 + 10 * c());
    const s = PASSAGE.from + way;
    beside(f, s, left, 0, c() * 6, () =>
      f.box(
        [1.5 + 4 * c(), 0.8 + 2 * c(), 1.4 + 3 * c()],
        [0, -0.5, 0],
        i % 3 ? 'sand' : 'copper',
        { taper: 0.8, plate: 3 },
      ),
    );
  }
  for (const [way, left, turn] of [
    [34, 33, 0.4],
    [38, 35.5, 1.2],
    [96, -34, 0.2],
    [141, 34, 2],
  ])
    beside(f, PASSAGE.from + way, left, 0, turn, () =>
      f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.5), () => {
        f.shaft([1.5, 1.5, 4.2], [0, -1, 0], 'burnt', { seg: 14, plate: 2 });
        for (const h of [0.2, 2.2]) f.hoop(1.55, 0.14, h, 'iron', 0, Math.PI * 2, 16);
      }),
    );
  beside(f, PASSAGE.from + 72, 33, 1.2, 0.9, () =>
    f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.35), () => {
      f.box([4, 2.6, 7], [0, 0.8, 0], 'copper', { taper: 1.2, plate: 2 });
      for (const [x, z] of [
        [-2, -2.4],
        [2, -2.4],
        [-2, 2.4],
        [2, 2.4],
      ])
        f.at(x, 0.4, z, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2), () =>
          f.shaft([1.1, 1.1, 0.4], [0, 0, 0], 'iron', { seg: 14 }),
        );
    }),
  );
}

export function passageView(): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  later(() => group.add(vault()));
  later(() => group.add(discs(), shafts()));
  later(() => {
    const f = new Forge(false, BONE);
    stonework(f);
    settle(group, f, 'passage');
  });
  return group;
}
