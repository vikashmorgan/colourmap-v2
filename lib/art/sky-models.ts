/**
 * What stands in the middle of each room of the compound (docs/specs/drive-sky-compound.md): not what is
 * written about the work, but the work itself, to take in your hand. Plates and threads as plain numbers,
 * in metres round the middle: x to the right, y up, z to you. Pure, no three.js.
 */

import { type Card, nextRoom, ROOMS, type RoomId } from './sky-company';
import type { V3 } from './sky-lab-shapes';
import { FAMILIES } from './sky-language';

export interface Plate {
  /** What you get when you touch it, or null. */
  id: string | null;
  at: V3;
  w: number;
  h: number;
  /** What is written on it; nothing makes it plain colour. */
  text: string;
  sub?: string;
  /** 1 a bubble, 0 a tile. */
  round: number;
  /** Its colour, from warm (0) to cool (1), as in lib/art/sky-language.ts. */
  u: number;
  lit: number;
  /** The mark of what you chose. */
  star?: boolean;
}
export interface Thread {
  from: V3;
  to: V3;
  lit: number;
}
export interface Model {
  plates: Plate[];
  threads: Thread[];
  /** What it tells you right now. */
  say: string;
}
const GOLD = 0;
/** How light says how it is: gone out, asleep, awake, chosen. */
const LIT = { out: 0.13, asleep: 0.48, awake: 0.9, chosen: 1.13 } as const;
const ball = (d: number) => ({ w: d, h: d, round: 1 });

/** The ways to look at each model. */
export const LOOKS: Record<RoomId, readonly string[]> = {
  overview: ['Mission', 'Loop', 'Star', 'Two groups'],
  people: ['Last time', 'What stopped you', 'Elsewhere'],
  competition: ['All', 'What many do', 'What is open'],
  design: FAMILIES.map((f) => f.name),
  product: ['Feel', 'Wish', 'Card', 'Meet', 'After'],
  marketing: ['In the feed', 'In the street', 'Up close'],
};

/* ── Overview: the mission, clean in the middle ───────────── */

/** The job to be done, in one sentence, and the three things that have to come true. */
export const MISSION = 'Help people who want the same things find each other';
export const AIMS = ['An app that works', 'It pays for itself', 'A better life'] as const;
/** Over the mission ideas open up, loose; under it what is decided holds together, in order. */
function mission(picked: string | null, cards: readonly Card[]): Model {
  const first = [...cards].sort((a, b) => Number(b.own) - Number(a.own));
  // Short enough to read in a bubble first, and one of each room before a second of any.
  const some = (zone: Card['zone']) => {
    const all = first.filter((c) => c.zone === zone);
    const rank = (c: Card) => all.filter((o) => o.room === c.room).indexOf(c);
    const long = (c: Card) => Number(!c.own && c.title.length > 26) * 9;
    return [...all].sort((a, b) => long(a) + rank(a) - long(b) - rank(b)).slice(0, 3);
  };
  const [ideas, decided] = [some('idea'), some('decided')];
  const held = [...ideas, ...decided].find((c) => c.id === picked);
  const card = (c: Card, at: V3, size: { w: number; h: number; round: number }, u: number) => ({
    id: c.id,
    at,
    ...size,
    text: c.title,
    u,
    lit: c === held ? LIT.chosen : LIT.awake,
    star: c === held,
  });
  return {
    plates: [
      { id: null, at: [0, 0.2, 0.3], ...ball(1.04), text: MISSION, u: GOLD, lit: 1.08 },
      ...AIMS.map(
        (text, i): Plate => ({
          id: null,
          at: [(i - 1) * 0.66, -0.58 + 0.12 * Math.abs(i - 1), 0.32],
          ...ball(0.56),
          text,
          u: 0.1 + i * 0.1,
          lit: LIT.awake,
        }),
      ),
      ...ideas.map((c, i) =>
        card(c, [(i - 1) * 0.76, i === 1 ? 1.12 : 0.86, 0.1], ball(0.72), 0.5 + i * 0.1),
      ),
      ...decided.map((c, i) =>
        card(c, [(i - 1) * 0.7, -1.16, 0.1], { w: 0.66, h: 0.56, round: 0 }, 0.03 + i * 0.06),
      ),
    ],
    threads: [],
    say: held
      ? held.zone === 'idea'
        ? `An idea from ${ROOMS.find((r) => r.id === held.room)?.name}. Does it help people who want the same things find each other? Then it can come down and be decided.`
        : `Decided in ${ROOMS.find((r) => r.id === held.room)?.name}. ${held.body}`
      : 'Ideas open up above, what is decided holds below. In the middle, what both are for.',
  };
}

/* ── Overview: who hands what to whom ─────────────────────── */

type Edge = [number, number];
const both = (pairs: Edge[]): Edge[] =>
  pairs.flatMap(([a, b]): Edge[] => [
    [a, b],
    [b, a],
  ]);
/** Three ways to organise the same rooms: who hands work to whom. Numbers are those of ROOMS. */
export const STRUCTURES: readonly { edges: readonly Edge[]; good: string }[] = [
  {
    edges: [1, 2, 3, 4, 5].map((i): Edge => [i, nextRoom(i)]),
    good: 'Everybody knows who comes next.',
  },
  {
    edges: both([1, 2, 3, 4, 5].map((i): Edge => [i, 0])),
    good: 'The overview sees everything, and has to touch everything.',
  },
  {
    // Those who look outside, and those who make.
    edges: [
      ...both([
        [1, 2],
        [2, 5],
        [5, 1],
        [3, 4],
      ]),
      [1, 0],
      [0, 3],
      [4, 0],
      [0, 5],
    ],
    good: 'Two small groups that talk a lot, and one door between them.',
  },
];
/** How many times work is handed on from one room to another, or null when it cannot get there. */
export function handovers(edges: readonly Edge[], from: number, to: number, stuck: number | null) {
  const far = new Map([[from, 0]]);
  if (from === stuck || to === stuck) return null;
  for (const [at, n] of far)
    for (const [a, b] of edges) if (a === at && b !== stuck && !far.has(b)) far.set(b, n + 1);
  return far.get(to) ?? null;
}
/** From what somebody says to what everybody reads: heard, drawn, built, told. */
const JOURNEY = [1, 3, 4, 5];
export function journey(way: number, stuck: number | null): { steps: number; waits: number[] } {
  const { edges } = STRUCTURES[way];
  const waits: number[] = [];
  let steps = 0;
  JOURNEY.slice(1).forEach((to, i) => {
    const n = handovers(edges, JOURNEY[i], to, stuck);
    if (n === null || waits.length) {
      if (to !== stuck) waits.push(to);
    } else steps += n;
  });
  return { steps, waits };
}
const names = (list: readonly number[]) => list.map((i) => ROOMS[i].name).join(' and ');

function overview(way: number, picked: string | null): Model {
  const stuck = picked === null ? null : ROOMS.findIndex((r) => r.id === picked);
  const { edges, good } = STRUCTURES[way];
  const { steps, waits } = journey(way, stuck);
  const at = ROOMS.map((_, i): V3 => {
    if (!i) return [0, 0.1, 0.1];
    const a = ((i - 1) / 5) * Math.PI * 2;
    return [Math.sin(a) * 0.74, Math.cos(a) * 0.96 + 0.1, 0];
  });
  const say =
    stuck === null
      ? `${good} From what one person says to what everybody reads: ${steps} handovers. Touch a room to see what happens when it is stuck.`
      : waits.length
        ? `${ROOMS[stuck].name} is stuck, so ${names(waits)} ${waits.length > 1 ? 'wait' : 'waits'}.`
        : JOURNEY.includes(stuck)
          ? `${ROOMS[stuck].name} is stuck, and nobody else can do its part.`
          : `${ROOMS[stuck].name} is stuck. The work still gets through, in ${steps} handovers.`;
  return {
    plates: ROOMS.map((r, i) => ({
      id: r.id,
      at: at[i],
      ...ball(i ? 0.62 : 0.56),
      text: r.name,
      u: i / 6,
      lit: i === stuck ? LIT.out : waits.includes(i) ? LIT.asleep : LIT.awake,
    })),
    threads: edges.map(([a, b]) => ({
      from: at[a],
      to: at[b],
      lit: a === stuck || b === stuck || waits.includes(a) ? 0.12 : 1,
    })),
    say,
  };
}

/* ── Competition: the same five questions to everybody ────── */

export const TRAITS = [
  'Asks who you are',
  'Starts from your wish',
  'Brings you to a table',
  'You can begin one yourself',
  'The group goes on',
] as const;
/** What each does, as we read it in what is written about them: 1 yes, 0 no. Ours is what we aim for. */
export const APPS: readonly { name: string; has: readonly number[]; say: string }[] = [
  {
    name: 'Timeleft',
    has: [1, 0, 1, 0, 0],
    say: 'Dinner with strangers, the same evening every week.',
  },
  {
    name: '222',
    has: [1, 0, 1, 0, 0],
    say: 'A test, then an evening. It learns from how you liked it.',
  },
  { name: 'Pie', has: [1, 0, 1, 0, 0], say: 'A quiz, then groups of six.' },
  { name: 'Tablo', has: [0, 0, 1, 1, 0], say: 'Anybody can open a table, and others sit down.' },
  { name: 'Bumble BFF', has: [1, 0, 0, 1, 1], say: 'Pairs, and now groups that plan together.' },
  { name: 'Meetup', has: [0, 0, 1, 1, 1], say: 'Clubs with somebody who leads them.' },
  { name: 'Sky Maps', has: [0, 1, 1, 1, 1], say: 'What we aim for. Not yet shown to work.' },
];
export const shared = (trait: number) => APPS.slice(0, -1).reduce((n, a) => n + a.has[trait], 0);

function competition(way: number, picked: string | null): Model {
  const app = APPS.find((a) => a.name === picked);
  const trait = picked?.startsWith('trait-') ? Number(picked.slice(6)) : null;
  const shown = (i: number) =>
    trait !== null ? i === trait : way === 0 || (way === 1 ? shared(i) >= 4 : shared(i) <= 1);
  const plates = APPS.flatMap((a, row): Plate[] => {
    const y = 1.2 - row * 0.36 - (row === APPS.length - 1 ? 0.06 : 0);
    const ours = row === APPS.length - 1;
    const on = !app || app === a;
    return [
      {
        id: a.name,
        at: [-0.68, y, 0],
        w: 0.62,
        h: 0.3,
        round: 1,
        text: a.name,
        u: GOLD,
        lit: ours || app === a ? LIT.chosen : on ? LIT.out * 1.4 : LIT.out * 0.6,
      },
      ...a.has.map((has, i): Plate => {
        const lit = on && shown(i) ? has : 0;
        return {
          id: `trait-${i}`,
          at: [-0.17 + i * 0.275, y, 0.08 * lit],
          ...ball(ours ? 0.3 : 0.26),
          text: '',
          // Each question is a colour; what only we would do shines brightest.
          u: 0.12 + i * 0.17,
          lit: lit ? (ours ? LIT.chosen : LIT.awake) : LIT.out,
          star: Boolean(lit && ours && shared(i) <= 1),
        };
      }),
    ];
  });
  const open = TRAITS.filter((_, i) => shared(i) <= 1);
  const many = TRAITS.filter((_, i) => shared(i) >= 4);
  const list = (l: string[]) => l.map((s) => s.toLowerCase()).join(', ');
  const say =
    trait !== null
      ? `${TRAITS[trait]}: ${shared(trait) || 'none'} of the six others.`
      : app
        ? `${app.name}. ${app.say}`
        : way === 0
          ? `Five questions to everybody. Touch a name or a square. This is how we read them, we have not tried them all.`
          : way === 1
            ? `Most of them: ${list(many)}. Here we would only be one more.`
            : `Almost nobody: ${list(open)}. This is our door.`;
  return { plates, threads: [], say };
}

/* ── Product: one evening, from a feeling to the day after ── */

export const JOURNEY_STEPS = [
  ['Feel', 'You say how you are.', 'Do you know what to do in the first five seconds?'],
  ['Wish', 'The feeling becomes something you would like.', 'Is it your own word, or ours?'],
  [
    'Card',
    'Others want it too. You see who, where and when.',
    'What would you still have to ask before you say yes?',
  ],
  ['Meet', 'You are at the door.', 'Who says the first word?'],
  ['After', 'The day after, one question: how was it?', 'What brings you back?'],
] as const;

function product(way: number): Model {
  // It grows and warms on its way up, from a feeling on your own to people round a table.
  const at = JOURNEY_STEPS.map(
    (_, i): V3 => [
      (i - 2) * 0.34 + 0.1 * Math.sin(i * 2),
      (i - 2) * 0.58 + 0.08,
      i === way ? 0.3 : 0,
    ],
  );
  return {
    plates: JOURNEY_STEPS.map(([name], i) => ({
      id: `step-${i}`,
      at: at[i],
      ...ball((0.46 + 0.07 * i) * (i === way ? 1.22 : 1)),
      text: name,
      u: [0.6, 0.47, 0.33, 0.17, 0.01][i],
      lit: i === way ? LIT.chosen : i < way ? LIT.awake : LIT.asleep,
      star: i === way,
    })),
    threads: at.slice(1).map((to, i) => ({ from: at[i], to, lit: i < way ? 1 : 0.3 })),
    say: `${JOURNEY_STEPS[way][1]} ${JOURNEY_STEPS[way][2]}`,
  };
}

/* ── Marketing: your sentence, as they see it ─────────────── */

export const FIRST_WORDS = 'What would you do tonight if somebody came with you?';
/** What else goes by. */
const OTHERS = [
  'Somebody’s holiday',
  'An advert',
  'A cat',
  'News',
  'A friend’s lunch',
  'An advert',
];
/** How long a post is in sight when a thumb goes past it (s). */
const PASS = 2.2;
function marketing(way: number, t: number, words: string): Model {
  const ours = { id: 'words', text: words || FIRST_WORDS, u: GOLD, round: 0 };
  if (way === 0) {
    const gap = 1.16;
    const all = OTHERS.length + 1;
    const run = (t / PASS) * 2.2;
    return {
      plates: Array.from({ length: all }, (_, i) => {
        const y = ((((i * gap + run) % (all * gap)) + all * gap) % (all * gap)) - 2.6;
        const mine = i === 0;
        return {
          ...(mine ? ours : { id: null, text: OTHERS[i - 1], u: 0.25 + i * 0.1, round: 0 }),
          at: [0, y, mine ? 0.05 : 0] as V3,
          w: 1.7,
          h: 1.03,
          lit: mine ? LIT.chosen : 0.42,
        };
      }),
      threads: [],
      say: 'It goes by in two seconds, between a cat and an advert. Did you get it?',
    };
  }
  const near = way === 2;
  return {
    plates: [
      {
        ...ours,
        at: near ? [0, 0.2, 0.5] : [0.5, 0.5, -1.2],
        w: near ? 1.9 : 0.72,
        h: near ? 1.15 : 0.44,
        lit: LIT.chosen,
      },
    ],
    threads: [],
    say: near
      ? 'Somebody stopped. Does the second reading give them more than the first?'
      : 'Across the street, and they are late. Is one look enough?',
  };
}

/* ── People: one good question at a time ──────────────────── */

export const QUESTIONS = [
  ['When did you last meet somebody new and enjoy it?', 'Ask how it came about, step by step.'],
  [
    'Think of the last evening you stayed in. What stopped you?',
    'Do not help them with an answer. Count to five.',
  ],
  [
    'What did you do in another city that you never do here?',
    'Listen for the thing they say twice.',
  ],
] as const;
function people(way: number): Model {
  const [ask, how] = QUESTIONS[way];
  return {
    plates: [
      {
        id: 'ask',
        at: [0, 0.98, 0],
        ...ball(1.16),
        text: ask,
        u: [0.2, 0.34, 0.7][way],
        lit: LIT.awake,
      },
    ],
    threads: [],
    say: `${how} Then keep what they said.`,
  };
}

/** `picked` is what you touched, `words` the sentence you try in Marketing, `cards` all that hangs anywhere. */
export function modelOf(
  room: RoomId,
  way: number,
  picked: string | null,
  t: number,
  words: string,
  cards: readonly Card[] = [],
): Model {
  switch (room) {
    case 'overview':
      return way ? overview(way - 1, picked) : mission(picked, cards);
    case 'competition':
      return competition(way, picked);
    case 'product':
      return product(way);
    case 'marketing':
      return marketing(way, t, words);
    case 'people':
      return people(way);
    default:
      return { plates: [], threads: [], say: FAMILIES[way].says };
  }
}
/** Some models change their look by touch. */
export const lookOfPick = (room: RoomId, id: string): number | null =>
  room === 'product' && id.startsWith('step-') ? Number(id.slice(5)) : null;
