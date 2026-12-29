/**
 * The small robots: what they are made of, the ones there are, and the one that comes with you
 * (docs/specs/drive-small-robots.md). Asked 2026-12-28: "Collection of smaller robots that can also be
 * crafted and designed. After clearing the mines, we'll be able to have one that follows us as a helper.
 * Different backpacks, and some of them work in mines. With the big mine helmet." Pure: no three.js.
 */

import { PAINTS, PLACES } from './robot-build';
import { GAITS } from './small-gaits';

const options = <const T extends readonly { id: string; name: string }[]>(all: T) => all;

export const SMALL_HEADS = options([
  { id: 'pot', name: 'Field glasses' },
  { id: 'dome', name: 'Two moons' },
  { id: 'drum', name: 'Spectacles' },
  { id: 'box', name: 'Tin box' },
  { id: 'shell', name: 'Turtle' },
  { id: 'scope', name: 'Periscope' },
  { id: 'radio', name: 'Radio' },
]);
export const SMALL_HATS = options([
  { id: 'none', name: 'Nothing' },
  { id: 'helmet', name: 'Big mine helmet' },
  { id: 'candles', name: 'Candle hat' },
  { id: 'cap', name: 'Leather cap' },
]);
export const SMALL_BODIES = options([
  { id: 'barrel', name: 'Barrel' },
  { id: 'trunk', name: 'Clock case' },
  { id: 'tin', name: 'Biscuit tin' },
  { id: 'bell', name: 'Bell' },
  { id: 'can', name: 'Oil can' },
  { id: 'ball', name: 'Porthole' },
]);
export const SMALL_ARMS = options([
  { id: 'rods', name: 'Rods' },
  { id: 'springs', name: 'Springs' },
  { id: 'cuffs', name: 'Big cuffs' },
  { id: 'plates', name: 'Riveted' },
]);
export const SMALL_LEGS = options([
  { id: 'rods', name: 'Rods' },
  { id: 'springs', name: 'Springs' },
  { id: 'plates', name: 'Bolted' },
]);
export const SMALL_FEET = options([
  { id: 'boots', name: 'Boots' },
  { id: 'domes', name: 'Domes' },
  { id: 'toes', name: 'Toes' },
]);
export const SMALL_PACKS = options([
  { id: 'none', name: 'Nothing' },
  { id: 'toolbox', name: 'Toolbox' },
  { id: 'ore', name: 'Ore basket' },
  { id: 'bedroll', name: 'Bedroll' },
  { id: 'tank', name: 'Water tank' },
  { id: 'lantern', name: 'Lantern pole' },
  { id: 'pick', name: 'Pick and rope' },
  { id: 'signal', name: 'Signal mast' },
]);
export const SMALL_WEAR = options([
  { id: 'kept', name: 'Looked after' },
  { id: 'worn', name: 'Worn' },
  { id: 'lost', name: 'Long forgotten' },
]);
export const SMALL_LIGHTS = options([
  { id: 'amber', name: 'Amber', hex: '#ffab3d' },
  { id: 'ember', name: 'Ember', hex: '#ff5a1c' },
  { id: 'moon', name: 'Moon', hex: '#ffe9c4' },
  { id: 'off', name: 'Dark glass', hex: null },
]);
export const SMALL_WALKS = GAITS;
/** The drawing sheet is of the big robot. */
export const SMALL_PLACES = PLACES.filter((p) => p.id !== 'drawing');

const LISTS = {
  head: SMALL_HEADS,
  hat: SMALL_HATS,
  body: SMALL_BODIES,
  arms: SMALL_ARMS,
  legs: SMALL_LEGS,
  feet: SMALL_FEET,
  pack: SMALL_PACKS,
  wear: SMALL_WEAR,
  light: SMALL_LIGHTS,
  walk: SMALL_WALKS,
} as const;
type Lists = typeof LISTS;
export type SmallBuild = { [K in keyof Lists]: Lists[K][number]['id'] } & {
  main: string;
  second: string;
};

export interface SmallRobot {
  id: string;
  name: string;
  line: string;
  build: SmallBuild;
}

/** The ones you find. Their names are ours to change. */
export const SMALL_ROBOTS: readonly SmallRobot[] = [
  {
    id: 'dibs',
    name: 'Dibs',
    line: 'Sees everything first',
    build: {
      head: 'pot',
      hat: 'none',
      body: 'barrel',
      arms: 'rods',
      legs: 'rods',
      feet: 'boots',
      pack: 'tank',
      wear: 'worn',
      light: 'off',
      walk: 'monkey',
      main: '#8f2f22',
      second: '#d8cba9',
    },
  },
  {
    id: 'tock',
    name: 'Tock',
    line: 'Has a tool for it, somewhere',
    build: {
      head: 'drum',
      hat: 'none',
      body: 'trunk',
      arms: 'cuffs',
      legs: 'plates',
      feet: 'boots',
      pack: 'toolbox',
      wear: 'kept',
      light: 'moon',
      walk: 'march',
      main: '#5f5a44',
      second: '#8c5a34',
    },
  },
  {
    id: 'moth',
    name: 'Moth',
    line: 'Goes where the light is',
    build: {
      head: 'dome',
      hat: 'none',
      body: 'bell',
      arms: 'cuffs',
      legs: 'rods',
      feet: 'domes',
      pack: 'lantern',
      wear: 'worn',
      light: 'moon',
      walk: 'tiptoe',
      main: '#8fa9a0',
      second: '#6d5a3e',
    },
  },
  {
    id: 'soot',
    name: 'Soot',
    line: 'Never came up from the deep level',
    build: {
      head: 'pot',
      hat: 'helmet',
      body: 'can',
      arms: 'rods',
      legs: 'rods',
      feet: 'toes',
      pack: 'pick',
      wear: 'lost',
      light: 'amber',
      walk: 'gollum',
      main: '#6b5a48',
      second: '#b98a2e',
    },
  },
  {
    id: 'grub',
    name: 'Grub',
    line: 'Still carries its last load',
    build: {
      head: 'shell',
      hat: 'none',
      body: 'can',
      arms: 'plates',
      legs: 'plates',
      feet: 'toes',
      pack: 'ore',
      wear: 'lost',
      light: 'amber',
      walk: 'monkey',
      main: '#3f6a6a',
      second: '#6a4630',
    },
  },
  {
    id: 'clink',
    name: 'Clink',
    line: 'Sleeps anywhere, wakes hungry',
    build: {
      head: 'box',
      hat: 'none',
      body: 'tin',
      arms: 'springs',
      legs: 'springs',
      feet: 'boots',
      pack: 'bedroll',
      wear: 'worn',
      light: 'amber',
      walk: 'waddle',
      main: '#4f7f5c',
      second: '#c98a2c',
    },
  },
  {
    id: 'nib',
    name: 'Nib',
    line: 'Looks round corners',
    build: {
      head: 'scope',
      hat: 'none',
      body: 'ball',
      arms: 'springs',
      legs: 'springs',
      feet: 'domes',
      pack: 'signal',
      wear: 'kept',
      light: 'ember',
      walk: 'hop',
      main: '#c7932e',
      second: '#4a3a2c',
    },
  },
  {
    id: 'crumb',
    name: 'Crumb',
    line: 'Hums a song nobody sends any more',
    build: {
      head: 'radio',
      hat: 'cap',
      body: 'trunk',
      arms: 'rods',
      legs: 'plates',
      feet: 'domes',
      pack: 'bedroll',
      wear: 'worn',
      light: 'amber',
      walk: 'shuffle',
      main: '#a2512e',
      second: '#cdbf9f',
    },
  },
  {
    id: 'lug',
    name: 'Lug',
    line: 'Lost a leg to the rails, kept the load',
    build: {
      head: 'box',
      hat: 'helmet',
      body: 'barrel',
      arms: 'plates',
      legs: 'rods',
      feet: 'toes',
      pack: 'ore',
      wear: 'lost',
      light: 'ember',
      walk: 'drag',
      main: '#7a6a55',
      second: '#a8752a',
    },
  },
  {
    id: 'wick',
    name: 'Wick',
    line: 'Lights the way, one candle left',
    build: {
      head: 'dome',
      hat: 'candles',
      body: 'tin',
      arms: 'cuffs',
      legs: 'springs',
      feet: 'boots',
      pack: 'toolbox',
      wear: 'lost',
      light: 'moon',
      walk: 'limp',
      main: '#8a7a5c',
      second: '#5e332a',
    },
  },
];
/** Those who live in the mines: they crawl, and most still wear the helmet. */
export const MINE_DWELLERS = ['soot', 'grub', 'lug', 'wick', 'dibs'].map(
  (id) => SMALL_ROBOTS.find((r) => r.id === id) as SmallRobot,
);
export const DEFAULT_SMALL = SMALL_ROBOTS[0].build;

const HEX = /^#[0-9a-f]{6}$/i;

/** A build out of anything: what it does not know becomes the first robot's. */
export function toSmall(raw: unknown): SmallBuild {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: Record<string, string> = { ...DEFAULT_SMALL };
  for (const [key, list] of Object.entries(LISTS))
    if (list.some((o) => o.id === from[key])) out[key] = from[key] as string;
  for (const key of ['main', 'second'])
    if (typeof from[key] === 'string' && HEX.test(from[key])) out[key] = from[key];
  return out as SmallBuild;
}

export function shuffledSmall(rand: () => number = Math.random): SmallBuild {
  const one = <T>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const out: Record<string, string> = { main: one(PAINTS).hex, second: one(PAINTS).hex };
  for (const [key, list] of Object.entries(LISTS)) out[key] = one<{ id: string }>(list).id;
  return out as SmallBuild;
}

/* ── The one that comes with you ──────────────────────────── */

export const SMALL_KEY = 'drive.smallRobot';
export interface Helper {
  /** The robot on your bench. */
  build: SmallBuild;
  /** You have cleared a mine: one may come with you. */
  cleared: boolean;
  /** It comes along. */
  along: boolean;
}

export function loadHelper(): Helper {
  let raw: unknown = null;
  try {
    raw = JSON.parse(window.localStorage.getItem(SMALL_KEY) ?? 'null');
  } catch {
    // Storage is closed, or what is in it is not ours: you start afresh.
  }
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const cleared = from.cleared === true;
  return { build: toSmall(from.build), cleared, along: cleared && from.along === true };
}

/** False when this browser keeps nothing. */
export function keepHelper(next: Partial<Helper>): boolean {
  try {
    window.localStorage.setItem(SMALL_KEY, JSON.stringify({ ...loadHelper(), ...next }));
    return true;
  } catch {
    return false;
  }
}

/** A mine is cleared: the first time, the robot on your bench comes along at once. True that first time. */
export function clearMine(): boolean {
  if (loadHelper().cleared) return false;
  return keepHelper({ cleared: true, along: true });
}

/** Who walks behind you, or null. */
export function helperNow(): SmallBuild | null {
  const { along, build } = loadHelper();
  return along ? build : null;
}
