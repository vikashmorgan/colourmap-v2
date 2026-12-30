/**
 * The light and the dust of the Red Lamp Station (docs/specs/drive-lone-buildings.md). Asked 2026-12-29:
 * "light and dust effects … and cool light effects for the station". A red beam that goes round over the
 * desert like a lighthouse's, rings of light that come on floor by floor, cones of lamplight standing in
 * the dust, and sand blowing low over the yard. All of it is drawn light: no lamp of three.js, so
 * nothing else has to be made anew when it comes on.
 */

import * as THREE from 'three';
import { FORECOURT, TANK } from '@/lib/art/lone-buildings';
import { AIR, AIR_GLSL } from './mars-air';
import { chance } from './mars-land';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
export const LAMP_AT = V(TANK.x, TANK.top + 17, TANK.z);
const RED = '#ff3a20';
/** How long the beam is (m), and seconds for one turn. */
const BEAM = 340;
const ROUND = 11;
/** The rings: how high, and how wide against the tower. */
export const RINGS: [number, number][] = [
  [TANK.low + 13.5, 1.04],
  [TANK.low + 22.5, 1.03],
  [TANK.top - 6.4, 1.08],
];

/** Three short, one long: how brightly the lamp burns at second `t`. */
export function morse(t: number): number {
  const u = ((t % 5.2) + 5.2) % 5.2;
  const on = (from: number, long: number) =>
    u < from ? 0 : u < from + long ? 1 : Math.exp((from + long - u) * 9);
  return Math.max(on(0, 0.22), on(0.55, 0.22), on(1.1, 0.22), on(1.7, 1.1));
}

const glow = (
  vertex: string,
  fragment: string,
  colour: string,
  more: Record<string, { value: unknown }> = {},
) =>
  new THREE.ShaderMaterial({
    uniforms: { ...AIR, uC: { value: new THREE.Color(colour).convertLinearToSRGB() }, ...more },
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });

/** Light standing in the dust, from a point down or out: cones along -y, 1 long, `aU.x` 0 at the lamp.
 * It is thickest where you look along it, and the dust in it drifts. */
const CONE_V = `attribute vec2 aU; varying vec2 vU; varying vec3 vP; varying vec3 vN;
  void main(){ vU = aU; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const CONE_F = `uniform vec3 uC; uniform float uOn; uniform float uLong; varying vec2 vU; varying vec3 vP; varying vec3 vN; ${AIR_GLSL}
  void main(){
    vec3 v = normalize(vP - cameraPosition);
    float body = pow(abs(dot(normalize(vN), v)), 1.8);
    float n = airNoise(vP.xz * 0.16 + vec2(uAirT * 0.3, vP.y * 0.21)) * 0.6 + airNoise(vP.xy * 0.5 + uAirT * 0.21) * 0.4;
    float a = uOn * body * pow(1.0 - vU.x, uLong) * (0.45 + 0.9 * n) * smoothstep(0.0, 0.012, vU.x) * smoothstep(1.5, 7.0, distance(vP, cameraPosition));
    if (a < 0.003) discard;
    gl_FragColor = vec4(uC * a, 1.0);
  }`;

/** An open cone from its tip along `way`, `long` and `wide` at its end. */
function cone(at: THREE.Vector3, way: THREE.Vector3, long: number, r0: number, r1: number) {
  const g = new THREE.CylinderGeometry(r0, r1, 1, 36, 14, true);
  g.translate(0, -0.5, 0).scale(1, long, 1);
  const p = g.attributes.position;
  const u = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) u[i * 2] = -p.getY(i) / long;
  g.setAttribute('aU', new THREE.BufferAttribute(u, 2));
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), way.clone().normalize()),
  );
  g.translate(at.x, at.y, at.z);
  return g;
}

/** Sand blowing low over the yard, in thin torn sheets one over the other. */
function blowing(wide: number, from: number, to: number): THREE.Mesh {
  const [pos, u, index]: number[][] = [[], [], []];
  for (const layer of [0, 1, 2]) {
    const start = pos.length / 3;
    const n = 14;
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const [a, b] = [i / n, j / n];
        pos.push((a - 0.5) * wide, 0.35 + layer * 0.75, from + (to - from) * b);
        u.push(Math.sin(a * Math.PI) * Math.sin(b * Math.PI), layer);
        if (!i || !j) continue;
        const q = start + j * (n + 1) + i;
        const p = q - n - 1;
        index.push(p - 1, p, q - 1, p, q, q - 1);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aU', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(index);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `attribute vec2 aU; varying vec2 vU; varying vec3 vP;
        void main(){ vU = aU; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec2 vU; varying vec3 vP; ${AIR_GLSL}
        void main(){
          vec3 to = vP - cameraPosition; float d = length(to); to /= d;
          // Long streaks down the wind.
          vec2 q = vec2(vP.x * 0.035 - uAirT * 0.42, vP.z * 0.16 + vU.y * 5.0);
          float n = airNoise(q) * 0.55 + airNoise(q * vec2(2.7, 2.2) - vec2(uAirT * 0.5, 0.0)) * 0.45;
          float beat = 0.45 + 0.55 * airNoise(vec2(uAirT * 0.12, vU.y * 3.0));
          float a = 0.42 * beat * vU.x * smoothstep(0.46, 0.86, n) * smoothstep(2.0, 16.0, d) * smoothstep(0.02, 0.12, abs(to.y) + 0.03);
          if (a < 0.004) discard;
          float sun = pow(0.5 + 0.5 * dot(to, uSun), 3.0);
          gl_FragColor = vec4(marsAir(marsLit(mix(vec3(0.72, 0.46, 0.27), vec3(1.0, 0.78, 0.5), 0.3 + 0.7 * sun)), vP), a);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
  );
  m.renderOrder = 5;
  m.name = 'blowing';
  return m;
}

/** Dust turning in the light under the roof and before the door. */
function motes(spots: THREE.Vector3[], each: number): THREE.Points {
  const c = chance(83);
  const [pos, own]: number[][] = [[], []];
  for (const s of spots)
    for (let i = 0; i < each; i++) {
      const [a, r] = [c() * TAU, Math.sqrt(c()) * 5];
      pos.push(s.x + Math.sin(a) * r, s.y * (0.05 + 0.85 * c()), s.z + Math.cos(a) * r);
      own.push(c());
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aOwn', new THREE.Float32BufferAttribute(own, 1));
  const p = new THREE.Points(
    g,
    glow(
      `attribute float aOwn; varying float vA; ${AIR_GLSL}
       void main(){ float t = uAirT * (0.3 + 0.5 * aOwn) + aOwn * 70.0;
         vec4 v = modelViewMatrix * vec4(position + vec3(sin(t), 0.6 * sin(t * 0.7 + 2.0), cos(t * 0.8)) * 1.1, 1.0);
         float d = -v.z; vA = (0.4 + 0.6 * sin(t * 3.0)) * smoothstep(1.0, 4.0, d) * smoothstep(110.0, 40.0, d);
         gl_PointSize = clamp((60.0 + 50.0 * aOwn) / max(d, 1.0), 1.0, 7.0); gl_Position = projectionMatrix * v; }`,
      `uniform vec3 uC; varying float vA;
       void main(){ float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * max(0.0, vA); if (a < 0.004) discard; gl_FragColor = vec4(uC * a, 1.0); }`,
      '#ffc98a',
    ),
  );
  p.renderOrder = 7;
  p.name = 'motes';
  return p;
}

export class LampLight {
  readonly group = new THREE.Group();
  /** How many of its floors are lit, 0 to 3, and whether the beam goes round: in free roam all of it. */
  private floors = RINGS.length;
  private on = [1, 1, 1];
  private sweeps = true;
  private beam = 1;
  private last = 0;
  private turning = new THREE.Group();
  private beams: THREE.ShaderMaterial;
  private halo: THREE.ShaderMaterial;
  private rings: THREE.ShaderMaterial[] = [];

  constructor() {
    this.group.name = 'lamp-light';
    this.beams = glow(CONE_V, CONE_F, RED, { uOn: { value: 1 }, uLong: { value: 1.6 } });
    for (const s of [1, -1]) {
      const m = new THREE.Mesh(cone(V(0, 0, 0), V(0, -0.06, s), BEAM, 0.7, 17), this.beams);
      m.renderOrder = 7;
      this.turning.add(m);
    }
    this.turning.position.copy(LAMP_AT);
    this.halo = glow(
      `varying vec2 vU; void main(){ vU = uv - 0.5; vec4 v = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        v.xy += position.xy * max(34.0, -v.z * 0.03); v.z += 4.0; gl_Position = projectionMatrix * v; }`,
      `uniform vec3 uC; uniform float uOn; varying vec2 vU; void main(){ float r = min(1.0, length(vU) * 2.0);
        float a = uOn * (pow(1.0 - r, 3.0) * 0.8 + smoothstep(0.1, 0.0, r)); if (a < 0.004) discard; gl_FragColor = vec4(mix(uC, vec3(1.0, 0.8, 0.6), smoothstep(0.08, 0.0, r)) * a, 1.0); }`,
      RED,
      { uOn: { value: 1 } },
    );
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.halo);
    halo.position.copy(LAMP_AT);
    halo.frustumCulled = false;
    halo.renderOrder = 8;
    this.group.add(this.turning, halo);
    for (const [y, k] of RINGS) {
      const mat = glow(
        `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        `uniform vec3 uC; uniform float uOn; varying vec2 vU; void main(){
          float h = abs(vU.y - 0.5) * 2.0; float a = uOn * (0.4 * pow(1.0 - h, 2.6) + smoothstep(0.1, 0.05, h));
          if (a < 0.004) discard; gl_FragColor = vec4(uC * a, 1.0); }`,
        '#ff6a3a',
        { uOn: { value: 1 } },
      );
      const r = TANK.r * k;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 5, 56, 1, true), mat);
      m.position.set(TANK.x, y, TANK.z);
      m.renderOrder = 6;
      m.name = 'ring';
      this.rings.push(mat);
      this.group.add(m);
    }
    // Lamplight in the dust: under the roof, before the door, and under the sign.
    const { roof, sign, kvass } = FORECOURT;
    const lamps: [THREE.Vector3, THREE.Vector3, number, number, number][] = [
      ...[-0.3, 0.3].map((k): (typeof lamps)[number] => [
        V(roof.x + k * roof.wide, roof.high - 0.5, roof.z),
        V(0, -1, 0),
        roof.high,
        0.55,
        4.4,
      ]),
      [V(9.6, 8.6, 9), V(0, -0.8, 1), 13, 1.6, 5],
      [V(sign.x, 11.8, sign.z + 0.6), V(0, -1, 0.25), 12, 2.4, 6],
      [V(kvass.x, 5, kvass.z + 1), V(0, -0.7, 1), 6, 0.9, 2.6],
    ];
    const warm = glow(CONE_V, CONE_F, '#ff9a4a', { uOn: { value: 0.5 }, uLong: { value: 1.2 } });
    for (const l of lamps) {
      const m = new THREE.Mesh(cone(...l), warm);
      m.renderOrder = 6;
      this.group.add(m);
    }
    this.group.add(
      blowing(120, 4, 120),
      motes([V(roof.x - 7, 9, roof.z), V(roof.x + 7, 9, roof.z), V(9.6, 7, 15)], 44),
    );
  }

  /** How many floors have their light; the beam goes round only once it is `whole`. */
  set(floors: number, whole = floors >= RINGS.length) {
    this.floors = floors;
    this.sweeps = whole;
  }

  update(t: number) {
    const dt = Math.max(0, Math.min(0.1, t - this.last));
    this.last = t;
    const k = 1 - Math.exp(-2.2 * dt);
    this.rings.forEach((m, i) => {
      const lit = i < this.floors;
      this.on[i] += ((lit ? 1 : 0) - this.on[i]) * k;
      // It coughs as it comes on.
      const coughs = lit && this.on[i] < 0.9 && Math.sin(t * 41) + Math.sin(t * 23) < 0.2;
      m.uniforms.uOn.value = coughs ? 0.1 : this.on[i] * (0.94 + 0.06 * Math.sin(t * 2 + i));
    });
    this.beam += ((this.sweeps ? 1 : 0) - this.beam) * k;
    this.turning.rotation.y = (t / ROUND) * TAU;
    this.beams.uniforms.uOn.value = this.beam * (0.35 + 0.65 * AIR.uLate.value) * 0.62;
    // Until then it only blinks: somebody up there still calls.
    this.halo.uniforms.uOn.value = Math.max(this.beam * 0.9, morse(t));
  }
}
