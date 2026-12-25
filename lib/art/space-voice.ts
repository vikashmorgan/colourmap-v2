/**
 * Space mode voices and the war round you (docs/specs/drive-space.md, "Round 8"): the commander
 * speaks as you enter a zone, the pirate captain cuts in now and then, and the battlefield is at
 * war: far explosions round the fleets, flak fields round the dreadnought you must fly round.
 *
 * Asked 2026-12-21: "more messages from the mothership commanders as you fight and as you enter
 * zones and areas … not taking too much of your space on the phone", "the enemy commander can speak
 * on the radio … trash talk you … not too cheesy … badass", "explosions in the battlefield … you
 * have to navigate around them and you see them in the distance".
 */

import { OASIS } from './mars-oasis';
import {
  type Battle,
  type BattleEvent,
  type CrewId,
  damage,
  dist,
  GATE_SPACE,
  hullDistance,
  playerOf,
  REPAIR_AT,
  rng,
  type Vec3,
  WORLD,
} from './space';
import { NOVA_AT, NOVA_ZONE } from './space-supernova';
import { SWARM_AT } from './space-swarm';

export type ZoneId = 'belt' | 'nova' | 'gate' | 'lights' | 'dread' | 'home' | 'oasis';

/** What the commander says as you enter each zone. */
export const ZONE_LINES: Record<ZoneId, { who: CrewId; text: string }> = {
  belt: { who: 'commander', text: 'Entering the belt. Watch the big rocks, use them for cover.' },
  nova: { who: 'commander', text: 'Supernova zone. Hold it and your guns burn hotter.' },
  gate: { who: 'base', text: 'Mars gate ahead. Fly through and the fight moves to the desert.' },
  lights: { who: 'base', text: 'The lights are close. Keep your guns cold.' },
  dread: { who: 'commander', text: 'You are under the dreadnought. Its guns cover every angle.' },
  home: { who: 'base', text: 'Welcome home. The carrier crew can patch you up.' },
  oasis: { who: 'base', text: 'You found the oasis. Fly low over the blue hole, it goes deep.' },
};

/** A zone speaks at most once in this many seconds. */
export const ZONE_QUIET = 40;
/** The captain cuts in no more often than this, and by himself every so often. */
export const CAPTAIN_QUIET = 18;
export const CAPTAIN_EVERY = 55;

/** Cold and short (never cheesy). */
export const CAPTAIN_LINES = {
  close: [
    'Closer, rebel. My guns like it close.',
    'You are flying into my guns.',
    'Turn back while you still have wings.',
  ],
  streak: [
    'Cheap kills. I have more ships than you have luck.',
    'Enjoy it. Every one you down, I replace.',
    'Noted. I will remember your ship.',
  ],
  low: ['Your hull is singing, rebel.', 'I can see your smoke from here.', 'One more pass.'],
  down: ['Scrap. Next.', 'Another one for the belt.', 'That is how rebels end.'],
  idle: [
    'I have buried better pilots than you.',
    'Your carrier is old metal. I will open it like a can.',
    'This sky is mine, rebel.',
    'Keep flying. It makes the hunt longer.',
  ],
} as const;

export type CaptainMood = keyof typeof CAPTAIN_LINES;

export interface Voice {
  zone: ZoneId | null;
  /** Seconds since each zone last spoke. */
  zoneQuiet: Partial<Record<ZoneId, number>>;
  /** Seconds since the captain last spoke, and a count to vary his lines. */
  captainQuiet: number;
  said: number;
  /** Whether he already spoke about your low hull (re-armed once you mend). */
  lowSaid: boolean;
  wasDown: boolean;
}

export function newVoice(): Voice {
  return {
    zone: null,
    zoneQuiet: {},
    captainQuiet: CAPTAIN_QUIET,
    said: 0,
    lowSaid: false,
    wasDown: false,
  };
}

/** Which zone you are in, if any (the first that matches, nearest first in this order). */
export function zoneAt(b: Battle, p: Vec3): ZoneId | null {
  if (b.place === 'mars')
    return Math.hypot(p[0] - OASIS.x, p[2] - OASIS.z) < OASIS.r ? 'oasis' : null;
  if (b.place === 'jungle') return null;
  if (hullDistance(b.motherships[0], p) < 160 || dist(p, REPAIR_AT) < 200) return 'home';
  if (b.motherships[1].hp > 0 && hullDistance(b.motherships[1], p) < 260) return 'dread';
  if (dist(p, NOVA_AT) < NOVA_ZONE + 60) return 'nova';
  if (dist(p, GATE_SPACE.pos) < 260) return 'gate';
  if (dist(p, SWARM_AT) < 520) return 'lights';
  if (Math.abs(p[0]) < 1100 * WORLD && Math.abs(p[1]) < 250 * WORLD && Math.abs(p[2]) < 350 * WORLD)
    return 'belt';
  return null;
}

const say = (b: Battle, who: CrewId, text: string) =>
  b.events.push({ type: 'radio', who, text } satisfies BattleEvent);

/** The captain's next line in a mood (each mood steps through its own lines). */
export function captainLine(mood: CaptainMood, n: number): string {
  const lines = CAPTAIN_LINES[mood];
  return lines[n % lines.length];
}

function captain(b: Battle, v: Voice, mood: CaptainMood, force = false) {
  if (!force && v.captainQuiet < CAPTAIN_QUIET) return;
  say(b, 'captain', captainLine(mood, v.said++));
  v.captainQuiet = 0;
}

/** One step: zone lines on entering, and the captain's cuts. Call after step(). */
export function stepVoice(b: Battle, v: Voice, dt: number) {
  v.captainQuiet += dt;
  for (const z of Object.keys(v.zoneQuiet) as ZoneId[]) v.zoneQuiet[z] = (v.zoneQuiet[z] ?? 0) + dt;
  const you = playerOf(b);
  if (b.phase === 'down' && !v.wasDown) {
    v.wasDown = true;
    captain(b, v, 'down', true);
    return;
  }
  if (b.phase !== 'down') v.wasDown = false;
  if (b.phase !== 'fight' || !you.alive) return;

  const z = zoneAt(b, you.pos);
  if (z !== v.zone) {
    v.zone = z;
    if (z && (v.zoneQuiet[z] ?? ZONE_QUIET) >= ZONE_QUIET) {
      say(b, ZONE_LINES[z].who, ZONE_LINES[z].text);
      v.zoneQuiet[z] = 0;
      if (z === 'dread') captain(b, v, 'close');
      return;
    }
  }
  for (const e of b.events) {
    if (e.type === 'streak' && e.count >= 3) {
      captain(b, v, 'streak');
      return;
    }
  }
  if (you.hp < you.maxHp * 0.3) {
    if (!v.lowSaid) {
      v.lowSaid = true;
      captain(b, v, 'low');
      return;
    }
  } else if (you.hp > you.maxHp * 0.6) v.lowSaid = false;
  if (v.captainQuiet >= CAPTAIN_EVERY) captain(b, v, 'idle');
}

/* ── The war round you ─────────────────────────────────────── */

export interface Flak {
  pos: Vec3;
  /** Seconds to the next burst. */
  next: number;
}

export interface War {
  flak: Flak[];
  /** Seconds to the next far explosion. */
  far: number;
  seed: number;
}

/** A flak burst hurts you within this many metres; how much. */
export const FLAK_RADIUS = 45;
export const FLAK_DMG = 12;
/** Bursts come this often in each field (seconds, plus up to the same again). */
export const FLAK_EVERY = 2.2;
/** Far explosions: how often, and how far from you at the least. */
export const FAR_EVERY = 2.5;
export const FAR_MIN = 700;

/** Where the three flak fields hang: round the pirate dreadnought, on the way in. */
export function flakFields(b: Battle): Vec3[] {
  const m = b.motherships[1].pos;
  return [
    [m[0] - 320, m[1] + 140, m[2] - 420],
    [m[0] + 300, m[1] - 60, m[2] - 380],
    [m[0], m[1] + 260, m[2] - 260],
  ];
}

export function newWar(b: Battle, seed = 3): War {
  return {
    flak: flakFields(b).map((pos, i) => ({ pos, next: 1 + i * 0.7 })),
    far: 1,
    seed,
  };
}

/** One step of the war: flak bursts (they hurt you up close) and far explosions (just looks). */
export function stepWar(b: Battle, w: War, dt: number) {
  if (b.place !== 'space' || b.phase === 'won') return;
  const r = rng(w.seed++);
  const you = playerOf(b);
  for (const f of w.flak) {
    f.next -= dt;
    if (f.next > 0) continue;
    f.next = FLAK_EVERY * (1 + r());
    // A burst somewhere inside the field's 90 m.
    const pos: Vec3 = [
      f.pos[0] + (r() - 0.5) * 180,
      f.pos[1] + (r() - 0.5) * 120,
      f.pos[2] + (r() - 0.5) * 180,
    ];
    b.events.push({ type: 'blast', pos, size: 60, far: false });
    if (you.alive && b.phase === 'fight' && dist(pos, you.pos) < FLAK_RADIUS) {
      damage(b, you, FLAK_DMG);
      b.events.push({ type: 'bump', pos: [...you.pos] });
    }
  }
  w.far -= dt;
  if (w.far <= 0) {
    w.far = FAR_EVERY * (0.5 + r());
    // Somewhere round the line between the two fleets, well away from you.
    const [a, c] = [b.motherships[0].pos, b.motherships[1].pos];
    const t = r();
    let pos: Vec3 = [
      a[0] + (c[0] - a[0]) * t + (r() - 0.5) * 2400,
      a[1] + (c[1] - a[1]) * t + (r() - 0.2) * 900,
      a[2] + (c[2] - a[2]) * t + (r() - 0.5) * 1600,
    ];
    if (dist(pos, you.pos) < FAR_MIN) pos = [pos[0] * -1, pos[1] + 400, pos[2]];
    b.events.push({ type: 'blast', pos, size: 120 + r() * 160, far: true });
  }
}
