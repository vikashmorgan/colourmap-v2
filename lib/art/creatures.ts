import { strikeBlend } from './melee';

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
  /** Wrist bend: positive tips the weapon down toward the line of the forearm. */
  wrist: number;
  twist: number;
  crouch: number;
  /** Lean of the upper body, forward positive. */
  lean: number;
}

/** A cut as two key poses: the end of its wind-up and its follow-through. */
interface Cut {
  load: StrikePose;
  hit: StrikePose;
}

const pose = (p: Partial<StrikePose>): StrikePose => ({
  shoulder: 0,
  elbow: 0,
  wrist: 0,
  twist: 0,
  crouch: 0,
  lean: 0,
  ...p,
});

/**
 * The five cuts of a combo, in order (docs/specs/drive-arena.md, Combos). Every one ends with the
 * blade out in front of the body, never behind it.
 */
export const CUTS: readonly Cut[] = [
  // 1. Overhead chop: blade cocked up and back over the shoulder, cut forward and down.
  {
    load: pose({ shoulder: -2.25, elbow: 0.4, wrist: 0.7, twist: 0.6, crouch: 0.04, lean: -0.1 }),
    hit: pose({ shoulder: -0.75, elbow: 0.75, wrist: 1.4, twist: -0.7, crouch: 0.16, lean: 0.25 }),
  },
  // 2. Backhand: arm out level, blade in line with it, the body unwinding the other way.
  {
    load: pose({ shoulder: -1.15, elbow: 0.5, wrist: 1.45, twist: -0.95, crouch: 0.06 }),
    hit: pose({ shoulder: -1.2, elbow: 0.8, wrist: 1.45, twist: 0.9, crouch: 0.12, lean: 0.15 }),
  },
  // 3. Rising cut: blade low and forward, swept up from the sand to over the head.
  {
    load: pose({ shoulder: 0.1, elbow: 0.7, wrist: 1.5, twist: 0.4, crouch: 0.2, lean: 0.2 }),
    hit: pose({ shoulder: -2.3, elbow: 0.75, wrist: 0.9, twist: -0.3, lean: -0.12 }),
  },
  // 4. Spin: blade held level and out, the whole body turning a full circle (yaw done by the
  // scene, see `spins`).
  {
    load: pose({ shoulder: -1.2, elbow: 0.6, wrist: 1.45, twist: 0.7, crouch: 0.1 }),
    hit: pose({ shoulder: -1.25, elbow: 0.8, wrist: 1.45, twist: -0.6, crouch: 0.14, lean: 0.1 }),
  },
  // 5. Finisher: blade drawn back at the hip, then a full lunging thrust straight ahead.
  {
    load: pose({ shoulder: 0.85, elbow: -0.7, wrist: 1.1, twist: 0.6, crouch: 0.1, lean: -0.15 }),
    hit: pose({ shoulder: -1.45, elbow: 0.85, wrist: 1.55, twist: -0.45, crouch: 0.22, lean: 0.4 }),
  },
];

/** Which cut of the combo turns the body a full circle. */
export const SPIN_CUT = 3;

/** The arm and body for `strike` (0..1, see strikeAmount) of combo cut `cut` (0 = the chop). */
export function strikePose(strike: number, cut = 0): StrikePose {
  const { load, hit } = strikeBlend(strike);
  const c = CUTS[((cut % CUTS.length) + CUTS.length) % CUTS.length];
  const at = (k: keyof StrikePose) => c.load[k] * load + c.hit[k] * hit;
  return {
    shoulder: at('shoulder'),
    elbow: at('elbow'),
    wrist: at('wrist'),
    twist: at('twist'),
    crouch: at('crouch'),
    lean: at('lean'),
  };
}
