/**
 * The teams of the Canyon Race (docs/specs/drive-race-pit.md, "The teams"): who belongs to which, who
 * speaks for it, and what they say when you stop after lap one. Asked 2026-12-30: "you talk to your
 * team … you have the feeling of the team and how they look". Clear first: every line says what the
 * thing does. Pure.
 */

import type { Tune } from './bike-tune';
import type { RacerId } from './racers';
import { type Beat, COATS } from './talk';

export const TEAM_IDS = ['communist', 'aliens', 'pirates', 'bikers', 'mafia', 'miners'] as const;
export type TeamId = (typeof TEAM_IDS)[number];

/** Whose station you stop at. */
const RIDES_FOR: Record<RacerId, TeamId> = {
  you: 'miners',
  skink: 'pirates',
  buzzard: 'bikers',
  ram: 'communist',
  hound: 'bikers',
};
export const teamOf = (id: RacerId): TeamId => RIDES_FOR[id];

/** What you can ask for, and what it does to the levers. */
export const ASKS = {
  speed: { text: 'More speed.', tune: { line: -1 } },
  turns: { text: 'Quicker turns.', tune: { line: 1 } },
  flame: { text: 'A stronger flame.', tune: { flame: -1 } },
  leave: { text: 'Leave it as it is.', tune: null },
} satisfies Record<string, { text: string; tune: Partial<Tune> | null }>;
export type AskId = keyof typeof ASKS;

interface Words {
  who: string;
  coat: string;
  /** You lead, or you do not. Then what they did for each thing you can ask. */
  first: string;
  behind: string;
  speed: string;
  turns: string;
  flame: string;
}

export const WORDS: Record<TeamId, Words> = {
  communist: {
    who: 'The scientist',
    coat: COATS.scientist,
    first: 'First place, comrade. I have it in my notes. What do we change for the next lap?',
    behind: 'I measured your lap, comrade. We can do better. What do we change?',
    speed: 'More speed. My notes say you will turn slower. Brake earlier.',
    turns: 'It turns and leans quicker now. You lose a little speed. That is physics.',
    flame: 'The flame pushes harder. It also burns out sooner. Use it on the straights.',
  },
  aliens: {
    who: 'The guitarist',
    coat: COATS.guitarist,
    first: 'You are in front, and it sounds good. What do you want for the next lap?',
    behind: 'Good rhythm, but they are ahead of you. What do you want to change?',
    speed: 'Faster now. It turns slower, so start each bend early.',
    turns: 'Left, right, left: it follows you quicker now. It is a little slower on the straights.',
    flame: 'A louder flame. It pushes harder, and it is over sooner.',
  },
  pirates: {
    who: 'Captain Hask',
    coat: COATS.hask,
    first: 'You lead. Keep it that way. What does the bike need?',
    behind: 'Somebody is in front of you. I do not like that. What does the bike need?',
    speed: 'It is faster. It turns worse. Do not hit my canyon.',
    turns: 'It turns quicker. It lost some speed. Take them in the bends.',
    flame: 'The flame hits harder and ends sooner. Wait for the right moment.',
  },
  bikers: {
    who: 'The mechanic',
    coat: COATS.mechanic,
    first: 'Ha! First! The whole gang is shouting. What do I change for the next lap?',
    behind: 'You can still get them. Two laps to go. What do I change?',
    speed: 'There, she runs faster. She turns slower too, so lean in early.',
    turns: 'Now she flips from side to side much quicker. Costs you a bit of top speed.',
    flame: 'Big flame! Pushes harder, burns out sooner. Do not waste it.',
  },
  mafia: {
    who: 'Number Nine',
    coat: COATS.nine,
    first: 'First place. The Boss is smiling. What do you need for the next lap?',
    behind: 'You are not first. The Boss noticed. What do you need?',
    speed: 'More speed, done. The price is slower turns. Everything has a price.',
    turns: 'Quicker turns, done. You pay with a little speed.',
    flame: 'A stronger flame, done. It burns out sooner. So spend it well.',
  },
  miners: {
    who: 'Stoker',
    coat: COATS.stoker,
    first: 'You are first! Boiler is happy. What do we change?',
    behind: 'Two laps left. You can catch them. What do we change?',
    speed: 'More speed. Slower in the turns. Watch the walls in the mine.',
    turns: 'Turns quicker now, left and right. A little less speed.',
    flame: 'More fire! Pushes harder. Runs out sooner.',
  },
};

/** The talk of a team, from how you stand in the race. After it the levers are yours; `leave` is not
 * answered: you are off. */
export function pitTalk(team: TeamId, first: boolean): Beat[] {
  const w = WORDS[team];
  const { who } = w;
  const done = (['speed', 'turns', 'flame'] as const).map(
    (id): Beat => ({
      id,
      who,
      says: w[id],
      lead: 0.2,
    }),
  );
  return [
    {
      id: 'ask',
      who,
      says: first ? w.first : w.behind,
      // Time to see the station before they speak.
      lead: 1.6,
      choices: (Object.keys(ASKS) as AskId[]).map((id) => ({
        id,
        text: ASKS[id].text,
        ...(id === 'leave' ? {} : { to: id }),
      })),
    },
    ...done,
  ];
}
