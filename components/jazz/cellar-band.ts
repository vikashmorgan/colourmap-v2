/**
 * The three musicians on the cellar's stage (docs/specs/drive-jazz-bars.md): they play the notes you
 * hear. What of them never moves against the rest is drawn in one go, or their screws and springs
 * would cost more than the whole room.
 */

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { type Musician, musician, type Player } from '@/components/band/players';
import { later } from '@/components/space/slices';
import { bandAt } from '@/lib/art/cellar-band';
import { STAGE } from '@/lib/art/jazz-cellar';

/** Where each stands: x, z and which way he looks. */
const SPOTS: Record<Musician, [number, number, number]> = {
  solace: [0.35, -8.05, 0.15],
  delta: [-0.95, -8.75, 0.1],
  afro: [1.75, -8.7, -0.35],
};
/** They are drawn at 4.2 m. */
const SCALE = 0.43;
/** Moments of the tune in which everything that can move has moved. */
const TRIES = [0.1, 1, 4.3, 30, 35, 45.3, 47.1, 47.9];

/** Lays meshes together that never move against each other. Whatever moves, or changes, stays as it is. */
export function lessPieces(root: THREE.Object3D, move: (nr: number) => void, tries: number) {
  const seen = new Map<THREE.Object3D, string>();
  const moving = new Set<THREE.Object3D>();
  const state = (o: THREE.Object3D) => {
    o.updateMatrix();
    const at = o.matrix.elements.map((v) => v.toFixed(5)).join();
    return `${at} ${o.visible} ${o instanceof THREE.Mesh ? o.geometry.uuid : ''}`;
  };
  for (let i = 0; i < tries; i++) {
    move(i);
    root.traverse((o) => {
      const now = state(o);
      // What moves only now and then, or has to stay on its own, says so itself.
      if ((i && seen.get(o) !== now) || o.userData.moves) moving.add(o);
      seen.set(o, now);
    });
  }
  moving.add(root);
  root.updateMatrixWorld(true);
  const lots = new Map<string, { on: THREE.Object3D; from: THREE.Mesh[] }>();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o instanceof THREE.SkinnedMesh) return;
    if (o instanceof THREE.InstancedMesh || Array.isArray(o.material)) return;
    if (moving.has(o) || !o.visible || o.children.length) return;
    let on = o.parent as THREE.Object3D;
    while (!moving.has(on)) on = on.parent as THREE.Object3D;
    const kind = Object.keys(o.geometry.attributes).sort().join();
    const key = [on.uuid, o.material.uuid, kind, o.renderOrder, o.castShadow].join(' ');
    const lot = lots.get(key) ?? { on, from: [] };
    lot.from.push(o);
    lots.set(key, lot);
  });
  for (const { on, from } of lots.values()) {
    if (from.length < 2) continue;
    const back = on.matrixWorld.clone().invert();
    const parts = from.map((m) => {
      const g = m.geometry.index ? m.geometry.clone() : mergeVertices(m.geometry);
      return g.applyMatrix4(back.clone().multiply(m.matrixWorld)) as THREE.BufferGeometry;
    });
    const whole = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    // Parts that do not fit together stay on their own.
    if (!whole) continue;
    const one = new THREE.Mesh(whole, from[0].material);
    one.castShadow = from[0].castShadow;
    one.receiveShadow = from[0].receiveShadow;
    one.renderOrder = from[0].renderOrder;
    for (const m of from) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    on.add(one);
  }
}

export class CellarBand {
  /** In the room as it is drawn, like the stage. */
  readonly group = new THREE.Group();
  private men: Player[] = [];

  constructor(env: THREE.Texture | null, fine: number) {
    for (const who of Object.keys(SPOTS) as Musician[])
      later(() => {
        const man = musician(who, env, fine);
        lessPieces(man.group, (i) => man.play(bandAt(TRIES[i])[who]), TRIES.length);
        // The man with the steel guitar sits on a crate.
        if (who === 'delta') {
          const wood = { color: '#4a2614', roughness: 0.6, envMap: env };
          const crate = new THREE.Mesh(
            new THREE.BoxGeometry(1.3, 1, 1),
            new THREE.MeshStandardMaterial(wood),
          );
          crate.position.set(0, 0.5, -0.35);
          crate.castShadow = crate.receiveShadow = true;
          man.group.add(crate);
        }
        const [x, z, yaw] = SPOTS[who];
        man.group.position.set(x, STAGE.y, z);
        man.group.rotation.y = yaw;
        man.group.scale.setScalar(SCALE);
        this.group.add(man.group);
        this.men.push(man);
      });
  }

  /** `t` seconds into the tune. */
  update(t: number) {
    const all = bandAt(t);
    for (const m of this.men) m.play(all[m.who]);
  }
}
