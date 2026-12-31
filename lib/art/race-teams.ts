/**
 * The teams of the Canyon Race (docs/specs/drive-race-pit.md, "The teams"): who belongs to which, who
 * speaks for it, and what they say when you come to them after the race. Asked 2026-12-30: "you talk to your
 * team … you have the feeling of the team and how they look". Clear first: every line says what the
 * thing does. Pure.
 */

import type { Tune } from './bike-tune';
import type { RacerId } from './racers';
import { TALKERS, type TeamId } from './space-race-stations';
import { type Beat, COATS } from './talk';
import type { TalkTeam } from './talk-teams';

/** Whose station you stop at. The main racers each lead a team (docs/specs/drive-race-pit.md). */
const RIDES_FOR: Partial<Record<string, TeamId>> = {
  comrade: 'communist',
  velvet: 'aliens',
  hask: 'pirates',
  hound: 'bikers',
  nine: 'mafia',
  fathom: 'miners',
  ram: 'communist',
  skink: 'pirates',
  buzzard: 'bikers',
};
/** Your own robot comes from the miners. */
export const teamOf = (id: RacerId): TeamId => RIDES_FOR[id] ?? 'miners';
/** The box each team speaks from (docs/specs/drive-talk.md). */
export const BOX_OF: Record<TeamId, TalkTeam> = {
  communist: 'russians',
  bikers: 'riders',
  miners: 'miners',
  mafia: 'mafia',
  aliens: 'aliens',
  pirates: 'pirates',
};

/** What you can ask for, and what it does to the levers. */
export const ASKS = {
  speed: { text: 'More speed.', tune: { line: -1 } },
  turns: { text: 'Quicker turns.', tune: { line: 1 } },
  flame: { text: 'A stronger flame.', tune: { flame: -1 } },
  leave: { text: 'Leave it as it is.', tune: null },
} satisfies Record<string, { text: string; tune: Partial<Tune> | null }>;
export type AskId = keyof typeof ASKS;

interface Words {
  coat: string;
  /** You won, or you did not. Then what they did for each thing you can ask. */
  first: string;
  behind: string;
  speed: string;
  turns: string;
  flame: string;
}

export const WORDS: Record<TeamId, Words> = {
  communist: {
    coat: COATS.professor,
    first: 'First place, comrade. I have it in my notes. What do we change for the next race?',
    behind: 'I measured your race, comrade. We can do better. What do we change for the next one?',
    speed: 'More speed. My notes say you will turn slower. Brake earlier.',
    turns: 'It turns and leans quicker now. You lose a little speed. That is physics.',
    flame: 'The flame pushes harder. It also burns out sooner. Use it on the straights.',
  },
  aliens: {
    coat: COATS.frond,
    first: 'You won, and it sounded good. What do you want for the next race?',
    behind: 'Good rhythm, but somebody was faster. What do you want for the next race?',
    speed: 'Faster now. It turns slower, so start each bend early.',
    turns: 'Left, right, left: it follows you quicker now. It is a little slower on the straights.',
    flame: 'A louder flame. It pushes harder, and it is over sooner.',
  },
  pirates: {
    coat: COATS.bragg,
    first: 'You won. Keep it that way. What does the bike need for the next race?',
    behind:
      'Somebody was in front of you. I do not like that. What does the bike need for the next race?',
    speed: 'It is faster. It turns worse. Do not hit the rocks.',
    turns: 'It turns quicker. It lost some speed. Take them in the bends.',
    flame: 'The flame hits harder and ends sooner. Wait for the right moment.',
  },
  bikers: {
    coat: COATS.mechanic,
    first: 'Ha! First! The whole gang is shouting. What do I change for the next race?',
    behind: 'Next time you get them. What do I change for the next race?',
    speed: 'There, she runs faster. She turns slower too, so lean in early.',
    turns: 'Now she flips from side to side much quicker. Costs you a bit of top speed.',
    flame: 'Big flame! Pushes harder, burns out sooner. Do not waste it.',
  },
  mafia: {
    coat: COATS.boss,
    first: 'First place. You see me smile. What do you need for the next race?',
    behind: 'You were not first. I noticed. What do you need for the next race?',
    speed: 'More speed, done. The price is slower turns. Everything has a price.',
    turns: 'Quicker turns, done. You pay with a little speed.',
    flame: 'A stronger flame, done. It burns out sooner. So spend it well.',
  },
  miners: {
    coat: COATS.lamp,
    first: 'You won! The whole mine is happy. What do we change for the next race?',
    behind: 'Next time you catch them. What do we change for the next race?',
    speed: 'More speed. Slower in the turns. Watch the walls in the mine.',
    turns: 'Turns quicker now, left and right. A little less speed.',
    flame: 'More fire! Pushes harder. Runs out sooner.',
  },
};

/** The talk of a team, from how the race ended. After it the levers are yours; `leave` is not
 * answered: you are off. */
export function pitTalk(team: TeamId, first: boolean): Beat[] {
  const w = WORDS[team];
  const who = TALKERS[team];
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
