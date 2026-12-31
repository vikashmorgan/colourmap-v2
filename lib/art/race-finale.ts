/**
 * The end of a race on Mars (docs/specs/drive-race-finale.md): your team runs to you and takes you in
 * their arms, then the cup, on a podium with the three winners and their teams below. Asked 2026-12-30:
 * "when you win, they celebrate, they take each other in their arms, they do high fives, and they like
 * dance … and they like take you in their arms when you win"; "giving a cup, after the end of the race,
 * after the 3 laps. And you get … the 3 different winners and their teams like at the bottom, like
 * applauding and everything." Who does what when, and what the camera sees. Pure; drawn by
 * components/space/race-finale.ts.
 *
 * All of it stands on the grid, before the start line, and faces those who ride in, so that the word over
 * the start is behind the podium and can be read. Places here count back from the line: metres down the
 * way the riders came, metres to the left of whoever looks that way, and up. `onWay` turns them round.
 */

import { type BodyPose, between } from './body-pose';
import { type Act, APART, FIVE_MEETS, type Gesture, gesture, RUN } from './race-party';
import type { DroneKey, DroneShot } from './space-race-opening';

type Spot = [along: number, left: number];

/** How much bigger than a man they stand, as everybody by the track does (3.1 m for 1.8 m). */
export const GROWN = 1.72;
/** As the start's film counts: along the way from the line, and to the way's own left. */
export const onWay = <T extends number[]>([back, left, ...up]: T): T => [-back, -left, ...up] as T;
/** Where your team finds you, and where the podium stands. */
export const PARTY: Spot = [16, 0];
export const PODIUM = { at: [40, 0] as Spot, deep: 4.6 } as const;
/** The three steps: to the left of the middle, how wide, how high (m). Second is on the winner's right. */
export const STEPS = [
  { place: 1, left: 0, wide: 5.6, high: 3.1 },
  { place: 2, left: -5.2, wide: 4.8, high: 2.1 },
  { place: 3, left: 5.2, wide: 4.8, high: 1.35 },
] as const;

export type Role =
  | 'you'
  /** Your own team, when you win. */
  | `mate${0 | 1 | 2 | 3}`
  | `winner${1 | 2 | 3}`
  | `fan${1 | 2 | 3}${0 | 1 | 2 | 3}`
  /** Soldiers who join the winner's team for the knee dance. */
  | `guard${0 | 1 | 2 | 3}`
  | 'giver';

/** From this moment: what he does, where he goes to and which way he looks. What is left out stays. */
export interface Cue {
  from: number;
  act: Act;
  at?: Spot;
  up?: number;
  /** Radians to the left of who looks down at those who ride in; PI looks at the line. */
  face?: number;
  with?: Role;
  /** All who count from the same second move as one; without it each counts from when he is there. */
  clock?: number;
}
export interface Actor {
  role: Role;
  /** Keeps two who do the same out of step. */
  late: number;
  cues: Cue[];
}

const { PI, sin, cos, atan2, hypot, max, min } = Math;
const k = GROWN;
const from = (at: Spot, along: number, left: number): Spot => [at[0] + along, at[1] + left];
const toward = (a: Spot, b: Spot) => atan2(b[1] - a[1], b[0] - a[0]);

/** How long each part takes (s). */
export const PARTS = {
  run: 2.5,
  hug: 3.1,
  dance: 3.5,
  ring: 2.7,
  podium: 5,
  cup: 4.6,
  knee: 8,
} as const;
export type Part = keyof typeof PARTS;
/** Your team comes only when you win; the podium is for everybody. `knee`: the Russians have won, and
 * after the cup their soldiers dance. */
export const partsFor = (place: number, knee = false): Part[] => [
  ...(place === 1 ? (['run', 'hug', 'dance', 'ring'] as const) : []),
  'podium',
  'cup',
  ...(knee ? (['knee'] as const) : []),
];
export function startOf(place: number, part: Part): number {
  let t = 0;
  for (const p of partsFor(place)) {
    if (p === part) return t;
    t += PARTS[p];
  }
  return t;
}
export const lengthFor = (place: number, knee = false) =>
  partsFor(place, knee).reduce((sum, p) => sum + PARTS[p], 0);
/** Into the podium's part: the cup changes hands, and into the cup's: it is up, and the gold flies. */
export const CUP_GIVEN = 2.9;
export const CUP_UP = 0.75;

/** Of the soldiers' four the first two wear long coats (LONG_COATS in race-finale-cast.ts): they clap. */
export const COATS = 2;

/** Your team and you. Soldiers dance on their knees, all as one. `coated`: you wear a long coat. */
function party(knee: boolean, coated: boolean): Actor[] {
  const hug = PARTS.run;
  const dance = hug + PARTS.hug;
  const ring = dance + PARTS.dance;
  const here = PARTY;
  const spots: Record<'hug' | 'five' | 'pair' | 'pairs' | 'hop', Spot> = {
    hug: from(here, APART.hug * k, 0),
    five: from(here, APART.five * k, 0),
    pair: from(here, 1.9, 3.1),
    pairs: from(here, 1.9 - APART.hug * k * 0.6, 3.1 + APART.hug * k * 0.8),
    hop: from(here, -2.3, 1.5),
  };
  // Five in a ring, in the middle of where they danced.
  const middle = from(here, 0.8, 0);
  const r = (APART.huddle * k) / (2 * sin(PI / 5));
  const inRing = (i: number): Pick<Cue, 'at' | 'face'> => {
    const a = PI + (i * 2 * PI) / 5;
    const at = from(middle, r * cos(a), r * sin(a));
    return { at, face: toward(at, middle) };
  };
  const kneel = dance + 1.35;
  const dancing = (act: Act, coat = false): Pick<Cue, 'act' | 'clock'> =>
    knee ? { act: coat ? 'clap' : 'knee', clock: kneel } : { act };
  const run = (left: number, off: number): Cue => ({
    from: 0,
    act: 'run',
    at: from(here, 17.5 + off, left),
    face: PI,
  });
  return [
    {
      role: 'you',
      late: 0,
      cues: [
        { from: 0, act: 'jump', at: here, face: 0 },
        { from: hug - 0.25, act: 'hugged', with: 'mate0', face: 0 },
        { from: dance, act: 'five', with: 'mate0' },
        { from: kneel, ...dancing('groove', coated), face: 0.2 },
        { from: ring - 0.3, act: 'huddle', ...inRing(0) },
      ],
    },
    {
      role: 'mate0',
      late: 0.2,
      cues: [
        run(0.6, 0),
        { from: 0.3, act: 'jump', at: spots.hug, face: PI },
        { from: hug - 0.25, act: 'hug', with: 'you', face: PI },
        { from: dance - 0.45, act: 'stand', at: spots.five, face: PI },
        { from: dance, act: 'five', with: 'you' },
        { from: kneel, ...dancing('twist', true), face: PI - 0.5 },
        { from: ring - 0.3, act: 'huddle', ...inRing(2) },
      ],
    },
    {
      role: 'mate1',
      late: 0.55,
      cues: [
        run(3.2, 1),
        { from: 0.35, act: 'jump', at: spots.pair, face: toward(spots.pair, here) },
        { from: hug + 0.2, act: 'hug', with: 'mate2', face: toward(spots.pair, spots.pairs) },
        { from: dance + 0.3, ...dancing('stomp', true), face: toward(spots.pair, here) - 0.6 },
        { from: ring - 0.3, act: 'huddle', ...inRing(4) },
      ],
    },
    {
      role: 'mate2',
      late: 0.8,
      cues: [
        run(4.6, 2),
        { from: 0.4, act: 'jump', at: spots.pairs, face: toward(spots.pairs, here) },
        { from: hug + 0.2, act: 'hugged', with: 'mate1', face: toward(spots.pairs, spots.pair) },
        {
          from: dance + 0.2,
          ...dancing('groove'),
          at: from(spots.pairs, 0.6, 0.9),
          face: PI + 0.7,
        },
        { from: ring - 0.3, act: 'huddle', ...inRing(3) },
      ],
    },
    {
      role: 'mate3',
      late: 0.3,
      cues: [
        run(-2.4, 0.5),
        { from: 0.25, act: 'jump', at: spots.hop, face: toward(spots.hop, here) },
        { from: hug + 1.2, act: 'pump' },
        { from: dance, ...dancing('stomp'), face: 0.5 },
        { from: ring - 0.3, act: 'huddle', ...inRing(1) },
      ],
    },
  ];
}

/** Where the winner takes the cup, and who gives it: side by side on the highest step. */
const FRONT = PODIUM.at[0] + PODIUM.deep / 2 - 1.1;
const GIVER = { left: 1.72, back: 0.1 };

/** How each team stands: the winner's before the podium, the others beside theirs. */
function rowOf(place: 1 | 2 | 3, i: number): Pick<Cue, 'at' | 'face'> {
  const spots: Record<1 | 2 | 3, Spot[]> = {
    1: [
      [6.6, -1.5],
      [6.9, 1.6],
      [7.9, -3.9],
      [8.1, 4.1],
    ],
    2: [
      [3.4, -9.4],
      [5.4, -8.2],
      [6.9, -6.4],
      [4.4, -11.4],
    ],
    3: [
      [3.4, 9.4],
      [5.4, 8.2],
      [6.9, 6.5],
      [4.4, 11.4],
    ],
  };
  const at = from(PODIUM.at, ...spots[place][i]);
  // At whom they applaud.
  return { at, face: toward(at, from(PODIUM.at, 1, STEPS[place - 1].left * 0.75)) };
}

/** How many of each team come to the podium. */
export const TEAMS = { desk: [4, 3, 3], phone: [3, 2, 2] } as const;

/** The line of the knee dance, before the podium: all in short jackets, so that the legs are seen. Who
 * wears a long coat claps at its ends.
 * A little bent, so that everybody is seen from both ends. */
const LINE = { ahead: 11.2, apart: 2.9, bend: 0.045 };
/** Those in coats at the ends. */
const MIDDLE = { desk: [-3.7, 3.7, -0.5, 0.5], phone: [-3.2, 3.2, 0] };
const OUTSIDE = { desk: [-1.5, 1.5, -2.5, 2.5], phone: [-1, 1, -2, 2] };
function inLine(slot: number): Spot {
  const left = slot * LINE.apart;
  return from(PODIUM.at, LINE.ahead - LINE.bend * left * left, left);
}
/** Seconds before the dance begins that they run to their places. */
const FALL_IN = 1.5;

/** The soldiers who wait on both sides until the dance. */
function guards(t0: number, phone: boolean): Actor[] {
  const knee = t0 + PARTS.podium + PARTS.cup;
  return Array.from({ length: 4 }, (_, i): Actor => {
    const side = i % 2 ? 1 : -1;
    const at = from(PODIUM.at, 8.6 + (i > 1 ? 1.9 : 0), side * (13.4 + (i > 1 ? 0.6 : 0)));
    return {
      role: `guard${i as 0 | 1 | 2 | 3}`,
      late: 0.2 * i,
      cues: [
        { from: t0, act: 'clap', at, up: 0, face: toward(at, PODIUM.at) },
        {
          from: knee - FALL_IN,
          act: 'knee',
          at: inLine(OUTSIDE[phone ? 'phone' : 'desk'][i]),
          face: 0,
          clock: knee,
        },
      ],
    };
  });
}

function prize(t0: number, phone: boolean, knee: boolean): Actor[] {
  const cup = t0 + PARTS.podium;
  const given = t0 + CUP_GIVEN;
  const dance = cup + PARTS.cup;
  /** Whoever does not dance gives the beat. */
  const beat = (act: Act): Cue[] => (knee ? [{ from: dance - 0.5, act, clock: dance }] : []);
  const at: Spot = [FRONT, 0];
  const step = (i: number): Pick<Cue, 'at' | 'up' | 'face'> => ({
    at: [FRONT - 0.2, STEPS[i].left],
    up: STEPS[i].high,
    face: 0,
  });
  const giver: Spot = [FRONT - GIVER.back, GIVER.left];
  const acts: Record<1 | 2 | 3, Act[]> = {
    1: ['clapHigh', 'jump', 'pump', 'clap'],
    2: ['clap', 'clapHigh', 'clap', 'wave'],
    3: ['clap', 'pump', 'clapHigh', 'clap'],
  };
  const later: Act[] = ['jump', 'clapHigh', 'stomp', 'groove'];
  const rows = ([1, 2, 3] as const).flatMap((place): Actor[] =>
    Array.from(
      { length: TEAMS[phone ? 'phone' : 'desk'][place - 1] },
      (_, i): Actor => ({
        role: `fan${place}${i as 0 | 1 | 2 | 3}`,
        late: ((place * 4 + i) * 0.37) % 1,
        cues: [
          { from: t0, act: acts[place][i], up: 0, ...rowOf(place, i) },
          {
            from: cup + CUP_UP + 0.12 * i,
            act: place === 1 ? later[i] : acts[place][(i + 1) % 4],
          },
          ...(knee && place === 1
            ? [
                {
                  from: dance - FALL_IN,
                  act: (i < COATS ? 'clap' : 'knee') as Act,
                  at: inLine(MIDDLE[phone ? 'phone' : 'desk'][i]),
                  face: 0,
                  clock: dance,
                },
              ]
            : beat(i % 2 ? 'clapHigh' : 'clap')),
        ],
      }),
    ),
  );
  const above: Actor[] = [
    {
      role: 'winner1',
      late: 0,
      cues: [
        { from: t0, act: 'wave', at, up: STEPS[0].high, face: 0 },
        { from: given - 1.15, act: 'stand', face: PI / 2 },
        { from: given - 0.55, act: 'take', with: 'giver' },
        { from: given + 0.75, act: 'cupKiss', face: 0 },
        { from: cup, act: 'cup' },
      ],
    },
    {
      role: 'winner2',
      late: 0.4,
      cues: [
        { from: t0, act: 'wave', ...step(1) },
        { from: given + 0.3, act: 'clap', face: 0.5 },
        { from: cup + CUP_UP, act: 'pump', face: 0.15 },
        ...beat('clap'),
      ],
    },
    {
      role: 'winner3',
      late: 0.7,
      cues: [
        { from: t0, act: 'pump', ...step(2) },
        { from: given, act: 'clap', face: -0.5 },
        { from: cup + CUP_UP + 0.2, act: 'jump', face: -0.15 },
        ...beat('clapHigh'),
      ],
    },
    {
      role: 'giver',
      late: 0.1,
      cues: [
        { from: t0, act: 'cupKiss', at: giver, up: STEPS[0].high, face: -PI / 2 },
        { from: given - 0.7, act: 'offer', with: 'winner1' },
        { from: given + 0.6, act: 'clap', face: -PI / 2 + 0.5 },
        ...beat('clap'),
      ],
    },
  ];
  return [...above, ...rows, ...(knee ? guards(t0, phone) : [])];
}

/** Everybody, for the place you came in. */
export function castFor(place: number, phone = false, knee = false, coated = false): Actor[] {
  const podium = prize(startOf(place, 'podium'), phone, knee);
  return place === 1 ? [...party(knee, coated), ...podium] : podium;
}

/** Whether this one is on at that moment: the party ends where the podium begins. */
export function onStage(role: Role, place: number, t: number): boolean {
  const party = role === 'you' || role.startsWith('mate');
  return party === t < startOf(place, 'podium');
}

export interface Now {
  at: Spot;
  up: number;
  face: number;
  /** What he does and, for a moment, what he did before. */
  gesture: Gesture;
  with: Role | null;
  was: { hands: Gesture['hands']; with: Role | null } | null;
  /** How much of `gesture` shows over `was`. */
  k: number;
}

/** How long one gesture takes to become the next (s). */
const TURN = 0.32;
const smooth = (x: number) => {
  const u = max(0, min(1, x));
  return u * u * (3 - 2 * u);
};
const wrap = (a: number) => atan2(sin(a), cos(a));

/** Where he is and what he does, `t` seconds after the picture cut to it. */
export function nowOf(actor: Actor, t: number): Now {
  const { cues, late } = actor;
  let at = cues[0].at ?? PARTY;
  let up = cues[0].up ?? 0;
  let face = cues[0].face ?? 0;
  let last = 0;
  let still = 0;
  let going: { act: Act; from: number } | null = null;
  for (let i = 1; i < cues.length && cues[i].from <= t; i++) {
    const c = cues[i];
    const since = t - c.from;
    last = i;
    going = null;
    still = c.from;
    if (c.at) {
      const far = hypot(c.at[0] - at[0], c.at[1] - at[1]);
      const long = far / (RUN.speed * k);
      const u = long > 0 ? min(1, since / long) : 1;
      if (far > 2 && u < 1) {
        // On his way there he runs, whatever he does once he is there.
        face = toward(at, c.at);
        going = { act: 'run', from: c.from };
      } else {
        still = c.from + (far > 2 ? long : 0);
        if (c.face !== undefined) face += wrap(c.face - face) * smooth((t - still) / TURN);
      }
      const v = far > 2 ? u : smooth(since / 0.5);
      at = [at[0] + (c.at[0] - at[0]) * v, at[1] + (c.at[1] - at[1]) * v];
    } else if (c.face !== undefined) face += wrap(c.face - face) * smooth(since / 0.45);
    if (c.up !== undefined) up = c.up;
  }
  const cue = cues[last];
  if (going) {
    const g = gesture('run', t, late);
    return { at, up, face, gesture: g, with: null, was: null, k: 1 };
  }
  /** What he did at `t` under that cue, begun at `since`. */
  const doing = ({ act, clock }: Cue, since: number) =>
    gesture(act, t - (clock ?? since), clock !== undefined || SHARED.has(act) ? 0 : late);
  const g = doing(cue, still);
  const mix = smooth((t - still) / TURN);
  if (last === 0 || mix >= 1)
    return { at, up, face, gesture: g, with: cue.with ?? null, was: null, k: 1 };
  const before = cues[last - 1];
  const ran = still > cue.from;
  const old = ran ? gesture('run', t, late) : doing(before, before.from);
  const pose: BodyPose = between(old.pose, g.pose, mix);
  return {
    at,
    up,
    face,
    gesture: { pose, hands: g.hands },
    with: cue.with ?? null,
    was: { hands: old.hands, with: ran ? null : (before.with ?? null) },
    k: mix,
  };
}
/** What two or more do in one time. */
const SHARED = new Set<Act>(['five', 'hug', 'hugged', 'huddle', 'offer', 'take']);

/** Whose hands the cup is in: from one to the other (0 to 1), and whether it is there to see. */
export function cupAt(place: number, t: number): { given: number } | null {
  const t0 = startOf(place, 'podium');
  if (t < t0) return null;
  return { given: smooth((t - t0 - CUP_GIVEN) / 0.35) };
}
/** Seconds since the gold flew, or null. */
export function goldAt(place: number, t: number): number | null {
  const since = t - startOf(place, 'cup') - CUP_UP;
  return since < 0 ? null : since;
}
/** Two hands met just now: you hear it. */
export const fiveAt = (place: number): number | null =>
  place === 1 ? startOf(1, 'dance') + FIVE_MEETS : null;

/* ── The camera ───────────────────────────────────────────── */

const key = (a: DroneKey['from'], b: DroneKey['to'], lens: number): DroneKey => ({
  from: a,
  to: b,
  lens,
});
const [X] = PARTY;
const [P] = PODIUM.at;
export const VIEWS: Record<Part, DroneKey[]> = {
  // Low behind the runners, toward you and the gate.
  run: [
    key([X + 25, 6, 2.6], [X, 0, 3.4], 40),
    key([X + 18, 4.6, 2.4], [X, 0, 3.1], 38),
    key([X + 10, 3.4, 2.4], [X, 0.2, 2.6], 38),
  ],
  // Round the two of you, close.
  hug: [
    key([X + 5.4, -5.2, 2.7], [X + 0.4, 0.3, 2.3], 34),
    key([X + 2, -6.6, 2.5], [X + 0.4, 0.4, 2.25], 32),
    key([X - 1.8, -6.4, 2.6], [X + 0.4, 0.6, 2.2], 33),
  ],
  dance: [
    key([X + 3.4, -8, 2], [X + 0.6, 0.4, 2.4], 38),
    key([X + 6.6, -6.8, 1.8], [X + 0.6, 0.5, 2.3], 40),
    key([X + 9.2, -3.6, 1.8], [X + 0.4, 0.5, 2.3], 40),
  ],
  // From over the ring, down into it.
  ring: [
    key([X + 7.4, 4.4, 1.7], [X + 0.8, 0, 2.3], 32),
    key([X + 5.6, 7.4, 3.4], [X + 0.8, 0, 2.1], 31),
    key([X + 1.6, 8.4, 6.2], [X + 0.8, 0, 1.9], 30),
  ],
  podium: [
    key([P + 38, 13, 11], [P, 0, 8.5], 46),
    key([P + 29, 5, 6.6], [P, 0, 6.6], 44),
    key([P + 21, 1.6, 4.4], [P, 0, 5.2], 42),
    key([P + 17.6, 0.8, 3.9], [P, 0.2, 4.9], 40),
  ],
  cup: [
    key([P + 12.4, -3.4, 5], [P + 1, 0, 6.3], 36),
    key([P + 13.4, -1.2, 4.6], [P + 1, 0, 6.6], 40),
    key([P + 18, 1.8, 4.4], [P + 1, 0, 6.6], 43),
    key([P + 24, 5, 5], [P + 1, 0, 6.8], 46),
  ],
  // The line of dancers from in front, down to their boots, then back until the winner and the word over
  // the start are there too.
  knee: [
    key([P + 19.5, -5.5, 2.4], [P + 10.8, -1.2, 1.5], 40),
    key([P + 20, -2, 2.2], [P + 10.8, -0.2, 1.6], 42),
    key([P + 22, 1, 2.4], [P + 9, 0, 2.7], 46),
    key([P + 27, 3.4, 2.8], [P + 4, 0, 4.6], 48),
  ],
};
export const finaleShots = (place: number, knee = false): DroneShot[] =>
  partsFor(place, knee).map((id) => ({
    id,
    secs: PARTS[id],
    keys: VIEWS[id].map((v) => ({ ...v, from: onWay(v.from), to: onWay(v.to) })),
  }));

/** Seconds you still ride on after the line before the picture cuts to it. */
export const ROLL_ON = 1.8;
