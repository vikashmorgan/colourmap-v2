import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from './talk';
import { signOf, type TalkTeam, TEAM_BOXES } from './talk-teams';

const TEAMS = Object.keys(TEAM_BOXES) as TalkTeam[];

describe('the boxes of the teams', () => {
  it.each(TEAMS)('%s can always be read', (team) => {
    const { paint, ink, name } = TEAM_BOXES[team];
    expect(contrast(ink, paint)).toBeGreaterThan(7);
    expect(contrast(name, paint)).toBeGreaterThan(4.5);
  });

  it('are all made of something else', () => {
    expect(new Set(TEAMS.map((t) => TEAM_BOXES[t].stuff)).size).toBe(TEAMS.length);
  });

  it.each(TEAMS)('%s has a sign', (team) => {
    expect(existsSync(`public${signOf(team)}`)).toBe(true);
  });
});
