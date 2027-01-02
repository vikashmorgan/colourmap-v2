/**
 * The company the aliens run for Sky Maps (docs/specs/drive-sky-compound.md): its rooms, what each is for,
 * who works there and what hangs on its wall. Pure.
 *
 * The code of this game is public, so only what anybody may read stands here. What is private comes from the
 * Brain of whoever is signed in (lib/brain.ts): a card whose cluster is the name of a room hangs in it.
 */

import type { BrainItem, Kind, NewBrainItem } from '@/lib/brain';

export type RoomId = 'overview' | 'people' | 'competition' | 'design' | 'product' | 'marketing';

/** Somebody with one job. `reads` and `writes` are what an agent in their place would be given. */
export interface Job {
  role: string;
  does: string;
  reads: RoomId;
  writes: Zone;
}
export interface Room {
  id: RoomId;
  name: string;
  /** What it is for, in one sentence. */
  job: string;
  /** The one question it works on. */
  ask: string;
  team: readonly [Job, Job];
}

/** The four parts of every wall, as a thought goes through them. `u` is the colour, from warm to cool
 * (lib/art/sky-language.ts): what could be is violet, what is decided gold. */
export const ZONES = [
  { id: 'know', name: 'What we know', short: 'Known', u: 0.8 },
  { id: 'idea', name: 'Ideas', short: 'Ideas', u: 0.58 },
  { id: 'decided', name: 'Decided', short: 'Decided', u: 0 },
  { id: 'next', name: 'Next', short: 'Next', u: 0.22 },
] as const;
export type Zone = (typeof ZONES)[number]['id'];
const ZONE_OF: Record<Kind, Zone> = {
  note: 'know',
  link: 'know',
  idea: 'idea',
  decision: 'decided',
  step: 'next',
};
const KIND_OF: Record<Zone, Kind> = {
  know: 'note',
  idea: 'idea',
  decided: 'decision',
  next: 'step',
};

/** The overview first, then the loop: listen, compare, imagine, build, tell, and listen again. */
export const ROOMS: readonly Room[] = [
  {
    id: 'overview',
    name: 'Overview',
    job: 'Looks at the whole: who works on what, what waits, and whether this is the best way to do it.',
    ask: 'Is this the best structure for the work?',
    team: [
      {
        role: 'Orchestrator',
        does: 'Gives each task to the right room, and sees where it waits.',
        reads: 'product',
        writes: 'know',
      },
      {
        role: 'Mirror',
        does: 'Asks every week whether the rooms themselves are the right ones.',
        reads: 'overview',
        writes: 'idea',
      },
    ],
  },
  {
    id: 'people',
    name: 'People',
    job: 'Listens to the people Sky Maps is for.',
    ask: 'What do they need, in their own words?',
    team: [
      {
        role: 'Listener',
        does: 'Asks about the last time, never about our app.',
        reads: 'marketing',
        writes: 'know',
      },
      {
        role: 'Pattern finder',
        does: 'Sees when three people say the same thing.',
        reads: 'people',
        writes: 'idea',
      },
    ],
  },
  {
    id: 'competition',
    name: 'Competition',
    job: 'Watches the other apps that bring people together.',
    ask: 'What do they do well, and what do they leave open?',
    team: [
      {
        role: 'Scout',
        does: 'Brings back what the others changed, with the source.',
        reads: 'people',
        writes: 'know',
      },
      {
        role: 'Analyst',
        does: 'Turns it into one thing we could do differently.',
        reads: 'competition',
        writes: 'idea',
      },
    ],
  },
  {
    id: 'design',
    name: 'Design',
    job: 'Draws what you see and touch.',
    ask: 'Is it clear and alive at once?',
    team: [
      {
        role: 'Explorer',
        does: 'Makes many small versions of one idea.',
        reads: 'competition',
        writes: 'idea',
      },
      {
        role: 'Editor',
        does: 'Takes away whatever is not needed.',
        reads: 'design',
        writes: 'decided',
      },
    ],
  },
  {
    id: 'product',
    name: 'Product',
    job: 'Decides what gets built next, and tests it.',
    ask: 'Did people really meet?',
    team: [
      {
        role: 'Planner',
        does: 'Picks the smallest thing worth building.',
        reads: 'design',
        writes: 'next',
      },
      {
        role: 'Tester',
        does: 'Tries it as somebody who sees it for the first time.',
        reads: 'product',
        writes: 'know',
      },
    ],
  },
  {
    id: 'marketing',
    name: 'Marketing',
    job: 'Finds the words, the pictures and the places to tell people.',
    ask: 'Would you send this to a friend?',
    team: [
      {
        role: 'Writer',
        does: 'Says it in one sentence a friend would say.',
        reads: 'product',
        writes: 'idea',
      },
      {
        role: 'Messenger',
        does: 'Finds where the right people already are.',
        reads: 'people',
        writes: 'next',
      },
    ],
  },
];

export interface Card {
  id: string;
  room: RoomId;
  zone: Zone;
  title: string;
  body: string;
  url: string | null;
  /** From your own Brain: only you see it, and you can tick a step. */
  own: boolean;
}

const TC =
  'https://techcrunch.com/2026/12/13/as-people-look-for-ways-to-make-new-friends-here-are-the-apps-promising-to-help/';
const FORTUNE =
  'https://fortune.com/2026/11/22/222-real-roots-timeleft-friendship-apps-loneliness-startups/';
const TABLO =
  'https://www.fortuneita.com/2025/08/01/la-rivincita-della-socialita-offline-tablo-porta-la-sua-community-di-un-milione-di-utenti-ai-raduni-nazionali/';
const BFF =
  'https://techcrunch.com/2025/09/18/bumble-bffs-revamped-app-is-here-focusing-on-friend-groups-and-community-building';
const MEETUP = 'https://www.meetup.com/blog/2026-meetup-roadmap/';

type Line = [Zone, string, string, string?];
const WALLS: Record<RoomId, readonly Line[]> = {
  overview: [
    [
      'know',
      'The job to be done',
      'Help people who want the same things find each other. First show that they want the same, then make it easy.',
    ],
    [
      'idea',
      'Communities that run themselves',
      'People find a mission they share, and organise it with what the app gives them.',
    ],
    [
      'know',
      'A space for people and for ideas',
      'The main point of the app. Every room checks its work against it.',
    ],
    [
      'know',
      'From what we feel to what we do together',
      'The way through the app: a feeling, a wish, a plan, an evening.',
    ],
    [
      'decided',
      'More connected and able to act',
      'Rather than more scattered. If something only adds noise, it goes.',
    ],
    [
      'decided',
      'Your feelings stay yours',
      'You choose what you share. Others see only how many want the same.',
    ],
  ],
  people: [
    [
      'know',
      '47% of young adults want more friends to do things with',
      'Bumble asked them, 2025. Friends to do things with, not friends to chat with.',
      BFF,
    ],
    [
      'know',
      'The awkward first hour',
      'On other apps some say they did not click with their group, or that it felt forced.',
      FORTUNE,
    ],
    [
      'idea',
      'Say exactly who meets you, and where',
      'Some people are scared to meet strangers. A precise card takes some of that away.',
    ],
    [
      'idea',
      'Ask what they do not want',
      'It is as important as what they want, and easier to answer.',
    ],
    [
      'next',
      'Ask five people about their last free evening',
      'Who did they see? How did it come about? What stopped them? Do not mention Sky Maps.',
    ],
  ],
  competition: [
    [
      'know',
      'Timeleft: dinner with strangers',
      'Every Wednesday at seven, in more than 200 cities. You pay for your own meal. Matches people, not wishes.',
      FORTUNE,
    ],
    [
      'know',
      '222: a test, then an evening',
      '22 dollars a month, 21 cities, 13.7 million dollars raised. Learns from what people say after they met.',
      FORTUNE,
    ],
    [
      'know',
      'Tablo: the one in Italy',
      'A million downloads, about 2,500 events a week, made by its users. August 2025.',
      TABLO,
    ],
    [
      'know',
      'Bumble BFF: now with groups',
      'It was about pairs. Since 2025 you can make a group and plan in it.',
      BFF,
    ],
    [
      'know',
      'Meetup: clubs with an organiser',
      'Since 2002. Three of four organisers began as members. New app, December 2025.',
      MEETUP,
    ],
    [
      'know',
      'Pie: groups of six',
      'A quiz, then tables of six. Austin, Chicago and San Francisco.',
      TC,
    ],
    [
      'idea',
      'They start with who you are. We start with what you wish for.',
      'Most ask for a personality, then give you an evening. The wish comes first here.',
    ],
    [
      'idea',
      'Stay after the first evening',
      'The better a match works, the less you need the app again. A group that goes on could still need it.',
      FORTUNE,
    ],
    [
      'next',
      'Go to one evening of each in Milan',
      'Write down the first ten minutes and the morning after.',
    ],
  ],
  design: [
    ['know', 'The ring is the best way to move cards', 'You turn plans as if they were real.'],
    ['know', 'Fuller shapes say more', 'More elements, more like an inkblot. A few dots say less.'],
    [
      'idea',
      'A box becomes a card',
      'You choose a theme and its square grows into the plan, in one move.',
    ],
    ['idea', 'Your own inkblot', 'Made of your answers, on your first card.'],
    [
      'idea',
      'A building that shows the city',
      'Each pillar a day, each lit window an evening with people in it.',
    ],
    ['decided', 'Colour tells how far it is', 'Blue could happen. Gold is happening.'],
    ['decided', 'Warm light, slow movement', 'One shape flows into the next. Nothing blinks.'],
    [
      'next',
      'Choose the ring for the app',
      'Week, Building or Themes. Try all three on a phone, one evening each.',
    ],
  ],
  product: [
    [
      'know',
      'One number matters',
      'How many people really met. Not how long they looked at a screen.',
    ],
    [
      'idea',
      'The app asks one question afterwards',
      'How was it? The answer changes what it offers you next.',
    ],
    [
      'idea',
      'One wish, all the way through',
      'The light that is your wish goes with you, from the first word to the evening.',
    ],
    ['decided', 'Small groups', 'Small enough that everybody speaks.'],
    [
      'next',
      'One evening, from wish to goodbye',
      'Go through the whole app with one real evening. Write down each place where you stop.',
    ],
  ],
  marketing: [
    [
      'know',
      'The line',
      'Sky Maps lets anyone find the people and places that make them feel most alive.',
    ],
    [
      'know',
      'Two things in every text',
      'What it is like for one person, and what a city can do together.',
    ],
    [
      'idea',
      'One question on a wall',
      'A sticker with a question and nothing else. The code opens what people near you wish for.',
    ],
    [
      'idea',
      'Show the evening, not the app',
      'A table, six people, one sentence on how they came together.',
    ],
    [
      'next',
      'Write ten first sentences',
      'Read them aloud. Keep the one you would send to a friend.',
    ],
  ],
};

export const STARTERS: readonly Card[] = ROOMS.flatMap(({ id }) =>
  WALLS[id].map(([zone, title, body, url], i) => ({
    id: `${id}-${i}`,
    room: id,
    zone,
    title,
    body,
    url: url ?? null,
    own: false,
  })),
);

/** Clusters of the Brain that were there before the rooms, and where they belong. */
const ALSO: Record<string, RoomId> = {
  mission: 'overview',
  horizons: 'overview',
  'sky maps': 'product',
  'desire field': 'product',
  'design language': 'design',
  'milan presence': 'marketing',
  tedx: 'marketing',
};
export function roomOfCluster(cluster: string): RoomId | null {
  const c = cluster.trim().toLowerCase();
  return ROOMS.find((r) => r.name.toLowerCase() === c)?.id ?? ALSO[c] ?? null;
}

/** Your own cards that belong to a room, the newest first; a step that is done is gone. */
export const ownCards = (items: readonly BrainItem[]): Card[] =>
  items
    .flatMap((i): Card[] => {
      const room = roomOfCluster(i.cluster);
      if (!room || (i.kind === 'step' && i.done)) return [];
      const { id, title, url } = i;
      return [{ id, room, zone: ZONE_OF[i.kind], title, body: i.body ?? '', url, own: true }];
    })
    .reverse();

/** As many as there are places for in one part of a wall. */
export const MOST = 9;
/** What hangs in a room, part by part, yours first. The overview also has the next steps of every room. */
export function wallOf(room: RoomId, all: readonly Card[]): Card[][] {
  const first = [...all].sort((a, b) => Number(b.own) - Number(a.own));
  return ZONES.map(({ id }) =>
    first
      .filter((c) => c.zone === id && (c.room === room || (room === 'overview' && id === 'next')))
      .slice(0, MOST),
  );
}

/** A thought you add in a room, as the Brain keeps it. */
export const thought = (room: RoomId, zone: Zone, title: string, body: string): NewBrainItem => ({
  ring: 'city',
  cluster: ROOMS.find((r) => r.id === room)?.name ?? 'Overview',
  kind: KIND_OF[zone],
  title,
  body: body || null,
  url: null,
  position: null,
});

export const roomNr = (id: string | null) => {
  const i = ROOMS.findIndex((r) => r.id === id);
  return i < 0 ? null : i;
};
/** Where the work goes from here. */
export const nextRoom = (nr: number) => (nr === 0 ? 1 : (nr % 5) + 1);
