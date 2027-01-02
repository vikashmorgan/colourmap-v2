/**
 * Crocodile Jack's place by the lake (docs/specs/drive-jack-lake.md): where everything stands, where
 * you can walk, and what he says. Pure, no three.js. The middle of the house is 0,0; you come in from
 * +z over the jetty, and the water's level is 0. Everybody is about 3 m tall, he is more.
 */

import type { Choice, Talk, View } from './outpost-tale';
import { type Answer, lineAt, readFor } from './story';
import type { Spot } from './town-walk';

const step = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const toward = (a: Spot, b: Spot) => Math.atan2(b[0] - a[0], b[1] - a[1]);

/* ── The place ────────────────────────────────────────────── */

/** The terrace: how far out it goes, and how high over the water it lies. */
export const DECK = { r: 17, y: 2 } as const;
/** The ring of columns that holds the roof, and how high the ceiling is over the terrace. */
export const HOUSE = { r: 11.5, high: 7, columns: 20, eaves: 14.6 } as const;
/** The jetty from the sand to the terrace. */
export const JETTY = { wide: 4.4, from: 16, to: 70 } as const;
/** The wooden wall behind his desk: how far out, and how far round from the back (radians). */
export const WALL = { r: 9.4, round: 1.35 } as const;
export const DESK = { x: 0, z: 0.6, r: 2.7, high: 1.15 } as const;
export const CHAIR = { x: 0, z: -3.1, r: 1.1 } as const;
export const COLUMN = { x: 0, z: -6, r: 1.2 } as const;
export const TANK = { x: 6.2, z: -3.6, r: 2.3, low: 0.9, high: 5.6 } as const;
/** The lake's middle and its size. */
const LAKE = { x: 0, z: -32, r: 98 } as const;

/** How far a place is out in the water from the nearest shore (m); below 0, how far up the sand. */
export function shoreAt(x: number, z: number): number {
  const a = Math.atan2(z - LAKE.z, x - LAKE.x);
  // Level at the jetty (a quarter turn), uneven everywhere else.
  const wild = 0.06 * Math.sin(2 * a) + 0.045 * Math.sin(4 * a) + 0.02 * Math.sin(8 * a);
  return LAKE.r * (1 + wild) - Math.hypot(x - LAKE.x, z - LAKE.z);
}

/** The sand's height: a beach, then low dunes; its bed under the water. */
export function sandAt(x: number, z: number): number {
  const s = shoreAt(x, z);
  if (s > 0) return -Math.min(5, s * 0.16);
  const up = Math.min(1, -s / 70);
  const dune = 0.5 + 0.5 * Math.sin(x * 0.045 + Math.sin(z * 0.04) * 1.7);
  return Math.min(1.3, -s * 0.09) + up * up * (3 + 9 * dune);
}

export const onDeck = (x: number, z: number) => Math.hypot(x, z) < DECK.r;
export const onJetty = (x: number, z: number) =>
  Math.abs(x) < JETTY.wide / 2 && z > JETTY.from && z < JETTY.to;
/** The jetty's height along its length: it comes up off the sand. */
export const jettyAt = (z: number) => DECK.y * step(JETTY.to, JETTY.to - 9, z);

export function groundAt(x: number, z: number): number {
  if (onDeck(x, z)) return DECK.y;
  const sand = sandAt(x, z);
  return onJetty(x, z) ? Math.max(sand, jettyAt(z)) : sand;
}

/** How close to the rail you come (m). */
const RAIL = 0.8;
/** Where nobody can stand: the water, and the far desert. */
export function closedAt(x: number, z: number): boolean {
  if (Math.hypot(x, z) < DECK.r - RAIL) return false;
  if (Math.abs(x) < JETTY.wide / 2 - 0.35 && z > 0 && z < JETTY.to) return false;
  return shoreAt(x, z) > -0.6 || z < 56 || Math.abs(x) > 34 || z > REACH - 3;
}
/** How far the map of the place reaches (m). */
export const REACH = 98;

export interface Post {
  x: number;
  z: number;
  yaw: number;
}

/** Jack, to the left of where the jetty ends. */
export const JACK: Post = { x: -3, z: 13.1, yaw: toward([-3, 13.1], [0, 20.5]) };
/** His bodyguards, behind him to both sides; on a phone only the first is there. */
export const BODYGUARDS: (Post & { who: 'crocodile' | 'agent' })[] = [
  { who: 'crocodile', x: -6.1, z: 13.2, yaw: 0.42 },
  { who: 'agent', x: -0.5, z: 11.2, yaw: 0.2 },
];
/** The Miami crew at his party (docs/specs/drive-miami-crew.md): who, and what he does. */
export interface CrewPost extends Post {
  who: 'flamingo' | 'aqua' | 'palm' | 'sunset' | 'coral' | 'deco' | 'lilac' | 'mint';
  act: 'cool' | 'drink' | 'shades' | 'dance' | 'groove' | 'talk' | 'show' | 'flow';
}
const crew = (who: CrewPost['who'], act: CrewPost['act'], at: Spot, to: Spot): CrewPost => ({
  who,
  act,
  x: at[0],
  z: at[1],
  yaw: toward(at, to),
});
/** Two behind Jack, one beside the dancers, three with one who tells it bigger than it was. On a phone
 * only the first ones. */
export const CREW: CrewPost[] = [
  crew('flamingo', 'groove', [-5.4, 8.6], [-1, 16]),
  crew('palm', 'flow', [6.3, 8.9], [6, 16]),
  crew('coral', 'flow', [-7.9, 7.3], [-4.4, 10.5]),
  crew('mint', 'drink', [2.3, 8.3], [1.2, 16]),
  crew('lilac', 'show', [8.7, 3.4], [6.6, 7]),
  crew('aqua', 'cool', [6.3, 5.7], [9.4, 4.4]),
  crew('deco', 'drink', [9.6, 6.2], [7.6, 3.6]),
  crew('sunset', 'shades', [12.7, 6.7], [5, 16]),
];

/** Where you stand when he speaks to you. */
export const BEFORE_JACK: Spot = [-0.5, 17.9];
export const COMES_IN: Post = { x: 0, z: 73, yaw: Math.PI };

const guest = (a: number, r: number, to: Spot): Post => {
  const at: Spot = [Math.sin(a) * r, Math.cos(a) * r];
  return { x: at[0], z: at[1], yaw: toward(at, to) };
};
const pair = (a: number, r: number, gap: number): Post[] => {
  const [p, q] = [guest(a - gap, r, [0, 0]), guest(a + gap, r, [0, 0])];
  return [guest(a - gap, r, [q.x, q.z]), guest(a + gap, r, [p.x, p.z])];
};
export type Deed =
  | 'dance'
  | 'cheer'
  | 'drink'
  | 'talk'
  | 'lean'
  /** A hand through the hair; a laugh; a slow look over the shoulder; the glass raised to you. */
  | 'hair'
  | 'laugh'
  | 'turn'
  | 'toast'
  /** Morning stretches: on one leg, a long lunge, a bend to the side. */
  | 'tree'
  | 'lunge'
  | 'bend';
/** One of the party: a person of people.ts by number, from 10 on a woman of cyborgs.ts, or a robot in an evening coat. */
export interface PartyGuest extends Post {
  who: number | 'robot';
  deed: Deed;
  /** Everything the other way round: the glass in the left hand. */
  mirror?: boolean;
}
const as = (p: Post, who: number | 'robot', deed: Deed, mirror = false): PartyGuest => ({
  ...p,
  who,
  deed,
  mirror,
});
/** The ring they dance in, open to the way in. */
const RING = { x: 9.4, z: 10.4, r: 1.75 };
const inRing = (a: number): Post => {
  const at: Spot = [RING.x + Math.sin(a) * RING.r, RING.z + Math.cos(a) * RING.r];
  return { x: at[0], z: at[1], yaw: toward(at, [RING.x - 0.5, RING.z + 0.9]) };
};
const [talkA, talkB] = pair(-0.98, 14.2, 0.06);
const [sipA, sipB] = pair(1.5, 14.4, 0.06);
/** The party: four who dance in a ring where you come in, others in twos along the rail and round his desk,
 * and one alone with the water. */
export const GUESTS: PartyGuest[] = [
  as(inRing(-1.75), 0, 'dance'),
  as(inRing(-2.95), 1, 'cheer'),
  as(inRing(2.15), 2, 'dance', true),
  as(inRing(1.0), 9, 'cheer'),
  as(talkA, 11, 'laugh'),
  as(talkB, 13, 'toast'),
  as(sipA, 12, 'turn'),
  as(sipB, 5, 'talk', true),
  as(guest(0.95, 5.2, [DESK.x, DESK.z]), 15, 'drink'),
  as(guest(-1.0, 5.3, [DESK.x, DESK.z]), 'robot', 'drink'),
  as(guest(-0.55, 14.9, [0, 24]), 10, 'hair'),
  as(guest(-1.9, 14.9, [-60, -30]), 14, 'dance'),
];

/** A lamp boat going slowly round: its middle, how wide it goes, how fast, and where it began. */
export interface Boat {
  x: number;
  z: number;
  rx: number;
  rz: number;
  pace: number;
  from: number;
  /** Who comes in it: people by number, or a robot. */
  guests: (number | 'robot')[];
}
export const BOATS: Boat[] = [
  { x: -34, z: 20, rx: 9, rz: 14, pace: 0.05, from: 0.4, guests: [3, 'robot'] },
  { x: 38, z: 4, rx: 10, rz: 18, pace: -0.042, from: 2.6, guests: [7] },
  { x: -20, z: -62, rx: 34, rz: 9, pace: 0.03, from: 1.2, guests: [4] },
];
export function boatAt(b: Boat, t: number): Post {
  const a = b.from + t * b.pace;
  const way = Math.sign(b.pace);
  return {
    x: b.x + Math.cos(a) * b.rx,
    z: b.z + Math.sin(a) * b.rz,
    yaw: Math.atan2(-Math.sin(a) * b.rx * way, Math.cos(a) * b.rz * way),
  };
}

/** Who is there. A phone draws one bodyguard and two of the crew, and not the two who sip at the far
 * rail, the woman at his desk, nor the one who dances alone behind the house. */
export const company = (phone: boolean) =>
  phone
    ? {
        guests: GUESTS.filter((_, i) => ![6, 7, 8, GUESTS.length - 1].includes(i)),
        guards: BODYGUARDS.slice(0, 1),
        crew: CREW.slice(0, 2),
      }
    : { guests: GUESTS, guards: BODYGUARDS, crew: CREW };

/** Everything round that stops you: middle x and z, and how wide. */
export function solids({ guests, guards, crew } = company(false)): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let i = 0; i < HOUSE.columns; i++) {
    const a = ((i + 0.5) / HOUSE.columns) * Math.PI * 2;
    out.push([Math.sin(a) * HOUSE.r, Math.cos(a) * HOUSE.r, 0.3]);
  }
  for (let a = -WALL.round; a <= WALL.round; a += 0.04)
    out.push([Math.sin(Math.PI + a) * WALL.r, Math.cos(Math.PI + a) * WALL.r, 0.35]);
  for (const s of [DESK, CHAIR, COLUMN, TANK]) out.push([s.x, s.z, s.r]);
  for (const g of guests) out.push([g.x, g.z, 0.6]);
  out.push([JACK.x, JACK.z, 1.1]);
  for (const g of [...guards, ...crew]) out.push([g.x, g.z, 0.8]);
  return out;
}

/* ── The piranhas ─────────────────────────────────────────── */

export interface Swimmer {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Nose up or down (radians). */
  tilt: number;
}
/** How often one of them jumps, and for how long (s). */
const JUMP = { every: 9, time: 1.15, high: 2.1 };
export const SHOAL = 26;

/** Where the piranha with this number is: round and round the legs of the terrace, close under the
 * water; now and then one of them comes out of it. */
export function swimmer(i: number, t: number): Swimmer {
  const lot = (k: number) => {
    const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const way = i % 3 === 0 ? -1 : 1;
  const r = 19.5 + 9 * lot(1);
  const pace = ((0.9 + 0.8 * lot(2)) / r) * way;
  const wave = t * (0.4 + 0.3 * lot(3)) + i;
  const a = lot(4) * Math.PI * 2 + t * pace;
  const out = r + Math.sin(wave) * 1.6;
  const late = (t + lot(5) * JUMP.every * SHOAL) % (JUMP.every * SHOAL * 0.25);
  const k = late / JUMP.time;
  const jumps = k < 1 && Math.abs(Math.sin(a) * out) > JETTY.wide;
  return {
    x: Math.sin(a) * out,
    y: (jumps ? 4 * k * (1 - k) * JUMP.high : 0) - 0.55 - 0.3 * lot(6),
    z: Math.cos(a) * out,
    yaw: a + (Math.PI / 2) * way,
    tilt: jumps ? (1 - 2 * k) * 0.9 : 0.06 * Math.sin(wave * 2),
  };
}

/* ── What is said ─────────────────────────────────────────── */

export const JACK_NAME = 'Crocodile Jack';
/** You walk in, he speaks to you, and then the place is yours to look round. */
export type LakeStage = 'in' | 'jack' | 'free';

const HEARD: Record<Answer, string> = {
  man: 'A man, I am told. We don’t get many. They are usually on their way to somewhere sadder.',
  neither: 'Neither this nor that, I am told. Good. Sides are for people without a lake.',
  unknown:
    'You don’t know what you are, I am told. Have a drink. It has helped others not to mind.',
};

/** In the story you came for something (`SOUTH` in story.ts). */
const PAGE: Choice = {
  id: 'page',
  text: 'A page from the tower. With my name on it.',
  reply: 'I buy pages, I don’t read them. Yours is here somewhere.',
};
/** What he wants for it: the next thing you have to do. */
const TAPE = [
  'I had a saxophone on this terrace once. The best there was. Then he broke down, and broke everything he had.',
  'He still plays. The Scavengers have tapes of him. I have everything else.',
  'Bring me one tape, and I will look for the page with your name.',
];

/** What he says; `told` is only known in the story. */
export function jackTalk(told?: Answer): Talk {
  return {
    who: JACK_NAME,
    says: [
      told ? HEARD[told] : 'You came over the jetty. Most people look at the water first.',
      'Everything you see here was poured. The gold, the light, the friends.',
      'So. What do you want from me?',
    ],
    choices: [
      ...(told ? [PAGE] : []),
      {
        id: 'juice',
        text: 'What is in the pipes?',
        reply: 'Patience, mostly. I let other people be thirsty first.',
      },
      {
        id: 'fish',
        text: 'Are those piranhas?',
        reply: 'Colleagues. I like them for their honest appetite.',
      },
      ...(told
        ? []
        : [
            {
              id: 'nothing',
              text: 'Nothing. I am only looking.',
              reply: 'Then you are the most expensive guest I have.',
            },
          ]),
    ],
    after: told
      ? TAPE
      : ['Look round. Touch nothing gold. I count it before I sleep, and I sleep badly.'],
  };
}

/** The morning after, at his yoga out on the water: the red lamp, and those who sit in its house. */
export const JOB: { who: string; text: string }[] = [
  'Breathe in. Not you. You I can hear from the jetty.',
  'There is a gas station out in the sand. The Red Lamp. An old bird keeps it. Nine nights now his lamp blinks wrong, and nobody comes back with fuel.',
  'These damn Scavengers. They are destroying everything. They ate a road sign. Who eats a sign?',
  'Go and take care of them. And find out what is wrong with that lamp. I count my breathing by it.',
  'The tape can wait. He is used to it. And breathe out.',
].map((text) => ({ who: JACK_NAME, text }));

/** What you say to yourself on the way in: from how near, and what. */
const THOUGHTS: { near: number; text: string }[] = [
  {
    near: Number.POSITIVE_INFINITY,
    text: 'Green light on black water. Somebody here was not saving.',
  },
  { near: 58, text: 'Something under the planks swam along with me, and looked up.' },
  {
    near: 34,
    text: 'They had come by boat, in their good coats and their swimsuits, to stand near him.',
  },
];

export interface LakeTale {
  stage: LakeStage;
  beat: number;
  since: number;
  chose: number | null;
  thought: number;
  ago: number;
}
export const newLakeTale = (): LakeTale => ({
  stage: 'in',
  beat: 0,
  since: 0,
  chose: null,
  thought: -1,
  ago: 0,
});

/** This near he speaks to you (m). */
export const SPEAKS_FROM = 6.4;
const linesOf = (talk: Talk, chose: number | null) =>
  chose === null ? talk.says : [...talk.says, talk.choices[chose].reply, ...talk.after];
const waits = (tale: LakeTale, talk: Talk) =>
  tale.chose === null && tale.beat === talk.says.length - 1;
const away = (you: Spot) => Math.hypot(you[0] - JACK.x, you[1] - JACK.z);

function enter(tale: LakeTale, stage: LakeStage): LakeStage {
  Object.assign(tale, { stage, beat: 0, since: 0, chose: null });
  return stage;
}

/** You press Go on. The stage that begins with it, if one does. */
export function goOn(tale: LakeTale, told?: Answer): LakeStage | null {
  const talk = jackTalk(told);
  if (tale.stage !== 'jack' || waits(tale, talk)) return null;
  tale.beat++;
  tale.since = 0;
  return tale.beat < linesOf(talk, tale.chose).length ? null : enter(tale, 'free');
}

export function answer(tale: LakeTale, id: string, told?: Answer) {
  const talk = jackTalk(told);
  const k = talk.choices.findIndex((c) => c.id === id);
  if (tale.stage !== 'jack' || k < 0 || !waits(tale, talk)) return;
  Object.assign(tale, { chose: k, beat: tale.beat + 1, since: 0 });
}

export function stepLake(tale: LakeTale, you: Spot, dt: number, told?: Answer): LakeStage | null {
  tale.since += dt;
  tale.ago += dt;
  if (tale.stage === 'jack') {
    const text = linesOf(jackTalk(told), tale.chose)[tale.beat];
    return tale.since >= readFor(text) + 0.6 ? goOn(tale, told) : null;
  }
  if (tale.stage === 'free') return null;
  const far = away(you);
  const thought = THOUGHTS.findLastIndex((s) => far <= s.near);
  if (thought > tale.thought) Object.assign(tale, { thought, ago: 0 });
  return far < SPEAKS_FROM ? enter(tale, 'jack') : null;
}

export function goalOf(tale: LakeTale, you: Spot): { name: string; at: Spot; far: number } | null {
  if (tale.stage !== 'in') return null;
  // Past the first planks it is the way over the jetty, then him.
  const at: Spot = you[1] > JETTY.to ? [0, JETTY.to - 2] : [JACK.x, JACK.z];
  return { name: 'The house on the lake', at, far: Math.round(away(you)) };
}

export function saidOf(
  tale: LakeTale,
  told?: Answer,
): { line: { text: string; who?: string } | null; choices: Choice[] } {
  if (tale.stage === 'jack') {
    const talk = jackTalk(told);
    return {
      line: { text: linesOf(talk, tale.chose)[tale.beat], who: talk.who },
      choices: waits(tale, talk) ? talk.choices : [],
    };
  }
  const thought = tale.stage === 'in' ? THOUGHTS[tale.thought] : undefined;
  return {
    line: thought ? lineAt([{ at: 0.8, text: thought.text }], tale.ago) : null,
    choices: [],
  };
}

/** The talk is seen past your shoulder, up at him, his house behind; null while you walk. */
export function viewOf(tale: LakeTale, tall: boolean): View | null {
  if (tale.stage !== 'jack') return null;
  const u = Math.min(1, (tale.beat + Math.min(1, tale.since / 4)) / 5);
  const near = u * u * (3 - 2 * u);
  const y = DECK.y;
  return tall
    ? {
        at: [3.7 - 0.4 * near, y + 2.5, 20.9 - 0.9 * near],
        look: [-2.5, y + 3.7, JACK.z],
        fov: 58 - 8 * near,
      }
    : {
        at: [3.9 - 0.5 * near, y + 2.4, 20.2 - 0.9 * near],
        look: [-1.5, y + 2.9, JACK.z],
        fov: 44 - 7 * near,
      };
}
