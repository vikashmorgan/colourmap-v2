/**
 * What moves over Mars (docs/specs/drive-space.md, "Mars: the air, the land and the lights"): lamps
 * that burn and blink, steam and smoke, craft going about their business between the towers and the
 * domes, searchlights sweeping the dust, and dust devils out on the plain. Each kind is one drawing,
 * moved on the graphics chip, so a whole city's worth costs a phone a handful of draws.
 */

import * as THREE from 'three';
import { MARS_DOMES, MARS_TOWERS } from '@/lib/art/mars-city';
import { MARS_GROUND, type Vec3 } from '@/lib/art/space';
import { AIR, AIR_GLSL } from './mars-air';
import { chance } from './mars-land';

export interface Lamp {
  at: Vec3;
  colour: string;
  size: number;
  /** Seconds it takes to blink on and off (0: it burns steady; below 0: it flickers like a flare). */
  blink?: number;
}

const attr = (list: number[], n: number) =>
  new THREE.InstancedBufferAttribute(new Float32Array(list), n);

/** A flat card, copied for every lamp or puff. */
function cards(count: number): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  g.instanceCount = count;
  return g;
}

/** Every lamp of the city and the fields, as one drawing. */
export function lampField(lamps: Lamp[]): THREE.Mesh {
  const g = cards(lamps.length);
  const c = new THREE.Color();
  const tint: number[] = [];
  for (const l of lamps) {
    c.set(l.colour).convertLinearToSRGB();
    tint.push(c.r, c.g, c.b);
  }
  g.setAttribute(
    'aAt',
    attr(
      lamps.flatMap((l) => l.at),
      3,
    ),
  );
  g.setAttribute('aTint', attr(tint, 3));
  g.setAttribute(
    'aLook',
    attr(
      lamps.flatMap((l, i) => [l.size, l.blink ?? 0, (i * 0.618) % 1]),
      3,
    ),
  );
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `attribute vec3 aAt; attribute vec3 aTint; attribute vec3 aLook;
        varying vec2 vU; varying vec3 vC; varying vec3 vW; uniform float uAirT;
        void main(){
          vU = uv - 0.5;
          float on = 1.0;
          if (aLook.y > 0.0) on = smoothstep(0.0, 0.12, fract(uAirT / aLook.y + aLook.z)) * smoothstep(0.62, 0.45, fract(uAirT / aLook.y + aLook.z));
          if (aLook.y < 0.0) on = 0.75 + 0.25 * sin(uAirT * 13.0 + aLook.z * 9.0) * sin(uAirT * 7.3);
          vC = aTint * on;
          vec4 w = modelMatrix * vec4(aAt, 1.0);
          vW = w.xyz;
          vec4 v = viewMatrix * w;
          // Never thinner than a pixel or two, so far lamps stay lit points.
          float s = max(aLook.x, -v.z * 0.006);
          v.xy += position.xy * s;
          v.z += min(aLook.x * 0.4, 6.0);
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `varying vec2 vU; varying vec3 vC; varying vec3 vW; ${AIR_GLSL}
        void main(){
          float r = length(vU) * 2.0;
          float a = pow(max(1.0 - r, 0.0), 2.2) * 0.9 + smoothstep(0.22, 0.05, r);
          gl_FragColor = vec4(vC * a * (1.0 - 0.75 * marsHaze(vW)), 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  m.frustumCulled = false;
  m.userData.lamps = lamps.length;
  return m;
}

export interface Stack {
  at: THREE.Vector3;
  /** Steam from a cooling tower: pale, broad and high. Otherwise dark smoke from a chimney. */
  steam: boolean;
}

/** Steam and smoke rolling up from every stack and leaning on the wind. */
export function plumes(stacks: Stack[]): THREE.Mesh {
  const at: number[] = [];
  const look: number[] = [];
  stacks.forEach((s, i) => {
    const n = s.steam ? 13 : 8;
    for (let j = 0; j < n; j++) {
      at.push(s.at.x, s.at.y, s.at.z);
      look.push(j / n + i * 0.137, s.steam ? 1 : 0);
    }
  });
  const g = cards(at.length / 3);
  g.setAttribute('aAt', attr(at, 3));
  g.setAttribute('aLook', attr(look, 2));
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `attribute vec3 aAt; attribute vec2 aLook; uniform float uAirT; uniform float uStorm;
        varying vec2 vU; varying float vA; varying float vSteam; varying float vSeed; varying vec3 vW;
        void main(){
          vU = uv - 0.5; vSteam = aLook.y; vSeed = aLook.x * 31.0;
          float u = fract(uAirT * mix(0.045, 0.032, vSteam) + aLook.x);
          float rise = mix(230.0, 420.0, vSteam);
          float lean = u * u * (1.0 + uStorm);
          vec3 p = aAt + vec3(-lean * rise * 0.95, (1.0 - pow(1.0 - u, 1.6)) * rise, lean * rise * 0.22);
          p.xz += sin(vec2(1.7, 2.3) * vSeed + u * 5.0) * rise * 0.04 * u;
          vA = smoothstep(0.0, 0.08, u) * pow(1.0 - u, 1.3);
          float s = mix(mix(26.0, 150.0, u), mix(105.0, 300.0, u), vSteam);
          vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz;
          vec4 v = viewMatrix * w;
          float a = vSeed + u * 0.9; 
          v.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * s;
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `varying vec2 vU; varying float vA; varying float vSteam; varying float vSeed; varying vec3 vW; ${AIR_GLSL}
        void main(){
          float r = length(vU) * 2.0;
          float n = airNoise(vU * 5.0 + vSeed) * 0.65 + airNoise(vU * 12.0 - vSeed) * 0.35;
          float a = smoothstep(1.0, 0.25, r + (n - 0.5) * 0.9) * vA * mix(0.55, 0.42, vSteam);
          if (a < 0.004) discard;
          vec3 c = mix(vec3(0.13, 0.085, 0.07), vec3(0.72, 0.55, 0.43), vSteam) * (0.72 + 0.55 * n);
          // Lit through from the sun's side.
          c += vec3(0.30, 0.18, 0.09) * pow(max(dot(normalize(vW - cameraPosition), uSun), 0.0), 5.0) * (1.0 - 0.5 * a);
          gl_FragColor = vec4(marsAir(marsLit(c), vW), a);
        }`,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  m.frustumCulled = false;
  m.userData.plumes = stacks.length;
  return m;
}

/** Lanes the craft fly: from, to, how many. Two ways each: warm lights coming, red ones going. */
export function trafficLanes(): { from: Vec3; to: Vec3; n: number }[] {
  const out: { from: Vec3; to: Vec3; n: number }[] = [];
  const t = MARS_TOWERS;
  const d = MARS_DOMES[0];
  // Between the towers, at three heights.
  for (const [a, b, y] of [
    [0, 1, 250],
    [1, 3, 380],
    [3, 6, 300],
    [6, 5, 430],
    [5, 7, 260],
    [2, 3, 190],
    [4, 0, 340],
    [8, 6, 520],
  ])
    out.push({ from: [t[a].x, y, t[a].z], to: [t[b].x, y + 20, t[b].z], n: 12 });
  // The long road: works to domes, then on to the far city.
  out.push({ from: [1080, 175, 260], to: [d.x + 230, 270, d.z - 40], n: 26 });
  out.push({ from: [1700, 560, 520], to: [4600, 420, -300], n: 30 });
  out.push({ from: [1500, 210, -640], to: [4500, 330, -900], n: 22 });
  // Down the streets.
  for (const z of [-712, -136, 152, 440])
    out.push({ from: [1510, 62, z], to: [2270, 62, z], n: 14 });
  return out;
}

export function traffic(): THREE.InstancedMesh {
  const lanes = trafficLanes();
  const n = lanes.reduce((s, l) => s + l.n * 2, 0);
  const geo = new THREE.BoxGeometry(1.8, 1.2, 8);
  const from: number[] = [];
  const to: number[] = [];
  const look: number[] = [];
  const r = chance(5);
  for (const l of lanes) {
    const len = Math.hypot(l.to[0] - l.from[0], l.to[1] - l.from[1], l.to[2] - l.from[2]);
    const side = [(l.to[2] - l.from[2]) / len, (l.from[0] - l.to[0]) / len];
    for (let i = 0; i < l.n * 2; i++) {
      const back = i % 2;
      const [a, b] = back ? [l.to, l.from] : [l.from, l.to];
      const off = (back ? 7 : -7) + (r() - 0.5) * 5;
      const up = (r() - 0.5) * 9;
      from.push(a[0] + side[0] * off, a[1] + up, a[2] + side[1] * off);
      to.push(b[0] + side[0] * off, b[1] + up, b[2] + side[1] * off);
      look.push(r(), (38 + 34 * r()) / len, back);
    }
  }
  geo.setAttribute('aFrom', attr(from, 3));
  geo.setAttribute('aTo', attr(to, 3));
  geo.setAttribute('aLook', attr(look, 3));
  const m = new THREE.InstancedMesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `attribute vec3 aFrom; attribute vec3 aTo; attribute vec3 aLook; uniform float uAirT;
        varying float vK; varying float vBack; varying float vA; varying vec3 vW;
        void main(){
          float u = fract(aLook.x + uAirT * aLook.y);
          vec3 z = normalize(aTo - aFrom); vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), z)); vec3 y = cross(z, x);
          vec3 at = (modelMatrix * vec4(mix(aFrom, aTo, u), 1.0)).xyz;
          float s = clamp(distance(at, cameraPosition) / 420.0, 1.0, 5.0);
          vW = at + (x * position.x + y * position.y + z * position.z * 1.1) * s;
          vK = position.z / 8.0 + 0.5; vBack = aLook.z;
          vA = smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.95, u);
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: `varying float vK; varying float vBack; varying float vA; varying vec3 vW; ${AIR_GLSL}
        void main(){
          vec3 warm = mix(vec3(0.55, 0.22, 0.06), vec3(1.0, 0.84, 0.58), smoothstep(0.35, 1.0, vK));
          vec3 red = mix(vec3(1.0, 0.20, 0.08), vec3(0.30, 0.07, 0.04), smoothstep(0.0, 0.6, vK));
          gl_FragColor = vec4(mix(warm, red, vBack) * vA * (1.0 - 0.8 * marsHaze(vW)), 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
    n,
  );
  const id = new THREE.Matrix4();
  for (let i = 0; i < n; i++) m.setMatrixAt(i, id);
  m.frustumCulled = false;
  m.userData.traffic = n;
  return m;
}

/** Searchlights on the high roofs, sweeping slowly; the dust shows their beams. */
export function searchlights(): THREE.InstancedMesh {
  const spots: Vec3[] = [
    ...[1, 3, 5].map((i) => [MARS_TOWERS[i].x, MARS_TOWERS[i].h, MARS_TOWERS[i].z] as Vec3),
    [950, 154, 0],
    [MARS_DOMES[1].x - 150, 4, MARS_DOMES[1].z - 60],
  ];
  const L = 900;
  // Point down at the lamp, open to the sky.
  const geo = new THREE.CylinderGeometry(62, 3, L, 20, 1, true).translate(0, L / 2, 0);
  const mesh = new THREE.InstancedMesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `varying float vK; varying vec3 vN; varying vec3 vW;
        void main(){ vK = uv.y; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz;
          vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying float vK; varying vec3 vN; varying vec3 vW; ${AIR_GLSL}
        void main(){
          float face = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
          float a = pow(face, 2.0) * pow(1.0 - vK, 1.7) * (0.26 + 0.2 * uStorm);
          a *= 0.7 + 0.6 * airNoise(vW.xy * 0.012 + uAirT * 0.2);
          gl_FragColor = vec4(vec3(1.0, 0.78, 0.50) * a * (1.0 - 0.7 * marsHaze(vW)), 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
    spots.length,
  );
  mesh.frustumCulled = false;
  const o = new THREE.Object3D();
  o.rotation.order = 'YXZ';
  mesh.userData.searchlights = spots.length;
  mesh.userData.tick = (t: number) => {
    spots.forEach((s, i) => {
      o.position.set(...s);
      o.rotation.set(
        0.55 + 0.22 * Math.sin(t * 0.13 + i * 2),
        i * 1.9 + t * (i % 2 ? 0.11 : -0.08),
        0,
      );
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  mesh.userData.tick(0);
  return mesh;
}

/** Where each dust devil wanders: the middle of its walk, how far it strays, its height. */
export const DEVILS = [
  { x: -820, z: -520, stray: 220, h: 420 },
  { x: -760, z: 640, stray: 220, h: 340 },
  { x: 240, z: -1500, stray: 220, h: 520 },
];

/** Dust devils: tall twisting ropes of sand walking the open plain. Scenery to fly through. */
export function dustDevils(): THREE.InstancedMesh {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    pts.push(new THREE.Vector2(0.03 + 0.13 * u ** 1.6 + 0.05 * Math.exp(-u * 16), u));
  }
  const mesh = new THREE.InstancedMesh(
    new THREE.LatheGeometry(pts, 20),
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `varying vec2 vU; varying vec3 vN; varying vec3 vW; uniform float uAirT;
        void main(){ vU = uv; vec3 p = position;
          float k = p.y; p.x += 0.05 * k * sin(k * 7.0 - uAirT * 1.3 + instanceMatrix[3].z); p.z += 0.05 * k * cos(k * 6.0 - uAirT * 1.1);
          vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0); vW = w.xyz; vN = normalize(normal);
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec2 vU; varying vec3 vN; varying vec3 vW; ${AIR_GLSL}
        void main(){
          float n = airNoise(vec2(vU.x * 9.0 + uAirT * 2.2 + vU.y * 7.0, vU.y * 9.0 - uAirT * 0.7));
          float face = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
          float a = smoothstep(0.25, 0.8, n) * pow(face, 1.3) * (1.0 - vU.y) * 0.62;
          gl_FragColor = vec4(marsAir(marsLit(vec3(0.74, 0.44, 0.26) * (0.75 + 0.4 * n)), vW), a);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
    DEVILS.length,
  );
  mesh.frustumCulled = false;
  const o = new THREE.Object3D();
  mesh.userData.devils = DEVILS.length;
  mesh.userData.tick = (t: number) => {
    DEVILS.forEach((d, i) => {
      o.position.set(
        d.x + Math.sin(t * 0.05 + i * 2) * d.stray,
        MARS_GROUND - 20,
        d.z + Math.cos(t * 0.037 + i) * d.stray,
      );
      o.scale.set(d.h, d.h, d.h);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  mesh.userData.tick(0);
  return mesh;
}
