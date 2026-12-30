/**
 * The story's opening (docs/specs/drive-story.md): its steps, where they happen on Mars, and what is
 * said. Pure rules: no three.js.
 */

import type { Vec2 } from './lizard-ride';
import { TAKES } from './narrator-takes';
import type { Beat } from './talk';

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
  rise: 6,
  // At the latest: it is over once he has struck you.
  chief: 9,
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
export function goalOf(d: Desert): { name: string; why: string; at: Vec2 } | null {
  if (d.film || d.lost) return null;
  if (d.step === 'camp')
    return { name: 'Their fire', why: 'Hear what the chief knows', at: FIRESIDE };
  if (d.step === 'gap') return { name: 'The canyon', why: 'Find the detective behind it', at: GAP };
  return null;
}

export interface Task {
  text: string;
  /** What it is for, or how to do it. */
  why?: string;
  /** How many you still have to take down. */
  left?: number;
}
const SEEK = 'Find people who know the saxophone player';
/** What to do while there is nowhere you have to go. `foes`: how many are still up in this rush. */
export function taskOf(d: Desert, foes = 0): Task | null {
  if (d.film || d.lost) return null;
  if (d.step === 'ambush' && (d.out || d.rush > 0)) {
    const rest = (RUSHES.ambush ?? []).slice(d.rush + (d.out ? 1 : 0));
    const left = (d.out ? foes : 0) + rest.reduce((n, r) => n + r.foes.length, 0);
    return left > 0
      ? { text: 'Take down the lizard men', why: 'Tap Fire, or hold it for a big ray.', left }
      : null;
  }
  // Its sting sits deep in the sand once you are out of its way (scorpion.ts).
  const how = 'Hold Fire for a big ray. Roll from its sting.';
  if (d.step === 'sand' && d.out)
    return d.rush === 0
      ? { text: 'Shoot the scorpion', why: how }
      : { text: 'Shoot the scorpion and the crabs', why: how, left: foes };
  if (d.step === 'walk') return { text: 'Walk, any way you like', why: SEEK };
  if (d.step === 'sand' || d.step === 'ambush') return { text: 'Keep walking', why: SEEK };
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
  if (film === 'chief') play(d, 'talk', out);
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

/** Ends the film that runs: Skip, the chief's blow, or the end of your talk with him. */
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
  'The tower on the mountain writes down every signal and every name on Mars.',
  'I was going up there for two things: where the man with the saxophone was, and who I was.',
  'A gang of machines held the way up.',
  'The sun went down behind me, and one red light stayed on.',
];
export const SOUTH = [
  'The tower’s book had a line for each of us.',
  'The page with my name was torn out. It was sold to Crocodile Jack, at the house on the lake.',
  'The saxophone was last heard at the same house. So that was where I went.',
];
export const RIDDEN_OUT =
  'He rode on my left, because she pulls to the left and he wanted to be there when she did. The gang in the Rebel town was one bird short. We went to tell them which one.';
/** The bikers have taken you in, and nobody has asked yet whose side they are on. */
export const ONE_OF_US =
  'Hammer slept it off under the drum and woke up my friend. They gave me a jacket. It had somebody else’s name in it, which was still one name more than I had.';

/** While the great dish plays what it caught, in time with /sounds/tower/dish.mp3. */
export const DISH_LINES: Line[] = [
  { at: 0.6, text: 'The great dish had caught something.' },
  { at: 6.4, text: 'The saxophone. It was my song again.' },
  { at: 13, text: 'This was no tape. I heard him breathe.' },
  // Between these two is the hole where the high note was.
  { at: 36, text: 'He came to the note he had missed, and left it out.' },
  { at: 60.2, text: 'Then somebody switched him off.' },
];

/** What the chief is called over his words. */
export const CHIEF_NAME = 'The chief';

/**
 * Asked 2026-12-30: "it matters that there's always context to the stories, to why we're going somewhere,
 * where we're going, what we're supposed to do … clarity over poetry". So the first words say who you are,
 * what you look for and why: one song, and the man who plays it.
 */
/** While you fly. */
export const FIGHT_LINES: Record<'open' | 'free' | 'hit', Line[]> = {
  open: [
    { at: 0.5, text: 'I woke up in this ship, and I didn’t know my name.' },
    { at: 5, text: 'I remembered a kitchen, rain, and a song on a saxophone.' },
    { at: 10, text: 'Then the ship’s radio played that song. It came from Mars. So I went.' },
    { at: 16.9, text: 'Pirates were in the way.' },
  ],
  free: [{ at: 0.3, text: 'Three down. The way to Mars was open.' }],
  hit: [{ at: 0.2, text: 'A gold shot took my wing off. Pirates don’t shoot gold.' }],
};

export const FILM_LINES: Record<Film, Line[]> = {
  crash: [
    { at: 0.6, text: 'One wing, and no way to steer.' },
    { at: 5.2, text: 'All I could do was hold on.' },
  ],
  wake: [
    { at: 1.2, text: 'I was alive. The ship would never fly again.' },
    { at: 6, text: 'But its old radio still had power.' },
  ],
  // The nine seconds between are his.
  radio: [
    { at: 0.2, text: 'There it was. My song.' },
    { at: 10.8, text: 'Somebody on Mars was playing it. If he knew my song, maybe he knew me.' },
  ],
  // The wide view is the music's.
  vista: [{ at: 8.2, text: 'No road and no town. I went on.' }],
  rise: [
    { at: 0.2, text: 'I had not seen those rocks before.' },
    { at: 3.2, text: 'They were lizard men, under cloth.' },
  ],
  chief: [
    { at: 0.3, text: 'The biggest rock was their chief.' },
    { at: 3.2, text: 'My shots did nothing to him.' },
  ],
  talk: [],
  camp: [
    { at: 0.6, text: 'They could have finished me. They took me home instead.' },
    { at: 4.9, text: 'My lost wing was there. It had washing on it.' },
  ],
  lights: [
    { at: 0.8, text: 'Look at the mountain. On top of it is a radio tower.', who: CHIEF_NAME },
    {
      at: 5.2,
      text: 'It hears every radio on Mars. It knows where your song comes from.',
      who: CHIEF_NAME,
    },
    { at: 10.2, text: 'But a gang of machines holds it.', who: CHIEF_NAME },
  ],
  gap: [
    {
      at: 0.6,
      text: 'So go through the canyon first. Pirates have a hidden camp there.',
      who: CHIEF_NAME,
    },
    {
      at: 5.8,
      text: 'Ask for the detective with the hat. He knows the way up.',
      who: CHIEF_NAME,
    },
  ],
  arrive: [{ at: 4.2, text: 'Somebody with a hat stood up there. The detective.' }],
};
export const STEP_LINES: Partial<Record<Step, Line[]>> = {
  walk: [
    { at: 1.5, text: 'So I had one thing to do: find the man with the saxophone.' },
    { at: 8, text: 'First I needed people. Somebody out here had to know him.' },
    // What it is like comes after what it is about (docs/specs/drive-story.md, "The narrator").
    { at: 17, text: 'Behind me the sand had already begun to put the ship away.' },
    { at: 27, text: 'Two of us were walking, me and my shadow. The shadow looked more certain.' },
  ],
  sand: [{ at: 0.8, text: 'Something moved under the sand.' }],
  ambush: [
    { at: 2.5, text: 'Then it was quiet again. Out here, quiet only means it is thinking.' },
  ],
  camp: [{ at: 1.2, text: 'They had built a home out of other people’s bad landings.' }],
  gap: [
    {
      at: 1.5,
      text: 'Nobody had asked me who I was before. I still had no answer. But now I had a direction.',
    },
  ],
};
/** Once the lizard men are at you. */
export const RUSH_LINES: Partial<Record<Step, Line[]>> = {
  ambush: [{ at: 0.3, text: 'They took me for a thief. There was no time to explain.' }],
};

export type Answer = 'man' | 'neither' | 'unknown';
export const isAnswer = (v: unknown): v is Answer =>
  v === 'man' || v === 'neither' || v === 'unknown';
/** What the chief says when you are down, and what you can say (docs/specs/drive-talk.md). Your first answer is
 * kept: others have heard of it later. */
export const CHIEF_TALK: readonly Beat[] = [
  {
    id: 'ask',
    who: CHIEF_NAME,
    says: 'Enough. Scavengers come here to rob us. That is why we hide under stone. You are not one of them. So who are you?',
    choices: [
      { id: 'man', text: 'A man.', to: 'man' },
      { id: 'neither', text: 'Not a pirate. Not a rebel.', to: 'neither' },
      { id: 'unknown', text: 'I don’t know.', to: 'unknown' },
    ],
  },
  {
    id: 'man',
    who: CHIEF_NAME,
    says: 'A man, under all that paint. Then what does a man want out here?',
    choices: [
      { id: 'song', text: 'To find who plays a song.', to: 'song' },
      { id: 'name', text: 'To find my name.', to: 'name' },
    ],
  },
  {
    id: 'neither',
    who: CHIEF_NAME,
    says: 'Good. Then we have no quarrel. What do you want out here?',
    choices: [
      { id: 'song', text: 'To find who plays a song.', to: 'song' },
      { id: 'name', text: 'To find my name.', to: 'name' },
    ],
  },
  {
    id: 'unknown',
    who: CHIEF_NAME,
    says: 'That is an honest answer. What do you want out here?',
    choices: [
      { id: 'song', text: 'To find who plays a song.', to: 'song' },
      { id: 'name', text: 'To find my name.', to: 'name' },
    ],
  },
  {
    id: 'song',
    who: CHIEF_NAME,
    says: 'The saxophone. We hear it too, some nights. I don’t know who he is, but I know who does.',
    to: 'come',
  },
  {
    id: 'name',
    who: CHIEF_NAME,
    says: 'I don’t know it. But there is a place that writes down every name on Mars.',
    to: 'come',
  },
  { id: 'come', who: CHIEF_NAME, says: 'Come to our fire. I will show you.' },
];

/** How long a line takes to read (s). */
export const readFor = (text: string) => Math.max(2.6, text.length * 0.075);

/** How long a line stays: until it is read, and until the narrator has said it (s). */
export const staysFor = (text: string) => Math.max(readFor(text), TAKES[text] ?? 0);

/** The line for a moment, or null between lines. Each stays long enough to be read and heard. */
export function lineAt(lines: Line[] | undefined, t: number): Line | null {
  let now: Line | null = null;
  for (const l of lines ?? []) if (t >= l.at) now = l;
  return now && t < now.at + staysFor(now.text) ? now : null;
}
