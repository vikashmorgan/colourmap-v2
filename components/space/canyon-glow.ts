/**
 * What makes the canyon's cave shine (docs/specs/drive-canyon-race.md). Asked 2026-12-27: "entries
 * of light in the dust that create rays of light", crystals "more integrated … rocky metallic at the
 * start, and then … more like crystal", "a place where it's just like full crystals on the sides …
 * yellow", and "stagnant water parts that … create more reflections".
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import {
  besideCanyon,
  CAVE,
  canyonEdge,
  canyonHalf,
  canyonProfile,
  caveHalf,
  HALL,
  onCanyon,
  SPLITS,
  STREAM,
  streamAt,
  WATER,
} from '@/lib/art/space-canyon-land';
import { CAVE_SUN, canyonLight, HOLES, MIRRORED, vaultAt } from './canyon-land';
import { AIR, AIR_GLSL } from './mars-air';
import { chance } from './mars-land';

const { smoothstep, lerp } = THREE.MathUtils;

/* ── The rays ──────────────────────────────────────────────── */

/** The sun falling through the holes in the roof, seen in the dust: soft slanting shafts. */
export function rays(under = false): THREE.Mesh {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const mid: number[] = [];
  const index: number[] = [];
  const around = 28;
  const a = new THREE.Vector3(1, 0, 0).cross(CAVE_SUN).normalize();
  const b = CAVE_SUN.clone().cross(a);
  HOLES.forEach((h, k) => {
    const top = 26 / CAVE_SUN.y;
    const down = (h.y - WATER + 3) / CAVE_SUN.y;
    const from = pos.length / 3;
    for (const [d, v, wide] of [
      [top, 0, 0.85],
      [-down, 1, 1.12],
    ])
      for (let i = 0; i <= around; i++) {
        const t = (i / around) * Math.PI * 2;
        const n = a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t));
        const p = new THREE.Vector3(h.x, h.y, h.z)
          .addScaledVector(CAVE_SUN, d)
          .addScaledVector(n, h.r * wide);
        pos.push(p.x, p.y, p.z);
        nor.push(n.x, n.y, n.z);
        uv.push(i / around + k * 7, v);
        mid.push(h.x, MARS_GROUND + h.y, h.z);
      }
    for (let i = 0; i < around; i++) {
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
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `attribute vec3 aMid; varying vec3 vMid; varying vec2 vU; varying vec3 vP; varying vec3 vN;
        void main(){ vU = uv; vN = normal; vMid = aMid; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; ${under ? MIRRORED : ''} }`,
      fragmentShader: `varying vec2 vU; varying vec3 vP; varying vec3 vN; varying vec3 vMid; ${AIR_GLSL}
        void main(){
          vec3 v = vP - cameraPosition; float d = length(v); v /= d;
          // Thick through the middle, nothing at the edge.
          vec3 axis = vec3(${CAVE_SUN.toArray()
            .map((n) => n.toFixed(4))
            .join(', ')});
          vec3 across = normalize(v - axis * dot(v, axis));
          float body = pow(abs(dot(normalize(vN), across)), 2.2);
          // Fine strands along it, and dust drifting through.
          float side = dot(vP - vMid, normalize(cross(axis, v)));
          float strand = 0.45 + 1.1 * airNoise(vec2(side * 0.38, floor(vU.x / 7.0) * 9.0)) * mix(0.5, airNoise(vec2(side * 1.3, 3.0)), smoothstep(110.0, 30.0, d));
          float smoke = 0.55 + 0.9 * airNoise(vec2(side * 0.09 + uAirT * 0.12, vP.y * 0.06 - uAirT * 0.2));
          float a = 0.46 * smoothstep(0.0, 0.22, vU.y) * body * strand * smoke * smoothstep(3.0, 26.0, d) * smoothstep(520.0, 200.0, d) * mix(1.0, 0.45, vU.y) * smoothstep(1.0, 0.82, vU.y);
          gl_FragColor = vec4(marsLit(vec3(1.0, 0.80, 0.50)) * a, 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
  );
  m.renderOrder = 6;
  m.userData.rays = HOLES.length;
  return m;
}

/** Motes of dust: bright where the rays catch them, and embers over the stream. */
export function motes(n: number): THREE.Points {
  const r = chance(515);
  const pos: number[] = [];
  const kind: number[] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    if (i % 4) {
      const h = HOLES[i % HOLES.length];
      const d = r() * ((h.y - WATER) / CAVE_SUN.y);
      v.set(h.x, h.y, h.z).addScaledVector(CAVE_SUN, -d);
      const [a, w] = [r() * 6.28, h.r * Math.sqrt(r())];
      pos.push(v.x + Math.cos(a) * w, v.y, v.z + Math.sin(a) * w);
      kind.push(0, r());
    } else {
      const s = lerp(STREAM.from, STREAM.to, r());
      const [x, z] = besideCanyon(s, streamAt(s) + (r() - 0.5) * 11);
      pos.push(x, canyonProfile(s, streamAt(s)), z);
      kind.push(1, r());
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 2));
  const tall = { value: 800 };
  const p = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uTall: tall },
      vertexShader: `attribute vec2 aKind; varying vec3 vC; uniform float uAirT; uniform float uNight; uniform float uTall;
        void main(){
          vec3 p = position; float u = fract(uAirT * (0.05 + 0.13 * aKind.x) + aKind.y);
          p += vec3(sin(uAirT * 0.5 + aKind.y * 40.0), sin(uAirT * 0.37 + aKind.y * 70.0), cos(uAirT * 0.43 + aKind.y * 55.0)) * 1.4;
          p.y += aKind.x * u * 22.0;
          float on = mix(0.4 + 0.6 * sin(uAirT * 1.3 + aKind.y * 90.0), smoothstep(0.0, 0.1, u) * (1.0 - u), aKind.x);
          vC = mix(vec3(1.0, 0.86, 0.62) * mix(0.75, 0.25, uNight), vec3(1.0, 0.50, 0.14), aKind.x) * max(on, 0.0);
          vec4 w = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * w;
          gl_PointSize = clamp(uTall * mix(0.16, 0.3, aKind.x) / max(1.0, -w.z), 1.0, uTall * 0.012);
        }`,
      fragmentShader:
        'varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * smoothstep(1.0, 0.1, d), 1.0); }',
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  p.onBeforeRender = (renderer) => {
    tall.value = renderer.domElement.height;
  };
  p.renderOrder = 7;
  p.userData.motes = n;
  return p;
}

/* ── The crystals ──────────────────────────────────────────── */

export interface CaveCrystal {
  at: THREE.Vector3;
  /** The way it grows. */
  up: THREE.Vector3;
  long: number;
  wide: number;
  spin: number;
  /** 0: dark metal that is still half rock. 1: clear and yellow. 2: clear right down to its foot. */
  clear: number;
  /** The light on it: sun, sky, warm. */
  lit: [number, number, number];
}

/** How far the rock has turned to crystal along the cave. */
export const clearAt = (s: number) =>
  0.1 +
  0.3 * smoothstep(s, 3680, 3900) +
  0.6 *
    smoothstep(s, HALL.from - 25, HALL.from + 60) *
    (1 - smoothstep(s, HALL.to - 30, HALL.to + 50));

/** Every crystal in the cave: a few in bunches out of the rock, then both walls full of them. */
export function caveCrystals(share = 1): CaveCrystal[] {
  const r = chance(2711);
  const out: CaveCrystal[] = [];
  const bunch = (s: number, u: number, big: number, many: number) => {
    const k = Math.sin((u * Math.PI) / 2);
    const foot = Math.abs(u) > 0.93;
    const root = vaultAt(s, u);
    const at = new THREE.Vector3(...root);
    if (foot) {
      // Low ones grow out of the bank, clear of the way.
      const off = Math.sign(u) * (canyonEdge(s) + 5 + r() * 4);
      const [x, z] = besideCanyon(s, off);
      at.set(x, canyonProfile(s, off) - 1, z);
    }
    const [ix, iz] = besideCanyon(s, 0);
    const inward = new THREE.Vector3(ix - at.x, 0, iz - at.z).normalize();
    const up = foot
      ? inward.multiplyScalar(0.28).add(new THREE.Vector3(0, 1, 0))
      : inward
          .multiplyScalar(Math.abs(k))
          .add(new THREE.Vector3(0, Math.abs(k) > 0.75 ? 0.55 : -Math.sqrt(1 - k * k), 0));
    up.normalize();
    const lit = canyonLight([at.x, at.y, at.z], s, k * caveHalf(s) * 0.96, 0);
    for (let i = 0; i < many; i++) {
      const lean = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(
        // On the bank they stand up, out of the riders' way.
        i ? (foot ? 0.7 : 1.25) : 0.2,
      );
      const long = big * (i ? 0.28 + 0.55 * r() : 1);
      out.push({
        at: at
          .clone()
          .add(lean.clone().multiplyScalar(big * 0.2))
          .addScaledVector(up, -0.26 * long),
        up: up.clone().add(lean).normalize(),
        long,
        wide: long * (0.1 + 0.07 * r()),
        spin: r() * 6.28,
        clear: Math.min(1, Math.max(0, clearAt(s) + 0.25 * (r() - 0.5))),
        lit,
      });
    }
  };
  const own = (at: THREE.Vector3, up: THREE.Vector3, long: number, wide: number, clear: number) => {
    const { s, off } = onCanyon(at.x, at.z);
    const lit = canyonLight([at.x, at.y, at.z], s, off, 0);
    out.push({ at, up: up.normalize(), long, wide, spin: r() * 6.28, clear, lit });
  };
  // Seams of it, climbing the bare walls: small ones shoulder to shoulder, the rock split open.
  for (const [from, to, every] of [
    [3560, HALL.from, 34],
    [HALL.to + 14, CAVE.to - 45, 30],
  ])
    for (let s = from; s < to; s += every) {
      const side = r() < 0.5 ? -1 : 1;
      const run = 14 + 22 * r();
      const n = Math.round((46 + 30 * r()) * share);
      for (let i = 0; i < n; i++) {
        const k = i / n;
        const u = side * lerp(0.9, 0.28, k);
        const at = new THREE.Vector3(
          ...vaultAt(s + run * k + 5 * (r() - 0.5) * Math.sin(k * 3.1), u),
        );
        const [ix, iz] = besideCanyon(s + run * k, 0);
        const up = new THREE.Vector3(ix - at.x, -14 * k, iz - at.z).normalize();
        up.add(new THREE.Vector3(r() - 0.5, r() - 0.2, r() - 0.5).multiplyScalar(0.9));
        const long = (1.8 + 8.5 * r() ** 3) * (0.5 + 0.9 * Math.sin(k * 3.1));
        own(
          at.addScaledVector(up, -0.3 * long),
          up,
          long,
          long * (0.1 + 0.07 * r()),
          clearAt(s) * r(),
        );
      }
    }
  // The great ones you weave through, up out of the still water.
  for (const p of SPLITS)
    if (p.crystal) {
      const s = (p.from + p.to) / 2;
      const [x, z] = besideCanyon(s, p.off);
      const foot = new THREE.Vector3(x, WATER - 0.4, z);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        const out2 = i ? p.half * 0.5 : 0;
        const at = foot.clone().add(new THREE.Vector3(Math.cos(a) * out2, 0, Math.sin(a) * out2));
        const lean = i ? 0.16 + 0.16 * r() : 0.12;
        const up = new THREE.Vector3(Math.cos(a) * lean, 1, Math.sin(a) * lean);
        const long = p.high * (i ? 0.16 + 0.42 * r() ** 1.4 : 1);
        own(at, up, long, i ? 1 + long * 0.045 : p.half * 0.62, 2);
      }
    }
  // And beams of it that have grown right across the hall, over your head.
  for (let i = 0; i < 9; i++) {
    const s = HALL.from + 26 + i * 31;
    const side = i % 2 ? 1 : -1;
    // Higher on the left, over the high road.
    const a = new THREE.Vector3(...vaultAt(s, side * ((side > 0 ? 0.56 : 0.68) + 0.08 * r())));
    const b = new THREE.Vector3(...vaultAt(s + 34 * (r() - 0.35), -side * (0.12 + 0.3 * r())));
    const up = b.clone().sub(a);
    const long = up.length() + 16;
    up.normalize();
    own(a.addScaledVector(up, -11), up, long + 4, 1.9 + 1.7 * r(), 0.85 + 0.15 * r());
  }
  for (let s = 3570; s < HALL.from; s += 15 / share) {
    const thick = smoothstep(s, 3560, HALL.from);
    if (r() > 0.4 + 0.5 * thick) continue;
    bunch(s + r() * 9, (r() < 0.5 ? -1 : 1) * (0.62 + 0.38 * r()), 5 + 8 * r() * (0.5 + thick), 5);
  }
  for (let s = HALL.from; s < HALL.to; s += 8 / share)
    for (const side of [-1, 1]) {
      // A hedge of them along the bank, great ones up the wall, fewer toward the roof.
      bunch(s + r() * 5, side, 9 + 11 * r() ** 1.5, 9);
      bunch(s + r() * 7, side * (0.8 + 0.12 * r()), 10 + 14 * r() ** 2, 9);
      bunch(s + r() * 7, side * (0.6 + 0.22 * r()), 8 + 12 * r() ** 2, 8);
      if (r() < 0.3) bunch(s + r() * 7, side * 0.6 * r(), 9 + 9 * r(), 9);
    }
  for (let s = HALL.to + 12; s < CAVE.to - 40; s += 24 / share)
    bunch(s, (r() < 0.5 ? -1 : 1) * (0.66 + 0.34 * r()), 4 + 6 * r(), 5);
  return out;
}

/** A crystal one long and one wide, standing on its root: six sides, a waist and a slanted point. */
function shard(): THREE.BufferGeometry {
  const rows: [number, number][] = [
    [0.8, 0],
    [1, 0.35],
    [0.86, 0.78],
  ];
  const at = (i: number, [w, y]: [number, number]) => {
    const a = (i / 6) * Math.PI * 2;
    const k = 1 + 0.16 * Math.sin(i * 2.4);
    return new THREE.Vector3(
      Math.cos(a) * w * k,
      y + (y > 0.7 ? 0.05 * Math.sin(i * 1.7) : 0),
      Math.sin(a) * w * k,
    );
  };
  const tip = new THREE.Vector3(0.18, 1, 0.1);
  const pos: number[] = [];
  const tri = (...p: THREE.Vector3[]) => {
    for (const q of p) pos.push(q.x, q.y, q.z);
  };
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 2; j++) {
      const [a, b, c, d] = [
        at(i, rows[j]),
        at(i + 1, rows[j]),
        at(i, rows[j + 1]),
        at(i + 1, rows[j + 1]),
      ];
      tri(a, c, b, b, c, d);
    }
    tri(at(i, rows[2]), tip, at(i + 1, rows[2]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** All of them in one drawing. `under`: as the still water mirrors them. */
export function crystals(list: CaveCrystal[], under = false): THREE.InstancedMesh {
  const g = shard();
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...AIR },
    vertexShader: `attribute vec4 aLook; varying vec3 vP; varying vec3 vN; varying vec4 vLook; varying float vUp; varying vec3 vOwn; uniform float uAirT;
      void main(){
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        mat3 m = mat3(modelMatrix * instanceMatrix);
        vN = normalize(m * (normal / vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2]))));
        vUp = min(1.0, position.y * max(1.0, length(m[1]) / 13.0)); vLook = aLook; vOwn = position * vec3(1.0, 5.0, 1.0);
        ${under ? 'w.xz += 0.22 * vec2(sin(w.y * 0.9 + uAirT * 1.1), cos(w.y * 0.7 + uAirT * 0.9));' : ''}
        // Nothing of it goes through the water's skin, or the two would be drawn over each other.
        w.y = ${under ? 'min' : 'max'}(w.y, ${(MARS_GROUND + WATER).toFixed(1)} ${under ? '- 0.03' : '- 0.01'});
        vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; ${under ? MIRRORED : ''} }`,
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec4 vLook; varying float vUp; varying vec3 vOwn; ${AIR_GLSL}
      void main(){
        vec3 v = normalize(vP - cameraPosition);
        vec3 n = normalize(vN); if (dot(n, v) > 0.0) n = -n;
        float clear = min(vLook.x, 1.0) * max(step(1.5, vLook.x), smoothstep(0.16, 0.52, vUp + 0.12 * (vLook.x - 0.5)));
        float far = distance(vP, cameraPosition);
        float grain = airNoise(vOwn.xy * 2.6 + vOwn.zz) * 0.6 + airNoise(vP.xz * 1.9 + vP.y) * 0.4;
        float face = airHash(floor(n.xz * 9.0) + vLook.yy * 31.0);
        // The rock it comes out of runs up its foot; then dark coppery metal, facet by facet.
        vec3 rock = vec3(0.46, 0.21, 0.105) * (0.5 + 0.9 * grain);
        vec3 r = reflect(v, n);
        float sheen = pow(max(0.0, 0.5 + 0.5 * dot(r, normalize(vec3(0.4, 0.9, -0.2)))), 5.0) * (0.35 + 0.9 * face);
        vec3 metal = vec3(0.24, 0.095, 0.045) * (0.5 + face) + vec3(1.0, 0.55, 0.25) * sheen * (0.75 + 0.8 * grain);
        vec3 body = mix(rock, metal, smoothstep(0.02, 0.42, vUp + 0.3 * (grain - 0.5)));
        float lit = 0.26 + 1.8 * vLook.z + 2.2 * vLook.w;
        body *= lit * marsLit(vec3(1.0));
        // Clear ones carry light inside: deep honey at the foot, pale yellow to the point.
        vec3 in1 = refract(v, n, 0.66);
        float depth = airNoise(in1.xz * 5.0 + vOwn.xz * 1.4 + vLook.y * 20.0) * 0.6 + airNoise(in1.yx * 9.0 + vOwn.yz) * 0.4;
        float edge = pow(1.0 - abs(dot(n, v)), 3.0);
        vec3 glass = mix(vec3(0.95, 0.27, 0.02), vec3(2.4, 1.18, 0.22), smoothstep(0.22, 0.7, depth) * (0.4 + 0.75 * vUp));
        glass += vec3(1.0, 0.86, 0.45) * (0.55 * pow(depth, 5.0) * 3.0 + 0.5 * edge + 0.8 * sheen * face);
        glass *= 0.55 + 0.6 * face + 0.5 * vLook.z + 0.14 * sin(uAirT * 0.7 + vLook.y * 20.0);
        vec3 c = mix(body, glass, clear);
        // A point of light turns on a facet as you go by.
        c += vec3(1.0, 0.9, 0.62) * step(0.93, face) * pow(max(0.0, sin(dot(r, vec3(19.0, 27.0, 23.0)))), 24.0) * smoothstep(160.0, 20.0, far) * 0.9;
        c = 1.0 - exp(-c * 1.25);
        gl_FragColor = vec4(marsAir(c, vP) * ${under ? 'vec3(1.12, 0.90, 0.70)' : '1.0'}, 1.0);
      }`,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });
  const m = new THREE.InstancedMesh(g, mat, list.length);
  const o = new THREE.Object3D();
  const look = new Float32Array(list.length * 4);
  const Y = new THREE.Vector3(0, 1, 0);
  const turn = new THREE.Quaternion();
  list.forEach((c, i) => {
    o.position.copy(c.at);
    o.quaternion.setFromUnitVectors(Y, c.up).multiply(turn.setFromAxisAngle(Y, c.spin));
    o.scale.set(c.wide, c.long, c.wide);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    const [sun, sky, warm] = c.lit;
    look.set([c.clear, (i * 0.618) % 1, sun, 0.5 * sky + warm], i * 4);
  });
  g.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 4));
  m.computeBoundingSphere();
  m.userData.crystals = list.length;
  return m;
}

/* ── The still water ───────────────────────────────────────── */

/** The skin of the water: it lets what it mirrors through, more the flatter you look at it. */
export function stillWater(): THREE.Mesh {
  const pos: number[] = [];
  const index: number[] = [];
  const [from, to] = [3490, HALL.to + 10];
  const n = Math.round((to - from) / 10);
  for (let i = 0; i <= n; i++) {
    const s = lerp(from, to, i / n);
    for (const k of [-1, 1]) {
      const [x, z] = besideCanyon(s, k * canyonHalf(s) * 0.98);
      pos.push(x, WATER, z);
    }
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader:
        'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vP; ${AIR_GLSL}
        void main(){
          vec3 v = vP - cameraPosition; float d = length(v); v /= d;
          vec2 q = vP.xz * 0.55;
          float near = smoothstep(170.0, 10.0, d);
          vec2 rip = vec2(airNoise(q + uAirT * 0.35) - airNoise(q + 3.1 - uAirT * 0.3), airNoise(q * 1.3 + 9.0 + uAirT * 0.4) - airNoise(q * 1.3 + 5.0 - uAirT * 0.27));
          float glance = 1.0 - pow(1.0 - clamp(-v.y, 0.0, 1.0), 2.6);
          vec3 c = vec3(0.075, 0.036, 0.012);
          float a = mix(0.10, 0.62, glance);
          // Thin lines of light where the skin of it lifts.
          float line = pow(clamp(1.0 - abs(rip.x + rip.y) * 7.0, 0.0, 1.0), 3.0) * smoothstep(0.1, 0.4, abs(rip.x)) * near;
          c = mix(c, marsLit(vec3(1.0, 0.76, 0.36)), 0.6 * line);
          a = clamp(a + 0.22 * line, 0.0, 1.0);
          gl_FragColor = vec4(c, a);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
  );
  m.renderOrder = 3;
  m.userData.water = true;
  return m;
}

/** All of it, standing on the desert floor. */
export function caveGlow(phone = false): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const water = stillWater();
  const list = caveCrystals(phone ? 0.6 : 1);
  const down = new THREE.Group();
  const deep = crystals(list, true);
  down.add(deep, rays(true));
  down.userData.mirror = true;
  down.scale.y = -1;
  down.position.y = WATER * 2;
  group.add(crystals(list), rays(), motes(phone ? 260 : 620), water, down);
  return group;
}
