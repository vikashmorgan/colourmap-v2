/**
 * What the light of a blade fight tells you (docs/specs/drive-blade.md, "Warnings"): a red floor where a
 * blow lands that no guard holds, a glint on the blade when it is time to block, and the long cuts of
 * light that open after a great move.
 */

import * as THREE from 'three';
import type { Streaks } from './light';

const AREA = `
uniform float uK; uniform float uU; varying vec2 vP;
void main(){
  float r = length(vP);
  if (r > 1.0) discard;
  // It fills from the middle; when it reaches the rim, the blow is there.
  float full = 1.0 - smoothstep(uU - 0.05, uU, r);
  float rim = smoothstep(0.93, 0.975, r) * (1.0 - smoothstep(0.985, 1.0, r));
  float front = smoothstep(uU - 0.16, uU, r) * full;
  float a = full * (0.36 + 0.2 * r) + front * 0.4 + rim * 0.95;
  gl_FragColor = vec4(vec3(0.86, 0.03, 0.012) * (0.7 + 0.5 * front + 0.6 * rim), a * uK);
  #include <colorspace_fragment>
}`;

/** The floor under a red blow: be off it when it is full. */
export class RedFloor {
  readonly mesh: THREE.Mesh;
  private k = 0;
  constructor() {
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uK: { value: 0 }, uU: { value: 0 } },
        vertexShader:
          'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: AREA,
      }),
    );
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = 0.035;
    this.mesh.renderOrder = 2;
    this.mesh.visible = false;
  }

  /** `at`: under whom, how far it reaches (m) and how near it is to landing (0..1); null: none. */
  show(at: { x: number; z: number; r: number; u: number } | null, dt: number) {
    const u = (this.mesh.material as THREE.ShaderMaterial).uniforms;
    this.k += ((at ? 1 : 0) - this.k) * (1 - Math.exp(-(at ? 26 : 12) * dt));
    this.mesh.visible = this.k > 0.02;
    u.uK.value = this.k;
    if (!at) return;
    this.mesh.position.x = at.x;
    this.mesh.position.z = at.z;
    this.mesh.scale.setScalar(at.r);
    u.uU.value = at.u;
  }
}

interface Line {
  mid: THREE.Vector3;
  way: THREE.Vector3;
  half: number;
  t: number;
  life: number;
  w: number;
  c: THREE.Color;
}

/** Long thin cuts of light: each runs out from its middle, burns white, and thins away. */
export class Cuts {
  private all: Line[] = [];

  add(
    mid: THREE.Vector3,
    way: THREE.Vector3,
    half: number,
    c: THREE.Color,
    { life = 0.55, w = 0.16, delay = 0 } = {},
  ) {
    this.all.push({
      mid: mid.clone(),
      way: way.clone().normalize(),
      half,
      t: -delay,
      life,
      w,
      c,
    });
  }

  /** A star of four thin rays at a point, square to the eye. */
  star(at: THREE.Vector3, eye: THREE.Vector3, size: number, c: THREE.Color, life = 0.3) {
    const out = eye.clone().sub(at).normalize();
    const right = new THREE.Vector3(0, 1, 0).cross(out).normalize();
    const up = out.clone().cross(right);
    this.add(at, right, size, c, { life, w: size * 0.12 });
    this.add(at, up, size * 0.62, c, { life, w: size * 0.12 });
  }

  draw(dt: number, into: Streaks, strength = 1) {
    this.all = this.all.filter((l) => {
      l.t += dt;
      if (l.t >= l.life) return false;
      if (l.t <= 0) return true;
      const u = l.t / l.life;
      const open = 1 - (1 - Math.min(1, u * 3.4)) ** 3;
      const k = (1 - u) ** 1.5 * strength;
      const reach = l.way.clone().multiplyScalar(l.half * open);
      const w = l.w * (0.35 + 0.65 * (1 - u));
      into.add(l.mid.clone().sub(reach), l.mid.clone().add(reach), w, l.c, 1.5 * k, 0.3 * (1 - u));
      return true;
    });
  }

  get count() {
    return this.all.length;
  }
}
