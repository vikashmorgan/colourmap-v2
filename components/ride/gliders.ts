/**
 * The bodies of what flies over Mars in free roam (docs/specs/drive-free-roam.md): the golden
 * megalodon and the seahorse with you on their backs, and your own ship.
 */

import * as THREE from 'three';
import { gunsOf } from '@/components/mothership/hand-guns';
import { saddle } from '@/components/mothership/rebel-cape';
import { buildYou } from '@/components/mothership/rebels';
import { yourBody } from '@/components/mothership/your-robot';
import { buildFighter } from '@/components/space/fighters';
import { inAir } from '@/components/space/mars-air';
import type { ShipParts } from '@/lib/art/drive-design';
import type { GliderId } from '@/lib/art/glide';
import type { MainCape } from '@/lib/art/main-cape';
import type { MainCharacter } from '@/lib/art/main-character';
import type { SpaceDesign } from '@/lib/art/space-design';
import { buildMegalodon } from './megalodon';
import { buildSeahorse, REIN, SEAT } from './seahorse';

/** Everything that flies in free roam: your ship goes by its own rules (roam-ship.ts). */
export type FlyerId = GliderId | 'ship';

export interface GliderPose {
  t: number;
  dt: number;
  /** 0 standing, 1 at its usual speed; and 0 to 1 how much of a dash it is in. */
  pace: number;
  dash: number;
  /** How hard it turns, -1 to 1, + to the left. */
  turn: number;
}

export interface GliderView {
  group: THREE.Group;
  /** Where the camera sits from it, and what it looks at: back, up, and ahead (m). */
  back: number;
  over: number;
  /** How far it leans over in a full turn (radians). */
  bank: number;
  /** How long and wide its shadow and its wake are (m). */
  size: number;
  update(p: GliderPose): void;
  dispose(): void;
}

export interface GliderKit {
  env: THREE.Texture | null;
  fine: boolean;
  who?: MainCharacter;
  cape?: MainCape;
  /** Your ship as you drew it. */
  design?: SpaceDesign;
  parts?: Partial<ShipParts>;
}

/** The rider's hips over the feet (m). */
const HIPS = 0.95 * 1.2;

function rider({ env, fine, who = 'lantern', cape }: GliderKit) {
  const you = buildYou(who, env, fine, cape);
  you.hold(gunsOf(who, env, fine).ray.group);
  return you;
}

function megalodon(kit: GliderKit): GliderView {
  const shark = buildMegalodon(kit.env, !kit.fine);
  const you = rider(kit);
  you.group.position.set(0, 0.17 - HIPS, 0);
  shark.seat.add(you.group);
  const grip = shark.grip.clone().sub(you.group.position);
  let beat = 0;
  return {
    group: shark.group,
    back: 24,
    over: 9.5,
    bank: 0.5,
    size: 6,
    update({ t, dt, pace, dash, turn }) {
      beat += dt * (0.6 + 0.8 * pace + 1.2 * dash);
      shark.update({
        t: beat,
        pace: 0.4 + 0.35 * Math.min(1, pace) + 0.25 * dash,
        bend: turn * 0.7,
        jaw: 0.12 + 0.05 * Math.sin(t * 0.9) + 0.75 * dash,
        bank: turn,
      });
      const lean = 0.12 + 0.12 * pace + 0.25 * dash;
      you.ride({ grip, yaw: turn * 0.5, tilt: 0, up: 0.1, kick: 0, lean, bank: -turn * 0.2 });
      you.flow(dt, saddle);
    },
    dispose() {
      shark.dispose();
      you.dispose();
    },
  };
}

function seahorse(kit: GliderKit): GliderView {
  const horse = buildSeahorse(kit.env, kit.fine);
  const you = rider(kit);
  you.group.position.set(SEAT.x, SEAT.y + 0.1 - HIPS, SEAT.z);
  horse.group.add(you.group);
  const grip = REIN.clone().sub(you.group.position);
  return {
    group: horse.group,
    back: 13,
    over: 4.2,
    bank: 0.4,
    size: 2.2,
    update({ t, dt, pace, dash, turn }) {
      horse.update(t, 0.7 + 0.5 * pace);
      const lean = 0.05 + 0.1 * pace + 0.2 * dash;
      you.ride({ grip, yaw: turn * 0.5, tilt: 0, up: 0.1, kick: 0, lean, bank: -turn * 0.15 });
      you.flow(dt, saddle);
    },
    dispose() {
      horse.dispose();
      you.dispose();
    },
  };
}

function ship({ env, fine, design, parts }: GliderKit): GliderView {
  const own = !design || design.ship === 'garage' ? 'manta' : design.ship;
  const v = buildFighter(own, env, own === 'manta' ? parts : undefined, 0, design, () =>
    yourBody(env, fine),
  );
  return {
    group: v.group,
    back: 17,
    over: 5,
    bank: 0.75,
    size: 4,
    update({ t, dt, pace, dash, turn }) {
      const speed = 0.25 + 0.45 * Math.min(1, pace) + 0.3 * dash;
      v.update(t, dt, speed, { turn: -turn, fight: 0, boost: dash > 0.5 });
    },
    dispose: v.dispose,
  };
}

const MAKE: Record<FlyerId, (kit: GliderKit) => GliderView> = { megalodon, seahorse, ship };

/** Built, in the Mars air with its gold rim, and with a shadow. */
export function buildGlider(id: FlyerId, kit: GliderKit): GliderView {
  const view = MAKE[id](kit);
  view.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material;
    if (!(m instanceof THREE.MeshStandardMaterial) || m.transparent) return;
    o.castShadow = true;
    o.receiveShadow = true;
    if (!m.userData.air) inAir(m, { ownSand: true });
  });
  return view;
}
