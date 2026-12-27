/**
 * What stands round the praying robots (docs/specs/drive-towns.md, "The monks"; asked 2026-12-27:
 * "with like candles and lights around them, or orange neon circles around them"): a ring of orange
 * neon in the sand round each, a great one on end behind them, off an old engine, and heaps of candles.
 */

import * as THREE from 'three';
import {
  type Candle,
  candlesOf,
  inPlace,
  MONK_RING,
  PRAYER_PLACES,
  type PrayerPlace,
} from '@/lib/art/monks';
import { drift } from '@/lib/art/rebel-plan';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import { HALF, TAU, type TownForge, V } from './town-kit';

/** A deep orange for the tubes themselves; what hangs round them is the town's own lamplight. */
const NEON = '#ff4c10';
const FLOOR = 0.1;

/** Everything round the monks, built into the town. */
export function prayerPlaces(f: TownForge) {
  const lit: { at: THREE.Vector3; candle: Candle }[] = [];
  const rings: Ring[] = [];
  for (const p of PRAYER_PLACES)
    f.at(p.x, 0, p.z, p.yaw, () => {
      rings.push(...neon(f, p));
      for (const candle of candlesOf(p))
        lit.push({ at: f.where(candle.at[0], sandAt(p, candle.at), candle.at[1]), candle });
      // Their light on the sand: a few lamps for all of them, and nothing to be seen of the lamps.
      for (const { at } of p.monks) f.lamp(at[0], 0.7, at[1] + 1.3, 6, 0.45, 0);
      f.lamp(0, p.halo, -1.6, 11, 0.4, 0);
      candlesOf(p).forEach((c, i) => {
        if (i % 4 === 0) f.lamp(c.at[0], c.high + 0.2, c.at[1], 3, 0.3, 0);
      });
    });
  f.alive.push(candles(lit), glow(rings));
}

/** The sand is not level everywhere in the town (rebel-plan.ts). */
const sandAt = (p: PrayerPlace, at: readonly [number, number]) => drift(...inPlace(p, at));

interface Ring {
  /** Its middle and the way it lies, in the town's plan. */
  at: THREE.Matrix4;
  r: number;
}

function neon(f: TownForge, p: PrayerPlace): Ring[] {
  const out: Ring[] = [];
  const flat = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -HALF);
  const mark = (x: number, y: number, z: number, q: THREE.Quaternion, r: number) =>
    out.push({ at: f.place.multiply(new THREE.Matrix4().compose(V(x, y, z), q, V(1, 1, 1))), r });
  for (const { at } of p.monks) {
    const sand = sandAt(p, at);
    f.at(at[0], sand, at[1], 0, () => {
      // The tube lies in a gutter of iron, on a plate they sit on.
      f.shaft([MONK_RING + 0.16, MONK_RING + 0.1, FLOOR], [0, 0, 0], 'burnt', {
        seg: 48,
        plate: 1.4,
      });
      // It goes on down, so that it stands on sand that slopes away.
      f.shaft([MONK_RING + 0.1, MONK_RING + 0.1, 0.5], [0, -0.49, 0], 'burnt', { seg: 48 });
      f.hoop(MONK_RING - 0.11, 0.035, FLOOR, 'iron', 0, TAU, 56);
      f.hoop(MONK_RING + 0.11, 0.035, FLOOR, 'iron', 0, TAU, 56);
      tube(f, MONK_RING, 0.042, V(0, FLOOR + 0.03, 0), flat);
      mark(0, FLOOR + 0.05, 0, flat, MONK_RING);
    });
  }
  // The great ring: the mouth of an engine, its lower edge sunk in the sand.
  const up = new THREE.Quaternion();
  const z = -2.25;
  const y = p.halo - 0.25 + sandAt(p, [0, z]);
  const r = p.halo;
  f.at(0, y, z, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF), () => {
    f.turned(
      [
        [r + 0.1, -0.3],
        [r + 0.34, -0.24],
        [r + 0.4, 0],
        [r + 0.3, 0.2],
        [r + 0.12, 0.2],
        [r + 0.1, -0.3],
      ],
      [0, 0, 0],
      'copper',
      { seg: 72, plate: 1.5 },
    );
    f.round(12, () => f.box([0.1, 0.5, 0.16], [r + 0.38, -0.26, 0], 'iron'));
  });
  tube(f, r, 0.055, V(0, y, z + 0.08), up);
  tube(f, r - 0.34, 0.03, V(0, y, z + 0.02), up);
  f.at(0, y, z, 0, () =>
    f.round(
      1,
      () => {
        for (const a of [0.3, 1.4, 2.5, 3.6, 4.7, 5.8]) {
          const d = V(Math.cos(a), Math.sin(a), 0);
          f.bar(
            d.clone().multiplyScalar(r - 0.36),
            d.clone().multiplyScalar(r + 0.14),
            0.02,
            'iron',
          );
        }
      },
      0,
    ),
  );
  mark(0, y, z + 0.1, up, r);
  return out;
}

/** A ring of bent glass, lit. */
function tube(f: TownForge, r: number, thick: number, at: THREE.Vector3, q: THREE.Quaternion) {
  const g = new THREE.TorusGeometry(r, thick, 8, 84).applyQuaternion(q).translate(at.x, at.y, at.z);
  const c = new THREE.Color(NEON).multiplyScalar(1.7);
  const own = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < own.length; i += 3) own.set([c.r, c.g, c.b], i);
  f.add(g, 'neon', own);
}

/** The light that hangs in the dust round every tube: all of them one drawing. */
function glow(rings: Ring[]): THREE.Mesh {
  const g = new THREE.PlaneGeometry(2, 2);
  g.setAttribute(
    'aR',
    new THREE.InstancedBufferAttribute(new Float32Array(rings.map(({ r }) => r)), 1),
  );
  const m = new THREE.InstancedMesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uBeat: { value: 1 } },
      vertexShader: `attribute float aR; varying vec2 vP; varying float vR; varying vec3 vW;
        void main(){ vR = aR; vP = position.xy * (aR + 1.5); vec4 w = modelMatrix * instanceMatrix * vec4(vP, 0.0, 1.0); vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= 0.00008 * gl_Position.w; }`,
      fragmentShader: `varying vec2 vP; varying float vR; varying vec3 vW; uniform float uBeat; ${AIR_GLSL}
        void main(){
          float d = abs(length(vP) - vR); float n = airNoise(vW.xz * 0.9 + vW.y * 0.7 + uAirT * 0.12);
          float a = exp(-d * 7.0) * 0.4 + exp(-d * 2.3) * 0.17 * (0.6 + 0.8 * n);
          a *= smoothstep(1.5, 0.7, d) * (0.85 + 0.15 * sin(uAirT * 0.9)) * (1.0 - marsHaze(vW));
          gl_FragColor = vec4(vec3(1.0, 0.27, 0.045) * a * uBeat, 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
    }),
    rings.length,
  );
  rings.forEach(({ at }, i) => {
    m.setMatrixAt(i, at);
  });
  m.name = 'neon glow';
  m.frustumCulled = false;
  m.renderOrder = 5;
  return m;
}

/** Wax that has run down and set, and a small flame on each, never two alike. Two drawings. */
function candles(all: { at: THREE.Vector3; candle: Candle }[]): THREE.Group {
  const out = new THREE.Group();
  out.name = 'candles';
  const wax = new THREE.LatheGeometry(
    [
      [0, 0],
      [1.75, 0],
      [1.6, 0.03],
      [1.12, 0.09],
      [1.03, 0.4],
      [1.0, 0.93],
      [0.94, 1],
      [0.8, 0.97],
      [0.25, 0.93],
      [0, 0.93],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    18,
  );
  const p = wax.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // Runs down its sides.
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + 0.09 * Math.max(0, Math.sin(a * 3 + 1)) + 0.07 * Math.max(0, Math.sin(a * 5));
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  wax.computeVertexNormals();
  const skin = inAir(
    new THREE.MeshStandardMaterial({ color: '#b9824e', roughness: 0.55, side: THREE.DoubleSide }),
    {
      key: 'candle-wax',
      ownSand: true,
      pars: 'varying float vWax;',
      // The flame shines down into the wax.
      emissive:
        'totalEmissiveRadiance += vec3(1.0, 0.36, 0.09) * pow(clamp(vWax, 0.0, 1.0), 3.0) * 0.85;',
    },
  );
  const air = skin.onBeforeCompile;
  skin.onBeforeCompile = (s, r) => {
    air.call(skin, s, r);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vWax;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWax = position.y;');
  };
  const sticks = new THREE.InstancedMesh(wax, skin, all.length);
  const m = new THREE.Matrix4();
  all.forEach(({ at, candle: c }, i) => {
    m.compose(
      at,
      new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), c.seed * TAU),
      V(c.r, c.high, c.r),
    );
    sticks.setMatrixAt(i, m);
  });

  const card = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  card.index = quad.index;
  card.setAttribute('position', quad.attributes.position);
  card.setAttribute('uv', quad.attributes.uv);
  card.setAttribute(
    'aAt',
    new THREE.InstancedBufferAttribute(
      new Float32Array(
        all.flatMap(({ at, candle: c }) => [at.x, at.y + c.high * 0.93, at.z, c.seed]),
      ),
      4,
    ),
  );
  card.instanceCount = all.length;
  const flames = new THREE.Mesh(
    card,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `attribute vec4 aAt; varying vec2 vQ; varying float vS; varying vec3 vW;
        void main(){ vS = aAt.w * 50.0; vQ = position.xy * 1.5;
          vec4 w = modelMatrix * vec4(aAt.xyz, 1.0); w.y += 0.15;
          vec3 side = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
          w.xyz += side * vQ.x + vec3(0.0, vQ.y, 0.0); vW = w.xyz;
          vec4 v = viewMatrix * w; v.z += 0.12; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec2 vQ; varying float vS; varying vec3 vW; ${AIR_GLSL}
        void main(){
          float t = uAirT; float y = (vQ.y + 0.13) / 0.3;
          float lean = (airNoise(vec2(t * 1.3 + vS, vS)) - 0.5) * 0.09 + (airNoise(vec2(t * 5.0, vS)) - 0.5) * 0.03;
          float x = vQ.x - lean * clamp(y, 0.0, 1.0) * clamp(y, 0.0, 1.0);
          float w = 0.044 * sqrt(clamp(y * 3.2, 0.0, 1.0)) * pow(clamp(1.0 - y, 0.0, 1.0), 0.62);
          float f = smoothstep(0.012, -0.012, abs(x) - w) * step(0.0, y) * step(y, 1.0);
          float core = smoothstep(0.75, 0.1, y) * smoothstep(w, 0.0, abs(x));
          vec3 c = mix(vec3(1.0, 0.40, 0.08), vec3(1.0, 0.80, 0.42), core) * f * 1.25;
          float flick = 0.82 + 0.3 * airNoise(vec2(t * 3.0, vS + 9.0));
          float d = length(vQ * vec2(1.0, 0.9)); float air = exp(-d * 6.5) * smoothstep(0.75, 0.35, d);
          c += vec3(1.0, 0.36, 0.08) * air * 0.55 * flick;
          gl_FragColor = vec4(c * (1.0 - marsHaze(vW)), 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  flames.name = 'candle flames';
  flames.renderOrder = 6;
  for (const o of [sticks, flames]) o.frustumCulled = false;
  out.add(sticks, flames);
  return out;
}
