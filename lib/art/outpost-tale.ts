/**
 * The hidden outpost in the story (docs/specs/drive-story.md, "The first village"): who you meet there,
 * what is said, and what follows what. Pure rules, in the outpost's own plan: x runs in from the sand.
 */

import { fromTown, OUTPOST, type Post } from './faction-towns';
import { HEARTH, laneAt } from './outpost';
import { PEAK } from './radio-tower';
import { type Answer, type Line, lineAt, readFor } from './story';
import type { Spot } from './town-walk';

/** You walk in, talk to the keeper, cross to the lamp, talk to the detective, and look at the light. */
export type Stage = 'in' | 'keeper' | 'lamp' | 'hat' | 'light' | 'over';
export type Guest = 'keeper' | 'hat';

const toward = (a: Spot, b: Spot) => Math.atan2(b[0] - a[0], b[1] - a[1]);

/** He sits on the side of the fire you come from, his radio between him and the fire. */
const KEEPER: Spot = [HEARTH.x - 5.6, HEARTH.z + 4.2];
export const RADIO: Spot = [KEEPER[0] + 1.9, KEEPER[1] - 0.3];
/** Under the lamp of the last awning before the pod. */
const HAT: Spot = [20, 6.4];
export const GUESTS: Record<Guest, Post> = {
  keeper: { x: KEEPER[0], z: KEEPER[1], yaw: toward(KEEPER, RADIO) },
  hat: { x: HAT[0], z: HAT[1], yaw: toward(HAT, [HEARTH.x, HEARTH.z]) },
};
/** Where the story sets you down: on the sand, with the crack before you. */
export const COMES_IN: { at: Spot; yaw: number } = { at: [-124, 15], yaw: Math.PI / 2 };

/** The mountain with the tower, in this plan; and where the two of you stand to look at it. */
export const TOWER_AT: Spot = fromTown(OUTPOST, PEAK.x, PEAK.z);
const OUT: Spot = [-150, 6];
export const LOOKS = toward(OUT, TOWER_AT);
const beside = (side: number): Spot => [
  OUT[0] + Math.cos(LOOKS) * side,
  OUT[1] - Math.sin(LOOKS) * side,
];
export const OUTSIDE = { you: beside(1.5), hat: beside(-1.5) };

/** This near they speak to you (m). */
export const SPEAKS_FROM = 5.4;
/** Where you then stand: the fire behind the keeper and his radio beside him, the lamp over the hat. */
export const BEFORE: Record<Guest, Spot> = {
  keeper: [KEEPER[0] - 1.7, KEEPER[1] + 2.7],
  hat: [HAT[0] - 1.4, HAT[1] - 2.8],
};
/** Where the crack opens into the camp (x). */
const MOUTH = -26;
/** The stops on the way in while the walls turn (x), the last one past the well and its crates; and how
 * near you are when the next one shows. */
const STOPS = [-100, -80, -60, -42, MOUTH + 4, -11];
const PASSED = 5;
/** How long the last film runs (s). */
export const LIGHT_TIME = 15;

export interface Choice {
  id: string;
  text: string;
  reply: string;
}
export interface Talk {
  who: string;
  says: string[];
  choices: Choice[];
  /** What follows, whatever you said. */
  after: string[];
}

export const KEEPER_NAME = 'The keeper of the radio';
export const HAT_NAME = 'The detective';

/** What he has heard: what you told the chief of the lizard men you are. */
const HEARD: Record<Answer, string> = {
  man: 'You told the lizard men you are a man. News is quick here. There is so little of it.',
  neither: 'Not a pirate, not a rebel, you told them. That leaves everybody else.',
  unknown: 'You told the lizard men you don’t know. That saves us both an hour of lies.',
};

export function talkOf(guest: Guest, told?: Answer): Talk {
  if (guest === 'keeper')
    return {
      who: KEEPER_NAME,
      says: [
        'The machines took the tower, and my radio died. I fix it every day. It is very patient.',
        'What do you want?',
      ],
      choices: [
        {
          id: 'hat',
          text: 'The detective with the hat.',
          reply: 'They all do. Nobody comes for the radio.',
        },
        {
          id: 'song',
          text: 'Did it ever play a saxophone?',
          reply:
            'Every night, until it died. Nobody here knows who he is. Ask the one with the hat.',
        },
      ],
      after: ['He is at the back, under the lamp. He saw you before I did.'],
    };
  return {
    who: HAT_NAME,
    says: [
      told ? HEARD[told] : 'You walk like somebody who left the house without something.',
      'I find people. Who are you looking for?',
    ],
    choices: [
      {
        id: 'song',
        text: 'The man with the saxophone.',
        reply: 'The one on the radio. Many have looked for him. Nobody has asked the tower.',
      },
      {
        id: 'name',
        text: 'Myself. I have no name.',
        reply: 'A name leaves tracks. Somebody has said yours out loud.',
      },
      {
        id: 'both',
        text: 'Both. I remember his song.',
        reply: 'Then it is one case, not two. Find him, and he can tell you who you are.',
      },
    ],
    after: [
      'The tower on the mountain writes down every signal and every name on Mars. His, and yours.',
      'So you have to get up there. Come outside, I will show you the way.',
    ],
  };
}

/** What you say to yourself on the way in: from where on, and what. */
export const THOUGHTS: { from: number; text: string }[] = [
  {
    from: Number.NEGATIVE_INFINITY,
    text: 'The pirates’ camp was in these rocks. The detective had to be there.',
  },
  { from: -80, text: 'You could walk past this crack for a hundred years. That was the idea.' },
  { from: MOUTH, text: 'People, and a fire. I asked for the one with the hat.' },
];
export const LIGHT_LINES: Line[] = [
  { at: 1.4, text: 'There, the red light. That is the tower. Look in its book.', who: HAT_NAME },
  { at: 6.4, text: 'A gang guards the way up. They will shoot.', who: HAT_NAME },
  { at: 10.6, text: 'He was not coming with me.' },
];

export interface Tale {
  stage: Stage;
  /** Seconds in this stage. */
  t: number;
  /** Which line of the talk is on, for how long, and what you chose. */
  beat: number;
  since: number;
  chose: number | null;
  /** Which thought came last, and how long ago. */
  thought: number;
  ago: number;
}
export type TaleEvent = { type: 'stage'; stage: Stage };

export const newTale = (): Tale => ({
  stage: 'in',
  t: 0,
  beat: 0,
  since: 0,
  chose: null,
  thought: -1,
  ago: 0,
});

const talking = (stage: Stage): stage is Guest => stage === 'keeper' || stage === 'hat';

function enter(tale: Tale, stage: Stage): TaleEvent[] {
  Object.assign(tale, { stage, t: 0, beat: 0, since: 0, chose: null });
  return [{ type: 'stage', stage }];
}

/** Everything that is said in a talk, once you have chosen. */
const linesOf = (talk: Talk, chose: number | null) =>
  chose === null ? talk.says : [...talk.says, talk.choices[chose].reply, ...talk.after];

/** Whether an answer is waited for. */
const waits = (tale: Tale, talk: Talk) => tale.chose === null && tale.beat === talk.says.length - 1;

function nextLine(tale: Tale, talk: Talk): TaleEvent[] {
  if (waits(tale, talk)) return [];
  tale.beat++;
  tale.since = 0;
  if (tale.beat < linesOf(talk, tale.chose).length) return [];
  return enter(tale, tale.stage === 'keeper' ? 'lamp' : 'light');
}

/** You press Go on: the next line, or the end of the film. */
export function goOn(tale: Tale, told?: Answer): TaleEvent[] {
  if (talking(tale.stage)) return nextLine(tale, talkOf(tale.stage, told));
  return tale.stage === 'light' ? enter(tale, 'over') : [];
}

export function answer(tale: Tale, id: string, told?: Answer) {
  if (!talking(tale.stage)) return;
  const talk = talkOf(tale.stage, told);
  const k = talk.choices.findIndex((c) => c.id === id);
  if (k < 0 || !waits(tale, talk)) return;
  Object.assign(tale, { chose: k, beat: tale.beat + 1, since: 0 });
}

const off = (at: Spot, to: Post) => Math.hypot(at[0] - to.x, at[1] - to.z);

export function stepTale(tale: Tale, you: Spot, dt: number, told?: Answer): TaleEvent[] {
  tale.t += dt;
  tale.since += dt;
  tale.ago += dt;
  const { stage } = tale;
  if (stage === 'over') return [];
  if (stage === 'light') return tale.t >= LIGHT_TIME ? enter(tale, 'over') : [];
  if (talking(stage)) {
    const talk = talkOf(stage, told);
    const text = linesOf(talk, tale.chose)[tale.beat];
    return tale.since >= readFor(text) + 0.6 ? nextLine(tale, talk) : [];
  }
  const thought = THOUGHTS.findLastIndex((s) => you[0] >= s.from);
  if (thought > tale.thought) Object.assign(tale, { thought, ago: 0 });
  if (off(you, GUESTS.hat) < SPEAKS_FROM) return enter(tale, 'hat');
  if (stage === 'in' && off(you, GUESTS.keeper) < SPEAKS_FROM) return enter(tale, 'keeper');
  return [];
}

/** Where to go now, marked on the ground. Between the walls it is only ever the next bend. */
export function goalOf(tale: Tale, you: Spot): { name: string; at: Spot; far: number } | null {
  if (tale.stage !== 'in' && tale.stage !== 'lamp') return null;
  const { x, z } = GUESTS[tale.stage === 'in' ? 'keeper' : 'hat'];
  const name = tale.stage === 'in' ? 'Their fire' : 'The one with the hat';
  const far = Math.round(Math.hypot(you[0] - x, you[1] - z));
  const bend = STOPS.find((s) => you[0] < s - PASSED);
  if (bend === undefined) return { name, at: BEFORE[tale.stage === 'in' ? 'keeper' : 'hat'], far };
  return { name, at: [bend, laneAt(bend).mid], far };
}

/** What is said now, and what you can answer. */
export function saidOf(
  tale: Tale,
  told?: Answer,
): { line: { text: string; who?: string } | null; choices: Choice[] } {
  if (tale.stage === 'light') return { line: lineAt(LIGHT_LINES, tale.t), choices: [] };
  if (talking(tale.stage)) {
    const talk = talkOf(tale.stage, told);
    return {
      line: { text: linesOf(talk, tale.chose)[tale.beat], who: talk.who },
      choices: waits(tale, talk) ? talk.choices : [],
    };
  }
  const thought = THOUGHTS[tale.thought];
  if (!thought || tale.stage === 'over') return { line: null, choices: [] };
  return { line: lineAt([{ at: 0.8, text: thought.text }], tale.ago), choices: [] };
}

/* ── The camera ────────────────────────────────────────────── */

export interface View {
  at: [number, number, number];
  look: [number, number, number];
  fov: number;
}
/** Heads are this high here (m). */
const FACE = 2.55;
const ease = (k: number) => {
  const u = Math.min(1, Math.max(0, k));
  return u * u * (3 - 2 * u);
};

/**
 * Where the films are seen from, over the ground `floor` gives; null while you walk. A talk is seen past
 * your shoulder at whoever speaks, a little nearer with every line. `tall`: an upright phone.
 */
export function viewOf(
  tale: Tale,
  you: Spot,
  floor: (x: number, z: number) => number,
  tall: boolean,
): View | null {
  if (tale.stage === 'light') {
    const k = ease(tale.t / LIGHT_TIME);
    const [s, c] = [Math.sin(LOOKS), Math.cos(LOOKS)];
    const back = tall ? 16 - k : 13 - 2.4 * k;
    const at: Spot = [OUT[0] - s * back, OUT[1] - c * back];
    const y = floor(...at) + 2;
    return {
      at: [at[0], y, at[1]],
      look: [at[0] + s * 100, y + (tall ? 4.5 : 5), at[1] + c * 100],
      fov: tall ? 36 - 2 * k : 25 - 3 * k,
    };
  }
  if (!talking(tale.stage)) return null;
  const { x, z } = GUESTS[tale.stage];
  const way = toward(you, [x, z]);
  const [s, c] = [Math.sin(way), Math.cos(way)];
  const near = ease((tale.beat + Math.min(1, tale.since / 4)) / 6);
  const back = 2.5 - 0.7 * near;
  const side = tall ? 1.25 : 1.7;
  const at: Spot = [you[0] - s * back - c * side, you[1] - c * back + s * side];
  return {
    at: [at[0], floor(...at) + 2.75, at[1]],
    look: [
      x + (tall ? 0 : c * 0.5),
      floor(x, z) + FACE - (tall ? 0.05 : 0.4),
      z - (tall ? 0 : s * 0.5),
    ],
    fov: tall ? 54 - 8 * near : 42 - 8 * near,
  };
}
