/**
 * Space's design space (docs/specs/drive-space.md, "Design space"). Asked 2026-12-19: "do the
 * design thing like we had for the city … you move right and you have all the categories of
 * elements of design, and you move up and you have the variations. Do that for the space stations,
 * the spaceships, or all the … elements of the space stuff video game."
 *
 * Right and left go through the categories, up and down through the variations of the one shown.
 * Every choice is kept on this device. Pure: the scene reads the design, the panel moves in it.
 */

import type { EmberKind } from './space';
import type { OutpostChoice } from './space-outposts';
import {
  DEFAULT_SHIP_LOOK,
  SHIP_COLOURS,
  SHIP_ENGINES,
  SHIP_GLASSES,
  SHIP_LINES,
  SHIP_NEONS,
  SHIP_SCREENS,
  SHIP_WEARS,
  type ShipLook,
} from './space-paint';

export interface SpaceDesign extends ShipLook {
  /** Your ship: the one from your Garage, or any Ember ship. */
  ship: 'garage' | EmberKind;
  /** Your wingmen: a mix of every Ember ship, or all one kind. */
  wingmen: 'mixed' | EmberKind;
  pirates: 'mixed' | 'gunships' | 'sputniks';
  /** Your carrier's design, and the pirates' main mothership's (asked 2026-12-19: "design more
   * motherships, different ones, and the main one"). */
  carrier: 'ring' | 'orbit' | 'wing' | 'ark' | 'halo' | 'classic';
  flagship: 'skull' | 'classic';
  /** Both motherships' hull finish. */
  motherships: 'copper' | 'bronze' | 'rusted';
  station: 'wheel' | 'needle' | 'shell' | 'round' | 'twin' | 'spindle';
  portal: 'each' | 'round' | 'hex' | 'twin';
  planet: 'jupiter' | 'saturn' | 'none';
  rocks: 'field' | 'dense' | 'sparse';
  /** The copper mining stations on asteroids (asked 2026-12-24). */
  mines: OutpostChoice;
  sky: 'night' | 'haze';
}

export type SpaceCategoryId = keyof SpaceDesign;

export interface SpaceCategory {
  id: SpaceCategoryId;
  name: string;
  options: { id: string; name: string }[];
}

const SHIPS: { id: EmberKind; name: string }[] = [
  { id: 'manta', name: 'Manta' },
  { id: 'dart', name: 'Dart' },
  { id: 'talon', name: 'Talon (side wings)' },
  { id: 'bracket', name: 'Bracket ( ) wings' },
  { id: 'cross', name: 'Cross (X wings)' },
  { id: 'saucer', name: 'Saucer (UFO Classic)' },
];

export const SPACE_CATEGORIES: SpaceCategory[] = [
  {
    id: 'ship',
    name: 'Your ship',
    options: [{ id: 'garage', name: 'Your Garage ship' }, ...SHIPS],
  },
  { id: 'colour', name: 'Ship colour', options: SHIP_COLOURS },
  { id: 'wear', name: 'Ship finish', options: SHIP_WEARS },
  { id: 'glass', name: 'Ship hull', options: SHIP_GLASSES },
  { id: 'screen', name: 'Front window (open ships)', options: SHIP_SCREENS },
  { id: 'engine', name: 'Ship reactors', options: SHIP_ENGINES },
  { id: 'neon', name: 'Neon colour', options: SHIP_NEONS },
  { id: 'lines', name: 'Neon lines', options: SHIP_LINES },
  { id: 'wingmen', name: 'Wingmen', options: [{ id: 'mixed', name: 'All kinds' }, ...SHIPS] },
  {
    id: 'pirates',
    name: 'Pirates',
    options: [
      { id: 'mixed', name: 'Gunships and Sputniks' },
      { id: 'gunships', name: 'Gunships' },
      { id: 'sputniks', name: 'Sputnik swarm' },
    ],
  },
  {
    id: 'carrier',
    name: 'Your carrier',
    options: [
      { id: 'ring', name: 'Ring-drive carrier' },
      { id: 'orbit', name: 'Orbit ship' },
      { id: 'wing', name: 'Wing carrier' },
      { id: 'ark', name: 'Ark' },
      { id: 'halo', name: 'Halo carrier' },
      { id: 'classic', name: 'Classic' },
    ],
  },
  {
    id: 'flagship',
    name: 'Pirate mothership',
    options: [
      { id: 'skull', name: 'Skull dreadnought' },
      { id: 'classic', name: 'Classic' },
    ],
  },
  {
    id: 'motherships',
    name: 'Hull finish',
    options: [
      { id: 'copper', name: 'Copper' },
      { id: 'bronze', name: 'Dark bronze' },
      { id: 'rusted', name: 'Rusted' },
    ],
  },
  {
    id: 'station',
    name: 'Space station',
    options: [
      { id: 'wheel', name: 'Six-sided wheel' },
      { id: 'needle', name: 'Needle' },
      { id: 'shell', name: 'Two shells' },
      { id: 'round', name: 'Round ring' },
      { id: 'twin', name: 'Twin rings' },
      { id: 'spindle', name: 'Spindle' },
    ],
  },
  {
    id: 'portal',
    name: 'Portal',
    options: [
      { id: 'each', name: 'Each its own' },
      { id: 'round', name: 'Round ring' },
      { id: 'hex', name: 'Hexagon' },
      { id: 'twin', name: 'Twin ring' },
    ],
  },
  {
    id: 'planet',
    name: 'Planet',
    options: [
      { id: 'jupiter', name: 'Jupiter' },
      { id: 'saturn', name: 'Saturn' },
      { id: 'none', name: 'None' },
    ],
  },
  {
    id: 'rocks',
    name: 'Asteroids',
    options: [
      { id: 'field', name: 'Field' },
      { id: 'dense', name: 'Dense' },
      { id: 'sparse', name: 'Sparse' },
    ],
  },
  {
    id: 'mines',
    name: 'Copper stations',
    options: [
      { id: 'all', name: 'All of them' },
      { id: 'town', name: 'Copper town' },
      { id: 'drill', name: 'The drill' },
      { id: 'ring', name: 'Ring mine' },
      { id: 'split', name: 'Split rock' },
      { id: 'flats', name: 'Flat domes' },
      { id: 'ship', name: 'Dome ship' },
      { id: 'none', name: 'None' },
    ],
  },
  {
    id: 'sky',
    name: 'Sky',
    options: [
      { id: 'night', name: 'Night' },
      { id: 'haze', name: 'Warm haze' },
    ],
  },
];

export const DEFAULT_SPACE_DESIGN: SpaceDesign = {
  ship: 'garage',
  ...DEFAULT_SHIP_LOOK,
  wingmen: 'mixed',
  pirates: 'mixed',
  carrier: 'ring',
  flagship: 'skull',
  motherships: 'copper',
  station: 'wheel',
  portal: 'each',
  planet: 'jupiter',
  rocks: 'field',
  mines: 'all',
  sky: 'night',
};

export const SPACE_DESIGN_KEY = 'drive.space.design';

/** A saved design, every unknown or missing choice back to its default. */
export function parseSpaceDesign(raw: unknown): SpaceDesign {
  const d: SpaceDesign = { ...DEFAULT_SPACE_DESIGN };
  if (!raw || typeof raw !== 'object') return d;
  const o = raw as Record<string, unknown>;
  for (const c of SPACE_CATEGORIES) {
    const v = o[c.id];
    if (typeof v === 'string' && c.options.some((x) => x.id === v)) {
      (d as unknown as Record<string, string>)[c.id] = v;
    }
  }
  // Until 2026-12-25 'worn' was the full wear now called Damaged; those designs had no neon yet.
  if (o.wear === 'worn' && !('neon' in o)) d.wear = 'damaged';
  return d;
}

/** Whether two designs differ in nothing but your ship's paint (the battle need not start over). */
export function sameButPaint(a: SpaceDesign, b: SpaceDesign): boolean {
  return SPACE_CATEGORIES.every((c) => c.id in DEFAULT_SHIP_LOOK || a[c.id] === b[c.id]);
}

/** The variation a design has in a category (its index). */
export function optionIndex(d: SpaceDesign, cat: number): number {
  const c = SPACE_CATEGORIES[cat];
  return Math.max(
    0,
    c.options.findIndex((o) => o.id === d[c.id]),
  );
}

/** Right and left: the next or last category, round the ends. */
export function moveCategory(cat: number, step: number): number {
  const n = SPACE_CATEGORIES.length;
  return (((cat + step) % n) + n) % n;
}

/** Up and down: the category's next or last variation, round the ends. */
export function moveOption(d: SpaceDesign, cat: number, step: number): SpaceDesign {
  const c = SPACE_CATEGORIES[cat];
  const n = c.options.length;
  const i = (((optionIndex(d, cat) + step) % n) + n) % n;
  return { ...d, [c.id]: c.options[i].id };
}

/** The name of the variation a design has in a category. */
export function optionName(d: SpaceDesign, cat: number): string {
  return SPACE_CATEGORIES[cat].options[optionIndex(d, cat)].name;
}
