import { describe, expect, it } from 'vitest';
import type { EggEvent } from './dali-eggs';
import type { RideEvent } from './lizard-ride';
import { rideCue, saberCue } from './lizard-sound';
import type { BossWhat } from './tantrum-boss';

const ear = { pos: [0, 0, 0] as [number, number, number], yaw: 0 };
const cue = (e: RideEvent | EggEvent) => rideCue(e, ear);

describe('what the ride sounds like', () => {
  it('thuds harder on a harder landing', () => {
    const soft = cue({ type: 'touch', pos: [0, 0, 0], hard: 0.3 });
    const hard = cue({ type: 'touch', pos: [0, 0, 0], hard: 1.4 });
    expect(hard?.gain).toBeGreaterThan(soft?.gain ?? 9);
  });

  it('has its own sound for a leap and for getting on and off', () => {
    expect(cue({ type: 'leap' })?.kind).toBe('sonic');
    expect(cue({ type: 'mount' })).toEqual(cue({ type: 'dismount' }));
  });

  it('sounds a claw that lands louder than one that misses, and hears a fireball burst', () => {
    const hit = cue({ type: 'swipe', side: 1, hit: true });
    const miss = cue({ type: 'swipe', side: 1, hit: false });
    expect(hit?.gain).toBeGreaterThan(miss?.gain ?? 9);
    expect(cue({ type: 'burn', pos: [0, 0, 9] })?.kind).toBe('boom');
    for (const e of [
      { type: 'spit', id: 1, from: [0, 0, 0] },
      { type: 'flip' },
      { type: 'over', wave: 1, beaten: 0 },
      { type: 'stand', up: true },
    ] as RideEvent[])
      expect(cue(e)).not.toBeNull();
  });

  it('hears a scorpion burst out louder than it stirs, and its tail higher than both', () => {
    const of = (what: 'stir' | 'burst' | 'stab') => cue({ type: 'scorpion', what, pos: [0, 0, 9] });
    expect(of('burst')?.gain).toBeGreaterThan(of('stir')?.gain ?? 9);
    expect(of('stab')?.pitch).toBeGreaterThan(of('burst')?.pitch ?? 9);
  });

  it("hears one of Dalí's eggs fall, crack, and a riddle solved", () => {
    const near = cue({ type: 'thud', pos: [0, 10], half: 2 });
    const far = cue({ type: 'thud', pos: [0, 80], half: 2 });
    expect(near?.gain).toBeGreaterThan(far?.gain ?? 9);
    const find = { kind: 'treasure', id: 'ant' } as const;
    expect(cue({ type: 'crack', find, pos: [0, 0], gold: true })?.kind).toBe('bump');
    expect(cue({ type: 'solved', id: 'ring' })?.kind).toBe('sonic');
    const bubble: EggEvent = { type: 'bubble', pos: [0, 20], high: 20, half: 4, first: true };
    expect(cue(bubble)?.gain).toBeLessThan(cue({ ...bubble, pos: [0, 2] })?.gain ?? 0);
    expect(cue(bubble)?.pitch).toBeLessThan(cue({ ...bubble, half: 1 })?.pitch ?? 0);
  });

  it('takes the lightsaber from its own recordings, and never plays it twice', () => {
    const slash: RideEvent = { type: 'slash', side: 1 };
    const cut = (down: boolean): RideEvent => ({
      type: 'cut',
      id: 1,
      pos: [0, 0, 0],
      side: 1,
      down,
    });
    expect(saberCue({ type: 'draw', weapon: 'saber' })?.kind).toBe('ignite');
    expect(saberCue({ type: 'draw', weapon: 'ray' })).toBeNull();
    expect(saberCue(slash)?.kind).toBe('swing');
    expect(saberCue(cut(true))?.kind).toBe('slice');
    expect(saberCue(cut(false))?.kind).toBe('hit');
    expect(saberCue({ type: 'leap' })).toBeNull();
    for (const e of [slash, cut(true), cut(false)]) expect(cue(e)).toBeNull();
  });

  it('hears a crab dig near by louder than far off, and leaves the rest to the crabs', () => {
    const near = cue({ type: 'dig', pos: [0, 0, 10], kind: 'scuttler' });
    const far = cue({ type: 'dig', pos: [0, 0, 90], kind: 'scuttler' });
    expect(near?.gain).toBeGreaterThan(far?.gain ?? 9);
    expect(cue({ type: 'clear', wave: 1 })?.kind).toBe('chime');
  });

  it('hears Emperor Tantrum from where he is, and every turn of the fight', () => {
    const boss = (what: BossWhat, z = 0) => cue({ type: 'boss', what, pos: [0, 0, z] });
    expect(boss('slam', 5)?.gain).toBeGreaterThan(boss('slam', 90)?.gain ?? 9);
    for (const what of [
      'hunt',
      'fight',
      'wind',
      'charge',
      'block',
      'beaten',
      'blast',
      'gone',
    ] as const)
      expect(boss(what)).not.toBeNull();
  });
});
