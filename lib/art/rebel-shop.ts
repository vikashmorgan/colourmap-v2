/**
 * What happens in the bikers' shop (docs/specs/drive-story-rebels.md): the mechanic listens to your
 * bike, asks what you want from it, and builds it. What you answer is how it rides in the race. Pure.
 */

import { type BikeCoat, OWN_COAT } from './bikes';
import type { Beat } from './talk';

/** Quicker on the straight, or firmer in the bends. */
export type Tune = 'fast' | 'steady';
export const isTune = (v: unknown): v is Tune => v === 'fast' || v === 'steady';

/** What he hangs on your bike for it: long pipes and two reactors, or wings to lean on. */
export const TUNED: Record<Tune, BikeCoat> = {
  fast: { ...OWN_COAT, rear: 'twin', pipes: 'dragster', core: 'fire' },
  steady: { ...OWN_COAT, rear: 'wings', pipes: 'fishtail' },
};

export const SHOP: readonly Beat[] = [
  { id: 'enter', shot: 'enter', hold: 5, to: 'touch' },
  {
    id: 'touch',
    who: 'mechanic',
    says: 'Do not touch anything. Do not lean on anything. Do not breathe on the red ones.',
    gesture: 'works',
    shot: 'bench',
    to: 'hurt',
  },
  {
    id: 'hurt',
    who: 'mechanic',
    says: 'Oh. Oh no. Who hurt this bike?',
    gesture: 'grieves',
    shot: 'wide',
    choices: [
      { id: 'found', text: 'I found it like that.', to: 'liar' },
      { id: 'life', text: 'Life did.', to: 'life' },
    ],
  },
  {
    id: 'liar',
    who: 'mechanic',
    says: 'That is what everybody says about their bike. And about their marriage.',
    gesture: 'speaks',
    shot: 'collar',
    to: 'listen',
  },
  {
    id: 'life',
    who: 'mechanic',
    says: 'Good answer. Life is mostly rust. Quiet now, I have to hear it.',
    gesture: 'speaks',
    shot: 'collar',
    to: 'listen',
  },
  { id: 'listen', shot: 'listen', gesture: 'listens', hold: 4.2, to: 'heart' },
  {
    id: 'heart',
    who: 'mechanic',
    says: 'It coughs, it lies about its age, and it has a beautiful heart. I will take it.',
    gesture: 'speaks',
    shot: 'close',
    to: 'want',
  },
  {
    id: 'want',
    who: 'mechanic',
    says: 'Hammer rides like he talks, straight ahead and too loud. So what do you want?',
    gesture: 'points',
    shot: 'under',
    choices: [
      { id: 'fast', text: 'Make it fast.', to: 'work' },
      { id: 'steady', text: 'Make it hold the bends.', to: 'work' },
    ],
  },
  { id: 'work', shot: 'work', gesture: 'works', hold: 6.5, to: 'done' },
  {
    id: 'done',
    who: 'mechanic',
    says: 'There. If something falls off, it was not important.',
    gesture: 'wipes',
    shot: 'wide',
    to: 'line',
  },
  {
    id: 'line',
    who: 'mechanic',
    says: 'They are waiting at the line. Bring it back in one piece. Or in many, I also like puzzles.',
    gesture: 'speaks',
    shot: 'close',
  },
];

export interface ShopRun {
  tune: Tune;
  over: boolean;
}
export type ShopEvent = { type: 'tune'; tune: Tune } | { type: 'over' };
export const newShop = (): ShopRun => ({ tune: 'steady', over: false });
/** An answer that says how the bike shall ride. */
export function chooseTune(run: ShopRun, id: string): ShopEvent[] {
  if (!isTune(id)) return [];
  run.tune = id;
  return [{ type: 'tune', tune: id }];
}
/** The talk is over; it says so once. */
export function leaveShop(run: ShopRun): ShopEvent[] {
  if (run.over) return [];
  run.over = true;
  return [{ type: 'over' }];
}
