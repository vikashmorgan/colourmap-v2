/**
 * The sand of the trails (docs/specs/drive-trails.md): the packed road lying on the ride's dunes with
 * the wind running over it and the long shadows of what stands beside it, and the balls of torn wire
 * that roll across.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MARS_LIGHT, MARS_WIND } from '@/lib/art/mars-light';
import { BED, bendAt, swing, TRAIL } from '@/lib/art/rebel-trail';
import type { ShadeMap } from '@/lib/art/shade-map';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import { chance } from './mars-land';
import { TAU, V } from './town-kit';

type R = () => number;
const pick = <X>(r: R, a: readonly X[]) => a[Math.floor(r() * a.length)];

/**
 * The packed sand itself, and the sand that streams over it: one sheet that lies on the dunes. Along
 * it two ruts, pressed by whatever had wheels once, half blown over.
 */
export function trailBed(
  floor: (x: number, z: number) => number,
  sinks: (x: number, z: number) => number,
  shade: ShadeMap,
): { mesh: THREE.Mesh; shade: THREE.Texture; real: { value: THREE.Vector4 } } {
  const real = { value: new THREE.Vector4(0, 0, 0, 0) };
  const across = [
    -44, -36, -28, -22, -16, -12, -9, -7, -5.4, -4.2, -3.2, -2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4, 3.2,
    4.2, 5.4, 7, 9, 12, 16, 22, 28, 36, 44,
  ];
  const [pos, at, low, idx, on]: number[][] = [[], [], [], [], []];
  const w = across.length;
  let rows = 0;
  let run = 0;
  for (let x = TRAIL.from - 30; x < TRAIL.gate + 6; x += 2, rows++) {
    const a = bendAt(x);
    run += 2 / Math.cos(a);
    for (const u of across) {
      const [px, pz] = [x - Math.sin(a) * u, swing(x) + Math.cos(a) * u];
      pos.push(px, floor(px, pz) + 0.1, pz);
      at.push(u, run, Math.min(1, rows / 12));
      low.push(px, pz, sinks(px, pz));
      on.push(...shade.at(px, pz));
    }
    if (rows)
      for (let i = 0; i < w - 1; i++) {
        const k = rows * w + i;
        idx.push(k - w, k - w + 1, k, k, k - w + 1, k + 1);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aShade', new THREE.Float32BufferAttribute(on, 2));
  g.setAttribute('aSink', new THREE.Float32BufferAttribute(low, 3));
  g.setIndex(idx);
  const tex = new THREE.DataTexture(shade.data, shade.wide, shade.high, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uShade: { value: tex }, uReal: real },
      vertexShader: `attribute vec3 aAt; attribute vec2 aShade; varying vec2 vShade; varying vec3 vAt; varying vec3 vW;
        void main(){ vAt = aAt; vShade = aShade; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= 0.00005 * gl_Position.w; }`,
      fragmentShader: `uniform sampler2D uShade; uniform vec4 uReal; varying vec2 vShade; varying vec3 vAt; varying vec3 vW; ${AIR_GLSL}
        void main(){
          float u = vAt.x; float v = vAt.y;
          float big = airNoise(vec2(v * 0.045, 3.0 + u * 0.05)); float mid = airNoise(vec2(v * 0.21, u * 0.5)); float fine = airNoise(vW.xz * 2.6);
          float edge = ${BED.toFixed(1)} + 1.6 * (big - 0.5) + 0.9 * (mid - 0.5);
          float packed = smoothstep(edge + 1.5, edge - 1.0, abs(u)) * smoothstep(0.12, 0.42, big + 0.22);
          // The ruts: each a hollow, dark on the sun's side, its far lip lit.
          float r = abs(u) - 1.75 + 0.22 * (mid - 0.5);
          float open = smoothstep(0.2, 0.5, big) * packed;
          float hollow = exp(-r * r * 9.0) * open; float lip = exp(-(abs(r) - 0.62) * (abs(r) - 0.62) * 26.0) * open;
          vec3 c = vec3(0.25, 0.085, 0.032); float a = 0.24 * packed * (0.8 + 0.5 * fine) + 0.5 * hollow;
          c = mix(c, vec3(0.98, 0.56, 0.24), 0.75 * lip / (lip + 0.6)); a = max(a, 0.34 * lip);
          // The long shadows, worked out once. Close to you the sun throws real ones instead.
          vec3 sun = vec3(${MARS_LIGHT.map((v) => v.toFixed(4)).join(', ')});
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), sun)); vec3 up = cross(sun, right);
          vec3 off = vW - uReal.xyz; float box = max(abs(dot(off, right)), abs(dot(off, up)));
          float dark = texture2D(uShade, vShade).r * (1.0 - step(0.5, uReal.w) * smoothstep(uReal.w, uReal.w - 1.5, box));
          float sh = 0.6 * dark * smoothstep(44.0, 36.0, abs(u));
          c = mix(c, vec3(0.17, 0.052, 0.028), sh / max(0.001, sh + a * (1.0 - sh))); a = sh + a * (1.0 - sh);
          // Sand streaming low over everything, down the wind.
          vec2 way = vec2(${MARS_WIND[0].toFixed(3)}, ${MARS_WIND[1].toFixed(3)}); vec2 side = vec2(-way.y, way.x);
          vec2 p = vec2(dot(vW.xz, way), dot(vW.xz, side));
          p.y += 2.4 * sin(p.x * 0.045 + uAirT * 0.5) + 0.8 * sin(p.x * 0.16 - uAirT * 0.9);
          float s = airNoise(vec2(p.x * 0.055 - uAirT * 0.95, p.y * 0.62)) * 0.6 + airNoise(vec2(p.x * 0.17 - uAirT * 2.4, p.y * 1.7)) * 0.4;
          float gust = 0.35 + 0.65 * smoothstep(0.35, 0.75, airNoise(vec2(p.x * 0.012 - uAirT * 0.22, p.y * 0.02)));
          float fade = smoothstep(44.0, 22.0, abs(u)) * vAt.z;
          float stream = smoothstep(0.5, 0.82, s) * gust * fade;
          vec3 blown = mix(vec3(0.74, 0.40, 0.20), vec3(1.0, 0.74, 0.44), pow(max(dot(normalize(vW - cameraPosition), uSun), 0.0), 3.0));
          blown *= 1.0 - 0.3 * uDusk;
          a *= vAt.z; float k = 0.62 * stream; c = mix(c, blown, k / max(0.001, k + a * (1.0 - k))); a = k + a * (1.0 - k);
          float haze = marsHaze(vW); a *= 1.0 - smoothstep(0.35, 0.8, haze);
          if (a < 0.006) discard;
          gl_FragColor = vec4(marsAir(c, vW), a);
        }`,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
  );
  m.renderOrder = 3;
  m.name = 'trail-bed';
  return { mesh: m, shade: tex, real };
}

const WEEDS = 13;
/** Balls of wire torn out of dead ships, rolling before the wind across the road. */
export function wireWeeds(floor: (x: number, z: number) => number) {
  const r = chance(9);
  const parts: THREE.BufferGeometry[] = [];
  const paint = (g: THREE.BufferGeometry, hex: string) => {
    const c = new THREE.Color(hex);
    const a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.deleteAttribute('uv');
    parts.push(g.toNonIndexed());
  };
  for (let i = 0; i < 17; i++) {
    const turn = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(r() * TAU, r() * TAU, r() * TAU),
    );
    const k = 0.62 + 0.45 * r();
    const pts = Array.from({ length: 11 }, (_, j) => {
      const a = (j / 11) * TAU * (0.8 + 0.2 * r());
      return V(
        Math.cos(a) * k,
        (r() - 0.5) * 0.5,
        Math.sin(a) * k * (0.75 + 0.3 * r()),
      ).applyQuaternion(turn);
    });
    paint(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(pts, i % 3 > 0),
        34,
        i % 4 ? 0.036 : 0.06,
        4,
        i % 3 > 0,
      ),
      pick(r, ['#6d4630', '#7a4a2c', '#5a3a2a', '#8c4a2c', '#a8793f']),
    );
  }
  for (let i = 0; i < 5; i++) {
    const p = V(r() - 0.5, r() - 0.5, r() - 0.5)
      .normalize()
      .multiplyScalar(0.7);
    paint(
      new THREE.BoxGeometry(0.34, 0.03, 0.24)
        .rotateX(r() * 3)
        .rotateY(r() * 3)
        .translate(p.x, p.y, p.z),
      '#b9b0a4',
    );
  }
  const mesh = new THREE.InstancedMesh(
    mergeGeometries(parts) as THREE.BufferGeometry,
    inAir(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.6 }), {
      key: 'wire',
      ownSand: true,
    }),
    WEEDS,
  );
  mesh.name = 'trail-wire';
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const each = Array.from({ length: WEEDS }, () => ({
    at: r(),
    side: (r() - 0.5) * 150,
    pace: 9 + 6 * r(),
    size: 0.75 + 0.75 * r(),
    hop: r() * 9,
    drift: (r() - 0.5) * 0.22,
  }));
  const LAP = 330;
  const [wx, wz] = MARS_WIND;
  const o = new THREE.Object3D();
  const axis = V(wz, 0, -wx);
  return {
    mesh,
    update(t: number, [x, z]: [number, number]) {
      // Each runs down the wind on a track of its own that is always somewhere about you.
      const [along, off] = [x * wx + z * wz, -x * wz + z * wx];
      each.forEach((e, i) => {
        const gone = e.at * LAP + t * e.pace;
        const a = along + ((((gone - along) % LAP) + LAP) % LAP) - LAP * 0.72;
        const s0 = e.side + a * e.drift;
        const s = off + ((((s0 - off + 85) % 170) + 170) % 170) - 85;
        const [px, pz] = [a * wx - s * wz, a * wz + s * wx];
        const beat = gone * 0.16 + e.hop;
        const hop =
          Math.abs(Math.sin(beat)) * (0.5 + 0.9 * Math.abs(Math.sin(beat * 0.37))) * e.size;
        o.position.set(px, floor(px, pz) + e.size * 0.86 + hop, pz);
        o.quaternion.setFromAxisAngle(axis, gone / e.size);
        // They come up out of the haze and go into it again.
        const u = (a - along) / LAP + 0.72;
        o.scale.setScalar(e.size * Math.min(1, u * 14, (1 - u) * 14));
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
