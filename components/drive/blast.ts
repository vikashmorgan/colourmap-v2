/**
 * Drive: what a crash looks like (docs/specs/drive-game.md, "Moves: the side push and the barrel
 * roll", the blast). Asked 2026-12-05: "hitting the walls at speed should cause explosions. Work
 * out how crashes, explosions and destruction feel and look."
 *
 * Four layers, in the order the eye reads them: a flash of light that lights the road and the
 * walls round it for a fifth of a second; a ring of heat that runs out along the ground; the
 * fireball (white-hot at its heart, orange, then the hull's own colour as the pieces fly); and the
 * dark smoke that rises after and lingers. The pieces carry on with a quarter of the speed the car
 * had, so a blast at speed streaks down the road instead of standing still.
 */

import * as THREE from 'three';

/** Anything that throws particles (the engine's Puffs). */
export interface Emitter {
  emit(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number,
  ): void;
}

/** The flash's brightness and reach, the heat ring's reach (m) and how long each lasts (s). */
export const BLAST = { FLASH: 900, REACH: 70, FLASH_T: 0.22, RING: 22, RING_T: 0.5 };

/** Throws a blast's particles: power 1 for your car, less for a racer's. */
export function blastParticles(
  fx: { hull: Emitter; fire: Emitter; sparks: Emitter; smoke: Emitter },
  x: number,
  y: number,
  z: number,
  carryX: number,
  carryY: number,
  power = 1,
  rand: () => number = Math.random,
) {
  const n = Math.round(260 * power);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const b = Math.acos(rand() * 2 - 1);
    const sp = (5 + rand() * 24) * (0.7 + 0.3 * power);
    const dx = Math.sin(b) * Math.cos(a) * sp;
    const dy = Math.sin(b) * Math.sin(a) * sp;
    const dz = Math.abs(Math.cos(b)) * sp;
    // The fireball: slower and bigger, close in; the hull's pieces and sparks fly furthest.
    if (i % 3 === 0)
      fx.fire.emit(
        x,
        y,
        z + 0.6,
        carryX + dx * 0.45,
        carryY + dy * 0.45,
        dz * 0.5 + 2,
        0.3 + rand() * 0.4,
        1.2 + rand() * 1.6,
      );
    else
      (i % 3 === 1 ? fx.hull : fx.sparks).emit(
        x,
        y,
        z + 0.8,
        carryX + dx,
        carryY + dy,
        dz,
        0.7 + rand() * 1.3,
        0.3 + rand() * 0.5,
      );
    if (i < 80 * power)
      fx.smoke.emit(
        x + dx * 0.05,
        y + dy * 0.05,
        z + 0.8,
        carryX * 0.5 + dx * 0.2,
        carryY * 0.5 + dy * 0.2,
        2 + dz * 0.25,
        2 + rand() * 1.6,
        3 + rand() * 4,
      );
  }
}

/** The flash of light and the ring of heat, one at a time (a new blast restarts them). */
export class BlastFlash {
  readonly group = new THREE.Group();
  private light = new THREE.PointLight(0xffa850, 0, BLAST.REACH, 1.6);
  private ring: THREE.Mesh;
  private mat: THREE.MeshBasicMaterial;
  private t0 = -99;
  private at = { x: 0, y: 0, z: 0 };
  private power = 1;

  constructor() {
    this.mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.2, 1.1, 0.4),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48), this.mat);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.visible = false;
    this.group.add(this.light, this.ring);
  }

  fire(x: number, y: number, z: number, t: number, power = 1) {
    this.t0 = t;
    this.at = { x, y, z };
    this.power = power;
  }

  update(t: number, ox: number, oy: number) {
    const a = t - this.t0;
    const { x, y, z } = this.at;
    const f = a >= 0 && a < BLAST.FLASH_T ? 1 - a / BLAST.FLASH_T : 0;
    this.light.intensity = BLAST.FLASH * this.power * f * f;
    this.light.position.set(x - ox, z + 2, -(y - oy));
    const r = a >= 0 && a < BLAST.RING_T ? a / BLAST.RING_T : -1;
    this.ring.visible = r >= 0;
    if (r >= 0) {
      const size = 1 + BLAST.RING * this.power * (1 - (1 - r) * (1 - r));
      this.ring.scale.set(size, size, size);
      this.ring.position.set(x - ox, z + 0.15, -(y - oy));
      this.mat.opacity = 0.75 * (1 - r);
    }
  }

  dispose() {
    this.ring.geometry.dispose();
    this.mat.dispose();
  }
}
