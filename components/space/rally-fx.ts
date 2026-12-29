/**
 * What the Mars Rally's racers leave behind them (docs/specs/drive-space.md, "Round 25: the Mars
 * Rally"): long dust trails, water thrown up in the lake, tracks pressed in the sand, long low
 * shadows, and the torn red flags. Each kind is one drawing, moved on the graphics card.
 */

import * as THREE from 'three';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { raceFloor } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { AIR, AIR_GLSL, inAir } from './mars-air';

const floorAt = (x: number, z: number) => MARS_GROUND + raceFloor(x, z);

/* ── Dust and spray ────────────────────────────────────────── */

export type PuffKind = 'dust' | 'spray';

/** Puffs that swell, slow and thin out: a ring of points, the oldest used again. */
export class Dust {
  readonly points: THREE.Points;
  private geo = new THREE.BufferGeometry();
  private at: THREE.BufferAttribute;
  private go: THREE.BufferAttribute;
  private look: THREE.BufferAttribute;
  private next = 0;
  private mat: THREE.ShaderMaterial;
  private t = 0;

  constructor(
    readonly size: number,
    name: 'dust' | 'smoke' | 'trail' = 'dust',
  ) {
    const attr = (key: string, n: number) => {
      const a = new THREE.BufferAttribute(new Float32Array(size * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      this.geo.setAttribute(key, a);
      return a;
    };
    this.at = attr('position', 3);
    this.go = attr('aGo', 3);
    // Born, how long it lasts, how big it is, and dust (0) or spray (1).
    this.look = attr('aLook', 4);
    for (let i = 0; i < size; i++) this.look.setXYZW(i, -99, 1, 0, 0);
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        ...AIR,
        uT: { value: 0 },
        uTall: { value: 800 },
        // A racer's own trail comes closer to the eye than a cloud may, and is paler than the ground.
        uTrail: { value: name === 'trail' ? 1 : 0 },
      },
      vertexShader: `attribute vec3 aGo; attribute vec4 aLook; uniform float uT; uniform float uTall; uniform float uTrail;
        varying float vU; varying float vKind; varying float vSeed; varying vec3 vP; ${AIR_GLSL}
        void main(){
          float age = uT - aLook.x; float u = age / aLook.y;
          vU = u; vKind = aLook.w; vSeed = fract(aLook.x * 7.13 + aGo.x * 3.7);
          // It is thrown, then the air stops it; water falls back, dust hangs and drifts.
          float k = (1.0 - exp(-age * 1.8)) / 1.8;
          vec3 p = position + aGo * k + vec3(-0.9, 0.35, 0.3) * age * (1.0 - vKind) - vec3(0.0, 9.0, 0.0) * age * age * vKind;
          vP = p;
          vec4 v = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * v;
          float grow = mix(0.35 + 1.5 * sqrt(max(u, 0.0)), 0.6 + 0.9 * u, vKind);
          grow *= 1.0 - 0.3 * uTrail * (1.0 - smoothstep(0.0, 0.5, u));
          gl_PointSize = (u < 0.0 || u > 1.0) ? 0.0 : min(uTall * 0.75, aLook.z * grow * projectionMatrix[1][1] * uTall * 0.5 / max(-v.z, 0.5));
          // Too close to the eye it would fill the screen: it thins out instead. A small one may come closer.
          float clear = uTrail > 0.5 ? smoothstep(2.0, 5.5, -v.z) : smoothstep(4.0, 16.0, -v.z / min(1.0, aLook.z / 2.0));
          vU = u + (1.0 - clear) * 2.0;
        }`,
      fragmentShader: `uniform float uTrail; varying float vU; varying float vKind; varying float vSeed; varying vec3 vP; ${AIR_GLSL}
        void main(){
          vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0;
          if (r > 1.0 || vU >= 1.0) discard;
          float n = airNoise(gl_PointCoord * 3.2 + vSeed * 31.0 + vU) * 0.65 + airNoise(gl_PointCoord * 8.0 + vSeed * 17.0) * 0.35;
          // Thin at its foot, so the ground never cuts it in a straight line.
          float body = smoothstep(1.0, 0.1, r + (n - 0.5) * 0.75) * smoothstep(0.34, -0.05, q.y);
          float a = body * (1.0 - vU) * smoothstep(0.0, mix(0.07, 0.12, uTrail), vU) * mix(0.6, 0.5, max(vKind, uTrail));
          // Lit from above and from the sun's side, brown in its own shade.
          float lit = clamp(0.62 - q.y * 0.8 + (n - 0.5) * 0.7, 0.0, 1.0);
          vec3 dust = mix(vec3(0.60, 0.33, 0.18), vec3(1.0, 0.72, 0.45), lit);
          dust = mix(dust, vec3(1.0, 0.82, 0.60) * (0.78 + 0.3 * lit), 0.75 * uTrail);
          vec3 spray = mix(vec3(0.55, 0.37, 0.25), vec3(0.98, 0.87, 0.72), lit);
          gl_FragColor = vec4(marsAir(marsLit(mix(dust, spray, vKind)), vP), a);
        }`,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;
    this.points.userData[name] = size;
  }

  puff(p: THREE.Vector3, go: THREE.Vector3, size: number, life: number, kind: PuffKind = 'dust') {
    const i = this.next;
    this.next = (i + 1) % this.size;
    this.at.setXYZ(i, p.x, p.y, p.z);
    this.go.setXYZ(i, go.x, go.y, go.z);
    this.look.setXYZW(i, this.t, life, size, kind === 'spray' ? 1 : 0);
  }

  /** Puffs in the air now. */
  get live(): number {
    let n = 0;
    for (let i = 0; i < this.size; i++) if (this.t - this.look.getX(i) < this.look.getY(i)) n++;
    return n;
  }

  update(dt: number, tall: number) {
    this.t += dt;
    this.mat.uniforms.uT.value = this.t;
    this.mat.uniforms.uTall.value = tall;
    for (const a of [this.at, this.go, this.look]) a.needsUpdate = true;
  }

  clear() {
    for (let i = 0; i < this.size; i++) this.look.setX(i, -99);
  }
}

/* ── Tracks ────────────────────────────────────────────────── */

export const TRACK_POINTS = 150;
const TRACK_GAP = 5;

/** The two wheel ruts behind a car, or the one wide furrow your ship blows in the sand. */
export class Tracks {
  readonly mesh: THREE.Mesh;
  private pos: THREE.BufferAttribute;
  private show: THREE.BufferAttribute;
  private last: [number, number] | null = null;
  /** How many places it has marked since it was cleared. */
  marked = 0;

  constructor(
    private half: number,
    ruts: number,
  ) {
    const geo = new THREE.BufferGeometry();
    const n = TRACK_POINTS;
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3);
    this.show = new THREE.BufferAttribute(new Float32Array(n * 2), 1);
    this.pos.setUsage(THREE.DynamicDrawUsage);
    this.show.setUsage(THREE.DynamicDrawUsage);
    const side = new Float32Array(n * 2).map((_, i) => (i % 2 ? 1 : -1));
    const idx: number[] = [];
    for (let i = 0; i < n - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setAttribute('position', this.pos);
    geo.setAttribute('aShow', this.show);
    geo.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
    geo.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...AIR, uRut: { value: ruts } },
      vertexShader: `attribute float aShow; attribute float aSide; varying float vShow; varying float vSide; varying vec3 vP;
        void main(){ vShow = aShow; vSide = aSide; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); gl_Position.z -= 0.00004 * gl_Position.w; }`,
      fragmentShader: `uniform float uRut; varying float vShow; varying float vSide; varying vec3 vP; ${AIR_GLSL}
        void main(){
          float x = abs(vSide);
          // Two ruts at the edges with a lit lip, or one soft furrow.
          float rut = uRut > 0.0 ? smoothstep(uRut, 0.0, abs(x - (1.0 - uRut))) : smoothstep(1.0, 0.25, x) * 0.4;
          float tread = 0.72 + 0.28 * airNoise(vP.xz * 1.3);
          float a = rut * tread * vShow * 0.62 * smoothstep(1400.0, 300.0, length(vP - cameraPosition));
          if (a < 0.01) discard;
          gl_FragColor = vec4(marsAir(marsLit(vec3(0.24, 0.105, 0.055)), vP), a);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.mesh.userData.tracks = ruts;
  }

  private put(i: number, x: number, z: number, yaw: number, on: number) {
    [-1, 1].forEach((s, k) => {
      const px = x - Math.cos(yaw) * s * this.half;
      const pz = z + Math.sin(yaw) * s * this.half;
      this.pos.setXYZ(i * 2 + k, px, floorAt(px, pz) + 0.14, pz);
      this.show.setX(i * 2 + k, on);
    });
  }

  /** The back wheels are here now; `down` is false in the air and in the water. */
  update(x: number, z: number, yaw: number, down: boolean, dt: number) {
    const p = this.pos.array as Float32Array;
    const s = this.show.array as Float32Array;
    const n = TRACK_POINTS;
    const gap = this.last
      ? Math.hypot(x - this.last[0], z - this.last[1])
      : Number.POSITIVE_INFINITY;
    if (gap > 60) {
      // A fresh start: everything lies hidden under the car.
      for (let i = 0; i < n; i++) this.put(i, x, z, yaw, 0);
      this.last = [x, z];
      this.marked = 0;
    } else if (gap >= TRACK_GAP) {
      p.copyWithin(6, 0, (n - 1) * 6);
      s.copyWithin(2, 0, (n - 1) * 2);
      this.last = [x, z];
      this.marked++;
    }
    // The wind fills them in.
    for (let i = 2; i < s.length; i++) s[i] = Math.max(0, s[i] - dt / 14);
    this.put(0, x, z, yaw, down ? 1 : 0);
    this.pos.needsUpdate = true;
    this.show.needsUpdate = true;
  }

  clear() {
    this.last = null;
  }
}

/* ── Shadows ───────────────────────────────────────────────── */

const SHADOW = { wide: 5, long: 9 };

/** A racer's long shadow, laid over the sand away from the low sun. */
export class LongShadow {
  readonly mesh: THREE.Mesh;
  private pos: THREE.BufferAttribute;
  private uDark = { value: 1 };

  constructor(
    private wide: number,
    private long: number,
    private tall: number,
  ) {
    const g = new THREE.PlaneGeometry(1, 1, SHADOW.wide - 1, SHADOW.long - 1);
    this.pos = g.attributes.position as THREE.BufferAttribute;
    this.pos.setUsage(THREE.DynamicDrawUsage);
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { ...AIR, uDark: this.uDark },
        vertexShader: `varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); gl_Position.z -= 0.00005 * gl_Position.w; }`,
        fragmentShader: `varying vec2 vU; varying vec3 vP; uniform float uDark; ${AIR_GLSL}
          void main(){
            float x = abs(vU.x - 0.5) * 2.0; float y = vU.y;
            // Round at its near end, thinning out at its far one.
            float a = smoothstep(1.0, 0.35, length(vec2(x + 0.2 * y, max(0.0, 0.42 - y) * 2.3))) * smoothstep(1.0, 0.4, y);
            gl_FragColor = vec4(marsAir(marsLit(vec3(0.13, 0.055, 0.035)), vP), a * 0.62 * uDark);
          }`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
        toneMapped: false,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.userData.shadow = true;
  }

  /** How dark it is: 1 near the ground, less as you climb. */
  set dark(k: number) {
    this.uDark.value = k;
  }

  update(x: number, y: number, z: number, yaw: number) {
    const flat = Math.hypot(MARS_LIGHT[0], MARS_LIGHT[2]);
    const [ax, az] = [-MARS_LIGHT[0] / flat, -MARS_LIGHT[2] / flat];
    const cot = flat / MARS_LIGHT[1];
    // Wide when the sun is on its side, long when it is on its nose.
    const face = Math.abs(Math.sin(yaw) * ax + Math.cos(yaw) * az);
    const w = this.wide * face + this.long * (1 - face);
    const l = this.long * face + this.wide * (1 - face);
    const lift = Math.max(0, y - floorAt(x, z)) * cot;
    let i = 0;
    for (let b = 0; b < SHADOW.long; b++) {
      const v = 1 - b / (SHADOW.long - 1);
      const along = lift - l * 0.55 + v * (l + this.tall * cot);
      for (let a = 0; a < SHADOW.wide; a++) {
        const across = (a / (SHADOW.wide - 1) - 0.5) * w * 1.25;
        const px = x + ax * along - az * across;
        const pz = z + az * along + ax * across;
        this.pos.setXYZ(i++, px, floorAt(px, pz) + 0.1, pz);
      }
    }
    this.pos.needsUpdate = true;
  }
}

/* ── Flags ─────────────────────────────────────────────────── */

/** The torn red cloth: it streams from its pole (x = 0) along +x, ripped at its end and holed.
 * `fast` is how hard it whips. One material can fly many flags. */
export function flagCloth(fast: { value: number }): THREE.MeshLambertMaterial {
  const mat = inAir(new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), {
    key: 'rally-flag',
    uniforms: { uFast: fast },
    pars: 'varying vec2 vCloth; varying float vFold;',
    colour: `
      vec2 c = vCloth;
      // The end is torn in long strips, and there are holes shot through it.
      float strip = airNoise(vec2(c.y * 7.0, 2.0)) * 0.42 + airNoise(vec2(c.y * 23.0, 5.0)) * 0.12;
      if (c.x > 1.0 - strip) discard;
      vec2 h1 = (c - vec2(0.44, 0.58)) * vec2(1.7, 1.0); vec2 h2 = (c - vec2(0.27, 0.25)) * vec2(1.7, 1.0);
      if (length(h1) < 0.075 + 0.02 * airNoise(c * 30.0) || length(h2) < 0.04) discard;
      vec3 cloth = mix(vec3(0.42, 0.02, 0.012), vec3(0.80, 0.055, 0.025), 0.5 + 0.5 * vFold);
      cloth *= 0.78 + 0.35 * airNoise(c * vec2(5.0, 4.0) + 3.0);
      diffuseColor.rgb = mix(cloth, vec3(0.42, 0.17, 0.09), 0.4 * smoothstep(0.45, 0.85, airNoise(c * vec2(3.0, 9.0))));`,
    // The sun shines through thin cloth.
    emissive: 'totalEmissiveRadiance += vec3(0.34, 0.03, 0.012) * (0.55 + 0.45 * vFold);',
  });
  const inner = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    inner.call(mat, s, r);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vCloth; varying float vFold; uniform float uFast; uniform float uAirT;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vCloth = uv;
        float seed = 0.0;
        #ifdef USE_INSTANCING
          seed = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.07;
        #endif
        float beat = uAirT * (4.0 + 9.0 * uFast) + seed;
        float loose = uv.x * (0.35 + 0.65 * uv.x);
        vFold = sin(uv.x * 9.0 - beat + uv.y * 1.6);
        transformed.z += (0.20 * vFold + 0.09 * sin(uv.x * 17.0 - beat * 1.7 + uv.y * 4.0)) * loose;
        transformed.y += (0.06 * sin(uv.x * 7.0 - beat * 0.8) - 0.16 * (1.0 - uFast) * uv.x) * uv.x;`,
      );
  };
  return mat;
}

/** The cloth's shape: 1 long, hung from its pole at x = 0. */
export const flagShape = () => new THREE.PlaneGeometry(1, 0.62, 16, 5).translate(0.5, 0, 0);
