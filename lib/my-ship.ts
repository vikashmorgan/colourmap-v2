/**
 * The ship you painted, as this device keeps it (docs/specs/drive-space.md, "Design space"): with the
 * rest of the space design, for the space game, the hangar, free roam and the robot builder.
 */

import { loadDesign, type ShipParts, shipParts } from '@/lib/art/drive-design';
import { parseSpaceDesign, SPACE_DESIGN_KEY, type SpaceDesign } from '@/lib/art/space-design';

function storage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The space design saved on this device. */
export function loadSpaceDesign(): SpaceDesign {
  try {
    const raw = storage()?.getItem(SPACE_DESIGN_KEY);
    return parseSpaceDesign(raw ? JSON.parse(raw) : null);
  } catch {
    return parseSpaceDesign(null);
  }
}

/** False when this browser keeps nothing: the design lasts this visit. */
export function saveSpaceDesign(d: SpaceDesign): boolean {
  try {
    const store = storage();
    store?.setItem(SPACE_DESIGN_KEY, JSON.stringify(d));
    return !!store;
  } catch {
    return false;
  }
}

/** The parts of the ship you built in your Garage. */
export const loadShipParts = (): ShipParts => shipParts(loadDesign(storage(), []));
