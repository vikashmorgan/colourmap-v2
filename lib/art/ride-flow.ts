/**
 * How the Mars races ride (docs/specs/drive-canyon-race.md, "How it rides"). Asked 2026-12-28: "SSX
 * games for ride feeling, flow check". What makes those games flow, in our own words: you crouch
 * before a lip and let go on it; the air is for tricks, and tricks pay for speed; a clean landing
 * carries it on; and doing one thing after another without a break makes you faster still. Pure.
 */

export type TrickKind = 'back' | 'front' | 'left' | 'right' | 'spin';
export interface Trick {
  kind: TrickKind;
  /** How far through it you are, 0 to 1. */
  u: number;
}

export interface Flow {
  /** How low you crouch, 0 to 1, and whether you have let go since you last jumped. */
  crouch: number;
  trick: Trick | null;
  /** Tricks done in this jump, and seconds in the air. */
  tricks: number;
  aloft: number;
  /** Good things in a row, 0 to MOST_FLOW, and seconds before one is lost. */
  chain: number;
  left: number;
  /** Seconds you have ridden along a pipe. */
  grind: number;
  /** Whether the buttons were down on the step before. */
  was: { fire: boolean; up: boolean; down: boolean };
}

/** Seconds a full crouch takes, and how fast it throws you up (m/s), nearly none and full. */
export const CROUCH_TIME = 0.55;
export const HOP = { least: 5, most: 17 };
/** Seconds a trick takes, and how much of it must be done when you land. */
export const TRICK_TIME = 0.72;
export const TRICK_DONE = 0.82;
/** How much flame a trick gives. */
export const TRICK_FLAME = 0.2;
export const MOST_FLOW = 5;
/** Seconds one step of flow lasts, and how much faster each makes you. */
export const FLOW_LASTS = 7;
export const FLOW_PACE = 0.018;
/** What is left of your speed after a landing in the middle of a trick. */
export const ROUGH = 0.68;
/** A jump this long (s) counts when it is landed clean. */
export const REAL_JUMP = 1.3;

export const TRICK_NAMES: Record<TrickKind, string> = {
  back: 'Backflip',
  front: 'Front flip',
  left: 'Roll left',
  right: 'Roll right',
  spin: 'Full turn',
};

export const newFlow = (): Flow => ({
  crouch: 0,
  trick: null,
  tricks: 0,
  aloft: 0,
  chain: 0,
  left: 0,
  grind: 0,
  was: { fire: false, up: false, down: false },
});

/** Which trick the pad asks for this step, on the press and not while it is held. */
export function asks(
  f: Flow,
  pad: { turn: number; climb: number; fire: boolean },
): TrickKind | null {
  const now = { fire: pad.fire, up: pad.climb > 0.6, down: pad.climb < -0.6 };
  const pressed = {
    fire: now.fire && !f.was.fire,
    up: now.up && !f.was.up,
    down: now.down && !f.was.down,
  };
  f.was = now;
  // The brake key and Down can both mean the brake: with a way to go, the way decides.
  if (pressed.down || (pressed.fire && now.down)) return 'front';
  if (pressed.up || (pressed.fire && now.up)) return 'back';
  if (!pressed.fire) return null;
  return pad.turn > 0.3 ? 'right' : pad.turn < -0.3 ? 'left' : 'spin';
}

/** One more good thing in a row. */
export function keepUp(f: Flow) {
  f.chain = Math.min(MOST_FLOW, f.chain + 1);
  f.left = FLOW_LASTS;
}
/** A gate taken clean keeps what you have going, and adds nothing. */
export function holdUp(f: Flow) {
  if (f.chain > 0) f.left = FLOW_LASTS;
}
export function fadeFlow(f: Flow, dt: number) {
  if (f.chain === 0) return;
  f.left -= dt;
  if (f.left > 0) return;
  f.chain--;
  f.left = FLOW_LASTS * 0.5;
}
/** How much faster it makes you. */
export const flowPace = (f: Flow) => 1 + FLOW_PACE * f.chain;

/** How fast letting go of a crouch throws you up. */
export const hopOf = (crouch: number) => HOP.least + (HOP.most - HOP.least) * crouch;

/** The turn a trick has made of you so far, over how you fly: pitch (+ nose up), yaw, roll. */
export function stuntOf(t: Trick | null): [number, number, number] {
  if (!t) return [0, 0, 0];
  // Quick in the middle, easy at both ends.
  const turn = t.u * t.u * (3 - 2 * t.u) * Math.PI * 2;
  if (t.kind === 'back') return [turn, 0, 0];
  if (t.kind === 'front') return [-turn, 0, 0];
  if (t.kind === 'spin') return [0, turn, 0];
  return [0, 0, t.kind === 'right' ? turn : -turn];
}

/** What a hill under you does to your pace: down it you gain, up it you lose. `rise` is the slope the
 * way you go (radians, + up). */
export const hillPace = (rise: number) => 1 - Math.max(-0.14, Math.min(0.1, 0.55 * Math.sin(rise)));
