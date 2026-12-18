/**
 * The Delta Heroes (docs/specs/drive-arena.md, Delta Heroes): Vikash's friends as fighters
 * (asked 2026-12-18: "We're gonna use my friends as characters", "can be player or enemy", "each
 * may have a funny power, saying quotes when they attack", "in French"). Each can be played as
 * you, met as a boss every fifth wave, or called in as your ally. Moves: lib/art/melee.ts (MOVES).
 * Models: components/drive/{crab,octopus,owl,human}.ts.
 */

import type { Move, Style, WeaponId } from './melee';

export type DeltaId = 'krabir' | 'vatoctopus' | 'ahmed' | 'jim' | 'tunnel' | 'profx';

export interface DeltaSpec {
  id: DeltaId;
  /** Short name, for lists and buttons. */
  name: string;
  /** Full title, for the ring and the boss bar. */
  title: string;
  /** Which model builds him. */
  model: 'crab' | 'octopus' | 'owl' | 'human';
  style: Style;
  weapon: WeaponId;
  /** His three special moves; the funny one is marked in `funny`. */
  moves: [Move, Move, Move];
  funny: Move;
  /** What he shouts when he uses a special (French, asked 2026-12-18). */
  lines: string[];
  /** As a boss: health before rounds, walking speed. */
  hp: number;
  speed: number;
  radius: number;
  guard: number;
  /** Krabir's shell guards his front like a shield. */
  shield: boolean;
  /** Standing height, metres. */
  height: number;
  /** Who comes in with him as a boss (enemy keys, as in lib/art/arena.ts). */
  helpers: string[];
}

export const DELTA: DeltaSpec[] = [
  {
    id: 'krabir',
    name: 'Krabir',
    title: 'Krabir the Crab Man',
    model: 'crab',
    style: 'guard',
    weapon: 'claws',
    moves: ['slam', 'scuttle', 'rave'],
    funny: 'rave',
    lines: ['Je suis le craaaaabe !!'],
    hp: 520,
    speed: 3,
    radius: 0.8,
    guard: 0.6,
    shield: true,
    height: 2.4,
    // His crabs (asked 2026-12-18): three little ones and a big one.
    helpers: ['crab:small', 'crab:small', 'crab:small', 'crab:big'],
  },
  {
    id: 'vatoctopus',
    name: 'Vatoctopus',
    title: 'Vatoctopus',
    model: 'octopus',
    style: 'brawler',
    weapon: 'tentacles',
    moves: ['sweep', 'pull', 'spit'],
    funny: 'spit',
    lines: ['Huit bras, zéro pitié !', 'Encre-oyable !'],
    hp: 460,
    speed: 2.8,
    radius: 0.75,
    guard: 0.35,
    shield: false,
    height: 2.5,
    helpers: ['creature:kesh', 'creature:kesh'],
  },
  {
    id: 'ahmed',
    name: 'Ahmed',
    title: 'Ahmed, the King of Hong Kong',
    model: 'human',
    style: 'swarm',
    weapon: 'goldFists',
    moves: ['coins', 'uppercut', 'guards'],
    funny: 'coins',
    lines: ['Inclinez-vous devant le Roi !', "Il pleut de l'or !"],
    hp: 400,
    speed: 4.2,
    radius: 0.45,
    guard: 0.45,
    shield: false,
    height: 1.95,
    helpers: ['robot:rusk', 'robot:rusk'],
  },
  {
    id: 'jim',
    name: 'Jim Bittar',
    title: 'Jim Bittar, the big owl',
    model: 'owl',
    style: 'brawler',
    weapon: 'talons',
    moves: ['beer', 'gust', 'swoop'],
    funny: 'beer',
    lines: ['Une petite bière ?', 'Santé !'],
    hp: 480,
    speed: 3.2,
    radius: 0.75,
    guard: 0.4,
    shield: false,
    height: 2.6,
    helpers: ['creature:grenna', 'cactus:burr'],
  },
  {
    id: 'tunnel',
    name: 'Tunnel Man',
    title: 'Tunnel Man',
    model: 'human',
    style: 'brawler',
    weapon: 'fists',
    moves: ['matrix', 'tunnel', 'bullet'],
    funny: 'bullet',
    lines: ["La cuillère n'existe pas.", 'Bienvenue dans le tunnel.'],
    hp: 440,
    speed: 4,
    radius: 0.45,
    guard: 0.5,
    shield: false,
    height: 2.05,
    helpers: ['robot:rusk', 'cactus:thorn'],
  },
  {
    id: 'profx',
    name: 'Professeur X',
    title: 'Professeur X',
    model: 'human',
    style: 'swarm',
    weapon: 'twinDaggers',
    moves: ['potion', 'darts', 'tonic'],
    funny: 'tonic',
    lines: ['Ordre du docteur !', 'Dites aaah !'],
    hp: 420,
    speed: 3.8,
    radius: 0.42,
    guard: 0.4,
    shield: false,
    height: 2.1,
    helpers: ['creature:murk', 'creature:skiv'],
  },
];

export const DELTA_IDS = DELTA.map((d) => d.id);

export function deltaById(id: string): DeltaSpec {
  return DELTA.find((d) => d.id === id) ?? DELTA[0];
}

/** Every fifth wave is a boss wave. */
export const BOSS_EVERY = 5;
/** Each time round the bosses, they come back with this much more health. */
export const BOSS_ROUND_HP = 0.4;

/**
 * Who leads wave n, if it is a boss wave and any bosses are chosen: the chosen ones take turns in
 * order; `round` counts how many times round they have been.
 */
export function bossForWave(
  n: number,
  bosses: readonly DeltaId[],
): { id: DeltaId; round: number } | null {
  if (n % BOSS_EVERY !== 0 || bosses.length === 0) return null;
  const k = n / BOSS_EVERY - 1;
  return { id: bosses[k % bosses.length], round: Math.floor(k / bosses.length) };
}

/** A line for a special move: his own lines in turn, by a counter. */
export function lineFor(id: DeltaId, k: number): string {
  const lines = deltaById(id).lines;
  return lines[k % lines.length];
}
