/**
 * What happens in the bikers' bar when you bring the old bird back (docs/specs/drive-story-rebels.md):
 * the talk, the arm wrestling on the oil drum, the shots, the burp of fire and the applause. Pure.
 */

import {
  newWrestle,
  stepWrestle,
  type Wrestle,
  type WrestleEvent,
  wrestleHint,
} from './arm-wrestle';
import type { Beat } from './talk';

export type Drink = 'gasoline' | 'oil';
/** Everybody who has a word to say in this mission. */
export const REBELS = {
  leader: 'The leader',
  bird: 'The old biker',
  anvil: 'Anvil',
  bulldog: 'Bulldog',
  hammer: 'Hammer',
  mechanic: 'The mechanic',
} as const;
export type Rebel = keyof typeof REBELS;

/** You come in, and nobody believes it. */
export const HELLO: readonly Beat[] = [
  { id: 'door', shot: 'door', hold: 6, to: 'grave' },
  {
    id: 'grave',
    who: 'leader',
    says: 'No. No way. We drank to your grave, old bird. Twice.',
    gesture: 'speaks',
    shot: 'wide',
    to: 'owe',
  },
  {
    id: 'owe',
    who: 'bird',
    says: 'Then you owe me a drink. The Scavengers had me on a roof. This one climbed up and cut me loose.',
    gesture: 'speaks',
    shot: 'close',
    to: 'thing',
  },
  {
    id: 'thing',
    who: 'leader',
    says: 'This one? It is yellow.',
    gesture: 'cross',
    shot: 'collar',
    to: 'arms',
  },
  {
    id: 'arms',
    who: 'anvil',
    says: 'I do not believe stories. I believe arms. Yours, on the drum. Now.',
    gesture: 'points',
    shot: 'under',
    choices: [
      { id: 'which', text: 'Which arm do you want to lose?', to: 'like' },
      { id: 'drink', text: 'I only came for a drink.', to: 'lift' },
    ],
  },
  {
    id: 'like',
    who: 'anvil',
    says: 'Ha! I like him. I will break him slowly.',
    gesture: 'laughs',
    shot: 'close',
  },
  {
    id: 'lift',
    who: 'anvil',
    says: 'Drinks are for those who can lift them.',
    gesture: 'laughs',
    shot: 'close',
  },
];
/** His hand is down, and the candle is out. */
export const BEATEN: readonly Beat[] = [
  { id: 'slam', shot: 'slam', hold: 2.4, to: 'roar' },
  { id: 'roar', shot: 'crowd', hold: 3.4, to: 'arm' },
  {
    id: 'arm',
    who: 'anvil',
    says: 'My arm. Nobody has put down that arm since I bolted it on.',
    gesture: 'shakes',
    shot: 'close',
    to: 'stuff',
  },
  {
    id: 'stuff',
    who: 'leader',
    says: 'Barman! The good stuff. The one we do not sell.',
    gesture: 'points',
    shot: 'under',
  },
];
/** The drinks, and what one of them does. */
export const DRINKS: readonly Beat[] = [
  {
    id: 'thirsty',
    who: 'bulldog',
    says: 'Bulldog. I drink with everybody who beats Anvil. I have been thirsty for nine years. What do you take?',
    gesture: 'speaks',
    shot: 'close',
    choices: [
      { id: 'gasoline', text: 'Gasoline.', to: 'toast' },
      { id: 'oil', text: 'Engine oil. Black.', to: 'toast' },
    ],
  },
  { id: 'toast', shot: 'toast', gesture: 'toast', hold: 2.2, to: 'first' },
  { id: 'first', shot: 'glasses', gesture: 'down', hold: 1.8, to: 'good' },
  {
    id: 'good',
    who: 'bulldog',
    says: 'Good. That one was for the dust in your throat. Again?',
    gesture: 'speaks',
    shot: 'collar',
    choices: [
      { id: 'gasoline', text: 'Gasoline.', to: 'second' },
      { id: 'oil', text: 'Engine oil.', to: 'second' },
      { id: 'both', text: 'Both. Same glass.', to: 'second' },
    ],
  },
  { id: 'second', shot: 'glasses', gesture: 'down', hold: 1.8, to: 'wait' },
  {
    id: 'wait',
    who: 'bulldog',
    says: 'And one for the road. Hm. Wait. Something is coming.',
    gesture: 'swallows',
    shot: 'close',
    to: 'burp',
  },
  { id: 'burp', shot: 'burp', gesture: 'burp', hold: 4.4, to: 'applause' },
  { id: 'applause', shot: 'round', hold: 7, to: 'love' },
  {
    id: 'love',
    who: 'leader',
    says: 'He beats Anvil, he drinks with Bulldog, and he brings our bird home. Yellow, this is your bar now.',
    gesture: 'speaks',
    shot: 'wide',
    to: 'first-ride',
  },
  {
    id: 'first-ride',
    who: 'hammer',
    says: 'A strong arm. Fine. But can he ride?',
    gesture: 'cross',
    shot: 'collar',
    to: 'loop',
  },
  {
    id: 'loop',
    who: 'leader',
    says: 'One way to find out. Our loop: the gas station, the lizard camp, once round the crocodile’s lake, and home.',
    gesture: 'speaks',
    shot: 'close',
    choices: [
      { id: 'win', text: 'What do I win?', to: 'respect' },
      { id: 'left', text: 'My bike pulls to the left.', to: 'leaks' },
    ],
  },
  {
    id: 'respect',
    who: 'leader',
    says: 'Hammer has to shut up for a week. It is the best prize we ever had.',
    gesture: 'laughs',
    shot: 'collar',
    to: 'mechanic',
  },
  {
    id: 'leaks',
    who: 'leader',
    says: 'The good ones do. It also leaks on my floor.',
    gesture: 'laughs',
    shot: 'collar',
    to: 'mechanic',
  },
  {
    id: 'mechanic',
    who: 'leader',
    says: 'Go and see our mechanic first. And do not touch his tools.',
    gesture: 'points',
    shot: 'under',
  },
];

export type BarPart = 'hello' | 'wrestle' | 'beaten' | 'drinks' | 'done';
/** A save in it: before the drum, or after it. */
export type BarStep = 'rebels' | 'drinks';
export const TALKS: Partial<Record<BarPart, readonly Beat[]>> = {
  hello: HELLO,
  beaten: BEATEN,
  drinks: DRINKS,
};
const NEXT: Record<BarPart, BarPart> = {
  hello: 'wrestle',
  wrestle: 'beaten',
  beaten: 'drinks',
  drinks: 'done',
  done: 'done',
};

export interface BarRun {
  part: BarPart;
  game: Wrestle | null;
  /** He has won, and laughs; then you may try again (s). */
  again: number;
}
export type BarEvent =
  | { type: 'part'; part: BarPart }
  | { type: 'step'; step: BarStep }
  | { type: 'game'; event: WrestleEvent };

export const newBar = (step: BarStep = 'rebels'): BarRun => ({
  part: step === 'drinks' ? 'drinks' : 'hello',
  game: null,
  again: 0,
});
/** What was going on is over: the next thing. */
export function nextPart(run: BarRun): BarEvent[] {
  if (run.part === 'done') return [];
  run.part = NEXT[run.part];
  run.game = run.part === 'wrestle' ? newWrestle() : null;
  const out: BarEvent[] = [{ type: 'part', part: run.part }];
  if (run.part === 'drinks') out.push({ type: 'step', step: 'drinks' });
  return out;
}
/** How long the slam lasts before you are asked to try again, or the talk goes on (s). */
const AFTER = { lost: 1.8, won: 0.5 };
export function stepBar(run: BarRun, holds: boolean, dt: number): BarEvent[] {
  const { game } = run;
  if (run.part !== 'wrestle' || !game) return [];
  const out: BarEvent[] = stepWrestle(game, holds, dt).map((event) => ({ type: 'game', event }));
  if (!game.over) return out;
  run.again += dt;
  if (game.over === 'won' && run.again >= AFTER.won) {
    run.again = 0;
    out.push(...nextPart(run));
  }
  return out;
}
/** He waits for you to put your arm up again. */
export const canRetry = (run: BarRun) => run.game?.over === 'lost' && run.again >= AFTER.lost;
export function retryBar(run: BarRun) {
  if (!canRetry(run) || !run.game) return;
  run.game = newWrestle(run.game.losses + 1);
  run.again = 0;
}
export const barHint = (run: BarRun, touch: boolean) =>
  run.game ? wrestleHint(run.game, touch) : '';
