/**
 * What makes the crash look like one (docs/specs/drive-story.md): thick black smoke behind the ship,
 * sand that goes up like a wave where it hits, and pieces that fly off, fall, bounce and stay lying.
 * Asked 2026-12-30: "When the spaceship crashes, it needs to look more like a crash."
 */

import * as THREE from 'three';
import { AIR, AIR_GLSL, inAir } from '@/components/space/mars-air';
import { MARS_WIND } from '@/lib/art/mars-light';
import type { Vec3 } from '@/lib/art/space-crabs';

type Floor = (x: number, z: number) => number;

/** Most puffs alive at once; the oldest give way. */
export const PUFFS = 260;
const LOOKS = {
  /** `falls` pulls it down (m/s²), `drag` holds it up in the air. */
  soot: { kind: 0, falls: -1.2, drag: 1.4 },
  sand: { kind: 1, falls: 7, drag: 0.9 },
} as const;

interface Puff {
  look: (typeof LOOKS)[keyof typeof LOOKS];
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  from: number;
  to: number;
  seed: number;
}

export class Clouds {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private list: Puff[] = [];
  private at = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 3), 3);
  /** How wide, how far through its life, its own number, sand or soot. */
  private how = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4);

  constructor() {
    const g = new THREE.InstancedBufferGeometry();
    const quad = new THREE.PlaneGeometry(1, 1);
    g.index = quad.index;
    g.setAttribute('position', quad.attributes.position);
    g.setAttribute('uv', quad.attributes.uv);
    g.setAttribute('aAt', this.at.setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aHow', this.how.setUsage(THREE.DynamicDrawUsage));
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: AIR,
        vertexShader: `attribute vec3 aAt; attribute vec4 aHow;
          varying vec2 vU; varying float vK; varying float vSeed; varying float vSand; varying vec3 vW;
          void main(){
            vK = aHow.y; vSeed = aHow.z; vSand = aHow.w; vU = uv - 0.5;
            float a = vSeed * 6.2832 + (vSeed - 0.5) * vK * 3.0; float c = cos(a); float n = sin(a);
            vec2 q = mat2(c, n, -n, c) * position.xy * aHow.x;
            vec3 side = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
            vec3 rise = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
            vW = aAt + side * q.x + rise * q.y;
            gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
          }`,
        fragmentShader: `varying vec2 vU; varying float vK; varying float vSeed; varying float vSand; varying vec3 vW;
          ${AIR_GLSL}
          void main(){
            float r = length(vU) * 2.0; if (r > 1.0) discard;
            float n = airNoise(vU * 4.0 + vSeed * 37.0) * 0.6 + airNoise(vU * 11.0 + vSeed * 19.0) * 0.4;
            float body = smoothstep(1.0, 0.2, r + (n - 0.5) * 1.1);
            float a = body * mix(0.92, 0.85, vSand) * smoothstep(0.0, 0.04, vK) * pow(1.0 - vK, 1.2);
            a *= smoothstep(0.6, 3.5, distance(vW, cameraPosition));
            if (a < 0.004) discard;
            float back = pow(max(dot(normalize(vW - cameraPosition), normalize(uSun)), 0.0), 3.0);
            float lit = clamp(0.1 + 0.75 * n + 0.3 * vU.y + 0.4 * back, 0.0, 1.0);
            vec3 soot = mix(vec3(0.07, 0.05, 0.045), vec3(0.42, 0.28, 0.2), lit);
            vec3 sand = mix(vec3(0.33, 0.13, 0.05), vec3(0.8, 0.41, 0.19), lit);
            vec3 c = mix(soot, sand, vSand);
            c += vec3(1.0, 0.36, 0.07) * (1.0 - vSand) * exp(-vK * 22.0) * (0.3 + 0.7 * n);
            gl_FragColor = vec4(marsAir(c, vW), a);
          }`,
        transparent: true,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
  }

  get alive() {
    return this.list.length;
  }

  add(look: keyof typeof LOOKS, at: Vec3, vel: Vec3, size: [number, number], life: number) {
    if (this.list.length >= PUFFS) this.list.shift();
    this.list.push({
      look: LOOKS[look],
      pos: new THREE.Vector3(...at),
      vel: new THREE.Vector3(...vel),
      age: 0,
      life,
      from: size[0],
      to: size[1],
      seed: Math.random(),
    });
  }

  update(dt: number) {
    const { at, how } = this;
    this.list = this.list.filter((p) => {
      p.age += dt;
      return p.age < p.life;
    });
    this.list.forEach((p, i) => {
      p.vel.multiplyScalar(Math.exp(-p.look.drag * dt));
      p.vel.y -= p.look.falls * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.pos.x += MARS_WIND[0] * 2 * dt;
      p.pos.z += MARS_WIND[1] * 2 * dt;
      const k = p.age / p.life;
      at.setXYZ(i, p.pos.x, p.pos.y, p.pos.z);
      how.setXYZW(i, p.from + (p.to - p.from) * (1 - (1 - k) ** 2), k, p.seed, p.look.kind);
    });
    at.needsUpdate = true;
    how.needsUpdate = true;
    this.mesh.geometry.instanceCount = this.list.length;
    this.mesh.visible = this.list.length > 0;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Most pieces that ever fly off, and how fast they fall (m/s²). */
export const PIECES = 90;
const FALL = 13;
interface Piece {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  turn: THREE.Euler;
  spin: THREE.Vector3;
  size: THREE.Vector3;
  /** It lies in the sand and stays there. */
  lies: boolean;
}

export class Pieces {
  readonly mesh: THREE.InstancedMesh;
  readonly list: Piece[] = [];
  private o = new THREE.Object3D();

  constructor(private floor: Floor) {
    // A torn plate: bent, its corners pulled about.
    const g = new THREE.BoxGeometry(1, 0.1, 1, 3, 1, 3);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, z] = [p.getX(i), p.getZ(i)];
      p.setY(i, p.getY(i) + Math.sin(x * 4 + z * 3) * 0.16);
      p.setX(i, x + Math.sin(z * 9 + x * 2) * 0.13);
      p.setZ(i, z + Math.sin(x * 11) * 0.12);
    }
    g.computeVertexNormals();
    this.mesh = new THREE.InstancedMesh(
      g,
      inAir(new THREE.MeshStandardMaterial({ color: '#83573c', metalness: 0.7, roughness: 0.5 })),
      PIECES,
    );
    this.mesh.count = 0;
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
  }

  /** `n` pieces fly off from `at`, all of them carried along by `along`, up to `wild` m/s apart. */
  throw(at: Vec3, n: number, along: Vec3, wild: number) {
    const r = () => Math.random() - 0.5;
    for (let i = 0; i < n && this.list.length < PIECES; i++) {
      const s = 0.35 + Math.random() ** 2 * 1.9;
      this.list.push({
        pos: new THREE.Vector3(at[0] + r() * 3, at[1] + Math.random() * 2, at[2] + r() * 3),
        vel: new THREE.Vector3(
          along[0] * (0.5 + Math.random() * 0.6) + r() * wild,
          along[1] + (0.25 + Math.random() * 0.75) * wild * 0.6,
          along[2] * (0.5 + Math.random() * 0.6) + r() * wild,
        ),
        turn: new THREE.Euler(r() * 6, r() * 6, r() * 6),
        spin: new THREE.Vector3(r() * 18, r() * 18, r() * 18),
        size: new THREE.Vector3(s, s * (0.6 + Math.random()), s * (0.35 + Math.random() * 0.6)),
        lies: false,
      });
    }
  }

  update(dt: number) {
    this.list.forEach((p, i) => {
      if (!p.lies) {
        p.vel.y -= FALL * dt;
        p.pos.addScaledVector(p.vel, dt);
        p.turn.x += p.spin.x * dt;
        p.turn.y += p.spin.y * dt;
        p.turn.z += p.spin.z * dt;
        const low = this.floor(p.pos.x, p.pos.z) + 0.1;
        if (p.pos.y < low) {
          p.pos.y = low;
          if (Math.abs(p.vel.y) < 4) p.lies = true;
          // It skips over the sand, slower every time.
          p.vel.multiplyScalar(0.55);
          p.vel.y = Math.abs(p.vel.y) * 0.6;
          p.spin.multiplyScalar(0.6);
        }
      }
      this.o.position.copy(p.pos);
      this.o.rotation.copy(p.turn);
      this.o.scale.copy(p.size);
      this.o.updateMatrix();
      this.mesh.setMatrixAt(i, this.o.matrix);
    });
    this.mesh.count = this.list.length;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}
