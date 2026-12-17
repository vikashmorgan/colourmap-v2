/**
 * Drive's first non-robot enemies (2026-12-17: "Then work on goblins and lizardmen … make em cool
 * not ugly"): goblins and lizardmen for the walking and fighting mode. Original designs. Pure data
 * so the roster can be listed and tested; the meshes are components/drive/creatures.ts.
 */

export type CreatureKind = 'goblin' | 'lizard';
export type CreatureGear = 'hood' | 'goggles' | 'mohawk' | 'crest' | 'helm' | 'frill';
export type CreatureWeapon =
  | 'twinDaggers'
  | 'cleaver'
  | 'staff'
  | 'spearShield'
  | 'glaive'
  | 'twinBlades';

export interface CreatureSpec {
  id: string;
  name: string;
  kind: CreatureKind;
  /** One line on who they are in a fight. */
  role: string;
  /** Skin: main colour, the paler belly/face colour, and the eyes' glow. */
  skin: string;
  belly: string;
  eyes: string;
  /** Leather or cloth colour, and the metal (bronze, brass, iron-gold). */
  leather: string;
  metal: string;
  gear: CreatureGear;
  weapon: CreatureWeapon;
  /** Standing height in metres. */
  height: number;
  /** 0 lean, 1 broad. */
  bulk: number;
}

export const CREATURES: CreatureSpec[] = [
  {
    id: 'skiv',
    name: 'Skiv',
    kind: 'goblin',
    role: 'Scout: fast, two daggers, strikes from the side',
    skin: '#7a8a3a',
    belly: '#a8a85a',
    eyes: '#ffb030',
    leather: '#4a2c1a',
    metal: '#b8863c',
    gear: 'hood',
    weapon: 'twinDaggers',
    height: 1.25,
    bulk: 0.2,
  },
  {
    id: 'grenna',
    name: 'Grenna',
    kind: 'goblin',
    role: 'Tinker raider: brass goggles, a heavy cleaver',
    skin: '#8a7a32',
    belly: '#b89a52',
    eyes: '#ff7a20',
    leather: '#5c3018',
    metal: '#c4a060',
    gear: 'goggles',
    weapon: 'cleaver',
    height: 1.3,
    bulk: 0.45,
  },
  {
    id: 'murk',
    name: 'Murk',
    kind: 'goblin',
    role: 'Fire shaman: a staff with a burning orb',
    skin: '#5e6e30',
    belly: '#8e8e4a',
    eyes: '#ffd060',
    leather: '#6e1f24',
    metal: '#a8742c',
    gear: 'mohawk',
    weapon: 'staff',
    height: 1.2,
    bulk: 0.15,
  },
  {
    id: 'sarrak',
    name: 'Sarrak',
    kind: 'lizard',
    role: 'Warrior: spear and round bronze shield',
    skin: '#2e5a3a',
    belly: '#c4a060',
    eyes: '#ffc040',
    leather: '#5c3018',
    metal: '#c48a3c',
    gear: 'crest',
    weapon: 'spearShield',
    height: 2.05,
    bulk: 0.55,
  },
  {
    id: 'vyss',
    name: 'Vyss',
    kind: 'lizard',
    role: 'Sentinel: heavy bronze helm, a long glaive',
    skin: '#7a2e1c',
    belly: '#d4a860',
    eyes: '#ffe080',
    leather: '#3a2014',
    metal: '#d4a040',
    gear: 'helm',
    weapon: 'glaive',
    height: 2.2,
    bulk: 0.8,
  },
  {
    id: 'kesh',
    name: 'Kesh',
    kind: 'lizard',
    role: 'Hunter: a fan frill, two curved blades',
    skin: '#8a6a2a',
    belly: '#e0c080',
    eyes: '#ff8a30',
    leather: '#4a2c1a',
    metal: '#b87a34',
    gear: 'frill',
    weapon: 'twinBlades',
    height: 1.9,
    bulk: 0.3,
  },
];

export function creatureById(id: string): CreatureSpec {
  return CREATURES.find((c) => c.id === id) ?? CREATURES[0];
}

/**
 * A fighting stance blended over the walk: arms up and forward, a crouch, the weapon arm drawn
 * back then swung through as `strike` goes 0 → 1. Radians, added to the walk's joint angles.
 */
export interface StrikePose {
  shoulder: number;
  elbow: number;
  twist: number;
  crouch: number;
}

export function strikePose(strike: number): StrikePose {
  const s = Math.max(0, Math.min(1, strike));
  // Wind up over the first 40%, swing through after.
  const wind = s < 0.4 ? s / 0.4 : 1 - (s - 0.4) / 0.6;
  const swing = s < 0.4 ? 0 : (s - 0.4) / 0.6;
  return {
    shoulder: -2.2 * wind + 0.6 * swing,
    elbow: -1.2 * wind - 0.2,
    twist: 0.5 * wind - 0.6 * swing,
    crouch: 0.12 * Math.sin(Math.PI * s),
  };
}
