/**
 * Dalí out on the dunes (docs/specs/drive-dali.md), drawn: him, his anteater on its red lead, and
 * the door he paints. The rules are lib/art/dali-stroll.ts.
 */

import * as THREE from 'three';
import { type Tracks, Trail } from '@/components/ride/tracks';
import { inAir } from '@/components/space/mars-air';
import { CYCLE, DOOR, doorOf, SCALE, type Stroll, strokeAt } from '@/lib/art/dali-stroll';
import type { Land, Vec2 } from '@/lib/art/lizard-ride';
import { buildAnteater, PET_CYCLE } from './anteater';
import { buildDali, type DaliPose } from './dali';
import { buildDoor } from './door';
import { Hose, letGo, type P3, smooth, V } from './solids';
import { SWORD } from './sword';

/** Farther off than this he is lost in the dust, and nothing of him is worked out (m). */
const SEEN = 420;
/** Nearer than this his steps are pressed into the sand (m). */
const PRINTS = 150;
/** Beyond that he is a few pixels tall, and is only worked out this often (s). */
const REST = 0.1;
/** Where the pet goes: to his left and ahead of him, walking and while he paints, before the scale (m). */
const HEEL: Record<'walk' | 'paint', Vec2> = { walk: [0.76, 2.0], paint: [1.2, -0.18] };

export interface StrollView {
  group: THREE.Group;
  update(t: number, s: Stroll, land: Land, you: Vec2): void;
  dispose(): void;
}

export function buildStroll(env: THREE.Texture | null, tracks: Tracks, fine = true): StrollView {
  const group = new THREE.Group();
  const dali = buildDali(env, fine);
  const pet = buildAnteater(env, { fine });
  const door = buildDoor(env);
  for (const g of [dali.group, pet.group, door.group]) g.scale.setScalar(SCALE);
  const lead = new Hose(fine ? 30 : 14, 6, () => 0.011 * SCALE);
  const red = new THREE.MeshStandardMaterial({ color: '#7a1409', roughness: 0.5 });
  const rope = new THREE.Mesh(lead.geo, red);
  group.add(dali.group, pet.group, rope, door.group);
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = true;
    const m = o.material as THREE.Material;
    if (m instanceof THREE.MeshStandardMaterial && !m.userData.air) inAir(m, { ownSand: true });
  });
  const at = V(0, 0, 0);
  // His shoes, the point of his sword beside them, and the pet's knuckles.
  const steps = new Trail(tracks, 'boot', CYCLE / 2, 0.1 * SCALE);
  const points = new Trail(tracks, 'dot', CYCLE);
  const paws = new Trail(tracks, 'dot', (PET_CYCLE * SCALE) / 2, 0.1 * SCALE);

  let posed = -1;

  /** The sword points at what he is drawing, and drops back to his side when it is done. */
  const pointing = (s: Stroll): DaliPose['sword'] => {
    if (s.mode !== 'paint') return undefined;
    const [x, y] = strokeAt(doorOf(s).drawn);
    door.group.localToWorld(at.set(x * DOOR.half, y * DOOR.tall, 0));
    const to = dali.group.worldToLocal(at);
    const from = V(-0.2, 1.5, 0.12);
    const way = to.clone().sub(from).normalize();
    // Up off the sand first, and down again at the end.
    const k = smooth(0, 0.12, doorOf(s).drawn) * (1 - 0.6 * smooth(0.95, 1, doorOf(s).drawn));
    const hand = from.addScaledVector(way, 0.3 + 0.2 * k);
    const tip = hand.clone().addScaledVector(way, SWORD);
    return { hand: hand.toArray(), tip: tip.toArray() };
  };

  return {
    group,
    update(t, s, land, you) {
      const far = Math.hypot(you[0] - s.pos[0], you[1] - s.pos[1]);
      group.visible = far < SEEN;
      if (!group.visible) return;
      if (far > PRINTS && t >= posed && t < posed + REST) return;
      posed = t;
      if (fine) pet.thin(0.12 + 0.88 * smooth(70, 22, far));
      const [sin, cos] = [Math.sin(s.yaw), Math.cos(s.yaw)];
      dali.group.position.set(s.pos[0], land.floor(...s.pos), s.pos[1]);
      dali.group.rotation.y = s.yaw;
      const { drawn, open } = doorOf(s);
      door.update(drawn, open);
      if (s.door) {
        const { pos, yaw } = s.door;
        door.group.position.set(
          pos[0],
          land.floor(...pos) + (DOOR.tall + DOOR.off) * SCALE,
          pos[1],
        );
        door.group.rotation.y = yaw;
      }

      const [left, ahead] = [0, 1].map(
        (i) => (HEEL.paint[i] + (HEEL.walk[i] - HEEL.paint[i]) * s.walk) * SCALE,
      );
      const p: Vec2 = [s.pos[0] + cos * left + sin * ahead, s.pos[1] - sin * left + cos * ahead];
      const [fore, hind] = [0.32, -0.32].map((d) =>
        land.floor(p[0] + sin * d * SCALE, p[1] + cos * d * SCALE),
      );
      pet.group.position.set(p[0], (fore + hind) / 2 - 0.011 * SCALE, p[1]);
      pet.group.rotation.set(-Math.atan2(fore - hind, 0.64 * SCALE), s.yaw, 0, 'YXZ');
      pet.update(t, s.far / (PET_CYCLE * SCALE), s.walk);
      const prints = far < PRINTS && s.mode === 'walk';
      steps.go(...s.pos, prints);
      points.go(s.pos[0] - cos * 0.34 * SCALE, s.pos[1] + sin * 0.34 * SCALE, prints);
      paws.go(...p, prints);
      group.updateMatrixWorld(true);

      // He looks round at you once the door is open, and at his work before that.
      const facing = Math.atan2(you[0] - s.pos[0], you[1] - s.pos[1]) - s.yaw;
      const turned = Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(facing), Math.cos(facing))));
      const look: P3 = [s.mode === 'open' ? turned * open : 0.18 * Math.sin(t * 1.1), -0.03, 0];
      dali.update(t, {
        phase: s.far / CYCLE,
        walk: s.walk,
        sword: pointing(s),
        look,
        blink: t % 3.7 < 0.13 ? 1 : 0,
        apart: 1.2 * (1 - s.walk),
      });
      const hand = dali.group.localToWorld(dali.hand.clone());
      const collar = pet.group.localToWorld(pet.collar.clone());
      const hang = (k: number, sag: number) =>
        hand
          .clone()
          .lerp(collar, k)
          .add(V(0, -sag * SCALE, 0));
      lead.lay(
        [
          hand.clone().add(V(0, -0.1 * SCALE, 0)),
          hand,
          hang(0.25, 0.16),
          hang(0.55, 0.22),
          hang(0.85, 0.09),
          collar,
        ],
        V(0, 1, 0),
      );
    },
    dispose() {
      dali.dispose();
      pet.dispose();
      door.dispose();
      letGo(group);
    },
  };
}
