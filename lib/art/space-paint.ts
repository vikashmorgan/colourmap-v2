/**
 * Your ship's paint (docs/specs/drive-space.md, "Round 24"). Asked 2026-12-24: "when I choose my
 * spaceship … I can also choose like the tone of color that I want for the ship … a worn or not
 * worn effect and the different like color shades, so I can choose my color."
 *
 * Metals and shades to swipe through as balls, three finishes, and since 2026-12-25 the reactors and
 * the neon ("show me diff reactor types for the ships", "diff neon light variations for each ship").
 * Pure: the ship wears it in components/space/ship-paint.ts, the menus show it in
 * components/space/ShipPaint.tsx.
 */

export type ShipColour =
  | 'chrome'
  | 'oldChrome'
  | 'gold'
  | 'bronze'
  | 'pyrite'
  | 'bone'
  | 'copper'
  | 'amber'
  | 'ember'
  | 'rose'
  | 'sage'
  | 'sky'
  | 'gunmetal'
  | 'sand'
  | 'rust'
  | 'umber'
  | 'oxblood'
  | 'plum'
  | 'olive'
  | 'night'
  | 'trio';

/** Asked 2026-12-25: "Not full worn but textured metal we had. So clean worn and damaged is the last
 * one (current worn)". */
export type ShipWear = 'clean' | 'worn' | 'damaged';

/** The ship's windows (asked 2026-12-24: "either black, like for the UFO, or the same metal as the
 * spaceship"), or no hull at all, so no windows either (asked 2026-12-25: "No hull should be an
 * option in ship design at start"). Open is the hull with its top off (asked 2026-12-31: "ships without
 * hull so u see the robot in it. Driving. Décapotable"): there, and without a hull, your robot shows. */
export type ShipGlass = 'black' | 'metal' | 'open' | 'none';

/** What stands before the robot in an open ship (asked 2026-12-31: "small window round in front as
 * option"). */
export type ShipScreen = 'none' | 'round';

/** The reactors: how many there are, or the shape of their mouths. */
export type ShipEngine = 'turbine' | 'ring' | 'slit' | 'cluster' | 'four' | 'lone';

/** The neon's colour ('fire' is the fire's own), and the lines it draws over the ship. */
export type ShipNeon = 'fire' | 'gold' | 'amber' | 'red' | 'rose' | 'cream' | 'ice';
export type ShipLines = 'edges' | 'stripes' | 'flow' | 'chevrons' | 'none';

export interface ShipLook {
  colour: ShipColour;
  wear: ShipWear;
  glass: ShipGlass;
  screen: ShipScreen;
  engine: ShipEngine;
  neon: ShipNeon;
  lines: ShipLines;
}

/** Five bare metals, then the painted shades, light before deep. */
export const SHIP_COLOURS: { id: ShipColour; name: string; hex: string }[] = [
  { id: 'chrome', name: 'Chrome', hex: '#e8eaef' },
  { id: 'oldChrome', name: 'Old chrome', hex: '#c9bca4' },
  { id: 'gold', name: 'Gold', hex: '#e2b04a' },
  { id: 'bronze', name: 'Bronze', hex: '#b06e3c' },
  { id: 'pyrite', name: 'Pyrite', hex: '#b8a070' },
  { id: 'bone', name: 'Bone', hex: '#e2d3b8' },
  { id: 'copper', name: 'Copper', hex: '#c98a5e' },
  { id: 'amber', name: 'Amber', hex: '#e0962e' },
  { id: 'ember', name: 'Ember red', hex: '#c23a22' },
  { id: 'rose', name: 'Dusty rose', hex: '#c47684' },
  { id: 'sage', name: 'Sage', hex: '#8f9c78' },
  { id: 'sky', name: 'Pale blue', hex: '#6492b8' },
  { id: 'gunmetal', name: 'Gunmetal', hex: '#4a4643' },
  { id: 'sand', name: 'Sand', hex: '#b8905c' },
  { id: 'rust', name: 'Rust', hex: '#85452a' },
  { id: 'umber', name: 'Umber', hex: '#5a4020' },
  { id: 'oxblood', name: 'Oxblood', hex: '#6a1c18' },
  { id: 'plum', name: 'Plum', hex: '#5c3048' },
  { id: 'olive', name: 'Olive', hex: '#4c5434' },
  { id: 'night', name: 'Night blue', hex: '#234a74' },
  { id: 'trio', name: 'Sand, chrome and copper', hex: '#c6a26a' },
];

export const SHIP_WEARS: { id: ShipWear; name: string }[] = [
  { id: 'clean', name: 'Clean' },
  { id: 'worn', name: 'Worn' },
  { id: 'damaged', name: 'Damaged' },
];

export const SHIP_GLASSES: { id: ShipGlass; name: string }[] = [
  { id: 'black', name: 'Black' },
  { id: 'metal', name: 'Same metal' },
  { id: 'open', name: 'Open top' },
  { id: 'none', name: 'No hull' },
];

export const SHIP_SCREENS: { id: ShipScreen; name: string }[] = [
  { id: 'none', name: 'No window' },
  { id: 'round', name: 'Round window' },
];

/** Whether you see who flies it. */
export const isOpenShip = ({ glass }: Pick<ShipLook, 'glass'>) =>
  glass === 'open' || glass === 'none';

export const SHIP_ENGINES: { id: ShipEngine; name: string }[] = [
  { id: 'turbine', name: 'Turbines' },
  { id: 'ring', name: 'Open rings' },
  { id: 'slit', name: 'Flat slits' },
  { id: 'cluster', name: 'Clusters' },
  { id: 'four', name: 'Four' },
  { id: 'lone', name: 'One big' },
];

export const SHIP_NEONS: { id: ShipNeon; name: string; hex: string | null }[] = [
  { id: 'fire', name: 'Fire', hex: null },
  { id: 'gold', name: 'Gold', hex: '#ffb84a' },
  { id: 'amber', name: 'Amber', hex: '#ff8a1e' },
  { id: 'red', name: 'Red', hex: '#ff2a14' },
  { id: 'rose', name: 'Rose', hex: '#ff5a78' },
  { id: 'cream', name: 'Cream', hex: '#ffe2b0' },
  { id: 'ice', name: 'Ice blue', hex: '#7cc4ff' },
];

export const SHIP_LINES: { id: ShipLines; name: string }[] = [
  { id: 'edges', name: 'Edges' },
  { id: 'stripes', name: 'Stripes' },
  { id: 'flow', name: 'Flow' },
  { id: 'chevrons', name: 'Chevrons' },
  { id: 'none', name: 'No neon' },
];

/** Clean chrome with black windows: every Rebel ship unless you choose another look for yours. */
export const DEFAULT_SHIP_LOOK: ShipLook = {
  colour: 'chrome',
  wear: 'clean',
  glass: 'black',
  screen: 'none',
  engine: 'turbine',
  neon: 'fire',
  lines: 'edges',
};

/** Your ship in the story, whatever the others are painted (asked 2026-12-27: "spaceship is sand chrome
 * copper colour"). */
export const STORY_SHIP_COLOUR: ShipColour = 'trio';

/** Only the look out of anything that carries one (the space design does). */
export const shipLook = ({
  colour,
  wear,
  glass,
  screen,
  engine,
  neon,
  lines,
}: ShipLook): ShipLook => ({
  colour,
  wear,
  glass,
  screen,
  engine,
  neon,
  lines,
});

export function shipColour(id: ShipColour) {
  return SHIP_COLOURS.find((c) => c.id === id) ?? SHIP_COLOURS[0];
}
