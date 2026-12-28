/**
 * How the Mars races ride (docs/specs/drive-canyon-race.md, "How it rides"). Asked 2026-12-28: "SSX
 * games for ride feeling, flow check". What makes those games flow, in our own words: you crouch
 * before a lip and let go on it; a clean landing carries you on; and doing one thing after another
 * without a break makes you faster still. Later that day: "no need for trick flips with bike but good
 * for when you hit walls that you start flipping", so only the rock turns you over. Pure.
 */

/** The rock has thrown you over: head first, or sideways away from it. */
export type TumbleKind = 'over' | 'left' | 'right';
export interface Tumble {
  kind: TumbleKind;
  /** How far through it you are, 0 to 1: then you are upright again. */
  u: number;
}

export interface Flow {
  /** How low you crouch, 0 to 1, and whether you have let go since you last jumped. */
  crouch: number;
  tumble: Tumble | null;
  /** Seconds in the air. */
  aloft: number;
  /** Good things in a row, 0 to MOST_FLOW, and seconds before one is lost. */
  chain: number;
  left: number;
  /** Seconds you have ridden along a pipe. */
  grind: number;
  /** Up a wall (m over its foot): how high now, the highest of this swing, and the speed it has paid. */
  wall: { high: number; peak: number; paid: number };
  /** Speed the last drop off a wall still gives you (m/s). */
  sling: number;
}

/** Seconds a full crouch takes, and how fast it throws you up (m/s), nearly none and full. */
export const CROUCH_TIME = 0.55;
export const HOP = { least: 5, most: 17 };
/** Straight into the rock at this speed (m/s, before the track's own pace) and it throws you over: a
 * scrape along it does not. */
export const HARD = 34;
/** Seconds you tumble, up off the ground, and from how straight into it you go over head first. */
export const TUMBLE_TIME = 1.1;
const HEAD_ON = 0.62;
export const MOST_FLOW = 5;
/** Seconds one step of flow lasts, and how much faster each makes you. */
export const FLOW_LASTS = 7;
export const FLOW_PACE = 0.018;
/** A jump this long (s) counts when it is landed clean. */
export const REAL_JUMP = 1.3;

export const newFlow = (): Flow => ({
  crouch: 0,
  tumble: null,
  aloft: 0,
  chain: 0,
  left: 0,
  grind: 0,
  wall: { high: 0, peak: 0, paid: 0 },
  sling: 0,
});

/** Which way a wall throws you: `into` 0 to 1 how straight you met it, `side` over 0 with it on your
 * left. */
export const thrown = (into: number, side: number): TumbleKind =>
  into > HEAD_ON ? 'over' : side > 0 ? 'right' : 'left';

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

/** What a wall gives back when you drop off it (asked 2026-12-28: "when the curve is going to the left,
 * I need to go on the right side higher up, so I can use this as a boost to come back inside the
 * curve"): m/s for each metre you come down, the most at once, the seconds it lasts, and how high (m)
 * you must have been. */
export const SLING = { per: 3.2, most: 42, lasts: 2.1, least: 4 };
/** One step on or beside a wall: `high` metres up it now, `worth` 0 to 1 how much it counts there,
 * `across` metres moved to the side in this step, `pace` how fast the track is (RaceTrack). Gives the
 * speed you gain (m/s). */
export function offWall(f: Flow, high: number, worth: number, across: number, pace = 1): number {
  const w = f.wall;
  // Only what you ride down counts, not a wall that ends beside you.
  const fell = Math.min(w.high - high, 3.5 * Math.abs(across));
  w.high = high;
  if (high >= w.peak) {
    w.peak = high;
    w.paid = 0;
    return 0;
  }
  if (fell <= 0 || worth <= 0 || w.peak < SLING.least) return 0;
  // From higher up each metre gives more.
  const by = Math.min(
    SLING.most * pace - f.sling,
    SLING.per * pace * fell * worth * Math.min(1.3, 0.4 + w.peak / 14),
  );
  f.sling += by;
  w.paid += by;
  return by;
}
/** Down off a wall: what that swing paid, once, and the next one begins. */
export function swungOff(f: Flow): number {
  const w = f.wall;
  if (w.peak < SLING.least || w.high > w.peak * 0.3) return 0;
  const { paid } = w;
  f.wall = { high: w.high, peak: w.high, paid: 0 };
  return paid;
}
export const fadeSling = (f: Flow, dt: number) => {
  f.sling *= Math.exp(-dt / SLING.lasts);
};

/** How fast letting go of a crouch throws you up. */
export const hopOf = (crouch: number) => HOP.least + (HOP.most - HOP.least) * crouch;

/** The turn a tumble has made of you so far, over how you fly: pitch (+ nose up), roll. */
export function tumbled(t: Tumble | null): [number, number] {
  if (!t) return [0, 0];
  // Thrown over at once, slowly upright again.
  const turn = Math.sin((t.u * Math.PI) / 2) * Math.PI * 2;
  if (t.kind === 'over') return [-turn, 0];
  return [0, t.kind === 'right' ? turn : -turn];
}

/** What a hill under you does to your pace: down it you gain, up it you lose. `rise` is the slope the
 * way you go (radians, + up). */
export const hillPace = (rise: number) => 1 - Math.max(-0.14, Math.min(0.1, 0.55 * Math.sin(rise)));
