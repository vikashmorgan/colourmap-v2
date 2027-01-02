import { describe, expect, it } from 'vitest';
import { barCrowd, barCue, pitCrowd, pitCue, raceCue, shopCue } from './rebel-sound';

describe('what the bikers’ mission sounds like', () => {
  it('slams at the drum, burns at the burp, and is quiet else', () => {
    expect(barCue({ type: 'game', event: 'won' })?.kind).toBe('slam');
    expect(barCue({ type: 'game', event: 'lost' })?.kind).toBe('slam');
    expect(barCue({ type: 'game', event: 'pushes' })?.gain).toBeLessThan(0.3);
    expect(barCue({ type: 'game', event: 'holds' })).toBeNull();
    expect(barCue({ type: 'burp' })?.kind).toBe('blaze');
    expect(barCue({ type: 'over' })).toBeNull();
  });
  it('coughs and grinds in the shop', () => {
    expect(shopCue({ type: 'cough' })?.kind).toBe('slam');
    expect(shopCue({ type: 'grind' })?.kind).toBe('clash');
    expect(shopCue({ type: 'tune', tune: 'fast' })?.kind).toBe('parry');
    expect(shopCue({ type: 'over' })).toBeNull();
  });
  it('is loudest for the big one', () => {
    const hit = (hard: number, guarded: boolean, punch: 'jab' | 'haymaker' = 'jab') =>
      pitCue({ type: 'hit', punch, hard, guarded })?.gain ?? 0;
    expect(hit(1, false, 'haymaker')).toBeGreaterThan(hit(0.8, false));
    expect(hit(0.8, false)).toBeGreaterThan(hit(0.8, true));
    const kinds = (['swish', 'missed', 'last', 'thud', 'leave'] as const).map(
      (type) => pitCue({ type })?.kind,
    );
    expect(kinds).toEqual(['swing', 'swing', 'bell', 'land', undefined]);
    expect(pitCue({ type: 'hurt', hard: 1 })?.kind).toBe('hit');
  });
  it('counts low and starts high', () => {
    const [n, go] = [raceCue({ type: 'count', n: 3 }), raceCue({ type: 'go' })];
    expect(go?.pitch).toBeGreaterThan(n?.pitch ?? 9);
    expect(raceCue({ type: 'mark', id: 'lake', name: 'x' })).not.toBeNull();
    expect(raceCue({ type: 'ring' })).not.toBeNull();
    expect(raceCue({ type: 'home', place: 1 })).not.toBeNull();
    expect(raceCue({ type: 'place', place: 2 })).toBeNull();
  });
  it('the gang shouts when there is something to shout about', () => {
    expect(pitCrowd('down', 'falls')).toBeGreaterThan(pitCrowd('fight', undefined));
    expect(pitCrowd('fight', undefined)).toBeGreaterThan(pitCrowd('meet', 'hey'));
    expect(pitCrowd('meet', 'ready')).toBe(0.5);
    expect(barCrowd('drinks', 'applause')).toBeGreaterThan(barCrowd('wrestle', undefined));
    expect(barCrowd('hello', 'door')).toBeLessThan(0.1);
  });
});
