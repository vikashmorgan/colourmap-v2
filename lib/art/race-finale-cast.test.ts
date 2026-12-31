import { describe, expect, it } from 'vitest';
import { COATS, castFor } from './race-finale';
import {
  bodyOf,
  CREWS,
  castingFor,
  comersFor,
  GIVER,
  LONG_COATS,
  nameFor,
  OWN,
} from './race-finale-cast';
import type { RacerId } from './space-rally';

const RIVALS: RacerId[] = ['nine', 'hask', 'velvet', 'fathom', 'comrade'];

describe('who stands where at the end of a race', () => {
  it('is you on your step, as the one you raced as', () => {
    const own = castingFor(['comrade', 'you', 'nine', 'velvet'], 'you');
    expect(nameFor(own, 'winner2', 2)).toBe(OWN);
    expect(nameFor(castingFor(['you'], ''), 'you', 1)).toBe(OWN);
    expect(nameFor(castingFor(['you', 'nine', 'comrade'], 'hound'), 'winner1', 1)).toBe('hound');
  });

  it('gives each of the three a team of their own, and you always yours', () => {
    for (const a of [...RIVALS, 'you'] as RacerId[])
      for (const b of [...RIVALS, 'you'] as RacerId[])
        for (const c of [...RIVALS, 'you'] as RacerId[]) {
          if (new Set([a, b, c]).size < 3) continue;
          const { crews } = castingFor([a, b, c], 'you');
          expect(new Set(crews).size).toBe(3);
          const mine = [a, b, c].indexOf('you');
          if (mine >= 0) expect(crews[mine]).toBe('folk');
        }
    expect(castingFor(['nine', 'comrade', 'you'], '').crews).toEqual([
      'riders',
      'comrades',
      'folk',
    ]);
  });

  it('dances on its knees when a Russian has won, you among them', () => {
    expect(castingFor(['comrade', 'you', 'velvet'], 'hound').knee).toBe(true);
    expect(castingFor(['ox', 'needle', 'you'], '')).toMatchObject({ knee: true });
    expect(castingFor(['you', 'comrade', 'velvet'], 'hound').knee).toBe(false);
    const c = castingFor(['you', 'velvet', 'nine'], 'comrade');
    expect(c).toMatchObject({ knee: true, mine: 'comrades' });
    expect(c.crews[0]).toBe('comrades');
    // Those who clap are those in long coats.
    expect(CREWS.comrades.filter((n) => LONG_COATS.includes(n))).toEqual(
      CREWS.comrades.slice(0, COATS),
    );
    expect(nameFor(c, 'mate0', 1)).toBe('officer');
    expect(comersFor(RIVALS, 'ram').near).toContain('marshal');
    // Several soldiers may have one body, but each is one of his own.
    const guards = [0, 1, 2, 3].map((i) => nameFor(c, `guard${i as 0 | 1 | 2 | 3}`, 1) as string);
    expect(new Set(guards).size).toBe(4);
    for (const g of guards) expect(comersFor(RIVALS, '').far).toContain(bodyOf(g));
  });

  it('has you applaud below when you are not up there', () => {
    const c = castingFor(['comrade', 'nine', 'velvet', 'you'], 'you');
    expect(nameFor(c, 'fan11', 4)).toBe(OWN);
    expect(nameFor(c, 'fan11', 1)).toBe(CREWS.comrades[1]);
  });

  it('never needs the same body twice at once, and only those who were fetched', () => {
    const { near, far } = comersFor(RIVALS, 'hound');
    const here = new Set([...near, ...far, OWN]);
    for (const order of [
      ['you', 'comrade', 'nine', 'velvet'],
      ['nine', 'velvet', 'comrade', 'you'],
      ['fathom', 'you', 'hask'],
    ] as RacerId[][]) {
      const place = order.indexOf('you') + 1;
      const c = castingFor(order, 'hound');
      const roles = castFor(place)
        .map((a) => a.role)
        .filter((r) => r !== 'you' && !r.startsWith('mate'));
      const names = roles.map((r) => nameFor(c, r, place));
      expect(names).not.toContain(null);
      expect(new Set(names).size).toBe(names.length);
      for (const n of names) expect(here.has(n as string), `${n}`).toBe(true);
    }
    expect(nameFor(castingFor(['you'], ''), 'giver', 1)).toBe(GIVER);
    expect(nameFor(castingFor(['you'], ''), 'mate2', 1)).toBe('green crate');
  });

  it('leaves a step empty in a race of two', () => {
    const c = castingFor(['you', 'comrade'], '');
    expect(nameFor(c, 'winner3', 1)).toBeNull();
    expect(nameFor(c, 'fan30', 1)).toBeNull();
  });
});
