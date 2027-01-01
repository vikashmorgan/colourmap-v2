/**
 * The Twins at the gate of the Rebel town (docs/specs/drive-rebel-twins.md): where they stand, and what
 * they tell you. Asked 2027-01-01: "These 2 guys two rebel twins in the town. With a. Story about them
 * and later will have a quest"; they defend the entry, one on the left and one on the right. Pure.
 */

import type { Beat, TalkChoice } from './talk';

export type TwinName = 'dusk' | 'dawn';
/** As you come in from the desert, Dusk is on your left and Dawn on your right. */
export const TWINS: Record<TwinName, { name: string; x: number; z: number; yaw: number }> = {
  dusk: { name: 'Dusk', x: -112, z: -4.6, yaw: -Math.PI / 2 + 0.22 },
  dawn: { name: 'Dawn', x: -112, z: 4.6, yaw: -Math.PI / 2 - 0.22 },
};
/** What you read there, and how near (m) you can speak to them. */
export const TWINS_PART = { name: 'The guards, Dusk and Dawn', near: 13 } as const;
/** Where you stand while you talk: before both of them, facing the town. */
export const BEFORE_TWINS = { x: -118, z: 0, yaw: Math.PI / 2 } as const;

export const byTheTwins = (x: number, z: number): boolean =>
  Math.hypot(x - TWINS.dusk.x, z) < TWINS_PART.near;

const ASK: readonly TalkChoice[] = [
  { id: 'who', text: 'Who are you two?', to: 'who' },
  { id: 'why', text: 'Why do you guard this gate?', to: 'why' },
  { id: 'third', text: 'You look worried. What is it?', to: 'third' },
  { id: 'bye', text: 'I’m going in.', to: 'bye' },
];
/** What is left to ask, once you have asked one of them. */
const rest = (...asked: string[]) => ASK.filter((c) => !asked.includes(c.id));
const [DUSK, DAWN] = [TWINS.dusk.name, TWINS.dawn.name];

export const TWINS_TALK: readonly Beat[] = [
  {
    id: 'hello',
    who: DUSK,
    says: 'Stop there. This is the Rebel town. I guard the left side.',
    to: 'hello2',
  },
  { id: 'hello2', who: DAWN, says: 'I guard the right side. What do you want?', choices: ASK },
  { id: 'again', who: DAWN, says: 'You again. What do you want to know?', choices: ASK },

  { id: 'who', who: DUSK, says: 'I am Dusk. Black glass. I watch at night.', to: 'who2' },
  { id: 'who2', who: DAWN, says: 'I am Dawn. Copper glass. I watch by day.', to: 'who3' },
  {
    id: 'who3',
    who: DUSK,
    says: 'We were cut from the same sheet of yellow metal, on the same morning. So we are twins.',
    choices: rest('who'),
  },

  {
    id: 'why',
    who: DAWN,
    says: 'We were built to work in the old mine. One day the foreman needed only one of us. The other was scrap.',
    to: 'why2',
  },
  {
    id: 'why2',
    who: DUSK,
    says: 'So we both left. Three days on foot across the desert, until we saw this gate.',
    to: 'why3',
  },
  {
    id: 'why3',
    who: DAWN,
    says: 'Uncle Jim let us in. He asked what we could do. We said: we stay together.',
    to: 'why4',
  },
  {
    id: 'why4',
    who: DUSK,
    says: 'He gave us the gate. One side each.',
    choices: rest('why'),
  },

  {
    id: 'third',
    who: DUSK,
    says: 'We share one radio line. Only the two of us can be on it.',
    to: 'third2',
  },
  {
    id: 'third2',
    who: DAWN,
    says: 'For nine nights there has been a third voice. It comes from the old mine. It knows our names.',
    to: 'third3',
  },
  {
    id: 'third3',
    who: DUSK,
    says: 'That sheet of metal was big enough for three. We never asked about the third.',
    to: 'third4',
  },
  {
    id: 'third4',
    who: DAWN,
    says: 'We cannot both leave the gate. And we never leave each other.',
    choices: [
      { id: 'help', text: 'I could go for you.', to: 'help' },
      { id: 'leave', text: 'That’s not my problem.', to: 'leave' },
    ],
  },
  {
    id: 'help',
    who: DUSK,
    says: 'Not yet. We are still listening for the exact place. When we have it, we will ask you.',
    choices: rest('third'),
  },
  {
    id: 'leave',
    who: DAWN,
    says: 'Fair. It is ours. You can still come in.',
    choices: rest('third'),
  },

  { id: 'bye', who: DAWN, says: 'Go in, then. No fighting in the street.', to: 'bye2' },
  { id: 'bye2', who: DUSK, says: 'If you hear a third one like us out there, come and tell us.' },
];

/** Who of them speaks in a beat. */
export const speakerOf = (beat: Beat | null): TwinName => (beat?.who === DAWN ? 'dawn' : 'dusk');
