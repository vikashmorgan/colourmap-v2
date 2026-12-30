/**
 * Arm wrestling on an oil drum (docs/specs/drive-story-rebels.md). One button: hold it to push, let go to
 * get your breath back. He pushes in waves; between them he tires, and that is when you win. Pure.
 */

export type HisMood = 'holds' | 'pushes' | 'tires';
export interface Wrestle {
  /** Where the hands are: -1 yours is down, 0 straight up, 1 his is down. */
  at: number;
  /** How fast they go (a second). */
  speed: number;
  /** What you have left, 0 to 1. */
  breath: number;
  /** Out of breath: until you have a little again, holding does nothing. */
  spent: boolean;
  mood: HisMood;
  /** Seconds left of it, and which of his moods this is. */
  left: number;
  turn: number;
  /** How often he has beaten you: every time he is a little more sure of himself, and weaker. */
  losses: number;
  over: 'won' | 'lost' | null;
  t: number;
}
export type WrestleEvent = HisMood | 'spent' | 'won' | 'lost';

/** What he does, round and round: how long (s) and how hard he presses (a second). */
const WAVES: readonly { mood: HisMood; time: number; press: number }[] = [
  { mood: 'holds', time: 1.6, press: 0.14 },
  { mood: 'tires', time: 1.7, press: 0.04 },
  { mood: 'pushes', time: 1.7, press: 0.42 },
  { mood: 'tires', time: 2, press: 0.02 },
  { mood: 'holds', time: 1.2, press: 0.17 },
  { mood: 'pushes', time: 1.4, press: 0.48 },
  { mood: 'tires', time: 2.2, press: 0 },
];
/** Your push (a second) and what it costs: it does most, for least, while he is tired. */
const PUSH = { holds: 0.19, pushes: 0.34, tires: 0.42 } as const;
const COST = { holds: 0.5, pushes: 0.45, tires: 0.22 } as const;
/** How fast your breath comes back, and with how much of it you can push again. */
const REST = 0.5;
const AGAIN = 0.25;

export const newWrestle = (losses = 0): Wrestle => ({
  at: 0,
  speed: 0,
  breath: 1,
  spent: false,
  mood: WAVES[0].mood,
  left: WAVES[0].time,
  turn: 0,
  losses,
  over: null,
  t: 0,
});

export function stepWrestle(w: Wrestle, holds: boolean, dt: number): WrestleEvent[] {
  if (w.over || dt <= 0) return [];
  const out: WrestleEvent[] = [];
  w.t += dt;
  w.left -= dt;
  if (w.left <= 0) {
    w.turn++;
    const next = WAVES[w.turn % WAVES.length];
    w.mood = next.mood;
    w.left += next.time;
    out.push(next.mood);
  }
  const { press } = WAVES[w.turn % WAVES.length];
  const pushing = holds && !w.spent && w.breath > 0;
  if (pushing) {
    w.breath = Math.max(0, w.breath - COST[w.mood] * dt);
    if (w.breath === 0) {
      w.spent = true;
      out.push('spent');
    }
  } else {
    w.breath = Math.min(1, w.breath + REST * dt);
    if (w.breath >= AGAIN) w.spent = false;
  }
  // After each time he wins he is lazier; the arm that hangs gives a little by itself.
  const his = press * Math.max(0.4, 1 - 0.22 * w.losses);
  const want = (pushing ? PUSH[w.mood] : 0) - his;
  w.speed += (want - w.speed) * Math.min(1, dt * 7);
  w.at += w.speed * dt;
  if (Math.abs(w.at) >= 1) {
    w.at = Math.sign(w.at);
    w.over = w.at > 0 ? 'won' : 'lost';
    out.push(w.over);
  }
  return out;
}

/** What is said to help you, and only while it helps. */
export function wrestleHint(w: Wrestle, touch: boolean): string {
  if (w.over) return '';
  if (w.spent) return 'Let go. Breathe.';
  if (w.mood === 'tires') return w.breath > 0.2 ? 'He is tired. Push!' : '';
  if (w.mood === 'pushes') return 'He pushes. Hold out, save your breath.';
  return w.t < 4 ? (touch ? 'Hold the button to push' : 'Hold the space bar to push') : '';
}
