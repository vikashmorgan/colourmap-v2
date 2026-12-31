/**
 * The designs you saved (docs/specs/drive-robot-builder.md, "Your favourites"). Asked 2026-12-31: "ability
 * to save ur favourite ship and robot designs". One is a robot, with the ship that hung over it if there
 * was one. Pure: lib/my-favourites.ts keeps them.
 */

import {
  ALIEN_SKINS,
  HEADS,
  isAlien,
  KINDS,
  PAINTS,
  type RobotBuild,
  toBuild,
} from './robot-build';
import { parseSpaceDesign, SPACE_CATEGORIES, type SpaceDesign } from './space-design';
import { SHIP_COLOURS, type ShipLook, shipColour, shipLook } from './space-paint';

/** The ship alone, without the rest of the space design. */
export type SavedShip = Pick<SpaceDesign, 'ship'> & ShipLook;
export type SavedRobot = Omit<RobotBuild, 'place'>;
export interface Favourite {
  id: string;
  robot: SavedRobot;
  ship?: SavedShip;
}
export interface Favourites {
  /** The newest first. */
  saved: Favourite[];
  /** The ids of those you took out, so that they do not come back from another device. */
  gone: string[];
}
export const NO_FAVOURITES: Favourites = { saved: [], gone: [] };
/** As many as are kept: the oldest makes room. */
export const MOST = 30;
const MOST_GONE = 200;

export const robotOnly = ({ place: _, ...robot }: RobotBuild): SavedRobot => robot;
export const shipOnly = (d: SpaceDesign): SavedShip => ({ ship: d.ship, ...shipLook(d) });

/** One text for one design, whatever order it was written in. */
export const keyOf = (design: SavedRobot | SavedShip) =>
  JSON.stringify(Object.entries(design).sort(([a], [b]) => (a < b ? -1 : 1)));
export const same = (a: SavedRobot | SavedShip, b: SavedRobot | SavedShip) => keyOf(a) === keyOf(b);

const pairKey = ({ robot, ship }: Pick<Favourite, 'robot' | 'ship'>) =>
  keyOf(robot) + (ship ? keyOf(ship) : '');
/** The saved one that is just this, if there is one. */
export const findSaved = (f: Favourites, robot: SavedRobot, ship?: SavedShip) =>
  f.saved.find((x) => pairKey(x) === pairKey({ robot, ship }));

/** Saves a design as the first; one that is there already moves up. */
export function addTo(f: Favourites, id: string, robot: SavedRobot, ship?: SavedShip): Favourites {
  const old = findSaved(f, robot, ship);
  const next = old ?? { id, robot, ...(ship && { ship }) };
  return { ...f, saved: [next, ...f.saved.filter((x) => x !== old)].slice(0, MOST) };
}

export const takeOut = (f: Favourites, id: string): Favourites => ({
  saved: f.saved.filter((x) => x.id !== id),
  gone: [id, ...f.gone].slice(0, MOST_GONE),
});

/** What two devices saved, put together: nothing is lost, and what either took out stays out. */
export function together(mine: Favourites, theirs: Favourites): Favourites {
  const gone = [...new Set([...mine.gone, ...theirs.gone])].slice(0, MOST_GONE);
  const out: Favourite[] = [];
  for (const x of [...mine.saved, ...theirs.saved])
    if (!gone.includes(x.id) && !out.some((o) => o.id === x.id || pairKey(o) === pairKey(x)))
      out.push(x);
  return { saved: out.slice(0, MOST), gone };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

/** Whatever was kept, made whole. */
export function toFavourites(raw: unknown): Favourites {
  if (!isObject(raw)) return NO_FAVOURITES;
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
  return {
    saved: list(raw.saved)
      .flatMap((x) =>
        isObject(x) && typeof x.id === 'string' && isObject(x.robot)
          ? [
              {
                id: x.id,
                robot: robotOnly(toBuild(x.robot)),
                ...(isObject(x.ship) && { ship: shipOnly(parseSpaceDesign(x.ship)) }),
              },
            ]
          : [],
      )
      .slice(0, MOST),
    gone: list(raw.gone).filter((x): x is string => typeof x === 'string'),
  };
}

/** What a saved robot is called: its paint and its head, or an alien's skin and who it is. */
export function robotName(r: SavedRobot): string {
  const paint = isAlien(r)
    ? ALIEN_SKINS.find((p) => p.id === r.skin)?.name
    : [...PAINTS, ...SHIP_COLOURS].find((p) => p.hex === r.main)?.name;
  const head =
    (isAlien(r) ? KINDS.find((k) => k.id === r.kind) : HEADS.find((h) => h.id === r.head))?.name ??
    '';
  const both = `${paint} ${head.toLowerCase()}`;
  // Two lines on its tag, at most.
  return paint && both.length <= 22 ? both : head;
}
/** What a saved ship is called: its metal and its kind. */
export function shipTitle(s: SavedShip): string {
  const kind = SPACE_CATEGORIES.find((c) => c.id === 'ship')?.options.find((o) => o.id === s.ship);
  const colour = s.colour === 'trio' ? 'Three metals' : shipColour(s.colour).name;
  return `${colour} ${(s.ship === 'garage' ? 'garage ship' : (kind?.name ?? '')).replace(/ \(.*/, '').toLowerCase()}`;
}
