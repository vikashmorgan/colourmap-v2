/**
 * Your ship's paint (docs/specs/drive-space.md, "Round 24"). Asked 2026-12-24: "when I choose my
 * spaceship … I can also choose like the tone of color that I want for the ship … a worn or not
 * worn effect and the different like color shades, so I can choose my color."
 *
 * Eight colours, each in a light and a deep shade, and a clean or a worn finish. Pure: the ship
 * wears it in components/space/ship-paint.ts, the menus show it in components/space/ShipPaint.tsx.
 */

export type ShipColour =
  | 'chrome'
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
  | 'night';

export type ShipWear = 'clean' | 'worn';

/** The ship's windows (asked 2026-12-24: "either black, like for the UFO, or the same metal as the
 * spaceship"), or no hull at all, so no windows either (asked 2026-12-25: "No hull should be an
 * option in ship design at start"). */
export type ShipGlass = 'black' | 'metal' | 'none';

export interface ShipLook {
  colour: ShipColour;
  wear: ShipWear;
  glass: ShipGlass;
}

/** Sixteen shades in palette order: the eight light ones, then the deep one of each. */
export const SHIP_COLOURS: { id: ShipColour; name: string; hex: string }[] = [
  { id: 'chrome', name: 'Chrome', hex: '#e8eaef' },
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
];

export const SHIP_WEARS: { id: ShipWear; name: string }[] = [
  { id: 'clean', name: 'Clean' },
  { id: 'worn', name: 'Worn' },
];

export const SHIP_GLASSES: { id: ShipGlass; name: string }[] = [
  { id: 'black', name: 'Black' },
  { id: 'metal', name: 'Same metal' },
  { id: 'none', name: 'No hull' },
];

/** Clean chrome with black windows: every Rebel ship unless you choose another look for yours. */
export const DEFAULT_SHIP_LOOK: ShipLook = { colour: 'chrome', wear: 'clean', glass: 'black' };

export function shipColour(id: ShipColour) {
  return SHIP_COLOURS.find((c) => c.id === id) ?? SHIP_COLOURS[0];
}
