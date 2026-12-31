/**
 * What your team can change on your bike after a race, for the next one (docs/specs/drive-race-pit.md, "The
 * levers").
 * Asked 2026-12-30: "more turn or more speed or stuff like that, and each thing you add reduces from
 * the other". So each lever lies between two things, and is only ever moved from one toward the other.
 * What you chose is kept on the device, as the bike's paint is (bikes.ts).
 */

export const LEVER_IDS = ['line', 'flame', 'weight'] as const;
export type LeverId = (typeof LEVER_IDS)[number];
/** Places from the middle: under 0 toward its first end, over 0 toward its other. */
export type Tune = Record<LeverId, number>;
export const MOST = 2;

export interface Lever {
  id: LeverId;
  name: string;
  /** Its two ends: what you call them, and what they do. */
  ends: readonly [End, End];
}
export interface End {
  name: string;
  does: string;
}

export const LEVERS: readonly Lever[] = [
  {
    id: 'line',
    name: 'Speed or turns',
    ends: [
      { name: 'Speed', does: 'faster, but slower to turn' },
      { name: 'Turns', does: 'turns and leans quicker, but not as fast' },
    ],
  },
  {
    id: 'flame',
    name: 'The flame',
    ends: [
      { name: 'Strong', does: 'pushes harder, but burns out sooner' },
      { name: 'Long', does: 'burns longer, but pushes less' },
    ],
  },
  {
    id: 'weight',
    name: 'Weight',
    ends: [
      { name: 'Light', does: 'speeds up sooner and jumps higher, but is easy to shove' },
      { name: 'Heavy', does: 'rivals and rock slow you less, but it speeds up later' },
    ],
  },
];

export const asItCame = (): Tune => ({ line: 0, flame: 0, weight: 0 });

const held = (v: number) => Math.max(-MOST, Math.min(MOST, Math.round(v)));
/** A lever moved by so many places, as far as it goes. */
export const moved = (t: Tune, id: LeverId, by: number): Tune => ({ ...t, [id]: held(t[id] + by) });
export const setTo = (t: Tune, id: LeverId, at: number): Tune => ({ ...t, [id]: held(at) });

/** What a lever does where it stands now. */
export const doesNow = (lever: Lever, at: number): string =>
  at === 0 ? 'as it came' : lever.ends[at < 0 ? 0 : 1].does;

/** What the race multiplies for you: all 1 with every lever in the middle. */
export interface Feel {
  /** How fast it goes, with the flame or not. */
  pace: number;
  /** How tight it turns, and how soon it swings and leans over. */
  turn: number;
  quick: number;
  /** How fast the flame makes it, and how long a full tank burns. */
  flame: number;
  burns: number;
  /** How soon it reaches its speed, and how high it jumps. */
  start: number;
  hop: number;
  /** What it weighs when others touch it, and what rock costs it. */
  weight: number;
  rock: number;
}

/** For each place of a lever toward its second end, how much each changes; toward the first the same
 * the other way. */
const BY: Record<LeverId, Partial<Feel>> = {
  line: { pace: -0.018, turn: 0.14, quick: 0.18 },
  flame: { flame: -0.03, burns: 0.3 },
  weight: { start: -0.09, hop: -0.1, weight: 0.4, rock: -0.2 },
};

const PLAIN: Readonly<Feel> = {
  pace: 1,
  turn: 1,
  quick: 1,
  flame: 1,
  burns: 1,
  start: 1,
  hop: 1,
  weight: 1,
  rock: 1,
};

export function feelOf(t: Tune): Feel {
  const f = { ...PLAIN };
  for (const id of LEVER_IDS)
    for (const [k, by] of Object.entries(BY[id])) f[k as keyof Feel] += by * t[id];
  return f;
}

const KEY = 'ride.tune';

function kept(): Partial<Record<string, Partial<Tune>>> {
  try {
    const all = JSON.parse(window.localStorage.getItem(KEY) ?? '{}');
    return all && typeof all === 'object' ? all : {};
  } catch {
    // Shut off, or not ours: every bike as it came.
    return {};
  }
}

/** How the bike of whoever you race as was left after their last race. */
export function loadTune(who: string): Tune {
  const was = kept()[who];
  const t = asItCame();
  for (const id of LEVER_IDS) {
    const at = was?.[id];
    if (typeof at === 'number' && Number.isFinite(at)) t[id] = held(at);
  }
  return t;
}

export function keepTune(who: string, tune: Tune) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...kept(), [who]: tune }));
  } catch {
    // Storage may be shut off; the next race then begins with the bike as it came.
  }
}
