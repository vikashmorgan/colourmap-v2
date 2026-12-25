/**
 * Your ship on the ground of Mars (docs/specs/drive-space.md, "Round 39: the light on things"): its
 * long shadow, running out from the low sun and meeting you as you come down, and the warm light of
 * its engines on the sand when you fly low.
 */

import * as THREE from 'three';
import { deepMineFloor } from '@/lib/art/deep-mine-town';
import { marsFloor, type Vec3 } from '@/lib/art/space';
import { LongShadow } from './rally-fx';

/** The shadow is gone this high up (m), and the engines' light this high. */
export const SHADOW_UP = 130;
export const GLOW_UP = 45;

/** How dark the shadow is, and how strong the engines' light, `up` metres over the sand. */
export const shadowAt = (up: number) => Math.max(0, 1 - up / SHADOW_UP) ** 1.5;
export const glowAt = (up: number, boost: boolean) =>
  Math.max(0, 1 - up / GLOW_UP) ** 2 * (boost ? 0.85 : 0.4);

export class GroundLight {
  readonly group = new THREE.Group();
  private shadow = new LongShadow(12, 9, 2.4);
  private spill: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  constructor() {
    this.spill = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: { uK: { value: 0 } },
        vertexShader: `varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z -= 0.00005 * gl_Position.w; }`,
        fragmentShader: `varying vec2 vU; uniform float uK;
          void main(){ float a = max(0.0, 1.0 - length(vU)); gl_FragColor = vec4(vec3(1.0, 0.52, 0.18) * a * a * uK, 1.0); }`,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    // On the sand, so under every flame, puff and blast.
    this.shadow.mesh.renderOrder = -2;
    this.spill.renderOrder = -1;
    this.group.add(this.shadow.mesh, this.spill);
    this.group.visible = false;
  }

  /** `on` is false when there is no sand under you, or something else draws your shadow. */
  update(on: boolean, pos: Vec3, yaw: number, boost: boolean) {
    const floor = marsFloor(pos);
    const up = pos[1] - floor;
    this.group.visible = on && up < SHADOW_UP && deepMineFloor(pos[0], pos[2]) === null;
    if (!this.group.visible) return;
    this.shadow.dark = shadowAt(up);
    this.shadow.update(pos[0], pos[1], pos[2], yaw);
    const k = glowAt(up, boost);
    this.spill.visible = k > 0;
    this.spill.material.uniforms.uK.value = k;
    // Under the engines, a little behind you, and wider the higher you are.
    this.spill.position.set(pos[0] - Math.sin(yaw) * 5, floor + 0.12, pos[2] - Math.cos(yaw) * 5);
    this.spill.scale.setScalar(11 + up * 0.7);
  }
}
