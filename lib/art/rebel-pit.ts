/**
 * What happens in the bikers' pit after the race (docs/specs/drive-story-rebels.md): one of them picks a
 * fight, you settle it with your fists, he goes down, and they take you in. Pure.
 */

import { type Fight, type FightEvent, newFight, stepFight } from './fist-fight';
import type { Beat } from './talk';

export type PitPart = 'meet' | 'fight' | 'down' | 'done';

const PIT: Beat[] = [
  {
    id: 'rule',
    who: 'leader',
    says: 'Not on my street. In the pit. No blades, no chains, no wrenches. Fists.',
    gesture: 'points',
    shot: 'under',
    to: 'ready',
  },
  { id: 'ready', shot: 'ready', gesture: 'ready', hold: 2.6 },
];
/** First home, he says you cheated; else he says how you ride. */
export const meets = (won: boolean): readonly Beat[] => [
  { id: 'enter', shot: 'enter', hold: 4.2, to: 'hey' },
  {
    id: 'hey',
    who: 'hammer',
    says: won
      ? 'You cut me off at the lake. A crocodile looked at me. At me!'
      : 'You ride like a postman. My grandmother is a toaster, and she takes that bend faster.',
    gesture: 'points',
    shot: 'close',
    choices: won
      ? [
          { id: 'slow', text: 'You were slow, so I went around.', to: 'fists' },
          { id: 'liked', text: 'I think he liked you.', to: 'fists' },
        ]
      : [
          { id: 'deliver', text: 'Then let me deliver something.', to: 'fists' },
          { id: 'toast', text: 'Say hello to the toaster.', to: 'fists' },
        ],
  },
  {
    id: 'fists',
    who: 'hammer',
    says: 'That is it. Hold my jacket. No, I keep the jacket on. Come here!',
    gesture: 'fists',
    shot: 'collar',
    to: 'rule',
  },
  ...PIT,
];
/** He is down. */
export const DOWN: readonly Beat[] = [
  { id: 'falls', shot: 'falls', gesture: 'down', hold: 3.6, to: 'quiet' },
  {
    id: 'quiet',
    who: 'bulldog',
    says: 'He is down. Hammer is down! Hammer is never down!',
    gesture: 'laughs',
    shot: 'close',
    to: 'floor',
  },
  {
    id: 'floor',
    who: 'hammer',
    says: 'Good punch. I see three of you now, and I like all of them.',
    gesture: 'down',
    shot: 'floor',
    to: 'one',
  },
  {
    id: 'one',
    who: 'leader',
    says: 'You brought our bird home, you drank with us, you rode with us, and you flattened Hammer. You are one of us.',
    gesture: 'speaks',
    shot: 'under',
    to: 'cheer',
  },
  { id: 'cheer', shot: 'round', gesture: 'wins', hold: 6.5 },
];

export interface PitRun {
  part: PitPart;
  won: boolean;
  fight: Fight;
}
export type PitEvent = FightEvent | { type: 'part'; part: PitPart };
/** `won`: you were first home in the race. */
export const newPit = (won: boolean): PitRun => ({ part: 'meet', won, fight: newFight() });
export const pitTalk = ({ part, won }: PitRun): readonly Beat[] | null =>
  part === 'meet' ? meets(won) : part === 'down' ? DOWN : null;

/** A talk is over. */
export function nextInPit(run: PitRun): PitEvent[] {
  if (run.part === 'fight' || run.part === 'done') return [];
  run.part = run.part === 'meet' ? 'fight' : 'done';
  return [{ type: 'part', part: run.part }];
}
export function stepPit(run: PitRun, dt: number): PitEvent[] {
  if (run.part !== 'fight') return [];
  const out: PitEvent[] = stepFight(run.fight, dt);
  if (run.fight.over === 'won') {
    run.part = 'down';
    out.push({ type: 'part', part: 'down' });
  }
  return out;
}
export const canStandUp = (run: PitRun) => run.part === 'fight' && run.fight.over === 'lost';
/** Up again, and he gives you more time. */
export function standUp(run: PitRun): boolean {
  if (!canStandUp(run)) return false;
  run.fight = newFight(run.fight.losses + 1);
  return true;
}
