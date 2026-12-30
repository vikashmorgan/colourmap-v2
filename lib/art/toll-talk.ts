/**
 * The talk on the toll road (docs/specs/drive-story.md, "The toll road"): Treads and his Scavengers,
 * and you, held down on your knees while he speaks. Plain data, as beats: one line, with a gesture and a
 * view of whoever speaks, then what you can say to it. Pure: no three.js.
 */

import { readFor } from './story';
import { partsOf } from './talk';

export type Speaker = 'postman' | 'treads' | 'magpie' | 'you';
/** What the page calls them; you have no name. */
export const SPEAKERS: Record<Speaker, string | undefined> = {
  postman: 'The postman',
  treads: 'Treads',
  magpie: 'Magpie',
  you: undefined,
};

/** What a body does with a line. */
export type Gesture =
  | 'reach'
  | 'look-away'
  | 'look-past'
  | 'arm-down'
  | 'aim-at-head'
  | 'lift-tire'
  | 'hand-on-chest'
  | 'count-tires'
  | 'look-up'
  | 'walk-round'
  | 'palm'
  | 'catch-coin'
  | 'take-gun'
  | 'laugh'
  | 'hum'
  | 'point-hammer'
  | 'lean-in'
  | 'open-hand'
  | 'measure'
  | 'look-back'
  | 'nod'
  | 'look-round'
  | 'hammer-up'
  | 'point-at-small'
  | 'grab';
/** Where the camera stands for it. */
export type View = 'ground' | 'shoulder' | 'close' | 'low' | 'side' | 'wide' | 'far';

/** What an answer changes in the fight that follows. */
export type Effect =
  /** You know where one of them hides: he starts out in the open. */
  | 'gunner-seen'
  /** You were warned: they come one by one. */
  | 'one-by-one'
  /** Magpie runs off with the coin. */
  | 'magpie-gone'
  /** Your second gun is gone until you win, and they start slowly. */
  | 'gun-gone'
  /** The smallest one walks away. */
  | 'small-gone';

export interface TollChoice {
  id: string;
  text: string;
  to: string | null;
  effect?: Effect;
  /** The talk closes in the same frame: what follows has its own camera. */
  cut?: true;
}
export interface Beat {
  id: string;
  who: Speaker;
  /** Left out, only the gesture is seen. */
  says?: string;
  gesture?: Gesture;
  shot: View;
  choices?: TollChoice[];
  /** The next beat, for one with no choices; null ends the talk. */
  to?: string | null;
}

/** First the postman alone; then, held down on your knees, the toll. */
export const TOLL_TALK: Beat[] = [
  {
    id: 'help',
    who: 'postman',
    says: 'Hey. Hey, friend. They broke my wheel. I only have the one. And I have eleven letters that are late.',
    gesture: 'reach',
    shot: 'ground',
    choices: [
      { id: 'kind', text: 'Lie still. Let me look at that wheel.', to: 'kind' },
      {
        id: 'who',
        text: 'Who’s “they”? And where are they standing?',
        to: 'who',
        effect: 'gunner-seen',
      },
      {
        id: 'cold',
        text: 'That oil’s cold. You’ve been lying here since breakfast.',
        to: 'cold',
        effect: 'one-by-one',
      },
    ],
  },
  {
    id: 'kind',
    who: 'postman',
    says: 'You’re kind. I hate it when they’re kind.',
    gesture: 'look-away',
    shot: 'close',
    to: 'gun',
  },
  {
    id: 'who',
    who: 'postman',
    says: 'You’re asking me with your back to the answer.',
    gesture: 'look-past',
    shot: 'close',
    to: 'gun',
  },
  {
    id: 'cold',
    who: 'postman',
    says: 'Since yesterday’s post. Keep looking at me. If you look behind you, he gets nervous.',
    gesture: 'arm-down',
    shot: 'close',
    to: 'gun',
  },
  // From far back: you on your knees, and his gun at your head.
  { id: 'gun', who: 'treads', gesture: 'aim-at-head', shot: 'far', to: 'sorry' },
  {
    id: 'sorry',
    who: 'postman',
    says: 'I’m sorry. They forced me to do it.',
    gesture: 'look-away',
    shot: 'close',
    to: 'grab',
  },
  { id: 'grab', who: 'you', gesture: 'grab', shot: 'shoulder', to: 'toll' },
  {
    id: 'toll',
    who: 'treads',
    says: 'Don’t run. Runners dent, and I pay by the panel. This is a toll road. I know, there’s no sign. We ate the sign.',
    gesture: 'lift-tire',
    shot: 'ground',
    choices: [
      { id: 'what', text: 'What’s the toll?', to: 'raised' },
      { id: 'died', text: 'Who died and left you a road?', to: 'rosary' },
      { id: 'mood', text: 'I fell out of the sky this week. I’m not in the mood.', to: 'bet' },
    ],
  },
  {
    id: 'raised',
    who: 'treads',
    says: 'You hear that? He asks. Somebody raised him. Somebody sat at a table with this one and said, ask first.',
    gesture: 'hand-on-chest',
    shot: 'shoulder',
    to: 'three',
  },
  {
    id: 'rosary',
    who: 'treads',
    says: 'Him. Him. Her. This one was twins.',
    gesture: 'count-tires',
    shot: 'close',
    to: 'three',
  },
  {
    id: 'bet',
    who: 'treads',
    says: 'That was you? We had money on you. Magpie said dead on the second bounce. Magpie, pay the man. No. Pay me.',
    gesture: 'look-up',
    shot: 'low',
    to: 'three',
  },
  {
    id: 'three',
    who: 'treads',
    says: 'Everybody carries three things. What he’s made of, what he’s saved, and what he hides behind. Parts, money, guns. I take one. You choose, because I’m not an animal.',
    gesture: 'walk-round',
    shot: 'shoulder',
    choices: [
      {
        id: 'arm',
        text: 'Take the arm. It shakes at night anyway.',
        to: 'palm',
      },
      {
        id: 'money',
        text: 'Take the money. I forgot what I was saving for.',
        to: 'coin',
        effect: 'magpie-gone',
      },
      {
        id: 'gun',
        text: 'Take the gun. It never fixed anything I had.',
        to: 'bird',
        effect: 'gun-gone',
      },
      { id: 'none', text: 'I need all three. I’m in the middle of something.', to: 'middle' },
    ],
  },
  {
    id: 'palm',
    who: 'treads',
    says: 'Mine does that. It isn’t the bearings. I had them changed. It’s something the hand remembers and won’t tell you. I can’t sell that.',
    gesture: 'palm',
    shot: 'close',
    to: 'hum',
  },
  {
    id: 'coin',
    who: 'magpie',
    says: 'It’s real! It’s real money!',
    gesture: 'catch-coin',
    shot: 'wide',
    to: 'books',
  },
  {
    id: 'books',
    who: 'treads',
    says: 'Eleven years he did my books.',
    gesture: 'look-round',
    shot: 'shoulder',
    to: 'hum',
  },
  {
    id: 'bird',
    who: 'treads',
    says: 'Look at them. One man gives up his gun and they all lower their bats. Nine years I’ve been shouting at them to do that.',
    gesture: 'take-gun',
    shot: 'shoulder',
    to: 'hum',
  },
  {
    id: 'middle',
    who: 'treads',
    says: 'He’s in the middle of something. When was one of you last in the middle of anything? When we get to it, children, one at a time. I want to see this.',
    gesture: 'laugh',
    shot: 'low',
    to: 'hum',
  },
  {
    id: 'hum',
    who: 'treads',
    says: '♪ Hm hm hmm hm hm ♪',
    gesture: 'hum',
    shot: 'side',
    choices: [
      { id: 'where', text: 'Where did you get that song?', to: 'horn' },
      { id: 'miss', text: 'You miss the high one.', to: 'missed' },
      { id: 'does', text: 'What does it do to you?', to: 'tuesday' },
    ],
  },
  {
    id: 'horn',
    who: 'treads',
    says: 'Man sat there with a horn. I told him what I told you, three things. He said he’d already lost them, and was there a fourth. Then he played. We sat down. I don’t know why I’m telling you we sat down.',
    gesture: 'point-hammer',
    shot: 'shoulder',
    to: 'going',
  },
  {
    id: 'missed',
    who: 'treads',
    says: 'HE missed it. Every night, same place. I thought he was bad. Then one night he hit it, just to show me he could, and looked at me, and went back to missing it.',
    gesture: 'lean-in',
    shot: 'close',
    to: 'going',
  },
  {
    id: 'tuesday',
    who: 'treads',
    says: 'For about a minute I’m not hungry. Then one of these drops a wrench, and it’s Tuesday again.',
    gesture: 'open-hand',
    shot: 'close',
    to: 'going',
  },
  {
    id: 'going',
    who: 'treads',
    says: 'Everyone I’m wearing was on the way somewhere. I keep them moving. That’s more than the road did. So. Where were you going?',
    gesture: 'measure',
    shot: 'shoulder',
    choices: [
      { id: 'lamp', text: 'To the red lamp. Somebody’s calling.', to: 'nights' },
      { id: 'past', text: 'Past you.', to: 'wife' },
      { id: 'away', text: 'I don’t know. I only know it isn’t here.', to: 'here' },
    ],
  },
  {
    id: 'nights',
    who: 'treads',
    says: 'Nine nights the old man’s been doing that. All of Mars can see it. You know how many came? Count yourself.',
    gesture: 'look-back',
    shot: 'shoulder',
    to: 'enjoyed',
  },
  {
    id: 'wife',
    who: 'treads',
    says: 'Two words. I had a wife like that.',
    gesture: 'nod',
    shot: 'close',
    to: 'enjoyed',
  },
  {
    id: 'here',
    who: 'treads',
    says: 'No. It never is here. That’s what’s wrong with here.',
    gesture: 'look-round',
    shot: 'wide',
    to: 'enjoyed',
  },
  {
    id: 'enjoyed',
    who: 'treads',
    says: 'I enjoyed this. I want you to remember that when it starts to hurt.',
    gesture: 'hammer-up',
    shot: 'low',
    choices: [
      { id: 'pass', text: 'You could just let me pass.', to: 'stood' },
      {
        id: 'which',
        text: 'Which one of them would you miss?',
        to: 'small',
        effect: 'small-gone',
      },
      {
        id: 'fourth',
        text: 'There’s a fourth thing.',
        to: null,
        cut: true,
      },
    ],
  },
  {
    id: 'stood',
    who: 'treads',
    says: 'I could. Then tomorrow I’m a man who stood next to a road.',
    gesture: 'nod',
    shot: 'close',
    to: 'finger',
  },
  {
    id: 'small',
    who: 'treads',
    says: 'Don’t tell him.',
    gesture: 'point-at-small',
    shot: 'close',
    to: 'finger',
  },
  {
    id: 'finger',
    who: 'treads',
    says: 'Look at the lamp, not at me. It’s a kinder thing to look at.',
    gesture: 'aim-at-head',
    shot: 'ground',
    to: null,
  },
];

/** From this beat on they hold you, on your knees; it ends with what you do, not with the talk. */
export const HELD_FROM = 'grab';
/** After the fight: what he says as he sits there, what hangs in his tire, and you. */
export const TOLL_AFTER = {
  treads: 'Take the big one. It was mine. I was going somewhere too.',
  tag: 'Station. Back door, by the big fan. Wipe your feet.',
  you: 'I left him the other tires. Somebody had to keep them company.',
};
/** What becomes of the postman, once they are all down. It is kept in the save. */
export type Fate = 'finished' | 'left' | 'saved';
export const FATE_ASKS =
  'You’re the fourth one who stopped. The other three were kind too. Nobody writes to them any more. I would know.';
export const FATES: { id: Fate; text: string; after: string; who: Speaker }[] = [
  {
    id: 'finished',
    text: 'Then you have nothing left to deliver. (Finish him)',
    after: 'It was quiet after that. It wasn’t the good kind.',
    who: 'you',
  },
  {
    id: 'left',
    text: 'Three people stopped for you. That’s three more than most get. (Leave him)',
    after: 'I didn’t look back. I knew exactly what it looked like.',
    who: 'you',
  },
  {
    id: 'saved',
    text: 'Which of these wheels is yours? (Save him)',
    after: 'The one with the squeak. Nobody ever asked me which.',
    who: 'postman',
  },
];
export const isFate = (v: unknown): v is Fate => FATES.some((f) => f.id === v);

/** A beat with nothing said lasts this long (s). */
export const SILENT = 2.8;

const BEATS = new Map(TOLL_TALK.map((b) => [b.id, b]));
/** What of it he says at second `t`: a long line comes in parts, as many letters at a time as his plate
 * holds. Whoever waits for your answer ends on the last. */
export function partAt(b: Beat, t: number): { text: string; last: boolean } | null {
  if (!b.says) return null;
  const parts = partsOf(b.says);
  let i = 0;
  let from = 0;
  while (i < parts.length - 1 && t >= from + readFor(parts[i])) from += readFor(parts[i++]);
  return { text: parts[i], last: i === parts.length - 1 };
}
export const beatOf = (id: string): Beat => {
  const b = BEATS.get(id);
  if (!b) throw new Error(`No beat ${id} in the toll talk`);
  return b;
};
/** How long a beat with no choices stands (s). */
export const beatTime = (b: Beat) =>
  b.says ? partsOf(b.says).reduce((s, p) => s + readFor(p), 0) : SILENT;

export interface Talk {
  beat: string | null;
  /** Seconds into the beat. */
  t: number;
  effects: Effect[];
  /** They have you down on your knees. */
  held: boolean;
}
export const newTalk = (): Talk => ({ beat: TOLL_TALK[0].id, t: 0, effects: [], held: false });

function go(talk: Talk, to: string | null) {
  talk.beat = to;
  talk.t = 0;
  if (to === HELD_FROM) talk.held = true;
}

/** Your answer. Returns the choice, or null for one that is not there now. */
export function answerToll(talk: Talk, id: string): TollChoice | null {
  if (!talk.beat) return null;
  const pick = beatOf(talk.beat).choices?.find((c) => c.id === id);
  if (!pick) return null;
  if (pick.effect) talk.effects.push(pick.effect);
  go(talk, pick.to);
  return pick;
}

/** A line goes on by itself once it was read; one with choices waits for you. */
export function stepToll(talk: Talk, dt: number) {
  if (!talk.beat) return;
  talk.t += dt;
  const b = beatOf(talk.beat);
  if (!b.choices && talk.t >= beatTime(b)) go(talk, b.to ?? null);
}

/** A tap: on to his next words, or the next line, unless you are asked something. */
export function skipBeat(talk: Talk) {
  if (!talk.beat) return;
  const b = beatOf(talk.beat);
  if (b.says && !partAt(b, talk.t)?.last) {
    let from = 0;
    for (const p of partsOf(b.says)) {
      from += readFor(p);
      if (from > talk.t) break;
    }
    talk.t = from;
    return;
  }
  if (!b.choices) go(talk, b.to ?? null);
}
