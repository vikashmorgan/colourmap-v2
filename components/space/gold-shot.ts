/**
 * The gold shot that brings you down in the story (docs/specs/drive-story.md): one thin straight line
 * of light from far off, there for a moment, gone before you can turn your head.
 */

import * as THREE from 'three';

/** How long it hangs in the sky (s). */
export const SHOT_TIME = 0.9;
/** Where it comes from, seen from you: down past the edge of the planet, from far out. */
const FROM = new THREE.Vector3(-1100, 900, 1100);
const UP = new THREE.Vector3(0, 1, 0);

export class GoldShot {
  readonly group = new THREE.Group();
  private age = SHOT_TIME;
  private core = beam('#fff0c8', 0.4);
  private glow = beam('#f2a83a', 1.5);

  constructor() {
    this.group.add(this.glow, this.core);
    this.group.visible = false;
  }

  fire(at: THREE.Vector3) {
    this.age = 0;
    const from = at.clone().add(FROM);
    const way = at.clone().sub(from);
    this.group.position.copy(from).add(at).multiplyScalar(0.5);
    this.group.quaternion.setFromUnitVectors(UP, way.clone().normalize());
    this.group.scale.set(1, way.length(), 1);
    this.update(0);
  }

  get on(): boolean {
    return this.age < SHOT_TIME;
  }

  update(dt: number) {
    this.age = Math.min(SHOT_TIME, this.age + dt);
    const k = 1 - this.age / SHOT_TIME;
    this.group.visible = this.on;
    this.core.material.opacity = k ** 0.7;
    this.glow.material.opacity = 0.5 * k ** 1.5;
    this.glow.scale.set(1 + 2 * (1 - k), 1, 1 + 2 * (1 - k));
  }
}

function beam(colour: string, r: number) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, 1, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(colour).multiplyScalar(2.2),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
  );
  m.frustumCulled = false;
  return m;
}
