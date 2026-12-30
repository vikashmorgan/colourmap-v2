/**
 * The second mission of the story, the old biker's Red Lamp Station (docs/specs/drive-story.md, "The
 * Red Lamp Station"): where it happens, its steps, what comes at you, and what is said outside the
 * talk on the toll road (toll-talk.ts). Pure rules: no three.js.
 */

import type { Vec2 } from './lizard-ride';
import { LONE, OLD_ROAD, TANK } from './lone-buildings';
import { LAMP, type Line } from './story';
import { type Effect, type Fate, newTalk, stepToll, type Talk } from './toll-talk';

/** Its steps, in order: each is a save. */
export const LAMP_STEPS = LAMP;
export type LampStep = (typeof LAMP_STEPS)[number];
export const isLampStep = (v: unknown): v is LampStep => LAMP_STEPS.includes(v as LampStep);

/* ── The road ──────────────────────────────────────────────── */

/** An old road, straight over flat sand, away from the low sun, the great fallen ring to its left with the
 * moon in it. It goes by the station and on: "the
 * station's by the side of the road, … not at the end" (Vikash, 2026-12-29). */
export const ROAD_FROM: Vec2 = [-686, 3346];
export const ROAD_YAW = 4.45;
/** How long it is (m); half as wide as it is stands in OLD_ROAD. */
export const ROAD_LONG = 780;
/** A place `ahead` along the road and `left` of its middle. */
export const onRoad = (ahead: number, left = 0): Vec2 => [
  ROAD_FROM[0] + Math.sin(ROAD_YAW) * ahead + Math.cos(ROAD_YAW) * left,
  ROAD_FROM[1] + Math.cos(ROAD_YAW) * ahead - Math.sin(ROAD_YAW) * left,
];
/** How far along the road a place is, and how far left of its middle. */
export function alongRoad([x, z]: Vec2): { ahead: number; left: number } {
  const [dx, dz] = [x - ROAD_FROM[0], z - ROAD_FROM[1]];
  const [s, c] = [Math.sin(ROAD_YAW), Math.cos(ROAD_YAW)];
  return { ahead: dx * s + dz * c, left: dx * c - dz * s };
}

/** Along the road (m): where the scorpion waits, where something is not right, where the postman
 * lies, and where the station's yard begins. */
export const MARKS = { stinger: 130, look: 420, postman: 451, yard: 520 };
export const POSTMAN_AT = onRoad(MARKS.postman, 1.65);
/** Where they wait, behind the space truck that lies half under the sand there (his "Go",
 * 2026-12-29): along, and left. */
export const HIDES: [number, number][] = [
  [480, 13],
  [486, 20],
  [458, 26],
];
/** How far along the road the station stands: to the left of it, its front to the road and the low sun. */
export const STATION_AHEAD = 556;
export const STATION_YAW = ROAD_YAW - Math.PI / 2;
/** A place in the station's own plan (lone-buildings.ts): x on along the road, z toward it. */
export const byStation = (x: number, z: number): Vec2 => onRoad(STATION_AHEAD + x, OLD_ROAD.z - z);
/** The same the other way round: a place on Mars, in the station's plan. */
export function inPlan(p: Vec2): Vec2 {
  const { ahead, left } = alongRoad(p);
  return [ahead - STATION_AHEAD, OLD_ROAD.z - left];
}
/** You walk round what is built there, and under its roof. */
export function holdAtStation(p: Vec2, girth: number): Vec2 {
  let [x, z] = inPlan(p);
  for (const part of LONE.station.parts) {
    if ('post' in part) {
      const [px, pz, r, y0] = part.post;
      const [dx, dz] = [x - px, z - pz];
      const [d, min] = [Math.hypot(dx, dz) || 1e-6, r + girth];
      if (y0 > 2 || d >= min) continue;
      [x, z] = [px + (dx / d) * min, pz + (dz / d) * min];
      continue;
    }
    const [x0, x1, y0, , z0, z1] = part.box;
    // Out by the nearest side.
    const out = [x - x0 + girth, x1 + girth - x, z - z0 + girth, z1 + girth - z];
    if (y0 > 2 || out.some((v) => v <= 0)) continue;
    const least = out.indexOf(Math.min(...out));
    if (least === 0) x = x0 - girth;
    else if (least === 1) x = x1 + girth;
    else if (least === 2) z = z0 - girth;
    else z = z1 + girth;
  }
  return byStation(x, z);
}
export const STATION: Vec2 = byStation(0, 0);
/** The middle of its yard, between the pumps and the door. */
export const YARD = byStation(3, 18.5);

/** The roof of its tower, where the chief waits: how high the deck lies over the yard, how far out you
 * can go, and the dome in its middle with the pipe in it (m). */
export const ROOF = {
  at: byStation(TANK.x, TANK.z),
  deck: TANK.top + 0.9,
  out: 12.1,
  dome: { from: 8.2, to: 7.7, rise: 1.1, high: 2.5 },
  pipe: { at: byStation(TANK.x + 1.4, TANK.z), r: 3.1 },
};
/** A place on that roof: `a` round from its front, + to the station's right, `r` out. */
export const onRoof = (a: number, r: number): Vec2 =>
  byStation(TANK.x + Math.sin(a) * r, TANK.z + Math.cos(a) * r);
/** How high over the yard one stands there. */
export function roofFloor(p: Vec2): number {
  const r = Math.hypot(p[0] - ROOF.at[0], p[1] - ROOF.at[1]);
  const { from, to, rise, high } = ROOF.dome;
  if (r >= from) return ROOF.deck;
  if (r >= to) return ROOF.deck + (rise * (from - r)) / (from - to);
  return ROOF.deck + rise + (high - rise) * (1 - r / to);
}
/** You stay on it, and outside the pipe. */
export function holdOnRoof(p: Vec2, girth: number): Vec2 {
  let [x, z] = p;
  const keep = (at: Vec2, r: number, inside: boolean) => {
    const [dx, dz] = [x - at[0], z - at[1]];
    const d = Math.hypot(dx, dz) || 1e-6;
    if (inside ? d <= r : d >= r) return;
    [x, z] = [at[0] + (dx / d) * r, at[1] + (dz / d) * r];
  };
  keep(ROOF.pipe.at, ROOF.pipe.r + girth, false);
  keep(ROOF.at, ROOF.out - girth / 2, true);
  return [x, z];
}
/** Where the chief waits, where the old biker is tied, and where the first motorbike stands. */
export const CHIEF_AT = onRoof(0.35, 10.2);
export const TIED_AT = onRoof(0.3, 4.4);
export const BIKE_AT = byStation(12.5, 18);

/** The signs along the road: how far, on which side, and what they say. */
export const SIGNS: { ahead: number; left: number; text: string[] }[] = [
  { ahead: 26, left: 8, text: ['RED LAMP', '560 m'] },
  { ahead: 96, left: -8, text: ['FUEL', 'OIL', 'COMPANY'] },
  { ahead: 250, left: 8, text: ['LAST FUEL', 'BEFORE NOTHING'] },
  { ahead: 392, left: -8, text: ['YOU MADE IT'] },
];

/** What you switch on again, in order: each lights one floor. In the yard, along and left. */
export const SWITCHES = [
  { id: 'pumps', name: 'The pumps', at: byStation(-2, 32.4) },
  { id: 'fan', name: 'The big fan', at: byStation(-13, 12.4) },
  { id: 'door', name: 'The back door', at: byStation(-29.5, -5) },
] as const;

/* ── What comes at you ─────────────────────────────────────── */

export type Raider = 'scorpion' | 'scavenger' | 'gunner' | 'treads' | 'warlord';
/** Those on the toll road, before your answers change it. */
export const TOLL_PACK: Raider[] = ['treads', 'scavenger', 'scavenger', 'scavenger', 'gunner'];
/** The two in the yard's shadow, and those who come out of the hall. */
export const YARD_PACK: Raider[] = ['scavenger', 'gunner', 'scavenger', 'scavenger'];
/** Their chief on the roof, and who climbs up after you when he is half beaten. */
export const ROOF_PACK: Raider[] = ['warlord'];

export interface TollFight {
  foes: Raider[];
  /** They come one after the other. */
  single: boolean;
  /** How many begin on the ground, you above them: Treads and the two who held you. */
  down: number;
  /** The part of Treads' life that is gone already. */
  hurt: number;
  /** Seconds before they come at you. */
  slow: number;
  /** One of them stands out in the open. */
  seen: boolean;
  /** Your second gun is gone until they are beaten. */
  bare: boolean;
}
/** The fight, as your answers have made it. */
export function tollFight(effects: Effect[]): TollFight {
  const has = (e: Effect) => effects.includes(e);
  const gone = Number(has('magpie-gone')) + Number(has('small-gone'));
  const foes = [...TOLL_PACK];
  for (let i = 0; i < gone; i++) foes.splice(foes.indexOf('scavenger'), 1);
  return {
    foes,
    single: has('one-by-one'),
    down: 3,
    hurt: 0.3,
    slow: has('gun-gone') ? 2.5 : 0,
    seen: has('gunner-seen'),
    bare: has('gun-gone'),
  };
}

/* ── The steps ─────────────────────────────────────────────── */

export type LampFilm = 'far' | 'look' | 'pulse' | 'kick' | 'key' | 'lit' | 'roof' | 'free' | 'ride';
/** How long each runs (s). */
export const LAMP_FILM_TIME: Record<LampFilm, number> = {
  far: 9.5,
  look: 12.5,
  pulse: 3.6,
  kick: 4.6,
  key: 17,
  lit: 9,
  roof: 6.2,
  free: 28,
  ride: 12,
};
/**
 * Held down, his gun at your head, it all goes slow and the camera turns round you: the page shows one
 * button, and the world waits until you press it. Nothing is lost by taking your time. First the Pulse,
 * learned here (sand, thrown into his eyes); then the kick that sends his gun away and lays him down.
 */
export const PROMPTS = ['pulse', 'kick'] as const;
export type Prompt = (typeof PROMPTS)[number];
export const PROMPT_WORDS: Record<Prompt, { press: string; says: string }> = {
  pulse: {
    press: 'Pulse',
    says: 'There was sand under my hands. And something in it that hummed.',
  },
  kick: { press: 'Kick', says: 'He couldn’t see. I could.' },
};
/** This long the camera has come round before a button is there (s). */
export const PROMPT_AFTER = { pulse: 1.1, kick: 0.35 } satisfies Record<Prompt, number>;
/** How near counts as there (m), and the quiet after a fight (s). */
const THERE = { postman: 4, yard: 21, switch: 3.4 };
const BREATH = 2;

export interface LampRun {
  step: LampStep;
  film: { id: LampFilm; t: number } | null;
  /** The talk on the toll road, while it runs. */
  talk: Talk | null;
  effects: Effect[];
  /** The moment that waits for its button, and how long it has (s). */
  prompt: { id: Prompt; t: number } | null;
  /** After the toll fight: he waits for what you do with him. */
  asks: boolean;
  /** The talk is behind you: whoever loses the fight after it does not hear it again. */
  talked: boolean;
  fate: Fate | null;
  /** They have come out; and the quiet after the last is down. */
  out: boolean;
  wait: number;
  /** How many switches are on. */
  lit: number;
  t: number;
  lost: boolean;
  done: boolean;
}
export type LampEvent =
  | { type: 'step'; step: LampStep }
  | { type: 'film'; film: LampFilm }
  | { type: 'over'; film: LampFilm }
  | { type: 'rush'; foes: Raider[]; fight?: TollFight }
  | { type: 'talk' }
  | { type: 'prompt'; prompt: Prompt }
  | { type: 'fate'; fate: Fate }
  | { type: 'lit'; n: number }
  | { type: 'lost' }
  | { type: 'done' };

const OPENS: Partial<Record<LampStep, LampFilm>> = { signs: 'far', mast: 'roof', bike: 'free' };

export function newLamp(step: LampStep, fate: Fate | null = null): LampRun {
  const film = OPENS[step];
  return {
    step,
    film: film ? { id: film, t: 0 } : null,
    talk: null,
    effects: [],
    prompt: null,
    asks: false,
    talked: false,
    fate,
    out: false,
    wait: 0,
    lit: 0,
    t: 0,
    lost: false,
    done: false,
  };
}

/** Where you stand when a step begins, and the way you face. */
export function lampStart(step: LampStep): { at: Vec2; yaw: number } {
  const ahead: Partial<Record<LampStep, number>> = {
    signs: 4,
    stinger: MARKS.stinger,
    toll: 366,
    yard: MARKS.postman + 6,
  };
  const on = ahead[step];
  if (on !== undefined) return { at: onRoad(on), yaw: ROAD_YAW };
  // In the yard you stand before its door and look at it.
  if (step === 'lamps') return { at: byStation(9, 21), yaw: STATION_YAW + Math.PI };
  const at = onRoof(1.6, 10.2);
  return { at, yaw: Math.atan2(CHIEF_AT[0] - at[0], CHIEF_AT[1] - at[1]) };
}

export function beginLamp(d: LampRun, step: LampStep): LampEvent[] {
  Object.assign(d, newLamp(step, d.fate));
  const out: LampEvent[] = [{ type: 'step', step }];
  if (step === 'stinger') rush(d, ['scorpion'], out);
  if (step === 'mast') rush(d, ROOF_PACK, out);
  if (d.film) out.push({ type: 'film', film: d.film.id });
  return out;
}
/** Get up: the step again, but no talk twice. */
export function againLamp(d: LampRun): LampEvent[] {
  const { step, talked, effects } = d;
  const out = beginLamp(d, step);
  if (step !== 'toll' || !talked) return out;
  Object.assign(d, { talked, effects, lit: 1 });
  fightToll(d, out);
  return out;
}
const enter = (d: LampRun, step: LampStep, out: LampEvent[]) => out.push(...beginLamp(d, step));

function play(d: LampRun, film: LampFilm, out: LampEvent[]) {
  d.film = { id: film, t: 0 };
  out.push({ type: 'film', film });
}
function rush(d: LampRun, foes: Raider[], out: LampEvent[], fight?: TollFight) {
  d.out = true;
  d.wait = BREATH;
  out.push(fight ? { type: 'rush', foes, fight } : { type: 'rush', foes });
}
function ask(d: LampRun, prompt: Prompt, out: LampEvent[]) {
  d.prompt = { id: prompt, t: 0 };
  out.push({ type: 'prompt', prompt });
}
function fightToll(d: LampRun, out: LampEvent[]) {
  const fight = tollFight(d.effects);
  rush(d, fight.foes, out, fight);
}

function filmOver(d: LampRun, film: LampFilm, out: LampEvent[]) {
  d.film = null;
  out.push({ type: 'over', film });
  if (film === 'pulse') ask(d, 'kick', out);
  if (film === 'kick') fightToll(d, out);
  if (film === 'key') d.asks = true;
  if (film === 'lit') enter(d, 'mast', out);
  if (film === 'free') play(d, 'ride', out);
  if (film === 'ride') {
    d.done = true;
    out.push({ type: 'done' });
  }
}
/** Skip. */
export function endLampFilm(d: LampRun): LampEvent[] {
  const out: LampEvent[] = [];
  if (d.film) filmOver(d, d.film.id, out);
  return out;
}

/** The talk is over: it all goes slow. */
export function endTalk(d: LampRun): LampEvent[] {
  const out: LampEvent[] = [];
  if (!d.talk) return out;
  d.effects = d.talk.effects;
  d.talk = null;
  d.talked = true;
  ask(d, 'pulse', out);
  return out;
}

/** The button of this moment, or null while there is none to press. */
export const promptOf = (d: LampRun): Prompt | null =>
  d.prompt && d.prompt.t >= PROMPT_AFTER[d.prompt.id] ? d.prompt.id : null;
/** You press it: what it does is a film of its own. */
export function press(d: LampRun): LampEvent[] {
  const out: LampEvent[] = [];
  const id = promptOf(d);
  if (!id) return out;
  d.prompt = null;
  play(d, id, out);
  return out;
}

/** What you do with the postman. */
export function decide(d: LampRun, fate: Fate): LampEvent[] {
  if (!d.asks) return [];
  d.asks = false;
  d.fate = fate;
  const out: LampEvent[] = [{ type: 'fate', fate }];
  enter(d, 'yard', out);
  return out;
}

/** The switch to go to now. Saved, he has the pumps running before you come. */
export const nextSwitch = (d: LampRun) => SWITCHES[d.lit] ?? null;

/** One step. `foes`: how many are still up. `down`: you have no life left. */
export function stepLamp(
  d: LampRun,
  see: { you: Vec2; foes: number; down: boolean },
  dt: number,
): LampEvent[] {
  const out: LampEvent[] = [];
  if (d.lost || d.done || d.asks) return out;
  if (d.film) {
    d.film.t += dt;
    if (d.film.t >= LAMP_FILM_TIME[d.film.id]) filmOver(d, d.film.id, out);
    return out;
  }
  if (d.prompt) {
    d.prompt.t += dt;
    return out;
  }
  if (d.talk) {
    stepToll(d.talk, dt);
    if (!d.talk.beat) out.push(...endTalk(d));
    return out;
  }
  d.t += dt;
  if (see.down) {
    d.lost = true;
    out.push({ type: 'lost' });
    return out;
  }
  const far = (to: Vec2) => Math.hypot(to[0] - see.you[0], to[1] - see.you[1]);
  if (d.out) {
    if (see.foes > 0) {
      d.wait = BREATH;
      return out;
    }
    d.wait -= dt;
    if (d.wait > 0) return out;
    d.out = false;
    if (d.step === 'stinger') enter(d, 'toll', out);
    else if (d.step === 'toll') play(d, 'key', out);
    else if (d.step === 'yard') enter(d, 'lamps', out);
    else if (d.step === 'mast') enter(d, 'bike', out);
    return out;
  }
  const { ahead } = alongRoad(see.you);
  if (d.step === 'signs' && ahead >= MARKS.stinger) enter(d, 'stinger', out);
  else if (d.step === 'toll') {
    // The look comes once; after it he calls, and you may take your time.
    if (d.lit === 0 && ahead >= MARKS.look) {
      d.lit = 1;
      play(d, 'look', out);
    } else if (far(POSTMAN_AT) < THERE.postman) {
      d.talk = newTalk();
      out.push({ type: 'talk' });
    }
  } else if (d.step === 'yard' && far(YARD) < THERE.yard) rush(d, YARD_PACK, out);
  else if (d.step === 'lamps') {
    const next = nextSwitch(d);
    // The one you saved has rolled ahead: the pumps run already.
    if (next && (far(next.at) < THERE.switch || (d.lit === 0 && d.fate === 'saved'))) {
      d.lit++;
      out.push({ type: 'lit', n: d.lit });
      if (d.lit === SWITCHES.length) play(d, 'lit', out);
    }
  }
  return out;
}

/** Where to go now, or null while there is something else to do. */
export function lampGoal(d: LampRun): { name: string; at: Vec2 } | null {
  if (d.film || d.lost || d.talk || d.prompt || d.asks || d.out || d.done) return null;
  if (d.step === 'signs') return { name: 'The red lamp', at: STATION };
  if (d.step === 'toll')
    return d.lit > 0
      ? { name: 'Somebody is hurt', at: POSTMAN_AT }
      : { name: 'The red lamp', at: STATION };
  if (d.step === 'yard') return { name: 'The station', at: YARD };
  if (d.step === 'lamps') {
    const next = nextSwitch(d);
    return next && { name: next.name, at: next.at };
  }
  return null;
}

/** 0 the gold of the evening, 1 night. The last film brings the morning. */
export const LAMP_DUSK: Record<LampStep, number> = {
  signs: 0.1,
  stinger: 0.2,
  toll: 0.32,
  yard: 0.6,
  lamps: 0.8,
  mast: 0.95,
  bike: 0.3,
};

/* ── What is said ──────────────────────────────────────────── */

/** The old biker, an old bird of the gang in the Rebel town (Vikash, 2026-12-29); his name is not decided. */
export const BIKER = 'The old biker';
export const LAMP_FILM_LINES: Record<LampFilm, Line[]> = {
  far: [
    { at: 0.8, text: 'It was a road once. Somebody had been proud of it.' },
    { at: 4.8, text: 'Far down it a red lamp blinked. Three short, one long.' },
  ],
  look: [
    { at: 1, text: 'Nothing moved. It was the kind of nothing somebody had arranged.' },
    {
      at: 6,
      text: 'A truck that fell out of the sky, and no sand on its step. Somebody uses that step.',
    },
  ],
  pulse: [],
  kick: [],
  key: [
    { at: 0.8, text: 'Take the big one. It was mine. I was going somewhere too.', who: 'Treads' },
    {
      at: 6,
      text: 'Station. Back door, by the big fan. Wipe your feet.',
      who: 'The tag on the key',
    },
    { at: 11, text: 'I left him the other tires. Somebody had to keep them company.' },
  ],
  lit: [
    { at: 0.8, text: 'It coughed first, the way old men do in the morning.' },
    { at: 5, text: 'Then it remembered what it was for.' },
  ],
  roof: [
    { at: 0.8, text: 'He was wearing the old man’s jacket. It didn’t want to be worn by him.' },
  ],
  free: [
    { at: 0.8, text: 'Nine nights I blink that lamp. I get one customer.', who: BIKER },
    { at: 6, text: 'Did you wipe your feet?', who: BIKER },
    {
      at: 10,
      text: 'Under that sheet is the first one I ever had. She leaks and she pulls to the left. So did I.',
      who: BIKER,
    },
    {
      at: 18.5,
      text: 'Third kick. Don’t apologise to her, she hates that. I’m riding with you. The gang in the Rebel town is one bird short.',
      who: BIKER,
    },
  ],
  ride: [
    { at: 2, text: 'She started on the third kick.' },
    { at: 6, text: 'I didn’t apologise.' },
  ],
};
export const LAMP_STEP_LINES: Partial<Record<LampStep, Line[]>> = {
  stinger: [{ at: 0.4, text: 'The road moved. Roads shouldn’t.' }],
  yard: [
    {
      at: 7,
      text: 'Two pumps, a sign with half its letters, and a machine that once sold something cold.',
    },
  ],
};
