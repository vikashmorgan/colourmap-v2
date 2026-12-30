/**
 * The fist fight in the bikers' pit (docs/specs/drive-story-rebels.md), your first in an arena: you
 * punch, you duck under his big swings, and once he reels you may put everything into one blow. Pure.
 * It is a relaxed fight: he shows each swing long before it comes.
 */

/** Your punches, one after the other: when each lands, how long it takes (s), and what it does. */
export const PUNCHES = [
  { id: 'jab', lands: 0.13, lasts: 0.3, hurts: 3 },
  { id: 'cross', lands: 0.15, lasts: 0.36, hurts: 4 },
  { id: 'hook', lands: 0.2, lasts: 0.44, hurts: 5 },
  { id: 'upper', lands: 0.22, lasts: 0.56, hurts: 7 },
] as const;
export type PunchId = (typeof PUNCHES)[number]['id'];
/** The one with everything in it. */
export const HAYMAKER = { lands: 0.62, lasts: 1.05, hurts: 18 } as const;
/** You are under it from `from` to `to` (s). */
export const DUCK = { from: 0.03, to: 0.5, lasts: 0.6 } as const;
/** His: how long he shows it, how long the arm is on its way, how long he takes after it. */
export const SWINGS = {
  hook: { shows: 0.85, comes: 0.16, after: 0.55, hurts: 13 },
  straight: { shows: 0.7, comes: 0.13, after: 0.5, hurts: 10 },
  slam: { shows: 1.15, comes: 0.2, after: 0.8, hurts: 19 },
} as const;
export type SwingId = keyof typeof SWINGS;
const ORDER: SwingId[] = ['hook', 'slam', 'straight', 'hook', 'straight', 'straight', 'slam'];
/** He stands behind his fists this long before the next; hitting his guard makes him answer sooner. */
const WAITS = [1.5, 1.1, 1.3, 1, 1.2, 0.8, 1.4];
const IMPATIENT = 0.22;
/** What gets through his fists, and what lands while he draws back. */
const THROUGH = { guards: 0.3, shows: 0.6, after: 1, reels: 1.15 } as const;
/** Swinging at nothing he reels this long, and at the end, when one blow is missing (s). */
const REELS = { missed: 2.3, last: 7 } as const;
/** With so little left he can only be put down by the big one. */
const LAST = 14;

export interface Fight {
  t: number;
  over: 'won' | 'lost' | null;
  losses: number;
  you: {
    life: number;
    act: PunchId | 'haymaker' | 'duck' | 'hurt' | 'ready';
    /** Seconds in it, and whether it has landed. */
    s: number;
    done: boolean;
    /** Which punch comes next, and how long that holds (s). */
    chain: number;
    keeps: number;
    /** Pressed a little too early: it follows at once. */
    asked: boolean;
  };
  him: {
    life: number;
    act: 'guards' | 'shows' | 'swings' | 'after' | 'reels' | 'down';
    s: number;
    /** The one he shows or swings, and how many he has thrown. */
    swing: SwingId;
    thrown: number;
    waits: number;
    /** Seconds since something hit him, for how he takes it, and how hard (0 to 1). */
    hit: number;
    hard: number;
    /** One blow is missing. */
    last: boolean;
  };
}
export type FightEvent =
  | { type: 'swish' }
  | { type: 'hit'; punch: PunchId | 'haymaker'; hard: number; guarded: boolean }
  | { type: 'shows'; swing: SwingId }
  | { type: 'missed' }
  | { type: 'hurt'; hard: number }
  | { type: 'last' }
  | { type: 'over'; won: boolean };

export const newFight = (losses = 0): Fight => ({
  t: 0,
  over: null,
  losses,
  you: { life: 100, act: 'ready', s: 0, done: true, chain: 0, keeps: 0, asked: false },
  him: {
    life: 100,
    act: 'guards',
    s: 0,
    swing: ORDER[0],
    thrown: 0,
    waits: 1.8,
    hit: 9,
    hard: 0,
    last: false,
  },
});

const lasts = (act: Fight['you']['act']) => {
  if (act === 'ready') return 0;
  if (act === 'duck') return DUCK.lasts;
  if (act === 'hurt') return 0.4;
  if (act === 'haymaker') return HAYMAKER.lasts;
  return (PUNCHES.find((p) => p.id === act) as (typeof PUNCHES)[number]).lasts;
};
const idle = (f: Fight) => f.you.act === 'ready' && !f.over;
/** The big one can only be thrown at somebody who reels. */
export const canFinish = (f: Fight) =>
  !f.over && f.him.act === 'reels' && f.you.act !== 'haymaker' && f.you.act !== 'hurt';

function begin(f: Fight, act: Fight['you']['act']) {
  Object.assign(f.you, { act, s: 0, done: false, asked: false });
}
export function punch(f: Fight): boolean {
  if (f.over) return false;
  if (!idle(f)) {
    // Not lost: it comes as soon as this one is done.
    if (f.you.act !== 'haymaker' && f.you.act !== 'hurt') f.you.asked = true;
    return false;
  }
  begin(f, PUNCHES[f.you.keeps > 0 ? f.you.chain : 0].id);
  return true;
}
/** Down under it: out of any punch that has landed, or has not begun to. */
export function duck(f: Fight): boolean {
  const { act, done } = f.you;
  if (f.over || act === 'duck' || act === 'hurt' || (act === 'haymaker' && !done)) return false;
  begin(f, 'duck');
  return true;
}
export function finish(f: Fight): boolean {
  if (!canFinish(f)) return false;
  begin(f, 'haymaker');
  return true;
}

const go = (f: Fight, act: Fight['him']['act']) => {
  f.him.act = act;
  f.him.s = 0;
};
/** He gives you more time after each lost fight. */
export const slower = (f: Fight) => 1 + 0.22 * Math.min(3, f.losses);

function land(f: Fight, out: FightEvent[]) {
  const { you, him } = f;
  const big = you.act === 'haymaker';
  const what = big ? HAYMAKER : (PUNCHES.find((p) => p.id === you.act) as (typeof PUNCHES)[number]);
  you.done = true;
  const guarded = him.act === 'guards';
  const share = him.act === 'swings' ? THROUGH.shows : him.act === 'down' ? 0 : THROUGH[him.act];
  him.hit = 0;
  him.hard = big ? 1 : (what.hurts / 7) * share;
  out.push({ type: 'hit', punch: you.act as PunchId, hard: him.hard, guarded });
  if (big && (him.last || him.life <= HAYMAKER.hurts)) {
    him.life = 0;
    go(f, 'down');
    f.over = 'won';
    out.push({ type: 'over', won: true });
    return;
  }
  him.life = Math.max(LAST, him.life - what.hurts * share);
  if (guarded) him.waits = Math.max(0.15, him.waits - IMPATIENT);
  if (him.life <= LAST && !him.last) {
    him.last = true;
    go(f, 'reels');
    out.push({ type: 'last' });
  } else if (big) go(f, 'after');
  if (!big) {
    you.chain = (PUNCHES.findIndex((p) => p.id === you.act) + 1) % PUNCHES.length;
    you.keeps = 0.95;
  }
}

function yours(f: Fight, dt: number, out: FightEvent[]) {
  const { you } = f;
  you.keeps = Math.max(0, you.keeps - dt);
  if (you.act === 'ready') return;
  you.s += dt;
  const at = you.act === 'haymaker' ? HAYMAKER.lands : PUNCHES.find((p) => p.id === you.act)?.lands;
  if (!you.done && at !== undefined && you.s >= at) land(f, out);
  if (you.s < lasts(you.act)) return;
  const { asked } = you;
  Object.assign(you, { act: 'ready', s: 0, done: true, asked: false });
  if (asked) punch(f);
}

function his(f: Fight, dt: number, out: FightEvent[]) {
  const { him, you } = f;
  him.s += dt;
  him.hit += dt;
  const swing = SWINGS[him.swing];
  if (him.act === 'guards' && him.s >= him.waits) {
    him.swing = ORDER[him.thrown % ORDER.length];
    him.thrown++;
    go(f, 'shows');
    out.push({ type: 'shows', swing: him.swing });
  } else if (him.act === 'shows' && him.s >= swing.shows * slower(f)) {
    go(f, 'swings');
    out.push({ type: 'swish' });
  } else if (him.act === 'swings' && him.s >= swing.comes) {
    const under = you.act === 'duck' && you.s >= DUCK.from && you.s <= DUCK.to;
    if (under) {
      go(f, 'reels');
      out.push({ type: 'missed' });
      return;
    }
    you.life = Math.max(0, you.life - swing.hurts / slower(f));
    begin(f, 'hurt');
    you.done = true;
    you.chain = 0;
    out.push({ type: 'hurt', hard: swing.hurts / 19 });
    go(f, 'after');
    if (you.life > 0) return;
    f.over = 'lost';
    out.push({ type: 'over', won: false });
  } else if (
    (him.act === 'after' && him.s >= swing.after) ||
    (him.act === 'reels' &&
      him.s >= (him.last ? REELS.last : REELS.missed) &&
      you.act !== 'haymaker')
  ) {
    // Whoever lets him, gets him back on his feet.
    if (him.act === 'reels' && him.last) {
      him.last = false;
      him.life = LAST * 2;
    }
    him.waits = WAITS[him.thrown % WAITS.length] * slower(f);
    go(f, 'guards');
  }
}

export function stepFight(f: Fight, dt: number): FightEvent[] {
  if (f.over) {
    f.him.s += dt;
    f.him.hit += dt;
    f.you.s += dt;
    return [];
  }
  const out: FightEvent[] = [];
  f.t += dt;
  yours(f, dt, out);
  if (!f.over) his(f, dt, out);
  return out;
}

/** What helps now, in a few words. */
export function fightHint(f: Fight): string {
  if (f.over) return '';
  if (f.him.last && f.him.act === 'reels') return 'He is done. Put everything into one';
  if (f.him.act === 'shows') return 'Here it comes. Duck';
  if (f.him.act === 'reels') return 'He reels. Hit him now';
  if (f.t < 7) return 'Punch. When he draws back, duck';
  return '';
}
