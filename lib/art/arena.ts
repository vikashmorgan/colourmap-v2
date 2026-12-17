/**
 * Who is in the Arena (docs/specs/drive-arena.md).
 *
 * Fight (the default, asked 2026-12-17: "Should be you against different enemies", "As waves"):
 * you alone against waves of enemies. Every enemy is on one side, so they team up on you. Each wave
 * brings more of them, mixes the kinds (goblins, cactus brawlers, lizardmen, hostile robots), and
 * makes them a little tougher and quicker.
 *
 * Watch: you sit out and the four enemy teams fight each other, every team for itself.
 */

import { CACTI } from './cacti';
import { CREATURES } from './creatures';
import type { FighterInit, Team } from './melee';

export interface ArenaEntry extends FighterInit {
  /** Which model to build: a robot, a creature (goblin or lizardman) or a cactus brawler. */
  model: { kind: 'robot' | 'creature' | 'cactus'; id: string };
  name: string;
}

export const TEAM_NAMES: Record<Team, string> = {
  player: 'You',
  robots: 'Robots',
  goblins: 'Goblins',
  lizards: 'Lizardmen',
  cacti: 'Cactus brawlers',
};

/** Team colours for the health bars. */
export const TEAM_COLOURS: Record<Team, string> = {
  player: '#f0c060',
  robots: '#8fb8d8',
  goblins: '#9ccf5a',
  lizards: '#e0704a',
  cacti: '#f06aa0',
};

export const PLAYER_ID = 'you';
/** The side every enemy fights on in the waves. */
export const ENEMY_SIDE = 'enemies';
/** Health you get back for clearing a wave, as a share of your full health. */
export const WAVE_HEAL = 0.3;

/** The player: Spindle, his favourite, with a sword, near the middle of the ring. */
export function playerEntry(): ArenaEntry {
  return {
    id: PLAYER_ID,
    name: 'Spindle (you)',
    team: 'player',
    model: { kind: 'robot', id: 'spindle' },
    weapon: 'sword',
    shield: true,
    hp: 160,
    speed: 5,
    radius: 0.45,
    guard: 0,
    x: 0,
    z: 3,
  };
}

/** One enemy of a kind ('robot:rusk', 'creature:skiv', 'cactus:sol'), at base strength. */
type Base = Omit<ArenaEntry, 'id' | 'x' | 'z'>;

function enemyBase(key: string): Base {
  const [kind, id] = key.split(':');
  if (kind === 'robot')
    return {
      name: id === 'brute' ? 'Brute' : 'Rusk',
      team: 'robots',
      model: { kind: 'robot', id },
      weapon: 'sword',
      hp: id === 'brute' ? 110 : 80,
      speed: id === 'brute' ? 3.2 : 4,
      radius: id === 'brute' ? 0.55 : 0.45,
      guard: 0.5,
    };
  if (kind === 'cactus') {
    const c = CACTI.find((x) => x.id === id) ?? CACTI[0];
    return {
      name: c.name,
      team: 'cacti',
      model: { kind: 'cactus', id: c.id },
      weapon: 'fists',
      // Barrel cacti are wide and hard to shift; saguaros are tall and quick.
      hp: c.shape === 'barrel' ? 100 : 75,
      speed: c.shape === 'barrel' ? 3.6 : 4.4,
      radius: c.shape === 'barrel' ? 0.55 : 0.42,
      guard: 0.45,
    };
  }
  const c = CREATURES.find((x) => x.id === id) ?? CREATURES[0];
  const goblin = c.kind === 'goblin';
  return {
    name: c.name,
    team: goblin ? 'goblins' : 'lizards',
    model: { kind: 'creature', id: c.id },
    weapon: c.weapon,
    // Goblins: quick and frail. Lizardmen: big, slow, tough.
    hp: goblin ? 50 : 90,
    speed: goblin ? 4.6 : 3.4,
    radius: goblin ? 0.38 : 0.5,
    guard: c.weapon === 'spearShield' ? 0.8 : goblin ? 0.2 : 0.4,
  };
}

/** The first waves, hand-made: a gentle start, then every kind mixed in. */
const WAVES: string[][] = [
  ['creature:skiv', 'creature:grenna'],
  ['creature:murk', 'creature:skiv', 'cactus:burr'],
  ['cactus:sol', 'cactus:thorn', 'creature:grenna', 'creature:kesh'],
  ['creature:sarrak', 'creature:kesh', 'robot:rusk', 'creature:murk', 'cactus:burr'],
  [
    'creature:vyss',
    'robot:brute',
    'cactus:sol',
    'cactus:thorn',
    'creature:sarrak',
    'creature:skiv',
  ],
];

/** Every kind, for the waves after the hand-made ones. */
const ALL = [
  'creature:skiv',
  'cactus:sol',
  'creature:sarrak',
  'robot:rusk',
  'creature:grenna',
  'cactus:burr',
  'creature:vyss',
  'robot:brute',
  'creature:murk',
  'cactus:thorn',
  'creature:kesh',
];

export const MAX_WAVE_SIZE = 8;

/** Who comes in wave n (from 1), before scaling. */
export function waveKinds(n: number): string[] {
  if (n <= WAVES.length) return WAVES[n - 1];
  const count = Math.min(MAX_WAVE_SIZE, n + 1);
  const start = (n * 3) % ALL.length;
  return Array.from({ length: count }, (_, i) => ALL[(start + i) % ALL.length]);
}

/** How much tougher wave n is than the base: health and speed multipliers. */
export function waveScale(n: number) {
  return { hp: 1 + 0.12 * (n - 1), speed: Math.min(1.3, 1 + 0.03 * (n - 1)) };
}

/**
 * The enemies of wave n, all on one side against you, coming in round the far edge of the ring
 * from where you stand.
 */
export function waveRoster(
  n: number,
  you: { x: number; z: number } = { x: 0, z: 0 },
): ArenaEntry[] {
  const kinds = waveKinds(n);
  const sc = waveScale(n);
  const away = Math.atan2(-you.z, -you.x);
  const r = 10.5;
  return kinds.map((key, i) => {
    const b = enemyBase(key);
    const a = away + (i - (kinds.length - 1) / 2) * (Math.PI / Math.max(4, kinds.length));
    return {
      ...b,
      id: `w${n}-${i}-${key.split(':')[1]}`,
      side: ENEMY_SIDE,
      hp: Math.round(b.hp * sc.hp),
      speed: b.speed * sc.speed,
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
    };
  });
}

/** Where each team starts in Watch: an angle round the ring. */
const CORNER: Partial<Record<Team, number>> = {
  goblins: Math.PI / 4,
  robots: (Math.PI * 3) / 4,
  lizards: (Math.PI * 5) / 4,
  cacti: (Math.PI * 7) / 4,
};

/** Watch: every enemy kind once, each team in its own corner, every team for itself. */
export function watchRoster(): ArenaEntry[] {
  const keys = [
    'robot:rusk',
    'robot:brute',
    ...CREATURES.map((c) => `creature:${c.id}`),
    ...CACTI.map((c) => `cactus:${c.id}`),
  ];
  const bases = keys.map((key) => ({ key, b: enemyBase(key) }));
  return bases.map(({ key, b }) => {
    const mates = bases.filter((x) => x.b.team === b.team);
    const i = mates.findIndex((x) => x.key === key);
    const a = (CORNER[b.team] ?? 0) + (i - (mates.length - 1) / 2) * 0.32;
    const r = 7.5 + (i % 2) * 1.2;
    return { ...b, id: `${b.team}-${key.split(':')[1]}`, x: Math.cos(a) * r, z: Math.sin(a) * r };
  });
}
