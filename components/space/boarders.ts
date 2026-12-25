/**
 * The aliens of the mounds leaping at your ship, crawling over its hull and gnawing at it
 * (lib/art/boarders.ts, docs/specs/drive-mounds.md). They stand on the real hull of whichever ship
 * you fly: its height under each is found once, as it sets out across it.
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import { type AlienView, buildAlien } from '@/components/mound/alien';
import {
  BITE_EVERY,
  type Boarder,
  type Boarding,
  CRAWL_TIME,
  LEAP_TIME,
  MOST,
  THROWN_TIME,
} from '@/lib/art/boarders';

/** Their size on the ship, against their size in the mounds. */
const SIZE = 0.72;
const PATH = 5;

interface Slot {
  view: AlienView;
  group: THREE.Group;
  glow: THREE.Sprite;
  id: number;
  /** The walk it was measured for, and its way across the hull (the ship's own metres). */
  walk: string;
  path: { at: THREE.Vector3; up: THREE.Vector3 }[];
}

const down = new THREE.Vector3(0, -1, 0);
const ray = new THREE.Raycaster();

/** The top of a ship at a spot across and along it, drawn in toward the middle until there is hull. */
export function hullAt(ship: THREE.Object3D, x: number, z: number) {
  const solid: THREE.Mesh[] = [];
  ship.traverseVisible((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m.transparent) solid.push(o);
  });
  for (let k = 1; k > 0.1; k *= 0.75) {
    const over = (far: number) => {
      const from = ship.localToWorld(new THREE.Vector3(x * far, 12, z * far));
      ray.set(from, down.clone().transformDirection(ship.matrixWorld));
      return ray.intersectObjects(solid, false)[0];
    };
    // Hull a little further out too, so its feet are not over the edge.
    const hit = over(k * 1.2) && over(k);
    if (!hit) continue;
    const up = hit.face
      ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
      : new THREE.Vector3(0, 1, 0);
    up.transformDirection(ship.matrixWorld.clone().invert());
    if (up.y < 0) up.negate();
    // Leaning with the hull, but never lying on its side.
    return {
      at: ship.worldToLocal(hit.point.clone()),
      up: up.lerp(new THREE.Vector3(0, 1, 0), 0.5).normalize(),
    };
  }
  return { at: new THREE.Vector3(0, 1, 0), up: new THREE.Vector3(0, 1, 0) };
}

export interface BoardersView {
  group: THREE.Group;
  update(s: Boarding | null, ship: THREE.Object3D | null, t: number, dt: number): void;
  /** Where one is now, for the sparks of its bite. */
  where(id: number): THREE.Vector3 | null;
  dispose(): void;
}

export function boardersView(env: THREE.Texture | null): BoardersView {
  const group = new THREE.Group();
  const slots: Slot[] = [];
  const slot = (kind: Boarder['kind'], look: number): Slot => {
    const view = buildAlien(kind, env, look);
    const holder = new THREE.Group();
    const glow = glowSprite('#ffa24a', 6, 0.7);
    holder.add(view.group, glow);
    holder.visible = false;
    group.add(holder);
    return { view, group: holder, glow, id: -1, walk: '', path: [] };
  };
  for (let i = 0; i < MOST; i++) slots.push(slot('mason', i * 1.7));
  slots.push(slot('warden', 9));

  const up = new THREE.Vector3();
  const to = new THREE.Vector3();
  const from = new THREE.Vector3();
  const face = new THREE.Quaternion();
  const lean = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);

  /** Its feet on the way from where it landed to its part, `u` of the way. */
  const walkTo = (s: Slot, u: number) => {
    const k = Math.min(PATH - 1e-4, Math.max(0, u * PATH));
    const [a, b] = [s.path[Math.floor(k)], s.path[Math.floor(k) + 1]];
    to.lerpVectors(a.at, b.at, k % 1);
    up.lerpVectors(a.up, b.up, k % 1).normalize();
  };

  const draw = (s: Slot, a: Boarder, ship: THREE.Object3D, t: number, dt: number) => {
    const walk = `${a.start}>${a.at}`;
    if (s.walk !== walk && a.phase !== 'thrown') {
      s.walk = walk;
      s.path = Array.from({ length: PATH + 1 }, (_, i) => {
        const u = i / PATH;
        return hullAt(
          ship,
          a.start[0] + (a.at[0] - a.start[0]) * u,
          a.start[1] + (a.at[1] - a.start[1]) * u,
        );
      });
    }
    const g = s.group;
    g.visible = a.t >= 0;
    const glow = s.glow.material as THREE.SpriteMaterial;
    glow.opacity = a.phase === 'leap' ? 0.55 : 0.16;
    if (a.phase === 'thrown') {
      // Let go: tumbling off behind you, legs folded, gone small.
      g.position.addScaledVector(from.set(...a.vel), dt);
      g.rotateX(dt * 9);
      g.rotateZ(dt * 5);
      g.scale.setScalar(SIZE * Math.max(0.01, 1 - (a.t / THROWN_TIME) ** 4));
      s.view.cling(t * 2, 0.3, 0, 0.8);
      return;
    }
    g.scale.setScalar(SIZE);
    if (a.phase === 'leap') {
      walkTo(s, 0);
      ship.localToWorld(to);
      const u = Math.min(1, Math.max(0, a.t) / LEAP_TIME);
      g.position.lerpVectors(from.set(...a.from), to, u);
      g.position.y += Math.sin(u * Math.PI) * 7;
      // Belly to the ship, legs opening as it comes down.
      face.setFromRotationMatrix(new THREE.Matrix4().lookAt(to, from, Y));
      g.quaternion.copy(face).slerp(ship.quaternion, u ** 3);
      s.view.cling(t, 0.9, 1, 0.75 * (1 - u));
      return;
    }
    const u = a.phase === 'crawl' ? a.t / CRAWL_TIME : 1;
    walkTo(s, u);
    const yaw = Math.atan2(a.at[0] - a.start[0], a.at[1] - a.start[1]);
    lean.setFromUnitVectors(Y, up).multiply(face.setFromAxisAngle(Y, yaw));
    g.position.copy(to);
    ship.localToWorld(g.position);
    // Hanging on while you spin: pressed flat to the hull.
    g.quaternion.copy(ship.quaternion).multiply(lean);
    const bite = a.phase === 'gnaw' ? Math.max(0, 1 - Math.abs(a.bite / BITE_EVERY - 0.12) * 4) : 0;
    const rear = a.phase === 'gnaw' ? Math.max(0, Math.sin((a.bite / BITE_EVERY) * Math.PI)) : 0;
    s.view.cling(t, rear * 0.8, bite, 0);
  };

  return {
    group,
    update(s, ship, t, dt) {
      group.visible = !!s && !!ship;
      if (!s || !ship) return;
      if (s.list.length) ship.updateMatrixWorld(true);
      for (const sl of slots)
        if (!s.list.some((a) => a.id === sl.id)) {
          sl.id = -1;
          sl.walk = '';
          sl.group.visible = false;
        }
      for (const a of s.list) {
        let sl = slots.find((x) => x.id === a.id);
        if (!sl) {
          sl = slots.find((x) => x.id < 0 && x.view.kind === a.kind);
          if (!sl) continue;
          sl.id = a.id;
        }
        draw(sl, a, ship, t, dt);
      }
    },
    where: (id) => slots.find((s) => s.id === id)?.group.position ?? null,
    dispose() {
      for (const s of slots) s.view.dispose();
    },
  };
}
