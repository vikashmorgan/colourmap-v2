import { describe, expect, it } from 'vitest';
import { asItCame, moved } from './bike-tune';
import { ASKS, BOX_OF, pitTalk, teamOf, WORDS } from './race-teams';
import { RACER_IDS, type RacerId } from './racers';
import { TALKERS, TEAM_IDS } from './space-race-stations';
import { contrast, inkOn, partsOf, TalkRun } from './talk';

describe('the teams', () => {
  it('take in everybody you can race as', () => {
    for (const id of RACER_IDS) expect(TEAM_IDS).toContain(teamOf(id));
  });

  it('each have a main racer of their own', () => {
    const main = ['comrade', 'velvet', 'hask', 'hound', 'nine', 'fathom'] as RacerId[];
    expect(new Set(main.map(teamOf)).size).toBe(TEAM_IDS.length);
    expect(teamOf('nine' as RacerId)).toBe('mafia');
    expect(teamOf('you')).toBe('miners');
  });

  it('each speak from a box of their own', () => {
    expect(new Set(TEAM_IDS.map((t) => BOX_OF[t])).size).toBe(TEAM_IDS.length);
    expect(BOX_OF).toMatchObject({ communist: 'russians', bikers: 'riders', mafia: 'mafia' });
  });

  it('are told how you stand', () => {
    for (const team of TEAM_IDS) {
      expect(pitTalk(team, true)[0]).toMatchObject({
        who: TALKERS[team],
        says: WORDS[team].first,
      });
      expect(pitTalk(team, false)[0].says).toBe(WORDS[team].behind);
    }
  });

  it('answer what you ask for and then leave you to the levers; leaving it ends the talk at once', () => {
    for (const team of TEAM_IDS)
      for (const id of Object.keys(ASKS)) {
        const run = new TalkRun(pitTalk(team, false), 'ask');
        for (let i = 0; i < 40 && !run.choices.length; i++) run.step(0.5);
        expect(run.choices).toHaveLength(4);
        expect(run.answer(id)).not.toBeNull();
        expect(run.beat?.id ?? 'leave').toBe(id);
        for (let i = 0; i < 80 && run.beat; i++) run.step(0.5);
        expect(run.beat).toBeNull();
      }
  });

  it('say what you pay for each thing', () => {
    const pays = { speed: /turn|bend/i, turns: /speed|slower/i, flame: /soon|out/i };
    for (const team of TEAM_IDS)
      for (const [id, pay] of Object.entries(pays))
        expect(WORDS[team][id as keyof typeof pays]).toMatch(pay);
  });

  it('move a lever for each thing but leaving it', () => {
    for (const [id, { tune }] of Object.entries(ASKS)) {
      if (id === 'leave') expect(tune).toBeNull();
      else {
        const [[lever, by]] = Object.entries(tune ?? {});
        expect(moved(asItCame(), lever as 'line', by as number)).not.toEqual(asItCame());
      }
    }
  });

  it('can be read: short plates in a paint of their own', () => {
    for (const team of TEAM_IDS) {
      const { coat, first, behind } = WORDS[team];
      expect(contrast(coat, inkOn(coat))).toBeGreaterThanOrEqual(4.5);
      for (const says of [first, behind]) expect(partsOf(says).length).toBeLessThanOrEqual(2);
    }
  });
});
