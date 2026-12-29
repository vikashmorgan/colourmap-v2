import { describe, expect, it } from 'vitest';
import { bladeCue, humOf, sideOf } from './blade-sound';
import { ARENA_IDS, FORCE } from './duel-arenas';

const ear = { pos: [0, 7] as [number, number], view: Math.PI };

describe('what a blade fight sounds like', () => {
  it('gives your swing more than theirs, and long moves a lower voice', () => {
    const mine = bladeCue({ type: 'swing', id: 0, move: 'cut1' }, ear);
    const theirs = bladeCue({ type: 'swing', id: 3, move: 'cut1' }, ear);
    const long = bladeCue({ type: 'swing', id: 0, move: 'comet' }, ear);
    expect(mine?.gain).toBeGreaterThan(theirs?.gain ?? 1);
    expect(long?.pitch).toBeLessThan(mine?.pitch ?? 0);
  });

  it('tells a parry from a block', () => {
    const at = {
      type: 'clash' as const,
      move: 'cut1' as const,
      a: 1,
      b: 0,
      pos: [0, 5] as [number, number],
      y: 1,
    };
    expect(bladeCue({ ...at, parry: true }, ear)?.kind).toBe('parry');
    expect(bladeCue({ ...at, parry: false }, ear)?.kind).toBe('clash');
    // Up in the air it rings deeper than any other.
    const up = bladeCue({ ...at, parry: false, air: true }, ear);
    expect(up?.kind).toBe('parry');
    expect(up?.pitch).toBeLessThan(0.8);
  });

  it('has one sound of its own for a blow no guard holds, and none for the others', () => {
    expect(bladeCue({ type: 'tell', id: 1, red: true }, ear)?.kind).toBe('danger');
    expect(bladeCue({ type: 'tell', id: 1, red: false }, ear)).toBeNull();
    expect(bladeCue({ type: 'dodge', id: 0, red: true }, ear)).not.toBeNull();
  });

  it('climbs with each blow turned back in a row, and stops at the top', () => {
    const pitch = (streak: number) =>
      bladeCue(
        { type: 'clash', move: 'cut1', a: 1, b: 0, pos: [0, 5], y: 1, parry: true, streak },
        ear,
      )?.pitch ?? 0;
    expect(pitch(1)).toBe(1);
    expect(pitch(3)).toBeGreaterThan(pitch(2));
    expect(pitch(40)).toBe(pitch(6));
  });

  it('voices the combos blow by blow, and the sand', () => {
    expect(bladeCue({ type: 'combo', combo: 'quiet' }, ear)?.kind).toBe('great');
    const early = (n: number) => bladeCue({ type: 'early', id: 0, move: 'quiet', n }, ear)?.pitch;
    expect(early(2)).toBeGreaterThan(early(0) ?? 9);
    expect(bladeCue({ type: 'pulse', pos: [0, 0] }, ear)).not.toBeNull();
    expect(bladeCue({ type: 'sand', pos: [0, 0], yaw: 0 }, ear)).not.toBeNull();
  });

  it('voices the mounds: a way falling open, something hatching, the roof coming down', () => {
    const open = bladeCue({ type: 'open', stage: 1 }, ear);
    const hatch = bladeCue({ type: 'hatch', bud: 1, pos: [4, 0] }, ear);
    expect(open?.kind).toBe('slam');
    expect(hatch?.gain).toBeLessThan(open?.gain ?? 0);
    expect(bladeCue({ type: 'power', name: 'Cave-in', at: [0, 0] } as never, ear)?.kind).toBe(
      'sand',
    );
    const slice = (kind: 'mason' | 'queen') =>
      bladeCue({ type: 'slice', id: 1, kind, move: 'cut1', yaw: 0 }, ear);
    expect(slice('mason')?.pitch).toBeGreaterThan(slice('queen')?.pitch ?? 9);
  });

  it('voices every big moment and leaves the small ones silent', () => {
    const p: [number, number] = [0, 0];
    const kinds = [
      { type: 'hit', id: 1, by: 0, move: 'cut1', heavy: true, pos: p, y: 0 },
      { type: 'slice', id: 1, kind: 'brute', move: 'cut1', yaw: 0 },
      { type: 'push', id: 0 },
      { type: 'fly', count: 3, by: 0 },
      { type: 'jump', id: 0, turns: 2, back: false },
      { type: 'land', id: 0 },
      { type: 'burst', id: 0, pos: p, r: 5.5 },
      { type: 'lock', a: 0, b: 1 },
      { type: 'grind' },
      { type: 'unlock', won: true },
      { type: 'snapped', id: 1 },
      { type: 'break', id: 1 },
      { type: 'stage', stage: 0, name: 'x' },
      { type: 'phase', phase: 2 },
      { type: 'power', name: 'x', at: p },
    ] as const;
    expect(kinds.map((e) => bladeCue(e as never, ear)?.kind)).toEqual([
      'hit',
      'slice',
      'push',
      'fly',
      'flip',
      'land',
      'slam',
      'clash',
      'clash',
      'slam',
      'slice',
      'parry',
      'ignite',
      'ignite',
      'wake',
    ]);
    expect(bladeCue({ type: 'dodge', id: 0 }, ear)).toBeNull();
  });

  it('gives each arena’s power a voice of its own', () => {
    const kind = (name: string) =>
      bladeCue({ type: 'power', name, at: [0, 0], mine: true }, ear)?.kind;
    expect(ARENA_IDS.map((id) => kind(FORCE[id].name))).toEqual([
      'ring',
      'sand',
      'bell',
      'jet',
      'beam',
      'clock',
      'dark',
      'blaze',
    ]);
  });

  it('gives a kick a thud, not the sound of light', () => {
    const hit = {
      type: 'hit',
      id: 1,
      by: 0,
      heavy: true,
      pos: [0, 5] as [number, number],
      y: 0,
    } as const;
    expect(bladeCue({ ...hit, move: 'heel' }, ear)?.kind).toBe('slam');
    expect(bladeCue({ ...hit, move: 'cut1' }, ear)?.kind).toBe('hit');
  });

  it('comes from the side it happens on', () => {
    expect(sideOf(ear, [3, 5])).toBeGreaterThan(0);
    expect(sideOf(ear, [-3, 5])).toBeLessThan(0);
  });

  it('lifts the hum as the blade sweeps', () => {
    expect(humOf(30).pitch).toBeGreaterThan(humOf(0).pitch);
    expect(humOf(30).gain).toBeGreaterThan(humOf(0).gain);
    expect(humOf(500)).toEqual(humOf(32));
  });
});
