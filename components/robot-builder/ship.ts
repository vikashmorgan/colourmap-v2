/**
 * Your ship over your robot while you design them together (docs/specs/drive-robot-builder.md, "With
 * your ship"), and the pictures of its parts for the shelves. The ship is the one of the space game.
 */

import * as THREE from 'three';
import { hullMaterial } from '@/components/drive/vehicles';
import { buildFighter } from '@/components/space/fighters';
import type { Driver } from '@/components/space/open-cockpit';
import { shipHull, weather } from '@/components/space/ship-paint';
import type { ShipParts } from '@/lib/art/drive-design';
import type { SavedRobot, SavedShip } from '@/lib/art/favourites';
import { DEFAULT_BUILD } from '@/lib/art/robot-build';
import type { SpaceDesign } from '@/lib/art/space-design';
import { DEFAULT_SHIP_LOOK, type ShipLook } from '@/lib/art/space-paint';
import { bodyOf } from './body';
import { headOf, type Subject } from './portrait';

/** How wide it hangs there, from tip to tip (m): the real one is as wide as eight robots. */
export const SPAN = 4.2;
/** Tipped to you, so you see its wings and not only its edge (radians). */
const TIP = 0.42;

export interface Moored {
  group: THREE.Group;
  /** Second `t`; `turn` is which way it faces (radians). */
  update(t: number, turn: number): void;
  dispose(): void;
}

const fighter = (
  d: Pick<SpaceDesign, 'ship'> & ShipLook,
  env: THREE.Texture | null,
  parts?: ShipParts,
  driver?: Driver,
) =>
  buildFighter(
    d.ship === 'garage' ? 'manta' : d.ship,
    env,
    d.ship === 'garage' ? parts : undefined,
    0,
    d,
    driver,
  );

/** Your ship, hanging still with its fire low. `toYou` is the camera's left-to-right. */
export function moorShip(
  design: SpaceDesign,
  env: THREE.Texture | null,
  parts?: ShipParts,
): Moored {
  const view = fighter(design, env, parts);
  view.group.scale.setScalar(SPAN / 2 / view.half);
  // Turned on its own height first, then tipped to you, whichever way it faces.
  const group = new THREE.Group();
  group.name = 'your ship';
  group.add(view.group);
  let last = 0;
  return {
    group,
    update(t, turn) {
      const dt = THREE.MathUtils.clamp(t - last, 0, 0.1);
      last = t;
      view.group.rotation.y = turn;
      group.rotation.x = TIP + 0.02 * Math.sin(t * 0.9);
      group.position.y = 0.04 * Math.sin(t * 1.3);
      view.update(t, dt, 0.15);
    },
    dispose: view.dispose,
  };
}

/** A ship one metre from its middle to a wing tip, tipped so that you see its wings. */
function seen(
  ship: SavedShip,
  env: THREE.Texture | null,
  parts?: ShipParts,
  back = false,
  driver?: Driver,
) {
  const view = fighter(ship, env, parts, driver);
  view.update(1, 0, 0.1);
  view.group.scale.setScalar(1 / view.half);
  view.group.rotation.y = back ? Math.PI - 0.35 : -0.5;
  const tipped = new THREE.Group();
  tipped.rotation.x = back ? 0.3 : 0.6;
  tipped.add(view.group);
  return tipped;
}

/** A design you saved, for its place on the shelf: his head, your ship, or the ship over his head. */
export function savedSubject(
  { robot, ship }: { robot?: SavedRobot; ship?: SavedShip },
  env: THREE.Texture | null,
  parts?: ShipParts,
): Subject {
  const what = new THREE.Group();
  const head = robot && headOf({ ...robot, place: 'plain' }, env, false);
  if (!ship && head) return head;
  if (ship) what.add(seen(ship, env, parts));
  if (!head) return { what, high: 0.6, turn: 0 };
  // As high as the ship is wide: both are told apart at the size of a stamp.
  head.what.rotation.y = head.turn;
  head.what.scale.setScalar(3.4);
  const top = new THREE.Box3().setFromObject(head.what).max.y;
  head.what.position.y = -0.62 - top;
  what.add(head.what);
  return { what, high: 0.6, turn: 0 };
}

/** The choices of a ship that have a picture; its neon is a can of light. */
export const SHIP_PICTURES = [
  'ship',
  'colour',
  'wear',
  'engine',
  'lines',
  'glass',
  'screen',
] as const;
export type ShipPicture = (typeof SHIP_PICTURES)[number];

/** What stands on the shelf for one of them: a ball of the metal, or the ship that has it. */
export function shipSubject(key: ShipPicture, id: string, env: THREE.Texture | null): Subject {
  const what = new THREE.Group();
  // A ball has no nose and no wing tips: three metals on one ship are seen on the ship.
  if ((key === 'colour' && id !== 'trio') || key === 'wear') {
    const look = { ...DEFAULT_SHIP_LOOK, colour: 'copper', [key]: id } as ShipLook;
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.47, 48, 32),
      hullMaterial(shipHull(look.colour), env),
    );
    ball.rotation.set(0.4, 0.9, 0);
    what.add(ball);
    weather(what, { finish: look.wear, scale: 2.6, colour: look.colour });
    return { what, high: 1.1, turn: 0 };
  }
  const look = {
    ...DEFAULT_SHIP_LOOK,
    neon: 'amber',
    // The front window is only on an open ship.
    ...(key === 'screen' && { glass: 'open' }),
    [key]: id,
  } as ShipLook;
  const ship = key === 'ship' ? (id as SpaceDesign['ship']) : 'manta';
  what.add(
    seen({ ...look, ship }, env, undefined, key === 'engine', () => bodyOf(DEFAULT_BUILD, env)),
  );
  return { what, high: 0.6, turn: 0 };
}
