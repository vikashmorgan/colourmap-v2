/**
 * Dalí out on the dunes (docs/specs/drive-dali.md), drawn: him, his anteater on its red lead
 * or grown great under him, and the door and the eggs he paints. The rules are lib/art/dali-stroll.ts
 * and lib/art/dali-eggs.ts.
 */

import * as THREE from 'three';
import { type Tracks, Trail } from '@/components/ride/tracks';
import { inAir } from '@/components/space/mars-air';
import { type Eggs, eggLineAt } from '@/lib/art/dali-eggs';
import {
  CYCLE,
  DOOR,
  doorOf,
  GREAT,
  SCALE,
  type Stroll,
  strokeAt,
  TIME,
  upOf,
  workOf,
} from '@/lib/art/dali-stroll';
import type { Land, Vec2 } from '@/lib/art/lizard-ride';
import { eggWide } from '@/lib/art/mars-eggs';
import { buildAnteater, PET_CYCLE } from './anteater';
import { buildDali } from './dali';
import { buildDoor } from './door';
import { buildEggs } from './eggs';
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

/** On his great pet: how far before its middle he sits and how high its back is there, before the
 * scale, and the height of his own seat (m). */
const SADDLE = { z: 0.27, y: 0.735, hip: 0.93 };

interface Sword {
  hand: THREE.Vector3;
  tip: THREE.Vector3;
}

export interface StrollView {
  group: THREE.Group;
  update(t: number, s: Stroll, eggs: Eggs, land: Land, you: Vec2): void;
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
  const him = new THREE.Group();
  him.add(dali.group, pet.group, rope, door.group);
  him.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = true;
    const m = o.material as THREE.Material;
    if (m instanceof THREE.MeshStandardMaterial && !m.userData.air) inAir(m, { ownSand: true });
  });
  const eggs = buildEggs(env);
  group.add(him, eggs.group);
  const at = V(0, 0, 0);
  // His shoes, the point of his sword beside them, and the pet's knuckles.
  const steps = new Trail(tracks, 'boot', CYCLE / 2, 0.1 * SCALE);
  const points = new Trail(tracks, 'dot', CYCLE);
  const paws = new Trail(tracks, 'dot', (PET_CYCLE * SCALE) / 2, 0.1 * SCALE);
  const great = PET_CYCLE * SCALE * GREAT.size;
  const prints = new Trail(tracks, 'paw', great / 2, 0.1 * SCALE * GREAT.size);

  // The paint that runs from the point of his sword to what he draws.
  const thread = new Hose(40, 5, (u) => 0.045 * (0.7 + 0.5 * Math.sin(u * 23) ** 2));
  const wet = new THREE.MeshStandardMaterial({
    color: '#f0a020',
    emissive: '#ff8a10',
    emissiveIntensity: 0.8,
    metalness: 0.5,
    roughness: 0.25,
    envMap: env,
  });
  inAir(wet, { ownSand: true });
  const flow = new THREE.Mesh(thread.geo, wet);
  flow.frustumCulled = false;
  him.add(flow);
  const goal = V(0, 0, 0);

  let posed = -1;
  /** How high the sand is under what he draws. */
  let sandAt: Land['floor'] = () => 0;

  /** The sword from where he holds it toward a place in the world; `k` is how far his arm goes out. */
  const toward = (world: THREE.Vector3, k: number): Sword => {
    const to = dali.group.worldToLocal(world);
    const from = V(-0.2, 1.5, 0.12);
    const way = to.sub(from).normalize();
    const hand = from.addScaledVector(way, 0.3 + 0.2 * k);
    return { hand, tip: hand.clone().addScaledVector(way, SWORD) };
  };
  /** Held up like a lance, as he rides. */
  const salute = (t: number): Sword => {
    const hand = V(-0.36, 1.28, 0.36);
    const way = V(-0.24 + 0.05 * Math.sin(t * 0.9), 1, 0.3 + 0.05 * Math.sin(t * 1.3)).normalize();
    return { hand, tip: hand.clone().addScaledVector(way, SWORD) };
  };
  const between = (a: Sword, b: Sword, k: number): Sword => {
    const hand = a.hand.clone().lerp(b.hand, k);
    const way = a.tip.clone().sub(a.hand).lerp(b.tip.clone().sub(b.hand), k).normalize();
    return { hand, tip: hand.clone().addScaledVector(way, SWORD) };
  };

  /** The sword points at what he is drawing, and drops back to his side when it is done; and it taps
   * his pet, twice, to make it grow. */
  const pointing = (t: number, s: Stroll): Sword | undefined => {
    if (s.mode === 'paint') {
      const [x, y] = strokeAt(doorOf(s).drawn);
      door.group.localToWorld(at.set(x * DOOR.half, y * DOOR.tall, 0));
      // Up off the sand first, and down again at the end.
      const k = smooth(0, 0.12, doorOf(s).drawn) * (1 - 0.6 * smooth(0.95, 1, doorOf(s).drawn));
      return toward(at, k);
    }
    const w = s.work;
    if (w && (s.mode === 'egg' ? s.since > TIME.turn : true)) {
      const { drawn, real } = workOf(w);
      // Round its outline first; then to and fro up the egg, filling it.
      const rung = -Math.cos(Math.PI * Math.min(0.96, real)) * 0.95;
      const [x, y] =
        drawn < 1 ? eggLineAt(drawn) : [Math.sin(real * 26) * eggWide(rung) * 0.8, rung];
      const [px, pz] = [Math.cos(w.yaw) * x * w.half, -Math.sin(w.yaw) * x * w.half];
      at.set(w.pos[0] + px, sandAt(...w.pos) + w.high + y * w.half, w.pos[1] + pz);
      goal.copy(at);
      const k = smooth(0, 0.4, w.since);
      const aim = toward(at, k);
      if (s.mode !== 'ride') return aim;
      return between(salute(t), aim, k * (1 - smooth(0.5, 1, real)));
    }
    if (s.mode === 'tap') {
      const lift = 0.42 * Math.abs(Math.cos((s.since / TIME.tap) * Math.PI * 2));
      const hand = V(0.12, 1.36 + lift * 0.4, 0.42);
      const way = V(0.88, -0.62 + lift, -0.3).normalize();
      return { hand, tip: hand.clone().addScaledVector(way, SWORD) };
    }
    return upOf(s) > 0.3 ? salute(t) : undefined;
  };
  return {
    group,
    update(t, s, all, land, you) {
      sandAt = land.floor;
      eggs.update(t, all, s.work, land.floor);
      const far = Math.hypot(you[0] - s.pos[0], you[1] - s.pos[1]);
      him.visible = far < SEEN;
      if (!him.visible) return;
      if (far > PRINTS && t >= posed && t < posed + REST) return;
      posed = t;
      if (fine) pet.thin(0.12 + 0.88 * smooth(70, 22, far));
      const [sin, cos] = [Math.sin(s.yaw), Math.cos(s.yaw)];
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

      // His pet grows where it stands and comes under him as he goes up.
      const up = upOf(s);
      const big = SCALE * s.size;
      const [left, ahead] = [0, 1].map(
        (i) => (HEEL.paint[i] + (HEEL.walk[i] - HEEL.paint[i]) * s.walk) * SCALE * (1 - up),
      );
      const p: Vec2 = [s.pos[0] + cos * left + sin * ahead, s.pos[1] - sin * left + cos * ahead];
      const [fore, hind] = [0.32, -0.32].map((d) =>
        land.floor(p[0] + sin * d * big, p[1] + cos * d * big),
      );
      const slope = Math.atan2(fore - hind, 0.64 * big);
      pet.group.position.set(p[0], (fore + hind) / 2 - 0.011 * big, p[1]);
      pet.group.rotation.set(-slope, s.yaw, 0, 'YXZ');
      pet.group.scale.setScalar(big);
      const paces = s.far / (PET_CYCLE * big);
      pet.update(t, paces, s.walk);
      const sway = up * s.walk * Math.sin(paces * Math.PI * 2);
      const seat = V(0, SADDLE.y, SADDLE.z).applyEuler(pet.group.rotation).multiplyScalar(big);
      seat.add(pet.group.position);
      seat.y -= SADDLE.hip * SCALE;
      const stood = V(s.pos[0], land.floor(...s.pos), s.pos[1]);
      // Up in a leap, over the saddle and down into it.
      stood.lerp(seat, up).y += 1.6 * Math.sin(Math.PI * up);
      dali.group.position.copy(stood);
      dali.group.rotation.set(-slope * up, s.yaw, 0.03 * sway, 'YXZ');
      const near = far < PRINTS;
      const walks = near && s.mode === 'walk';
      steps.go(...s.pos, walks);
      points.go(s.pos[0] - cos * 0.34 * SCALE, s.pos[1] + sin * 0.34 * SCALE, walks);
      paws.go(...p, walks);
      prints.go(...p, near && s.mode === 'ride');
      group.updateMatrixWorld(true);

      // He looks round at you once the door is open, and at his work before that.
      const facing = Math.atan2(you[0] - s.pos[0], you[1] - s.pos[1]) - s.yaw;
      const turned = Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(facing), Math.cos(facing))));
      const look: P3 = [s.mode === 'open' ? turned * open : 0.18 * Math.sin(t * 1.1), -0.03, 0];
      if (s.work) {
        const { pos, high } = s.work;
        const aside = Math.atan2(pos[0] - s.pos[0], pos[1] - s.pos[1]) - s.yaw;
        const flat = Math.hypot(pos[0] - s.pos[0], pos[1] - s.pos[1]);
        const eager = smooth(0, 0.6, s.work.since);
        look[0] =
          eager * Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(aside), Math.cos(aside))));
        look[1] = -eager * Math.min(0.5, Math.atan2(Math.max(0, high - 5), flat));
      }
      const sword = pointing(t, s);
      dali.update(t, {
        phase: s.far / CYCLE,
        walk: s.walk,
        sword: sword && { hand: sword.hand.toArray(), tip: sword.tip.toArray() },
        look,
        blink: t % 3.7 < 0.13 ? 1 : 0,
        apart: 1.2 * (1 - s.walk),
        up,
      });
      flow.visible = !!s.work && s.work.since > 0.1 && workOf(s.work).real < 0.98;
      if (flow.visible && s.work && sword) {
        const from = dali.group.localToWorld(sword.tip.clone());
        const to = from.clone().lerp(goal, smooth(0.1, 0.5, s.work.since));
        const high = 0.1 * from.distanceTo(to);
        const way = (k: number) =>
          from
            .clone()
            .lerp(to, k)
            .add(V(0, high * Math.sin(Math.PI * k) + 0.12 * high * Math.sin(k * 11 - t * 7), 0));
        thread.lay([0, 0.2, 0.4, 0.6, 0.8, 1].map(way), V(0, 0, 1));
      }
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
      eggs.dispose();
      dali.dispose();
      pet.dispose();
      door.dispose();
      letGo(group);
    },
  };
}
