/**
 * Drive: the obstacles on the road, drawn (lib/art/drive-skill.ts; docs/specs/drive-game.md "Skill
 * and crashes"). Each is a dark glossy pylon with three hot bands round it and a glowing cap, all
 * one warm red, so anything that can blow you up reads the same at a glance. The bands breathe
 * slowly (the mellow rule: a pulse, never a blink). Instanced: one draw for the cores, one for the
 * light.
 */

import * as THREE from 'three';

import type { Obstacle } from '@/lib/art/drive-skill';
import { heightAt, pointAt, type Track } from '@/lib/art/track';

/** Most pylons drawn at once. */
const MAX = 96;
/** The danger colour, and how far past white it is pushed for the bloom. */
export const OBSTACLE_COLOUR = '#ff4632';
const GLOW = 2.4;
/** The bands: where up the pylon (share of its height), and how thick (m). */
const BANDS = [0.3, 0.58, 0.86] as const;
const BAND_H = 0.22;
/** One breath (s). */
const BREATH = 2.4;
/** The pylon's own dark gloss, the core's colour unless a world skins it. */
const CORE = 0x120a0c;

/** A world's skin for its obstacles: each core's colour (the bands stay the danger red). */
export type ObstacleSkin = (o: Obstacle) => THREE.ColorRepresentation;

export class ObstaclesView {
  group = new THREE.Group();
  private cores: THREE.InstancedMesh;
  private light: THREE.InstancedMesh;
  private lightMat: THREE.MeshBasicMaterial;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private p = new THREE.Vector3();
  private k = new THREE.Vector3();
  private c = new THREE.Color();

  constructor() {
    const core = new THREE.CylinderGeometry(0.82, 1, 1, 18, 1);
    core.translate(0, 0.5, 0);
    this.cores = new THREE.InstancedMesh(
      core,
      new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.28 }),
      MAX,
    );
    // The core's colour per pylon (white material × instance colour: the dark gloss by default).
    this.cores.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    // A band is a short ring a hair proud of the core; the cap is the same at the top.
    const band = new THREE.CylinderGeometry(1.04, 1.04, 1, 18, 1, true);
    band.translate(0, 0.5, 0);
    this.lightMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(OBSTACLE_COLOUR).multiplyScalar(GLOW),
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    this.light = new THREE.InstancedMesh(band, this.lightMat, MAX * (BANDS.length + 1));
    for (const mesh of [this.cores, this.light]) {
      mesh.count = 0;
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }

  /** Draws the obstacles in `list` on track `tr`, relative to the floating origin (ox, oy). */
  update(
    tr: Track | null,
    list: readonly Obstacle[],
    ox: number,
    oy: number,
    t: number,
    skin?: ObstacleSkin,
  ) {
    const n = tr ? Math.min(MAX, list.length) : 0;
    let lights = 0;
    for (let i = 0; i < n; i++) {
      const o = list[i];
      const tp = tr as Track;
      const at = pointAt(tp, o.s, o.u);
      const base = heightAt(tp, o.s, o.u);
      this.p.set(at.x - ox, base, -(at.y - oy));
      this.k.set(o.r, o.h, o.r);
      this.m.compose(this.p, this.q, this.k);
      this.cores.setMatrixAt(i, this.m);
      this.cores.setColorAt(i, this.c.set(skin ? skin(o) : CORE));
      for (const b of [...BANDS, 1]) {
        const tall = b === 1 ? 0.08 : BAND_H;
        this.p.set(at.x - ox, base + o.h * b - tall / 2, -(at.y - oy));
        this.k.set(b === 1 ? o.r * 0.84 : o.r, tall, b === 1 ? o.r * 0.84 : o.r);
        this.m.compose(this.p, this.q, this.k);
        this.light.setMatrixAt(lights++, this.m);
      }
    }
    this.cores.count = n;
    this.light.count = lights;
    this.cores.instanceMatrix.needsUpdate = true;
    if (this.cores.instanceColor) this.cores.instanceColor.needsUpdate = true;
    this.light.instanceMatrix.needsUpdate = true;
    const breath = 0.8 + 0.2 * Math.sin((t * Math.PI * 2) / BREATH);
    this.lightMat.color.set(OBSTACLE_COLOUR).multiplyScalar(GLOW * breath);
  }

  dispose() {
    for (const mesh of [this.cores, this.light]) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  }
}
