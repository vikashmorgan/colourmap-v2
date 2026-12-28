/** One of the party on five bones, moving (docs/specs/drive-jack-lake.md): PEOPLE by number, and after
 * them CYBORGS. */

import * as THREE from 'three';
import type { P3 } from '@/components/dali/solids';
import type { Deed } from '@/lib/art/jack-lake';
import { CYBORGS, cyborgShape } from './cyborgs';
import { CHEST, HIPS, NECK, PEOPLE, personShape, SIZE, WAIST } from './people';

export class Person {
  readonly group = new THREE.Group();
  private bones: THREE.Bone[];
  private seen = 0;

  constructor(
    private nr: number,
    private deed: Deed,
    skin: THREE.Material,
    fine: boolean,
  ) {
    const look = PEOPLE[nr];
    const side = look?.man ? 0.205 : 0.158;
    const at: P3[] = [
      [0, 0, 0],
      [0, WAIST, 0],
      [0, NECK, -0.01],
      [side, 1.405, -0.01],
      [-side, 1.405, -0.01],
    ];
    const bones = at.map(() => new THREE.Bone());
    const from = [HIPS, HIPS, CHEST, CHEST, CHEST];
    bones.forEach((b, i) => {
      if (!i) return;
      const p = at[from[i]];
      b.position.set(at[i][0] - p[0], at[i][1] - p[1], at[i][2] - p[2]);
      bones[from[i]].add(b);
    });
    this.bones = bones;
    const mesh = new THREE.SkinnedMesh(
      look ? personShape(look, deed, fine) : cyborgShape(CYBORGS[nr - PEOPLE.length], deed, fine),
      skin,
    );
    mesh.add(bones[0]);
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(bones));
    // Round every pose, dancing too: whoever is not in the picture is not drawn.
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.35);
    this.group.add(mesh);
    this.group.scale.setScalar(SIZE * (look?.man ? 1.04 : 0.97 + 0.02 * (nr % 3)));
  }

  /** The other way round, as in a mirror. */
  mirror() {
    this.group.scale.x *= -1;
  }

  update(t: number, look: number | null, dt: number) {
    const [hips, chest, head, left, right] = this.bones;
    const s = t + this.nr * 1.7;
    const turn =
      look === null
        ? 0.2 * Math.sin(s * 0.4)
        : Math.max(-1, Math.min(1, look)) * Math.sign(this.group.scale.x);
    this.seen += (turn - this.seen) * Math.min(1, dt * 2.5);
    if (this.deed === 'dance' || this.deed === 'cheer') {
      // On the beat, from foot to foot; the raised arm goes the other way.
      const b = t * 5.4 + (this.nr % 2) * Math.PI;
      const half = Math.sin(b / 2);
      hips.position.set(half * 0.035, 0, 0);
      hips.rotation.set(0, half * 0.24, -half * 0.05);
      chest.rotation.set(0.03 * Math.sin(b), -half * 0.34, half * 0.09);
      head.rotation.set(0.07 * Math.sin(b), this.seen * 0.5, -half * 0.06);
      left.rotation.set(0.14 * Math.sin(b), 0, -half * 0.26);
      if (this.deed === 'cheer') right.rotation.set(0.14 * Math.cos(b), 0, -half * 0.26 + 0.1);
      else right.rotation.set(-0.1 * Math.sin(b), half * 0.12, 0);
      return;
    }
    const breath = Math.sin(s * 1.5);
    hips.rotation.z = 0.012 * Math.sin(s * 0.5);
    chest.rotation.set(
      (this.deed === 'lean' ? -0.1 : 0) + 0.01 * breath,
      this.seen * 0.25,
      -0.02 * Math.sin(s * 0.5),
    );
    // Whoever talks nods, and tells it with one hand.
    const talks =
      this.deed === 'talk' || this.deed === 'laugh' ? Math.sin(s * 2.1) * Math.sin(s * 0.7) : 0;
    head.rotation.set(
      0.04 * Math.sin(s * 0.9) + 0.06 * talks,
      this.seen * 0.7,
      0.03 * Math.sin(s * 0.6),
    );
    left.rotation.set(0.22 * talks, 0, 0.12 * talks);
    if (this.gesture(s)) return;
    // Now and then a sip.
    const sip = THREE.MathUtils.smoothstep(Math.sin(s * 0.42), 0.86, 0.98);
    right.rotation.set(-0.95 * sip, 0.25 * sip, 0);
  }

  /** What only some of them do, slowly, now and then; false: nothing of the kind. */
  private gesture(s: number): boolean {
    const [, chest, head, left, right] = this.bones;
    const now = THREE.MathUtils.smoothstep(Math.sin(s * 0.45), 0.1, 0.8);
    if (this.deed === 'hair') {
      // Her head leans into the hand, and the elbow opens a little.
      head.rotation.z -= 0.1 + 0.08 * now;
      head.rotation.y += 0.12 * now;
      chest.rotation.z += 0.05;
      left.rotation.set(0, 0, -0.05 - 0.03 * now);
      right.rotation.set(0.1, 0, 0);
    } else if (this.deed === 'laugh') {
      // The head goes back, and the shoulders shake with it.
      const shake = now * Math.sin(s * 13) * 0.018;
      head.rotation.x -= 0.24 * now + shake;
      head.rotation.z += 0.09 * now;
      chest.rotation.x -= 0.06 * now - shake;
      right.rotation.set(0.12 * now, 0, 0);
    } else if (this.deed === 'turn') {
      // Over the shoulder: first the head, then the shoulders after it.
      head.rotation.y += 0.62 * now;
      head.rotation.z -= 0.08 * now;
      chest.rotation.y += 0.2 * THREE.MathUtils.smoothstep(Math.sin(s * 0.45 - 0.35), 0.1, 0.8);
    } else if (this.deed === 'toast') {
      right.rotation.set(-0.55 * now, 0.18 * now, -0.12 * now);
      head.rotation.z += 0.09 * now;
      head.rotation.x -= 0.05 * now;
    } else return false;
    return true;
  }

  dispose() {
    this.group.traverse((o) => {
      if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose();
    });
  }
}
