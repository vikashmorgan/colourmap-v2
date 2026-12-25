/**
 * The termites of the Lizard Rider game and the mounds they pour out of (docs/specs/drive-lizard.md):
 * the aliens of the Mound Hunt (components/mound/), out on the dunes.
 */

import * as THREE from 'three';
import { disposeAll } from '@/components/drive/delta-rig';
import { glowSprite } from '@/components/drive/vehicles';
import { buildAlien } from '@/components/mound/alien';
import { bakeEarth, outerEarth, sunOn } from '@/components/mound/earth';
import { skin } from '@/components/mound/nets';
import { type Act, fighter } from '@/lib/art/blade-duel';
import type { Foe } from '@/lib/art/lizard-ride';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { LEAP } from '@/lib/art/mound-hunt';
import { outside } from '@/lib/art/mound-shape';
import { SNAP_AT, SNAP_TIME } from '@/lib/art/space-crabs';

export interface FoeView {
  group: THREE.Group;
  kind: Foe['kind'];
  update(t: number, c: Foe, floor: (x: number, z: number) => number, dt: number): void;
  dispose(): void;
}

/** Bigger than in their tunnels, to stand up to a lizard. */
const SIZE = 1.45;
const ACTS: Record<Foe['state'], Act> = {
  drop: 'drop',
  run: 'free',
  snap: 'snap',
  back: 'back',
  leap: 'leap',
  pop: 'reel',
};

export function buildTermite(
  kind: 'mason' | 'warden',
  env: THREE.Texture | null,
  look: number,
): FoeView {
  const view = buildAlien(kind, env, look);
  // Its feet are planted in the arena's own flat metres; `lie` turns that floor to the slope here.
  const lie = new THREE.Group();
  const back = new THREE.Group();
  lie.scale.setScalar(SIZE);
  lie.add(back);
  back.add(view.group);
  view.group.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = o.name === 'shin';
  });
  const f = fighter(1, kind, [0, 0], 0);
  const was = new THREE.Vector2();
  const up = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);
  let id = -1;
  return {
    group: lie,
    kind,
    update(t, c, floor, dt) {
      const [x, z] = c.pos;
      const h = floor(x, z);
      if (c.id !== id) was.set(x, z);
      id = c.id;
      const go = dt > 0 ? 1 / dt : 0;
      f.vel = [((x - was.x) * go) / SIZE, ((z - was.y) * go) / SIZE];
      was.set(x, z);
      f.pos = [x / SIZE, z / SIZE];
      f.y = (c.y - h) / SIZE;
      f.yaw = c.yaw;
      f.hurt = c.state === 'pop' ? 1 : c.hurt;
      f.act = ACTS[c.state];
      f.t = c.state === 'leap' ? c.since * (LEAP.wind / 0.3) : c.since;
      f.struck = c.state === 'snap' && c.since > SNAP_TIME * SNAP_AT;
      view.update(t, f, dt);
      up.set(floor(x - 1, z) - floor(x + 1, z), 2, floor(x, z - 1) - floor(x, z + 1)).normalize();
      lie.quaternion.setFromUnitVectors(Y, up);
      lie.position.set(x, h, z);
      lie.scale.setScalar(SIZE * (c.state === 'pop' ? 1 + c.since : 1));
      back.position.set(-x / SIZE, 0, -z / SIZE);
    },
    dispose: () => view.dispose(),
  };
}

/** The great mound of the hunt, small, as it breaks out of a dune. */
const SMALL = 0.16;
let shape: THREE.BufferGeometry | null = null;
function moundShape(): THREE.BufferGeometry {
  if (shape) return shape;
  shape = skin(outside, [-46, -3, -92], [40, 68, -8], 2.4);
  bakeEarth(shape, outside, 1, sunOn(outside, [...MARS_LIGHT]));
  shape.computeBoundingBox();
  const mid = (shape.boundingBox as THREE.Box3).getCenter(new THREE.Vector3());
  shape.translate(-mid.x, 0, -mid.z);
  return shape;
}

export function buildNest(): FoeView {
  const group = new THREE.Group();
  const mound = new THREE.Mesh(moundShape().clone(), outerEarth());
  mound.scale.setScalar(SMALL);
  mound.castShadow = true;
  mound.receiveShadow = true;
  const glow = glowSprite('#ff9a3c', 7, 0.4);
  glow.position.y = 2.2;
  group.add(mound, glow);
  return {
    group,
    kind: 'nest',
    update(t, c) {
      // It shudders as it is hit, and swells and splits as it goes.
      const shake = c.hurt * 0.18 + (c.state === 'drop' ? 0.1 : 0);
      group.position.set(
        c.pos[0] + Math.sin(t * 61) * shake,
        c.y - 0.4,
        c.pos[1] + Math.cos(t * 53) * shake,
      );
      group.rotation.y = c.id * 1.7;
      group.scale.setScalar(c.state === 'pop' ? 1 + c.since * 0.8 : 1);
      const alive = c.brood?.length ? 1 : 0.35;
      glow.material.opacity = (0.28 + 0.1 * Math.sin(t * 3)) * alive + 0.5 * c.hurt;
    },
    dispose: () => disposeAll(group),
  };
}
