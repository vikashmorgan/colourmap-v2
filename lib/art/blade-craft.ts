/**
 * What makes a blade fight a fight and not fast tapping (docs/specs/drive-blade.md, "The craft of it"):
 * the block at the last moment, balance, blows that warn you, each boss's own rhythm, combos to
 * remember, and sand. Only numbers and small pure rules; `blade-duel.ts` plays by them.
 *
 * Asked 2026-12-29: "what would make it a really good sword fighting game?"; "You have to remember some
 * combinations, and then boom, you have super cool combos … visual beauty, more than anything"; "one
 * controls the sand … a pulse as we had … or one that gets them like confused because they have sand in
 * their eyes".
 */

import type { FoeKind } from './blade-duel';
import type { MoveId } from './blade-moves';

/* ── The perfect block ─────────────────────────────────────── */

/**
 * Raised at most `window` before the blow lands, a guard turns it back. Raised again and again without
 * a blow to meet, each time within `calm` of the last, it gets harder: `tired` of the window each time,
 * never under `least` (s).
 */
export const BLOCK = { window: 0.22, calm: 0.6, tired: 0.5, least: 0.05 };
export const blockWindow = (eager: number) =>
  Math.max(BLOCK.least, BLOCK.window * BLOCK.tired ** eager);

/* ── Balance ───────────────────────────────────────────────── */

/**
 * What takes balance: a blow turned back, a red blow that misses you, sand; and of what a cut takes from
 * a guard, the share it takes when it lands instead. What a perfect block gives you back. Left alone for
 * `wait` seconds it comes back, `back` a second (a boss faster), slower the more hurt they are.
 */
export const BALANCE = {
  turned: 30,
  missed: 34,
  landed: 0.5,
  mends: 22,
  wait: 1.6,
  back: 6,
  boss: 13,
};
/** How much of its pace balance comes back at, with this share of life left. */
export const recovery = (life: number) => 0.3 + 0.7 * Math.max(0, Math.min(1, life));

/** A boss turns your chain back once it has stopped this many of your cuts in a row. */
export const PATIENCE = 2;

/* ── Warnings ──────────────────────────────────────────────── */

/** Blows no guard holds: they glow red as they load, and you jump them. All others you can block. */
const RED = new Set<MoveId>(['hammer', 'reap', 'wheel', 'comet', 'pounce']);
export const isRed = (id: MoveId) => RED.has(id);
/** The Jump button comes up this long before a red blow lands: the leap is over the floor by then (s). */
export const JUMP_CALL = 0.5;

/* ── Each boss's own rhythm ────────────────────────────────── */

/** One blow of a phrase: held back this much longer after the last one (s), and how fast it loads. */
export interface Beat {
  move: MoveId;
  rest?: number;
  pace?: number;
}
export type Phrase = Beat[];

/** What each says with its blade, by phase. They take turns, so you can learn them. */
export const PHRASES: Partial<Record<FoeKind, [Phrase[], Phrase[], Phrase[]]>> = {
  // The Regent dances a waltz: one, two … three. Then the three goes low and red; then it does not stop.
  regent: [
    [
      [{ move: 'cut1' }, { move: 'cut2' }, { move: 'cut3', rest: 0.4, pace: 0.8 }],
      [{ move: 'lunge' }, { move: 'cut2', rest: 0.4 }],
    ],
    [
      [{ move: 'cut1' }, { move: 'cut2' }, { move: 'reap', rest: 0.3 }],
      [{ move: 'round' }, { move: 'cut2' }, { move: 'cut3', rest: 0.45, pace: 0.75 }],
      [{ move: 'lunge' }, { move: 'cut2' }, { move: 'reap', rest: 0.3 }],
    ],
    [
      [
        { move: 'cut1' },
        { move: 'cut2' },
        { move: 'cut1' },
        { move: 'cut2' },
        { move: 'cut3', rest: 0.45, pace: 0.7 },
      ],
      [{ move: 'round' }, { move: 'cut2' }, { move: 'reap', rest: 0.2 }, { move: 'lunge' }],
    ],
  ],
  // Hask is a smith: a slow blow to set you up, and the hammer.
  hask: [
    [
      [{ move: 'cut1' }, { move: 'hammer', rest: 0.25 }],
      [{ move: 'cut1' }, { move: 'cut2' }],
    ],
    [
      [{ move: 'cut1' }, { move: 'cut2' }, { move: 'hammer', rest: 0.2 }],
      [{ move: 'dash' }, { move: 'cut2', rest: 0.4, pace: 0.8 }],
    ],
    [
      [{ move: 'cut1' }, { move: 'hammer' }, { move: 'hammer', rest: 0.1 }],
      [{ move: 'cut1' }, { move: 'cut2' }, { move: 'cut3', rest: 0.4, pace: 0.8 }],
    ],
  ],
  // Eclipse mixes what the two before it taught you.
  rival: [
    [
      [{ move: 'cut1' }, { move: 'cut2' }, { move: 'cut3' }],
      [{ move: 'cut1' }, { move: 'reap', rest: 0.2 }],
    ],
    [
      [{ move: 'cut1' }, { move: 'cut2' }, { move: 'cut3', rest: 0.4, pace: 0.75 }],
      [{ move: 'dash' }, { move: 'cut2' }, { move: 'reap', rest: 0.2 }],
    ],
    [
      [
        { move: 'cut1' },
        { move: 'cut2' },
        { move: 'cut3' },
        { move: 'cut2', rest: 0.4, pace: 0.75 },
        { move: 'reap', rest: 0.15 },
      ],
      [{ move: 'lunge' }, { move: 'cut2' }, { move: 'cut1' }, { move: 'spin', rest: 0.2 }],
    ],
  ],
};

/** The next thing one of them says: its phrases of this phase, in turn. */
export function phraseOf(kind: FoeKind, phase: number, round: number): Phrase | null {
  const all = PHRASES[kind]?.[Math.max(0, Math.min(2, phase - 1))];
  return all ? all[round % all.length] : null;
}

/* ── Combos ────────────────────────────────────────────────── */

/** Strike, jump, guard, Force: what a combo is written in. */
export type Press = 'S' | 'J' | 'G' | 'F';
export type ComboId = 'moonrise' | 'cyclone' | 'quiet';
export interface Combo {
  id: ComboId;
  name: string;
  /** The presses that begin its great move, the last one included; and what you press after that. */
  keys: Press[];
  after: Press[];
  move: MoveId;
  /** What you see. */
  tells: string;
}
/** Each press at most this long after the one before (s). */
export const COMBO_TIME = 0.95;
export const COMBOS: Combo[] = [
  {
    id: 'moonrise',
    name: 'Moonrise',
    keys: ['S', 'S', 'J'],
    after: ['S'],
    move: 'moon',
    tells: 'Up with them in an arc of light, then down like a star',
  },
  {
    id: 'cyclone',
    name: 'Cyclone',
    keys: ['S', 'S', 'F'],
    after: [],
    move: 'cyclone',
    tells: 'Three turns, and light goes out all round you',
  },
  {
    id: 'quiet',
    name: 'Silent Cut',
    keys: ['S', 'G', 'S'],
    after: [],
    move: 'quiet',
    tells: 'You walk through them. Then the light opens',
  },
];
/** The combo this press completes, if any. */
export const comboOf = (pressed: string, now: Press): Combo | null =>
  COMBOS.find((c) => c.keys.join('') === pressed + now) ?? null;

/* ── Sand ──────────────────────────────────────────────────── */

/**
 * A blow turned back, or a red one that misses you, gives you a handful, up to `most`; each power
 * costs one. The pulse runs out all round you; the handful in the eyes goes out in front.
 */
export const SAND = {
  most: 3,
  first: 1,
  pulse: { reach: 6, knock: 15, balance: 24, hold: 0.8 },
  eyes: { reach: 7, arc: 0.75, time: 4.5, boss: 2.4, hold: 0.45 },
};
