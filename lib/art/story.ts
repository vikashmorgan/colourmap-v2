/**
 * The story's opening (docs/specs/drive-story.md): its steps, where they happen on Mars, and what is
 * said. Pure rules: no three.js.
 */

import type { Vec2 } from './lizard-ride';

/** The steps, in order. A save holds the furthest one reached. */
export const STEPS = [
  'fight',
  'crash',
  'walk',
  'sand',
  'ambush',
  'chief',
  'camp',
  'gap',
  'outpost',
  'tower',
  'bend',
  'ledge',
  'boss',
  'top',
  'lake',
  'guest',
  'signs',
  'stinger',
  'toll',
  'yard',
  'lamps',
  'mast',
  'bike',
  'rebels',
  'drinks',
  'shop',
  'lap',
  'pit',
  'downed',
] as const;
export type Step = (typeof STEPS)[number];
export const STEP_NAMES: Record<Step, string> = {
  fight: 'The fight above Mars',
  crash: 'The crash',
  walk: 'The wreck',
  sand: 'What lives in the sand',
  ambush: 'The lizard men',
  chief: 'The chief',
  camp: 'The lizard men’s camp',
  gap: 'The gap in the rocks',
  outpost: 'The hidden outpost',
  tower: 'The radio tower',
  bend: 'The long bend',
  ledge: 'The Boxer’s ledge',
  boss: 'The Boss',
  top: 'Up the tower',
  lake: 'The house on the lake',
  guest: 'Crocodile Jack’s morning',
  signs: 'The road to the red lamp',
  stinger: 'What lives under the road',
  toll: 'The toll road',
  yard: 'The Red Lamp Station',
  lamps: 'Three switches',
  mast: 'The roof',
  bike: 'The first motorbike',
  rebels: 'The bikers’ bar',
  drinks: 'The shots',
  shop: 'The bike shop',
  lap: 'The first race',
  pit: 'The pit',
  downed: 'One of them',
};
/** The first mission, by the stretches of the way up (lib/art/cover-fight.ts): a save for each. */
export const CLIMB = ['tower', 'bend', 'ledge', 'boss', 'top'] as const satisfies Step[];
/** The second mission, the old biker's station (lib/art/red-lamp.ts): a save for each of its parts. */
export const LAMP = [
  'signs',
  'stinger',
  'toll',
  'yard',
  'lamps',
  'mast',
  'bike',
] as const satisfies Step[];
/** The third mission, the bikers of the Rebel town (docs/specs/drive-story-rebels.md). */
export const REBEL = ['rebels', 'drinks', 'shop', 'lap', 'pit'] as const satisfies Step[];
export type RebelStep = (typeof REBEL)[number];
export const isRebelStep = (v: Step): v is RebelStep => REBEL.includes(v as RebelStep);
/** Which stretch a step begins, or -1 for one that is not on the mountain. */
export const stretchOf = (step: Step) => CLIMB.indexOf(step as (typeof CLIMB)[number]);
export const isStep = (v: unknown): v is Step => STEPS.includes(v as Step);
export const after = (a: Step, b: Step) => STEPS.indexOf(a) > STEPS.indexOf(b);

/* ── Above Mars ────────────────────────────────────────────── */

/** Pirates to shoot down before the way is free, and how near the point counts as there (m). */
export const FIGHT = { kills: 3, near: 260 };

/* ── In the desert ─────────────────────────────────────────── */

/** Where the ship comes to rest, and the way it slid. */
export const WRECK: { at: Vec2; yaw: number } = { at: [-675, 2500], yaw: -0.6 };
/** A place `ahead` of the ship's middle and `left` of it. */
function byShip(ahead: number, left: number): Vec2 {
  const [s, c] = [Math.sin(WRECK.yaw), Math.cos(WRECK.yaw)];
  return [WRECK.at[0] + s * ahead + c * left, WRECK.at[1] + c * ahead - s * left];
}
/** Where a story taken up again begins: the crest with a wide view, and the hollow of the lizard men.
 * And the way into the rocks. */
export const CREST: Vec2 = [-742, 2632];
export const HOLLOW: Vec2 = [-615, 2700];
export const GAP: Vec2 = [-655, 2872];
/** Their fire, by the great rock; and the mountain they show you from there, under the low sun. */
export const CAMP: Vec2 = [-648, 2762];
export const PEAK: Vec2 = [1450, 2650];
/** The ship's radio, thrown out before its nose. */
export const RADIO = byShip(13.6, 1.6);
/** The way into the camp, and where you stand at its fire: by the angle from the fire. */
const COMES_IN = 2.65;
const beside = (off: number): Vec2 => [
  CAMP[0] + Math.sin(COMES_IN) * off,
  CAMP[1] + Math.cos(COMES_IN) * off,
];
/** Where you stand at their fire. */
const FIRESIDE = beside(5.4);
/** How near a place counts as there (m). */
const THERE = { fire: 6.5, gap: 16 };
/**
 * From the wreck you walk any way you like (asked 2026-12-27: "I can go any direction and they attack me
 * from there"), and what is to come finds you. Metres walked: until the wide view, on the first dune
 * that has one, and at the latest; in the quiet before the ambush. Whoever only stands there is found
 * after `wait` seconds, and whoever comes this near to the lizard men's camp, at once.
 */
export const ROAM = { view: 170, most: 260, quiet: 120, wait: 40, home: 85 };

export type Danger = 'scorpion' | 'scuttler' | 'lizardman' | 'chief';
/** What comes in each rush, and the quiet before it (s). */
export const RUSHES: Partial<Record<Step, { wait: number; foes: Danger[] }[]>> = {
  sand: [
    { wait: 8, foes: ['scorpion'] },
    { wait: 5, foes: ['scorpion', 'scuttler', 'scuttler', 'scuttler'] },
  ],
  ambush: [
    { wait: 0, foes: ['lizardman', 'lizardman', 'lizardman'] },
    { wait: 1.6, foes: ['lizardman', 'lizardman', 'lizardman', 'lizardman'] },
  ],
  chief: [{ wait: 0, foes: ['chief'] }],
};
/** The chief wins at the latest after this long (s). */
export const CHIEF_TIME = 45;
/** Quiet after a step's last foe is down (s). */
const BREATH = 2.5;

export type Film =
  | 'crash'
  | 'wake'
  | 'radio'
  | 'vista'
  | 'rise'
  | 'chief'
  | 'talk'
  | 'camp'
  | 'lights'
  | 'gap'
  | 'arrive';
/** How long each runs (s); the talk lasts until you have answered. */
export const FILM_TIME: Record<Film, number> = {
  crash: 16.5,
  wake: 11,
  radio: 17,
  vista: 12,
  rise: 4.2,
  chief: 4.6,
  talk: Number.POSITIVE_INFINITY,
  camp: 9,
  lights: 14,
  gap: 10.8,
  arrive: 9.5,
};

export interface Desert {
  step: Step;
  film: { id: Film; t: number } | null;
  /** The rush that is on or due, seconds until it comes, whether it is out. */
  rush: number;
  wait: number;
  out: boolean;
  /** Seconds in this step that were played, not filmed. */
  t: number;
  /** You are down: the step begins again. */
  lost: boolean;
  /** Metres you walked in this step, and where you were last. */
  walked: number;
  was: Vec2 | null;
}
export type DesertEvent =
  | { type: 'step'; step: Step }
  | { type: 'film'; film: Film }
  | { type: 'over'; film: Film }
  | { type: 'rush'; foes: Danger[]; n: number }
  | { type: 'lost' };

/** The film each step opens with. */
const OPENS: Partial<Record<Step, Film>> = {
  crash: 'crash',
  walk: 'wake',
  chief: 'chief',
  camp: 'camp',
};

export function newDesert(step: Step): Desert {
  // The fight is not the desert's: whoever comes from there comes down.
  const at = step === 'fight' ? 'crash' : step;
  const film = OPENS[at];
  return {
    step: at,
    film: film ? { id: film, t: 0 } : null,
    rush: 0,
    wait: RUSHES[at]?.[0]?.wait ?? 0,
    out: false,
    t: 0,
    lost: false,
    walked: 0,
    was: null,
  };
}

/** Where you stand when a step begins, and the way you face. */
export function startOf(step: Step): { at: Vec2; yaw: number } {
  const toward = (a: Vec2, b: Vec2) => Math.atan2(b[0] - a[0], b[1] - a[1]);
  switch (step) {
    case 'sand':
      return { at: CREST, yaw: toward(CREST, HOLLOW) };
    case 'ambush': {
      const yaw = toward(CREST, HOLLOW);
      const at: Vec2 = [HOLLOW[0] - Math.sin(yaw) * 60, HOLLOW[1] - Math.cos(yaw) * 60];
      return { at, yaw };
    }
    case 'chief':
      return { at: HOLLOW, yaw: toward(HOLLOW, GAP) };
    case 'camp': {
      const at = beside(36);
      return { at, yaw: toward(at, CAMP) };
    }
    case 'gap':
    case 'outpost': {
      const at = FIRESIDE;
      return { at, yaw: toward(at, GAP) };
    }
    default: {
      // By the wreck's nose, a little to its side.
      return { at: byShip(13, 5), yaw: toward(WRECK.at, CREST) };
    }
  }
}

/** Where to go now, or null while there is something else to do. */
export function goalOf(d: Desert): { name: string; at: Vec2 } | null {
  if (d.film || d.lost) return null;
  if (d.step === 'camp') return { name: 'Their fire', at: FIRESIDE };
  if (d.step === 'gap') return { name: 'The canyon', at: GAP };
  return null;
}

/** What to do while there is nowhere you have to go. */
export function taskOf(d: Desert): string | null {
  if (d.film || d.lost || d.out) return null;
  if (d.step === 'walk') return 'Walk, any way you like';
  if (d.step === 'sand' || (d.step === 'ambush' && d.rush === 0)) return 'Keep walking';
  return null;
}

/** 0 the gold of the crash, 1 dusk. */
export const DUSK: Partial<Record<Step, number>> = {
  fight: 0,
  crash: 0,
  walk: 0,
  sand: 0.15,
  ambush: 0.4,
  chief: 0.6,
  camp: 0.92,
  gap: 0.96,
  outpost: 1,
};

/** A step begins, the first one or the next. */
export function begin(d: Desert, step: Step): DesertEvent[] {
  Object.assign(d, newDesert(step));
  const out: DesertEvent[] = [{ type: 'step', step: d.step }];
  // The chief comes up out of the sand while his film runs.
  if (d.step === 'chief') send(d, out);
  if (d.film) out.push({ type: 'film', film: d.film.id });
  return out;
}

const enter = (d: Desert, step: Step, out: DesertEvent[]) => out.push(...begin(d, step));

function play(d: Desert, film: Film, out: DesertEvent[]) {
  d.film = { id: film, t: 0 };
  out.push({ type: 'film', film });
}

/** What follows a film once it is over. */
function filmOver(d: Desert, film: Film, out: DesertEvent[]) {
  d.film = null;
  out.push({ type: 'over', film });
  if (film === 'wake') play(d, 'radio', out);
  if (film === 'crash') enter(d, 'walk', out);
  if (film === 'vista') enter(d, 'sand', out);
  if (film === 'talk') enter(d, 'camp', out);
  if (film === 'lights') {
    enter(d, 'gap', out);
    play(d, 'gap', out);
  }
  if (film === 'arrive') enter(d, 'outpost', out);
}

function send(d: Desert, out: DesertEvent[]) {
  const rush = RUSHES[d.step]?.[d.rush];
  if (!rush) return;
  d.out = true;
  out.push({ type: 'rush', foes: rush.foes, n: d.rush });
}

/** Ends the film that runs: Skip, or your answer to the chief. */
export function endFilm(d: Desert): DesertEvent[] {
  const out: DesertEvent[] = [];
  if (d.film) filmOver(d, d.film.id, out);
  return out;
}

/** One step. `foes`: how many are still up. `down`: you have no life left. */
export function stepDesert(
  d: Desert,
  see: { you: Vec2; foes: number; down: boolean /** The wide view lies open. */; open?: boolean },
  dt: number,
): DesertEvent[] {
  const out: DesertEvent[] = [];
  if (d.lost || d.step === 'outpost') return out;
  if (d.film) {
    d.film.t += dt;
    if (d.film.t >= FILM_TIME[d.film.id]) filmOver(d, d.film.id, out);
    return out;
  }
  d.t += dt;
  if (d.step === 'chief' && d.out && (see.down || d.t > CHIEF_TIME)) {
    play(d, 'talk', out);
    return out;
  }
  if (see.down) {
    d.lost = true;
    out.push({ type: 'lost' });
    return out;
  }
  const far = (to: Vec2) => Math.hypot(to[0] - see.you[0], to[1] - see.you[1]);
  if (d.was) d.walked += far(d.was);
  d.was = [...see.you];
  const quiet = (d.step === 'walk' || d.step === 'sand' || d.step === 'ambush') && !d.out;
  if (quiet && d.rush === 0) {
    const home = far(CAMP) < ROAM.home;
    const found = d.step === 'ambush' && (d.walked >= ROAM.quiet || d.t >= ROAM.wait);
    if (home || found) {
      if (d.step !== 'ambush') enter(d, 'ambush', out);
      // They come up while the film of it runs.
      send(d, out);
      play(d, 'rise', out);
      return out;
    }
  }
  if (d.step === 'walk' && d.walked >= (see.open ? ROAM.view : ROAM.most)) play(d, 'vista', out);
  if (d.step === 'camp' && far(CAMP) < THERE.fire) play(d, 'lights', out);
  if (d.step === 'gap' && far(GAP) < THERE.gap) play(d, 'arrive', out);
  const rushes = RUSHES[d.step];
  if (!rushes) return out;
  if (d.out) {
    if (see.foes > 0) return out;
    d.out = false;
    d.rush++;
    d.wait = rushes[d.rush]?.wait ?? BREATH;
    return out;
  }
  if (d.step === 'ambush' && d.rush === 0) return out;
  d.wait -= dt;
  if (d.wait > 0) return out;
  if (d.rush < rushes.length) send(d, out);
  else enter(d, STEPS[STEPS.indexOf(d.step) + 1], out);
  return out;
}

/* ── What is said ──────────────────────────────────────────── */

export interface Line {
  /** Seconds into its part of the story. */
  at: number;
  text: string;
  /** Who speaks; left out, you do. */
  who?: string;
}

/** Between the pirates' fire and the mountain; between the tower and the lake; and at the end of the road. */
export const ROAD = [
  'He went back in to his lamp. Somebody has to be home when people turn up.',
  'I had no name, a small gun and a red light to walk at. Men have started with less.',
];
export const SOUTH = [
  'The machines were quiet. The tower had kept its book of names for forty years, and my page was torn out.',
  'Sold, it said there. To Crocodile Jack, at the house on the lake.',
  'The saxophone had a line in it too, and no name either. It said the same house.',
];
export const RIDDEN_OUT =
  'He rode on my left, because she pulls to the left and he wanted to be there when she did. The gang in the Rebel town was one bird short. We went to tell them which one.';
/** The bikers have taken you in, and nobody has asked yet whose side they are on. */
export const ONE_OF_US =
  'Hammer slept it off under the drum and woke up my friend. They gave me a jacket. It had somebody else’s name in it, which was still one name more than I had.';

/** While the great dish plays what it caught, in time with /sounds/tower/dish.mp3. */
export const DISH_LINES: Line[] = [
  { at: 0.6, text: 'The dish had stopped at an empty piece of sky. It wasn’t empty.' },
  { at: 6.4, text: 'The saxophone again.' },
  { at: 13.4, text: 'It was no tape. I heard him breathe.' },
  // Between these two is the hole where the high note was.
  { at: 36, text: 'He came to the note he had missed, and left it where it was.' },
  { at: 60.2, text: 'Then somebody switched him off.' },
];

/** What the chief is called over his words. */
export const CHIEF_NAME = 'The chief';

/** While you fly. */
export const FIGHT_LINES: Record<'open' | 'free' | 'hit', Line[]> = {
  open: [
    { at: 0.5, text: 'Mars. It was red, the way they all said it would be.' },
    { at: 5, text: 'Then the pirates came round it.' },
  ],
  free: [{ at: 0.3, text: 'Three down. There was a way through, close to the planet. I took it.' }],
  hit: [{ at: 0.2, text: 'Pirates shoot red. Pirates shoot green. This was gold.' }],
};

export const FILM_LINES: Record<Film, Line[]> = {
  crash: [
    { at: 0.6, text: 'She came down the way drunks come down stairs.' },
    { at: 5, text: 'Every step.' },
    { at: 14.4, text: 'And then the floor.' },
  ],
  wake: [
    { at: 1.2, text: 'Then it was quiet, and there was smoke.' },
    { at: 6, text: 'I got up. Nobody clapped.' },
  ],
  // The nine seconds between are his.
  radio: [
    { at: 0.2, text: 'The radio was broken. It played a saxophone.' },
    { at: 11, text: 'He went up for a note, missed it, and went on. Where he went was better.' },
  ],
  // The wide view is the music's.
  vista: [{ at: 9.6, text: 'My shoulder was still burning. I put it out.' }],
  rise: [{ at: 0.4, text: 'Cloth, in the sand. Nobody hangs washing out here.' }],
  chief: [{ at: 0.8, text: 'The rest of them stepped back. That is never a good sign.' }],
  talk: [],
  camp: [
    { at: 1.4, text: 'He could have finished it. He took me home instead.' },
    { at: 5.6, text: 'They had my wing already. It had washing on it.' },
  ],
  lights: [
    { at: 0.8, text: 'You came to look for something. Look there.', who: CHIEF_NAME },
    {
      at: 5.2,
      text: 'The mountain, under the sun. Machines took the tower on it.',
      who: CHIEF_NAME,
    },
    { at: 10, text: 'It talks all night and says nothing.', who: CHIEF_NAME },
  ],
  gap: [
    {
      at: 0.6,
      text: 'And there, where the smoke is: people. Pirates, but they have a fire. Start small.',
      who: CHIEF_NAME,
    },
    {
      at: 6.8,
      text: 'One of them wears a hat and finds people. Let him find you.',
      who: CHIEF_NAME,
    },
  ],
  arrive: [{ at: 4.2, text: 'Somebody was up there. He had a hat on. He didn’t wave.' }],
};
export const STEP_LINES: Partial<Record<Step, Line[]>> = {
  // His memories are his own, and he never doubts them. Only the name is gone.
  walk: [
    { at: 1.5, text: 'I remembered a kitchen, and rain, and a hand in mine. Warm.' },
    { at: 8, text: 'I looked at the hand I had now.' },
    { at: 12.5, text: 'Everything was there except my name.' },
  ],
  sand: [{ at: 0.8, text: 'Then the sand moved.' }],
  chief: [{ at: 2, text: 'My shots slid off him like rain.' }],
};

export type Answer = 'man' | 'neither' | 'unknown';
export const isAnswer = (v: unknown): v is Answer =>
  v === 'man' || v === 'neither' || v === 'unknown';
/** What the chief says when you are down, what you can say, and what he says to that. */
export const TALK = {
  asks: [
    'You fight like a pirate. You fell out of the sky like a rebel.',
    'I have buried plenty of both. Who are you?',
  ],
  answers: [
    { id: 'man', text: 'A man.' },
    { id: 'neither', text: 'Not a pirate. Not a rebel.' },
    { id: 'unknown', text: 'I don’t know.' },
  ] satisfies { id: Answer; text: string }[],
  replies: {
    man: 'Under all that paint? Then go and find out which one.',
    neither: 'Good. Stay that way as long as they let you.',
    unknown: 'That is the first true thing anyone from the sky has told me.',
  } satisfies Record<Answer, string>,
  comes: 'Nobody should rust alone. There is a fire. Come.',
};

/** How long a line takes to read (s). */
export const readFor = (text: string) => Math.max(2.6, text.length * 0.075);

/** The line for a moment, or null between lines. Each stays long enough to be read. */
export function lineAt(lines: Line[] | undefined, t: number): Line | null {
  let now: Line | null = null;
  for (const l of lines ?? []) if (t >= l.at) now = l;
  return now && t < now.at + readFor(now.text) ? now : null;
}
