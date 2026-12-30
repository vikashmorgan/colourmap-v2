import { describe, expect, it } from 'vitest';
import {
  answerToll,
  beatOf,
  beatTime,
  FATES,
  isFate,
  newTalk,
  SILENT,
  skipBeat,
  stepToll,
  type Talk,
  TOLL_TALK,
} from './toll-talk';

/** Reads on until something is asked, or the talk is over. */
function readOn(talk: Talk) {
  for (let i = 0; i < 2000 && talk.beat && !beatOf(talk.beat).choices; i++) stepToll(talk, 0.1);
}
/** The whole talk with these answers. */
function through(...answers: string[]) {
  const talk = newTalk();
  for (const a of answers) {
    readOn(talk);
    expect(answerToll(talk, a), a).not.toBeNull();
  }
  readOn(talk);
  return talk;
}

describe('the talk on the toll road', () => {
  it('leads every answer to a beat that is there, and reaches every beat', () => {
    const met = new Set<string>();
    const walk = (id: string | null) => {
      if (id === null || met.has(id)) return;
      met.add(id);
      const b = beatOf(id);
      for (const to of b.choices?.map((c) => c.to) ?? [b.to ?? null]) walk(to);
    };
    walk(TOLL_TALK[0].id);
    expect(met.size).toBe(TOLL_TALK.length);
    expect(() => beatOf('nobody')).toThrow('nobody');
  });

  it('gives you at least three answers whenever it asks', () => {
    const asked = TOLL_TALK.filter((b) => b.choices);
    expect(asked).toHaveLength(6);
    for (const b of asked) expect(b.choices?.length, b.id).toBeGreaterThanOrEqual(3);
  });

  it('never asks without a word: with no plate on the screen there would be no answers either', () => {
    for (const b of TOLL_TALK) if (b.choices) expect(b.says, b.id).toBeTruthy();
  });

  it('waits for your answer, however long you take', () => {
    const talk = newTalk();
    stepToll(talk, 500);
    expect(talk.beat).toBe('help');
    skipBeat(talk);
    expect(talk.beat).toBe('help');
  });

  it('goes on by itself once a line was read, or at a tap', () => {
    const talk = newTalk();
    answerToll(talk, 'cold');
    expect(talk.beat).toBe('cold');
    stepToll(talk, 0.5);
    expect(talk.beat).toBe('cold');
    skipBeat(talk);
    expect(talk.beat).toBe('gun');
    stepToll(talk, SILENT);
    expect(talk.beat).toBe('sorry');
    stepToll(talk, beatTime(beatOf('sorry')));
    expect(talk.beat).toBe('grab');
    expect(beatTime(beatOf('grab'))).toBe(SILENT);
  });

  it('has you on your knees from the moment they come out, even when the talk is over', () => {
    const talk = newTalk();
    expect(talk.held).toBe(false);
    answerToll(talk, 'kind');
    readOn(talk);
    expect(talk.beat).toBe('toll');
    expect(talk.held).toBe(true);
    const end = through('kind', 'what', 'none', 'where', 'past', 'pass');
    expect(end).toMatchObject({ beat: null, held: true, effects: [] });
  });

  it('remembers what your answers change in the fight', () => {
    expect(through('who', 'died', 'money', 'miss', 'lamp', 'which').effects).toEqual([
      'gunner-seen',
      'magpie-gone',
      'small-gone',
    ]);
  });

  it('ends at once when you have had enough of it', () => {
    const talk = through('cold', 'mood', 'gun', 'does', 'away');
    expect(talk.beat).toBe('enjoyed');
    expect(answerToll(talk, 'fourth')).toMatchObject({ cut: true });
    expect(talk).toMatchObject({ beat: null, held: true });
    expect(talk.effects).toEqual(['one-by-one', 'gun-gone']);
  });

  it('leaves the postman to you: finished, left or saved', () => {
    expect(FATES.map((f) => f.id)).toEqual(['finished', 'left', 'saved']);
    expect(isFate('saved')).toBe(true);
    expect(isFate('sold')).toBe(false);
  });

  it('puts his gun to your head again before the end, whichever way it went', () => {
    for (const last of TOLL_TALK.filter((b) => b.to === null)) {
      expect(last.gesture).toBe('aim-at-head');
      expect(last.who).toBe('treads');
    }
  });

  it('takes no answer that was not asked for', () => {
    const talk = newTalk();
    expect(answerToll(talk, 'fourth')).toBeNull();
    expect(answerToll({ ...talk, beat: null }, 'kind')).toBeNull();
  });

  it('stays still once it is over', () => {
    const talk: Talk = { ...newTalk(), beat: null };
    stepToll(talk, 5);
    skipBeat(talk);
    expect(talk.beat).toBeNull();
  });
});
