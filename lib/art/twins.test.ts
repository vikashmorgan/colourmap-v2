import { describe, expect, it } from 'vitest';
import { TalkRun } from './talk';
import { BEFORE_TWINS, byTheTwins, speakerOf, TWINS, TWINS_TALK } from './twins';

const beat = (id: string) => TWINS_TALK.find((b) => b.id === id);

describe('the Twins at the gate', () => {
  it('stand one on each side of the way in, Dusk on your left', () => {
    expect(TWINS.dusk.z).toBe(-TWINS.dawn.z);
    expect(TWINS.dusk.z).toBeLessThan(0);
    expect(TWINS.dusk.x).toBe(TWINS.dawn.x);
  });

  it('can be spoken to from before the gate, not from far off', () => {
    expect(byTheTwins(BEFORE_TWINS.x, BEFORE_TWINS.z)).toBe(true);
    expect(byTheTwins(-160, 0)).toBe(false);
    expect(byTheTwins(-60, 0)).toBe(false);
  });

  it('never lead to words that are not there', () => {
    for (const b of TWINS_TALK)
      for (const to of [b.to, ...(b.choices ?? []).map((c) => c.to)])
        if (to) expect(beat(to), `${b.id} to ${to}`).toBeDefined();
  });

  it('let you walk on from every question', () => {
    for (const b of TWINS_TALK.filter((b) => b.choices && b.id !== 'third4'))
      expect(
        b.choices?.some((c) => c.id === 'bye'),
        b.id,
      ).toBe(true);
  });

  it('tell of the third voice from the old mine, and do not send you there yet', () => {
    const run = new TalkRun(TWINS_TALK, 'third');
    const said: string[] = [];
    for (let i = 0; i < 20 && !run.choices.length; i++) {
      run.goOn();
      if (run.line) said.push(run.line.text);
    }
    expect(said.join(' ')).toContain('old mine');
    expect(run.answer('help')?.to).toBe('help');
    run.goOn();
    expect(run.line?.text).toContain('Not yet');
  });

  it('know who of them speaks', () => {
    expect(speakerOf(beat('hello') ?? null)).toBe('dusk');
    expect(speakerOf(beat('hello2') ?? null)).toBe('dawn');
    expect(speakerOf(null)).toBe('dusk');
  });
});
