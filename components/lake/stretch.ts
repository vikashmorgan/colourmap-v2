/**
 * The women who stretch round Jack in the morning (docs/specs/drive-jack-float.md): grown, sporty, in
 * leggings and tops, and women robots from the party (cyborgs.ts). They hold three poses, and breathe,
 * bend and sway in them, all on one slow count.
 */

import * as THREE from 'three';
import { CYBORGS, cyborgShape } from './cyborgs';
import { CHEST, HIPS, LOW, type Look, NECK, personShape, SIZE, WAIST } from './people';

export type Stretch = 'tree' | 'lunge' | 'bend';
export const SPORTY: Look[] = [
  {
    skin: '#8a5434',
    hair: 'bun',
    hairColour: '#140c08',
    top: 'crop',
    topColour: '#c08a2a',
    below: 'leggings',
    belowColour: '#1f4a3e',
  },
  {
    skin: '#c99670',
    hair: 'bob',
    hairColour: '#4a1c10',
    top: 'crop',
    topColour: '#e2d3b0',
    below: 'leggings',
    belowColour: '#7a2a20',
  },
  {
    skin: '#5e3520',
    hair: 'round',
    hairColour: '#0e0806',
    top: 'crop',
    topColour: '#2f8580',
    below: 'leggings',
    belowColour: '#22304a',
  },
];

export class Stretcher {
  readonly group = new THREE.Group();
  private bones: THREE.Bone[];

  /** `who`: SPORTY by number, and after them CYBORGS. */
  constructor(
    private who: number,
    readonly pose: Stretch,
    skin: THREE.Material,
    fine: boolean,
  ) {
    const at = [
      [0, 0, 0],
      [0, WAIST, 0],
      [0, NECK, -0.01],
      [0.158, 1.405, -0.01],
      [-0.158, 1.405, -0.01],
    ];
    const from = [HIPS, HIPS, CHEST, CHEST, CHEST];
    this.bones = at.map(() => new THREE.Bone());
    this.bones.forEach((b, i) => {
      if (!i) return;
      b.position.fromArray(at[i].map((v, k) => v - at[from[i]][k]));
      this.bones[from[i]].add(b);
    });
    const look = SPORTY[who];
    const mesh = new THREE.SkinnedMesh(
      look ? personShape(look, pose, fine) : cyborgShape(CYBORGS[who - SPORTY.length], pose, fine),
      skin,
    );
    mesh.add(this.bones[0]);
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(this.bones));
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.5);
    mesh.castShadow = mesh.receiveShadow = true;
    this.group.add(mesh);
    this.group.scale.setScalar(SIZE);
    this.update(0);
  }

  /** The other way round, as in a mirror. */
  mirror() {
    this.group.scale.x *= -1;
  }

  update(t: number) {
    const [hips, chest, head, left, right] = this.bones;
    const s = t + this.who * 0.35;
    // One long breath in and out for all of them.
    const breath = Math.sin(t * 0.9);
    const sway = Math.sin(s * 1.3) * 0.6 + Math.sin(s * 2.9) * 0.4;
    hips.position.y = -(LOW[this.pose] ?? 0);
    if (this.pose === 'tree') {
      hips.rotation.set(0, 0, 0.012 * sway);
      chest.rotation.set(-0.02 - 0.02 * breath, 0.05 * Math.sin(s * 0.4), -0.015 * sway);
      left.rotation.set(0.03 * breath, 0, -0.03 * breath);
      right.rotation.set(0.03 * breath, 0, 0.03 * breath);
      head.rotation.set(-0.06 * breath, 0.18 * Math.sin(s * 0.37), 0);
    } else if (this.pose === 'lunge') {
      hips.rotation.set(0, 0, 0);
      chest.rotation.set(0.01 * breath, 0.06 * Math.sin(s * 0.45), 0.02 * sway);
      left.rotation.set(0, 0, 0.05 * breath);
      right.rotation.set(0, 0, -0.05 * breath);
      // She looks out over her front hand.
      head.rotation.set(0, 1.1 + 0.1 * Math.sin(s * 0.5), 0);
    } else {
      const over = 0.36 + 0.13 * breath;
      hips.rotation.set(0, 0, 0);
      chest.rotation.set(0.02, 0, -over);
      left.rotation.set(0, 0, over * 0.55);
      right.rotation.set(0, 0, -0.16 - 0.12 * breath);
      head.rotation.set(0.02, 0.1 * Math.sin(s * 0.4), -0.12);
    }
  }

  dispose() {
    this.group.traverse((o) => {
      if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose();
    });
  }
}
