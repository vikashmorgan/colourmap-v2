/**
 * The lizard's fire (docs/specs/drive-lizard.md): balls of burning gas that trail flame, and burst.
 * Every flame of all of them is one drawing of points, each a lick that rises, cools from pale gold
 * to dark red, and tears into smoke. The hot heart of each ball is a small mesh of its own.
 */

import * as THREE from 'three';
import { AIR_GLSL } from '@/components/space/mars-air';
import type { FireBall } from '@/lib/art/lizard-ride';

/** Balls that can be drawn at once, and how wide one is (m). */
export const BALLS = 6;
const SIZE = 0.62;
/** Flames a flying ball leaves behind (each second). */
const TRAIL = 120;
/** Seconds a ball takes to leave the drawn mouth for the line the rules fly it on. */
const JOIN = 0.18;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class FireBreath {
  readonly group = new THREE.Group();
  /** The light it throws on the sand and the lizard. Always there, dark when nothing burns. */
  readonly light = new THREE.PointLight('#ff8a30', 0, 34, 1.6);
  private flames: THREE.Points;
  private mat: THREE.ShaderMaterial;
  private hearts: THREE.Mesh[];
  private heart: THREE.ShaderMaterial;
  private from = new Map<number, THREE.Vector3>();
  private next = 0;
  private t = 0;
  private owed = 0;
  private flash = 0;

  constructor(readonly size: number) {
    const geo = new THREE.BufferGeometry();
    for (const [key, n] of [
      ['position', 3],
      ['aGo', 3],
      ['aLook', 3],
    ] as const) {
      const a = new THREE.BufferAttribute(new Float32Array(size * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(key, a);
    }
    // Born, how long it lasts, how big it is.
    for (let i = 0; i < size; i++) geo.getAttribute('aLook').setXYZ(i, -99, 1, 0);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uTall: { value: 800 } },
      vertexShader: `attribute vec3 aGo; attribute vec3 aLook; uniform float uT; uniform float uTall;
        varying float vU; varying float vSeed;
        void main(){
          float age = uT - aLook.x; float u = age / aLook.y;
          vU = u; vSeed = fract(aLook.x * 5.37 + aGo.x * 2.9 + aGo.z);
          float k = (1.0 - exp(-age * 3.2)) / 3.2;
          vec4 v = viewMatrix * vec4(position + aGo * k + vec3(0.0, 1.6, 0.0) * age * age, 1.0);
          gl_Position = projectionMatrix * v;
          float grow = 0.55 + 0.75 * sqrt(max(u, 0.0));
          gl_PointSize = (u < 0.0 || u > 1.0) ? 0.0
            : min(uTall * 0.6, aLook.z * grow * projectionMatrix[1][1] * uTall * 0.5 / max(-v.z, 0.5));
        }`,
      fragmentShader: `varying float vU; varying float vSeed; uniform float uT; ${AIR_GLSL}
        void main(){
          vec2 q = gl_PointCoord - 0.5; float turn = vSeed * 6.28;
          q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q;
          float r = length(q) * 2.0;
          float n = airNoise(q * 5.0 + vSeed * 40.0 + vec2(0.0, vU * 2.5)) * 0.6
            + airNoise(q * 12.0 + vSeed * 23.0 - vU * 3.0) * 0.4;
          // It tears from its rim inward as it burns out.
          float body = smoothstep(0.0, 0.35, 1.0 - r - (n - 0.15) * (0.55 + 0.7 * vU));
          if (body < 0.01 || vU >= 1.0) discard;
          float heat = clamp((1.0 - vU) * 1.15 - r * 0.45 + (n - 0.5) * 0.5, 0.0, 1.0);
          vec3 c = mix(vec3(0.16, 0.07, 0.045), vec3(0.72, 0.14, 0.03), smoothstep(0.08, 0.3, heat));
          c = mix(c, vec3(1.0, 0.45, 0.09), smoothstep(0.28, 0.55, heat));
          c = mix(c, vec3(1.0, 0.86, 0.5), smoothstep(0.6, 0.92, heat));
          float a = body * (1.0 - vU) * mix(0.55, 0.95, smoothstep(0.1, 0.4, heat));
          // Flame adds its light; smoke covers what is behind it.
          gl_FragColor = vec4(c * a, a * mix(1.0, 0.62, smoothstep(0.2, 0.6, heat)));
        }`,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.flames = new THREE.Points(geo, this.mat);
    this.flames.frustumCulled = false;
    this.flames.renderOrder = 8;
    this.heart = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform float uT;
        void main(){
          vP = position;
          vec3 p = position * (1.0 + 0.1 * sin(position.x * 9.0 + uT * 21.0) * sin(position.y * 8.0 - uT * 17.0));
          vec4 v = modelViewMatrix * vec4(p, 1.0);
          vN = normalize(normalMatrix * normal); vV = normalize(-v.xyz);
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform float uT; ${AIR_GLSL}
        void main(){
          float f = max(0.0, dot(normalize(vN), normalize(vV)));
          float n = airNoise(vP.xy * 4.0 + uT * 3.0) * 0.6 + airNoise(vP.zy * 7.0 - uT * 4.0) * 0.4;
          vec3 c = mix(vec3(0.95, 0.3, 0.04), vec3(1.0, 0.62, 0.18), smoothstep(0.15, 0.6, f + (n - 0.5) * 0.7));
          gl_FragColor = vec4(mix(c, vec3(1.0, 0.9, 0.62), smoothstep(0.65, 1.0, f + (n - 0.5) * 0.8)), 1.0);
        }`,
      toneMapped: false,
    });
    const ball = new THREE.IcosahedronGeometry(1, 3);
    this.hearts = Array.from({ length: BALLS }, () => {
      const m = new THREE.Mesh(ball, this.heart);
      m.visible = false;
      return m;
    });
    this.group.add(this.flames, this.light, ...this.hearts);
  }

  private lick(at: THREE.Vector3, go: THREE.Vector3, size: number, life: number) {
    const i = this.next;
    this.next = (i + 1) % this.size;
    const { position, aGo, aLook } = this.flames.geometry.attributes;
    position.setXYZ(i, at.x, at.y, at.z);
    aGo.setXYZ(i, go.x, go.y, go.z);
    aLook.setXYZ(i, this.t, life, size);
    for (const a of [position, aGo, aLook]) a.needsUpdate = true;
  }

  private puff(at: THREE.Vector3, n: number, hard: number, size: number, life: number) {
    for (let i = 0; i < n; i++) {
      const go = new THREE.Vector3(rand(-1, 1), rand(-0.3, 1), rand(-1, 1))
        .normalize()
        .multiplyScalar(hard * rand(0.4, 1));
      this.lick(at, go, size * rand(0.7, 1.3), life * rand(0.6, 1.2));
    }
  }

  /** A ball leaves the mouth, drawn at `at`. */
  spit(id: number, at: THREE.Vector3) {
    this.from.set(id, at.clone());
    this.flash = Math.max(this.flash, 0.7);
    this.puff(at, 9, 5, 0.9, 0.35);
  }

  /** A tongue of flame for `dt` seconds along `way`: whoever has drunk something he should not have. */
  blow(at: THREE.Vector3, way: THREE.Vector3, size: number, dt: number) {
    this.flash = 0.22;
    this.light.position.copy(at).addScaledVector(way, size);
    this.owed += 90 * dt;
    for (; this.owed >= 1; this.owed--) {
      const go = way.clone().multiplyScalar(size * rand(4.5, 7));
      const off = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1));
      this.lick(at, go.addScaledVector(off, size * 0.75), size * rand(0.5, 0.9), rand(0.22, 0.5));
    }
  }

  burst(at: [number, number, number]) {
    const p = new THREE.Vector3(...at);
    this.flash = 1.4;
    this.light.position.copy(p).y += 1;
    this.puff(p, 14, 11, 2.4, 0.7);
    this.puff(p, 9, 4, 3.4, 1.1);
  }

  update(dt: number, balls: FireBall[], tall: number) {
    this.t += dt;
    this.mat.uniforms.uT.value = this.t;
    this.mat.uniforms.uTall.value = tall;
    this.heart.uniforms.uT.value = this.t;
    this.owed += TRAIL * dt;
    const n = Math.floor(this.owed);
    this.owed -= n;
    for (const id of this.from.keys()) if (!balls.some((b) => b.id === id)) this.from.delete(id);
    this.hearts.forEach((m, i) => {
      const b = balls[i];
      m.visible = !!b;
      if (!b) return;
      const was = m.position.clone();
      m.position.set(...b.pos);
      const from = this.from.get(b.id);
      if (from && b.age < JOIN) {
        // It starts where the drawn mouth is, and joins its own line.
        const line = new THREE.Vector3(...b.dir);
        const start = from.clone().addScaledVector(line, m.position.clone().sub(from).dot(line));
        m.position.lerpVectors(start, m.position.clone(), b.age / JOIN);
        was.copy(from);
      }
      m.scale.setScalar(SIZE * (0.6 + 0.4 * Math.min(1, b.age / JOIN)));
      m.rotation.set(this.t * 7, this.t * 5, 0);
      const go = new THREE.Vector3(...b.dir).multiplyScalar(9);
      for (let k = 0; k < n; k++) {
        const at = was.clone().lerp(m.position, b.age < JOIN ? 1 : (k + 1) / n);
        const off = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(0.3);
        this.lick(at.add(off), go.clone().add(off.multiplyScalar(4)), 1.9, rand(0.25, 0.6));
      }
    });
    const last = balls.at(-1);
    if (last) this.light.position.set(...last.pos);
    this.flash *= Math.exp(-6 * dt);
    this.light.intensity = 120 * (this.flash + (last ? 0.45 : 0));
  }

  dispose() {
    this.flames.geometry.dispose();
    this.hearts[0].geometry.dispose();
    this.mat.dispose();
    this.heart.dispose();
    this.light.dispose();
  }
}
