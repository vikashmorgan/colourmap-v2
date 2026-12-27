/**
 * The praying robots out in the Rebel town (docs/specs/drive-towns.md, "The monks"; lib/art/monks.ts
 * says where). They never look up at you. The nearest are drawn in full; the others, and all of them
 * from farther off, are one still shape each (statue.ts).
 */

import * as THREE from 'three';
import { buildMonk, type MonkView } from '@/components/mothership/monk';
import { inAir } from '@/components/space/mars-air';
import { inPlace, MONK_GIRTH, MONKS, PRAYER_PLACES } from '@/lib/art/monks';
import type { TownMap } from '@/lib/art/town-walk';
import { statue } from './statue';

/** How near somebody is drawn in full (m), how many at once, and how fine the far ones are (m). */
const AS = {
  phone: { near: 16, most: 2, cell: 0.05 },
  most: { near: 34, most: 3, cell: 0.036 },
};
/** The plate they sit on (components/space/prayer-lights.ts). */
const PLATE = 0.1;
/** Nobody sits between you and the camera (m). */
const CLOSE = 2.4;

export class MonksOut {
  readonly near: MonkView[] = [];
  readonly far: THREE.Mesh[] = [];
  private as: (typeof AS)['most'];

  constructor(
    private ground: (x: number, z: number) => number,
    private size: number,
    phone: boolean,
  ) {
    this.as = phone ? AS.phone : AS.most;
  }

  static get count() {
    return MONKS.length;
  }

  /** You walk round them, not through. */
  static stand(map: TownMap) {
    for (const { x, z } of MONKS) map.stand(x, z, MONK_GIRTH);
  }

  build(
    i: number,
    env: THREE.Texture | null,
    dressed: (v: MonkView, size: number) => MonkView,
    to: THREE.Object3D,
  ) {
    const { x, z, yaw, how, robe } = MONKS[i];
    // The light way on every screen, as for everybody in town.
    const v = dressed(buildMonk(env, { how, robe, seed: i * 3 + 1 }, false), this.size);
    v.group.visible = false;
    const far = new THREE.Mesh(
      statue(v.group, this.as.cell),
      inAir(
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.7,
          side: THREE.DoubleSide,
        }),
        {
          ownSand: true,
        },
      ),
    );
    far.scale.setScalar(this.size);
    far.castShadow = true;
    for (const o of [v.group, far]) {
      o.position.set(x, this.ground(x, z) + PLATE, z);
      o.rotation.y = yaw;
    }
    this.near[i] = v;
    this.far[i] = far;
    to.add(v.group, far);
  }

  draw(t: number, you: readonly [number, number], camera: THREE.Vector3) {
    const off = MONKS.map(({ x, z }) => Math.hypot(x - you[0], z - you[1]));
    const full = off
      .map((_, i) => i)
      .filter((i) => off[i] < this.as.near)
      .sort((a, b) => off[a] - off[b])
      .slice(0, this.as.most);
    this.near.forEach((v, i) => {
      const { x, z } = MONKS[i];
      const hidden = Math.hypot(x - camera.x, z - camera.z) < CLOSE;
      const near = full.includes(i);
      v.group.visible = near && !hidden;
      this.far[i].visible = !near && !hidden;
      if (v.group.visible) v.update(t, i * 5.3);
    });
  }

  dispose() {
    for (const v of this.near) v?.dispose();
  }
}

/** How far off the nearest place is, and where its candles light those in it from: before them. */
export function candlelight([x, z]: readonly [number, number]) {
  const off = PRAYER_PLACES.map((p) => Math.hypot(p.x - x, p.z - z));
  const far = Math.min(...off);
  const [a, b] = inPlace(PRAYER_PLACES[off.indexOf(far)], [1.2, 4]);
  return { far, at: [a, 3.4, b] as const };
}
